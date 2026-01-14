const BASE = import.meta.env.VITE_API_BASE || "http://localhost:4000";

export async function fetchAvailability(date, partySize) {
  const r = await fetch(`${BASE}/availability?date=${date}&partySize=${partySize}`);
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || "Failed to load availability");
  return data;
}

export async function createReservation(payload) {
  const r = await fetch(`${BASE}/reservations`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || "Reservation failed");
  return data;
}

// Admin auth + settings
export async function adminLogin(username, password) {
  const r = await fetch(`${BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || "Login failed");
  return data;
}

export async function getSettings(date, token) {
  const r = await fetch(`${BASE}/admin/settings?date=${date}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || "Failed to load settings");
  return data;
}

export async function updateSettings(date, token, settings) {
  const r = await fetch(`${BASE}/admin/settings?date=${date}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(settings),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || "Update failed");
  return data;
}
