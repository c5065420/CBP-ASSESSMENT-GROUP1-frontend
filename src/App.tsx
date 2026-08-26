import { Navigate, Route, Routes } from "react-router-dom";
import LoginPage from "./features/auth/LoginPage";
import AppShell from "./components/layout/AppShell";
import ReadingsPage from "./features/readings/ReadingsPage";
import BreachesPage from "./features/breaches/BreachesPage";
import CommandsPage from "./features/commands/CommandsPage";
import ThresholdsPage from "./features/thresholds/ThresholdsPage";

/**
 * Routes strictly follow the live backend's actual resources: sensor
 * readings, breaches, actuation commands, and thresholds. There is no
 * shipment, device-registry, user-management, or audit-log route — the
 * backend has no such API.
 */
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<AppShell />}>
        <Route index element={<Navigate to="/readings" replace />} />
        <Route path="/readings" element={<ReadingsPage />} />
        <Route path="/breaches" element={<BreachesPage />} />
        <Route path="/commands" element={<CommandsPage />} />
        <Route path="/thresholds" element={<ThresholdsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
