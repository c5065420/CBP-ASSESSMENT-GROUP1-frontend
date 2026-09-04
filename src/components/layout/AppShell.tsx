import { Navigate, Outlet } from "react-router-dom";
import { useAppSelector } from "../../app/hooks";
import { selectRole } from "../../features/auth/authSlice";
import { ToastProvider } from "../ui/ToastProvider";
import Sidebar from "./Sidebar";
import TopBar from "./TopBar";

/**
 * AppShell — the authenticated application shell that wraps every view:
 * sidebar nav, top bar, and the routed page content.
 */
export default function AppShell() {
  const role = useAppSelector(selectRole);

  if (!role) return <Navigate to="/login" replace />;

  return (
    <ToastProvider>
      <div className="flex min-h-screen flex-col lg:flex-row">
        <Sidebar />
        <main className="min-w-0 flex-1">
          <TopBar />
          <div className="px-4 pt-7 pb-[110px] lg:px-8">
            <Outlet />
          </div>
        </main>
      </div>
    </ToastProvider>
  );
}
