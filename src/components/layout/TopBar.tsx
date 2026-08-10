import { useLocation } from "react-router-dom";
import { useAppSelector } from "../../app/hooks";
import { selectIsAdmin } from "../../features/auth/authSlice";
import { selectSimClock } from "../../features/demo/simulationSlice";
import { useGetBreachesQuery } from "../../api/coldlineApi";
import { hhmm } from "../../components/charts/chartUtils";

/** Per-route page titles, matching the HTML's TITLES lookup. */
const TITLES: Record<string, [string, string]> = {
  "/shipments": ["Shipments", "Live view"],
  "/devices": ["Devices", "Registered edge hardware"],
  "/thresholds": ["Thresholds", "Breach rules applied fleet-wide"],
  "/breaches": ["Breach log", "Every rule that has fired"],
  "/users": ["Users", "Accounts and role assignment"],
};

/**
 * TopBar — ports header.top from coldline_prototype.html (lines 78-87):
 * white surface, line bottom border, page title + subtitle, unread-breach
 * bell and the role chip on the right.
 */
export default function TopBar() {
  const location = useLocation();
  const isAdmin = useAppSelector(selectIsAdmin);
  const simClock = useAppSelector(selectSimClock);
  const { data: breaches = [] } = useGetBreachesQuery();

  const [title, subtitle] = TITLES[location.pathname] ?? ["", ""];

  return (
    <header className="flex items-center gap-4 border-b border-line bg-surface px-4 py-3.5 lg:px-8 lg:py-[18px]">
      <div className="min-w-0">
        <h1 className="font-display text-[22px] font-bold text-text">
          {title}
        </h1>
        <div className="mt-0.5 text-[12px] text-muted">
          {subtitle} · {hhmm(simClock)}
        </div>
      </div>
      <div className="ml-auto flex items-center gap-3">
        <span
          className="grid h-[26px] min-w-[26px] place-items-center rounded-[13px] bg-canvas px-2 font-mono text-[11px] font-bold text-crit"
          title="Unread breach events"
        >
          {breaches.length}
        </span>
        <span className="rounded-[11px] bg-ink px-3 py-1 text-[10.5px] font-bold tracking-[0.6px] text-white">
          {isAdmin ? "ADMIN" : "USER"}
        </span>
      </div>
    </header>
  );
}
