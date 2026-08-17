import { NavLink, useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import {
  logout,
  selectCurrentUser,
  selectIsAdmin,
} from "../../features/auth/authSlice";
import { useGetBreachesQuery, useGetUsersQuery } from "../../api/coldlineApi";
import { SEED_USERS } from "../../api/fixtures";
import { useToast } from "../ui/toastContext";

interface NavItem {
  to: string;
  label: string;
  adminOnly?: boolean;
}

const NAV: NavItem[] = [
  { to: "/shipments", label: "Shipments" },
  { to: "/devices", label: "Devices" },
  { to: "/thresholds", label: "Thresholds" },
  { to: "/breaches", label: "Breach log" },
  { to: "/users", label: "Users", adminOnly: true },
];

const initials = (name: string) => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length > 1) {
    return words
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  }
  return (words[0] ?? "").slice(0, 2).toUpperCase();
};

/**
 * Sidebar — ports the aside block of coldline_prototype.html (lines 63-77,
 * 245-262): ink background, 232px wide on desktop, nav with active state,
 * locked admin link, and the avatar/role/Sign out footer. Below 960px it
 * becomes a horizontal scroll bar (HTML lines 187-197).
 */
export default function Sidebar() {
  const isAdmin = useAppSelector(selectIsAdmin);
  const currentUser = useAppSelector(selectCurrentUser);
  const { data: breaches = [] } = useGetBreachesQuery();
  const { data: users = [] } = useGetUsersQuery();
  const { notify: toast } = useToast();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const me =
    users.find((u) => u.u === currentUser) ??
    SEED_USERS.find((u) => u.u === currentUser) ??
    null;
  /** Falls back to the signed-in username itself when it isn't in the mock
   * users list — e.g. a real backend account, which has no display name. */
  const displayName = me?.name ?? currentUser;

  const handleSignOut = () => {
    dispatch(logout());
    navigate("/login");
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) => {
    const base =
      "flex items-center gap-2.5 whitespace-nowrap rounded-[8px] px-3 py-2 " +
      "text-[13.5px] font-medium text-[#93A9B3] border-b-[3px] border-b-transparent " +
      "lg:mx-4 lg:my-0.5 lg:block lg:gap-2.5 lg:px-4 lg:py-2.5 " +
      "lg:border-b-0 lg:border-l-[3px] lg:border-l-transparent";
    if (isActive)
      return `${base} bg-ink-soft font-semibold text-white border-b-safe lg:border-l-safe`;
    return base;
  };

  const lockedClass =
    "flex items-center gap-2.5 whitespace-nowrap rounded-[8px] px-3 py-2 " +
    "text-[13.5px] font-medium text-[#3E5B68] cursor-not-allowed border-b-[3px] border-b-transparent " +
    "lg:mx-4 lg:my-0.5 lg:block lg:gap-2.5 lg:px-4 lg:py-2.5 " +
    "lg:border-b-0 lg:border-l-[3px] lg:border-l-transparent";

  return (
    <aside className="flex w-full flex-row items-center gap-2 overflow-x-auto bg-ink px-3.5 py-2.5 text-white lg:min-h-screen lg:w-[232px] lg:shrink-0 lg:flex-col lg:items-stretch lg:gap-0 lg:px-0 lg:py-7">
      {/* Brand */}
      <div className="flex shrink-0 items-center gap-3 pr-3 lg:block lg:border-b lg:border-[#2A4552] lg:pb-5 lg:pr-7 lg:pl-7">
        <b className="font-display text-[19px] font-bold tracking-[2.4px]">
          COLDLINE
        </b>
        <small className="hidden text-[10.5px] text-faint lg:block">
          cold-chain monitoring
        </small>
      </div>

      {/* Nav */}
      <nav
        aria-label="Main"
        className="flex gap-1 lg:mt-5 lg:flex-col lg:gap-0"
      >
        {NAV.map((item) => {
          if (item.adminOnly && !isAdmin) {
            return (
              <a
                key={item.to}
                href="#"
                aria-disabled="true"
                className={lockedClass}
                onClick={(e) => {
                  e.preventDefault();
                  toast(
                    "Admin role required",
                    "User accounts cannot manage users.",
                    "warn",
                  );
                }}
              >
                {item.label}
                <span className="ml-auto hidden font-mono text-[9.5px] text-[#3E5B68] lg:inline">
                  admin
                </span>
              </a>
            );
          }
          return (
            <NavLink key={item.to} to={item.to} className={navLinkClass}>
              {item.label}
              {item.to === "/breaches" && breaches.length > 0 && (
                <span className="ml-auto rounded-[9px] bg-crit px-[7px] py-[1px] font-mono text-[10px] text-white">
                  {breaches.length > 99 ? "99+" : breaches.length}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Who */}
      <div className="ml-auto flex shrink-0 items-center gap-2.5 lg:mt-auto lg:ml-0 lg:border-t lg:border-[#2A4552] lg:px-7 lg:pt-5">
        <div className="grid h-7 w-7 flex-none place-items-center rounded-full bg-steel text-[11px] font-bold">
          {displayName ? initials(displayName) : "??"}
        </div>
        <div className="hidden lg:block">
          <b className="block text-[12.5px]">{displayName}</b>
          <small className="text-[10.5px] text-faint">
            {isAdmin ? "Admin" : "User"}
          </small>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="text-[11px] text-faint underline lg:ml-3"
        >
          Sign out
        </button>
      </div>
    </aside>
  );
}
