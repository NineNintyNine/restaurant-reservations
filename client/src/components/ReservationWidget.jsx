import { useEffect, useState } from "react";
import { fetchAvailability, createReservation } from "../api";

export default function ReservationWidget() {
  const [date, setDate] = useState("");
  const [partySize, setPartySize] = useState(2);

  const [slots, setSlots] = useState([]);
  const [selectedTime, setSelectedTime] = useState("");

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");

  const canLoad = Boolean(date) && Number(partySize) > 0;

  useEffect(() => {
    setSlots([]);
    setSelectedTime("");
    setMsg("");
    if (!canLoad) return;

    (async () => {
      setLoading(true);
      try {
        const data = await fetchAvailability(date, partySize);
        setSlots(data.slots || []);
      } catch (e) {
        setMsg(e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [date, partySize]);

  async function reserve() {
    setMsg("");
    try {
      await createReservation({ date, time: selectedTime, partySize, name, phone });
      setMsg("✅ Reservation confirmed!");
      setSelectedTime("");
      setName("");
      setPhone("");
      // Refresh slots after booking
      const data = await fetchAvailability(date, partySize);
      setSlots(data.slots || []);
    } catch (e) {
      setMsg(`❌ ${e.message}`);
      // refresh in case it sold out just now
      if (canLoad) {
        const data = await fetchAvailability(date, partySize);
        setSlots(data.slots || []);
      }
    }
  }

  return (
    <div style={{ maxWidth: 560, padding: 16, border: "1px solid #ddd", borderRadius: 14 }}>
      <h2>Reserve a Table 🍽️</h2>

      <div style={{ display: "flex", gap: 12, alignItems: "end" }}>
        <label style={{ flex: 1 }}>
          Date
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={{ width: "100%" }} />
        </label>

        <label style={{ width: 160 }}>
          Party size
          <input
            type="number"
            min={1}
            max={100}
            value={partySize}
            onChange={(e) => setPartySize(e.target.value)}
            style={{ width: "100%" }}
          />
        </label>
      </div>

      {!canLoad && (
        <p style={{ marginTop: 12, opacity: 0.75 }}>
          Pick a date and party size to see available times.
        </p>
      )}

      {canLoad && (
        <>
          <h3 style={{ marginTop: 16 }}>Time Slots</h3>
          {loading && <p>Loading…</p>}

          {!loading && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10 }}>
              {slots.map((s) => (
                <div key={s.time}>
                  <button
                    disabled={!s.available}
                    onClick={() => setSelectedTime(s.time)}
                    style={{
                      width: "100%",
                      padding: 10,
                      borderRadius: 12,
                      border: selectedTime === s.time ? "2px solid #111" : "1px solid #ccc",
                      opacity: s.available ? 1 : 0.45,
                      cursor: s.available ? "pointer" : "not-allowed",
                      background: "white"
                    }}
                  >
                    {s.time}
                  </button>

                  {!s.available && (
                    <div style={{ fontSize: 12, marginTop: 4, opacity: 0.8 }}>
                      No availability at this time
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {selectedTime && (
            <div style={{ marginTop: 16, padding: 12, border: "1px solid #eee", borderRadius: 14 }}>
              <h3>Details</h3>
              <p>
                <b>{date}</b> at <b>{selectedTime}</b>, party of <b>{partySize}</b>
              </p>

              <label style={{ display: "block", marginTop: 6 }}>
                Name
                <input value={name} onChange={(e) => setName(e.target.value)} style={{ width: "100%" }} />
              </label>

              <label style={{ display: "block", marginTop: 8 }}>
                Phone number
                <input value={phone} onChange={(e) => setPhone(e.target.value)} style={{ width: "100%" }} />
              </label>

              <button
                onClick={reserve}
                disabled={!name || !phone}
                style={{ marginTop: 12, padding: 10, borderRadius: 12, width: "100%" }}
              >
                Reserve
              </button>
            </div>
          )}
        </>
      )}

      {msg && <p style={{ marginTop: 12 }}>{msg}</p>}
    </div>
  );
}
