import express from "express";
import { pool } from "../db.js";
import { computeAvailability } from "../utils/availability.js";
import { getMergedSettings } from "./admin.js";

const router = express.Router();

router.get("/", async (req, res) => {
  const { date, partySize } = req.query;
  const N = Number(partySize);

  if (!date || !N || N <= 0) {
    return res.status(400).json({ error: "date and partySize required" });
  }

  const settings = await getMergedSettings(date);

  const { rows: reservations } = await pool.query(
    "SELECT start_time, end_time, party_size, table_type FROM reservations WHERE res_date=$1",
    [date]
  );

  const slots = computeAvailability({ partySize: N, settings, reservations });
  const tableType = N >= 6 ? "PARTY" : "REGULAR";

  res.json({ date, partySize: N, tableType, slots });
});

export const availabilityRouter = router;
