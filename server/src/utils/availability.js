import { toMinutes, fromMinutes, overlaps } from "./time.js";

export function isInBlackout(blackouts, startMin, endMin) {
  for (const b of blackouts || []) {
    const bS = toMinutes(b.start);
    const bE = toMinutes(b.end);
    if (overlaps(bS, bE, startMin, endMin)) return true;
  }
  return false;
}

export function generateSlots(openTime, closeTime, intervalMinutes) {
  const open = toMinutes(openTime);
  const close = toMinutes(closeTime);

  const slots = [];
  for (let t = open; t + 1 <= close; t += intervalMinutes) {
    slots.push(fromMinutes(t));
  }
  return slots;
}

export function computeAvailability({ partySize, settings, reservations }) {
  const tableType = partySize >= 6 ? "PARTY" : "REGULAR";
  const slotInterval =
    partySize >= 6 ? settings.slot_interval_large_minutes : settings.slot_interval_small_minutes;

  const duration = settings.reservation_duration_minutes;

  const poolTables =
    tableType === "PARTY"
      ? settings.party_tables
      : (settings.total_tables - settings.party_tables);

  const slots = generateSlots(settings.open_time, settings.close_time, slotInterval);

  const resAsMinutes = reservations.map(r => ({
    start: toMinutes(r.start_time),
    end: toMinutes(r.end_time),
    partySize: r.party_size,
    tableType: r.table_type
  }));

  return slots.map((timeStr) => {
    const start = toMinutes(timeStr);
    const end = start + duration;

    if (settings.is_closed) {
      return { time: timeStr, available: false, note: "No availability at this time" };
    }

    if (poolTables <= 0) {
      return { time: timeStr, available: false, note: "No availability at this time" };
    }

    if (isInBlackout(settings.blackouts, start, end)) {
      return { time: timeStr, available: false, note: "No availability at this time" };
    }

    const overlappingAll = resAsMinutes.filter(r => overlaps(r.start, r.end, start, end));
    const overlappingSamePool = overlappingAll.filter(r => r.tableType === tableType);

    const peopleSeated = overlappingAll.reduce((sum, r) => sum + r.partySize, 0);

    const hasTable = overlappingSamePool.length < poolTables;
    const hasCapacity = (peopleSeated + partySize) <= settings.max_capacity;

    const available = hasTable && hasCapacity;

    return { time: timeStr, available, note: available ? "" : "No availability at this time" };
  });
}
