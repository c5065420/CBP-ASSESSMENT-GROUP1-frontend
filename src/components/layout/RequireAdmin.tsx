import { Navigate, Outlet } from "react-router-dom";
import { useAppSelector } from "../../app/hooks";
import { selectIsAdmin } from "../../features/auth/authSlice";

/**
 * RequireAdmin — gates Commands, Thresholds, and Users behind the Admin
 * role at the route level, not just by hiding the Sidebar links, so a User
 * can't reach them by typing the URL directly.
 */
export default function RequireAdmin() {
  const isAdmin = useAppSelector(selectIsAdmin);
  if (!isAdmin) return <Navigate to="/readings" replace />;
  return <Outlet />;
}
