import ReservationWidget from "./components/ReservationWidget";
import AdminSettings from "./components/AdminSettings";

export default function App() {
  return (
    <div style={{ display: "grid", gap: 18, padding: 18 }}>
      <ReservationWidget />
      <AdminSettings />
    </div>
  );
}

