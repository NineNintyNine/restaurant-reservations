import { useEffect, useState } from "react";
import { adminLogin, getSettings, updateSettings } from "../api";

export default function AdminSettings() {
  const [date, setDate] = useState("");
  const [token, setToken] = useState("");

  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");

  const [s, setS] = useState(null);
  const [msg, setMsg] = useState("");

  async function login() {
    setMsg("");
    try {
      const data = await adminLogin(username, password);
      setToken(data.token);
      setMsg("✅ Logged in");
    } catch (e) {
      setMsg(`❌ ${e.message}`);
    }
  }

  useEffect(() => {
    setS(null);
    setMsg("");
    if (!date || !token) return;

    (async () => {
      try {
        const data = await getSettings(date, token);
        setS(data.settings);
      } catch (e) {
        setMsg(e.message);
      }
    })();
  }, [date, token]);

  function setField(k, v) {
    setS(prev => ({ ...prev, [k]: v }));
  }

  function addBlackout() {
    setField("blackouts", [...(s.blackouts || []), { start: "14:00", end: "15:00" }]);
  }

  function updateBlackout(i, key, value) {
    const blackouts = [...(s.blackouts || [])];
    blackouts[i] = { ...blackouts[i], [key]: value };
    setField("blackouts", blackouts);
  }

  function removeBlackout(i) {
    setField("blackouts", (s.blackouts || []).filter((_, idx) => idx !== i));
  }

  async function save() {
    setMsg("");
    try {
      await updateSettings(date, token, {
        open_time: s.open_time,
        close_time: s.close_time,
        total_tables: Number(s.total_tables),
        party_tables: Number(s.party_tables),
        max_capacity: Number(s.max_capacity),
        reservation_duration_minutes: Number(s.reservation_duration_minutes),
        slot_interval_small_minutes: Number(s.slot_interval_small_minutes),
        slot_interval_large_minutes: Number(s.slot_interval_large_minutes),
        is_closed: Boolean(s.is_closed),
        blackouts: s.blackouts || []
      });
      setMsg("✅ Saved");
    } catch (e) {
      setMsg(`❌ ${e.message}`);
    }
  }

  return (
    <div style={{ maxWidth: 560, padding: 16, border: "1px solid #ddd", borderRadius: 14 }}>
      <h2>Owner Settings 🛠️</h2>

      {!token && (
        <div style={{ display: "grid", gap: 8 }}>
          <label>
            Username
            <input value={username} onChange={(e) => setUsername(e.target.value)} />
          </label>
          <label>
            Password
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          <button onClick={login} style={{ padding: 10, borderRadius: 12 }}>Login</button>
        </div>
      )}

      {token && (
        <>
          <label style={{ display: "block", marginTop: 10 }}>
            Date to edit
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>

          {!date && <p style={{ opacity: 0.75, marginTop: 12 }}>Pick a date to edit availability.</p>}

          {s && (
            <div style={{ marginTop: 12 }}>
              <label style={{ display: "block", marginTop: 8 }}>
                Open time
                <input value={s.open_time} onChange={(e) => setField("open_time", e.target.value)} />
              </label>

              <label style={{ display: "block", marginTop: 8 }}>
                Close time
                <input value={s.close_time} onChange={(e) => setField("close_time", e.target.value)} />
              </label>

              <label style={{ display: "block", marginTop: 8 }}>
                Closed all day
                <input type="checkbox" checked={!!s.is_closed} onChange={(e) => setField("is_closed", e.target.checked)} />
              </label>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 10 }}>
                <label>
                  Total tables
                  <input value={s.total_tables} onChange={(e) => setField("total_tables", e.target.value)} />
                </label>
                <label>
                  Party tables
                  <input value={s.party_tables} onChange={(e) => setField("party_tables", e.target.value)} />
                </label>
                <label>
                  Max capacity
                  <input value={s.max_capacity} onChange={(e) => setField("max_capacity", e.target.value)} />
                </label>
                <label>
                  Duration (mins)
                  <input value={s.reservation_duration_minutes} onChange={(e) => setField("reservation_duration_minutes", e.target.value)} />
                </label>
                <label>
                  Slot interval small
                  <input value={s.slot_interval_small_minutes} onChange={(e) => setField("slot_interval_small_minutes", e.target.value)} />
                </label>
                <label>
                  Slot interval large
                  <input value={s.slot_interval_large_minutes} onChange={(e) => setField("slot_interval_large_minutes", e.target.value)} />
                </label>
              </div>

              <h3 style={{ marginTop: 14 }}>Blackouts</h3>
              <button onClick={addBlackout} style={{ padding: 8, borderRadius: 10 }}>+ Add blackout</button>

              {(s.blackouts || []).map((b, i) => (
                <div key={i} style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 8 }}>
                  <input value={b.start} onChange={(e) => updateBlackout(i, "start", e.target.value)} />
                  <span>to</span>
                  <input value={b.end} onChange={(e) => updateBlackout(i, "end", e.target.value)} />
                  <button onClick={() => removeBlackout(i)} style={{ padding: 6, borderRadius: 10 }}>Remove</button>
                </div>
              ))}

              <button onClick={save} style={{ marginTop: 14, padding: 10, borderRadius: 12, width: "100%" }}>
                Save settings
              </button>
            </div>
          )}
        </>
      )}

      {msg && <p style={{ marginTop: 12 }}>{msg}</p>}
    </div>
  );
}
