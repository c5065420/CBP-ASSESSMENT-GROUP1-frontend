import { useLocation } from "react-router-dom";
import { useAppSelector } from "../../app/hooks";
import { selectIsAdmin } from "../../features/auth/authSlice";
import { useGetBreachesQuery } from "../../api/coldlineApi";

/** Per-route page titles. */
const TITLES: Record<string, [string, string]> = {
  "/readings": ["Readings", "Live sensor telemetry"],
  "/breaches": ["Breach log", "Every threshold breach recorded"],
  "/commands": ["Commands", "Cooling and buzzer actuation history"],
  "/thresholds": ["Thresholds", "Safe operating limits for coldbox-01"],
};

/**
 * TopBar — page title/subtitle on the left, an open-breach count and the
 * role chip on the right.
 */
export default function TopBar() {
  const location = useLocation();
  const isAdmin = useAppSelector(selectIsAdmin);
  const { data: breaches = [] } = useGetBreachesQuery();
  const openBreachCount = breaches.filter((b) => b.status === "OPEN").length;

  const [title, subtitle] = TITLES[location.pathname] ?? ["", ""];

  return (
    <header className="flex items-center gap-4 border-b border-line bg-surface px-4 py-3.5 lg:px-8 lg:py-[18px]">
      <div className="min-w-0">
        <h1 className="font-display text-[22px] font-bold text-text">
          {title}
        </h1>
        <div className="mt-0.5 text-[12px] text-muted">{subtitle}</div>
      </div>
      <div className="ml-auto flex items-center gap-3">
        <span
          className="grid h-[26px] min-w-[26px] place-items-center rounded-[13px] bg-canvas px-2 font-mono text-[11px] font-bold text-crit"
          title="Open breaches"
        >
          {openBreachCount}
        </span>
        <span className="rounded-[11px] bg-ink px-3 py-1 text-[10.5px] font-bold tracking-[0.6px] text-white">
          {isAdmin ? "ADMIN" : "USER"}
        </span>
      </div>
    </header>
  );
}
