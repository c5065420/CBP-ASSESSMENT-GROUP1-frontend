import { Navigate, Outlet } from "react-router-dom";
import { useAppSelector } from "../../app/hooks";
import { selectRole } from "../../features/auth/authSlice";
import { ToastProvider } from "../ui/ToastProvider";
import SimulationProvider from "../../features/demo/SimulationProvider";
import SimBar from "../../features/demo/SimBar";
import Sidebar from "./Sidebar";
import TopBar from "./TopBar";

/**
 * AppShell — the authenticated application shell that wraps every view,
 * matching the #app / aside / header.top / .content structure of
 * coldline_prototype.html (lines 65-88, 245-262). Renders the demo bar
 * (Prompt 12) and the simulation tick loop beneath the route content.
 */
export default function AppShell() {
  const role = useAppSelector(selectRole);

  if (!role) return <Navigate to="/login" replace />;

  return (
    <ToastProvider>
      <SimulationProvider>
        <div className="flex min-h-screen flex-col lg:flex-row">
          <Sidebar />
          <main className="min-w-0 flex-1">
            <TopBar />
            <div className="px-4 pt-7 pb-[110px] lg:px-8">
              <Outlet />
            </div>
          </main>
        </div>
        <SimBar />
      </SimulationProvider>
    </ToastProvider>
  );
}
