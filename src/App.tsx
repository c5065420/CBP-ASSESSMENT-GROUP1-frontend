import { Navigate, Route, Routes } from "react-router-dom";
import LoginPage from "./features/auth/LoginPage";
import AppShell from "./components/layout/AppShell";
import ShipmentsListPage from "./features/shipments/ShipmentsListPage";
import ShipmentDetailPage from "./features/shipments/ShipmentDetailPage";
import DevicesPage from "./features/devices/DevicesPage";
import ThresholdsPage from "./features/thresholds/ThresholdsPage";
import BreachesPage from "./features/breaches/BreachesPage";
import UsersPage from "./features/users/UsersPage";

/**
 * Prompt 5 routing — protected AppShell wraps every authenticated view.
 * All views below are the real feature pages (Prompts 6-11).
 */
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<AppShell />}>
        <Route index element={<Navigate to="/shipments" replace />} />
        <Route path="/shipments" element={<ShipmentsListPage />} />
        <Route path="/shipments/:id" element={<ShipmentDetailPage />} />
        <Route path="/devices" element={<DevicesPage />} />
        <Route path="/thresholds" element={<ThresholdsPage />} />
        <Route path="/breaches" element={<BreachesPage />} />
        <Route path="/users" element={<UsersPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
