import express from "express";
import { pool } from "../db.js";
import { getMergedSettings } from "./admin.js";
import { z } from "zod";

const router = express.Router();

const reservationSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  partySize: z.number().int().min(1).max(100),
  name: z.string().min(1).max(120),
  phone: z.string().min(3).max(40),
});

function isSerializationFailure(err) {
  return err?.code === "40001";
}

router.post("/", async (req, res, next) => {
  try {
    const parsed = reservationSchema.parse({
      ...req.body,
      partySize: Number(req.body.partySize),
    });

    const { date, time, partySize, name, phone } = parsed;

    const settings = await getMergedSettings(date);
    if (settings.is_closed) return res.status(409).json({ error: "Restaurant closed" });

    const tableType = partySize >= 6 ? "PARTY" : "REGULAR";
    const duration = settings.reservation_duration_minutes;

    const tablesInPool =
      tableType === "PARTY"
        ? settings.party_tables
        : (settings.total_tables - settings.party_tables);

    if (tablesInPool <= 0) return res.status(409).json({ error: "No availability at this time" });

    const maxRetries = 3;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        await client.query("SET TRANSACTION ISOLATION LEVEL SERIALIZABLE");

        // lock this time slot for this table pool
        await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`${date}|${time}|${tableType}`]);

        const endTimeRes = await client.query(
          "SELECT ($1::time + make_interval(mins => $2))::time as end_time",
          [time, duration]
        );
        const endTime = endTimeRes.rows[0].end_time;

        // overlap query
        const overlapAll = await client.query(
          `
          SELECT party_size, table_type
          FROM reservations
          WHERE res_date = $1
            AND start_time < $2::time
            AND end_time > $3::time
          `,
          [date, endTime, time]
        );

        const samePoolCount = overlapAll.rows.filter(r => r.table_type === tableType).length;
        const peopleSeated = overlapAll.rows.reduce((sum, r) => sum + r.party_size, 0);

        if (samePoolCount >= tablesInPool) {
          await client.query("ROLLBACK");
          return res.status(409).json({ error: "No table availability at this time" });
        }

        if (peopleSeated + partySize > settings.max_capacity) {
          await client.query("ROLLBACK");
          return res.status(409).json({ error: "Capacity exceeded at this time" });
        }

        // NOTE: blackout enforcement is done in availability; you can enforce here too if desired.
        // For production, consider moving blackouts into a table and checking in SQL.

        const inserted = await client.query(
          `
          INSERT INTO reservations (res_date, start_time, end_time, party_size, name, phone, table_type)
          VALUES ($1, $2::time, $3::time, $4, $5, $6, $7)
          RETURNING *;
          `,
          [date, time, endTime, partySize, name, phone, tableType]
        );

        await client.query("COMMIT");
        return res.status(201).json({ reservation: inserted.rows[0] });
      } catch (err) {
        await client.query("ROLLBACK");
        if (isSerializationFailure(err) && attempt < maxRetries) continue;
        throw err;
      } finally {
        client.release();
      }
    }

    return res.status(503).json({ error: "Please try again" });
  } catch (err) {
    next(err);
  }
});

export { router as reservationsRouter };
