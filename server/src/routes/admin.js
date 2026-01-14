import express from "express";
import { pool } from "../db.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

const router = express.Router();
const DEFAULT_DATE = "1970-01-01";

export async function getMergedSettings(date) {
  const { rows: defRows } = await pool.query(
    "SELECT * FROM restaurant_settings WHERE settings_date=$1",
    [DEFAULT_DATE]
  );
  const def = defRows[0];

  const { rows: dateRows } = await pool.query(
    "SELECT * FROM restaurant_settings WHERE settings_date=$1",
    [date]
  );
  const ov = dateRows[0];

  return ov ? { ...def, ...ov } : def;
}

router.use(requireAdmin);

router.get("/settings", async (req, res) => {
  const date = req.query.date || DEFAULT_DATE;
  const settings = await getMergedSettings(date);
  res.json({ settings, defaultDate: DEFAULT_DATE });
});

router.put("/settings", async (req, res) => {
  const { date } = req.query;
  if (!date) return res.status(400).json({ error: "date query param required" });

  const body = req.body;

  const q = `
    INSERT INTO restaurant_settings (
      settings_date, open_time, close_time, total_tables, party_tables,
      max_capacity, reservation_duration_minutes,
      slot_interval_small_minutes, slot_interval_large_minutes,
      is_closed, blackouts
    )
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
    ON CONFLICT (settings_date) DO UPDATE SET
      open_time=EXCLUDED.open_time,
      close_time=EXCLUDED.close_time,
      total_tables=EXCLUDED.total_tables,
      party_tables=EXCLUDED.party_tables,
      max_capacity=EXCLUDED.max_capacity,
      reservation_duration_minutes=EXCLUDED.reservation_duration_minutes,
      slot_interval_small_minutes=EXCLUDED.slot_interval_small_minutes,
      slot_interval_large_minutes=EXCLUDED.slot_interval_large_minutes,
      is_closed=EXCLUDED.is_closed,
      blackouts=EXCLUDED.blackouts,
      updated_at=now()
    RETURNING *;
  `;

  const vals = [
    date,
    body.open_time,
    body.close_time,
    body.total_tables,
    body.party_tables,
    body.max_capacity,
    body.reservation_duration_minutes,
    body.slot_interval_small_minutes,
    body.slot_interval_large_minutes,
    body.is_closed,
    JSON.stringify(body.blackouts ?? []),
  ];

  const { rows } = await pool.query(q, vals);
  res.json({ settings: rows[0] });
});

export { router as adminRouter };
