import { Navigate, Route, Routes } from "react-router-dom";
import LoginPage from "./features/auth/LoginPage";
import SignupPage from "./features/auth/SignupPage";
import ForgotPasswordPage from "./features/auth/ForgotPasswordPage";
import ResetPasswordPage from "./features/auth/ResetPasswordPage";
import AppShell from "./components/layout/AppShell";
import RequireAdmin from "./components/layout/RequireAdmin";
import ReadingsPage from "./features/readings/ReadingsPage";
import BreachesPage from "./features/breaches/BreachesPage";
import CommandsPage from "./features/commands/CommandsPage";
import ThresholdsPage from "./features/thresholds/ThresholdsPage";
import UsersPage from "./features/users/UsersPage";

/**
 * Routes strictly follow the live backend's actual resources: sensor
 * readings, breaches, actuation commands, thresholds, and users. There is
 * no shipment, device-registry, or audit-log route — the backend has no
 * such API. Commands, Thresholds, and Users are Admin-only — see
 * RequireAdmin — so a User's session only ever reaches readings/breaches.
 */
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route
        path="/reset-password/:uid/:token"
        element={<ResetPasswordPage />}
      />
      <Route element={<AppShell />}>
        <Route index element={<Navigate to="/readings" replace />} />
        <Route path="/readings" element={<ReadingsPage />} />
        <Route path="/breaches" element={<BreachesPage />} />
        <Route element={<RequireAdmin />}>
          <Route path="/commands" element={<CommandsPage />} />
          <Route path="/thresholds" element={<ThresholdsPage />} />
          <Route path="/users" element={<UsersPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
