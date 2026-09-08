import { NavLink, useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../app/hooks";
import {
  logout,
  selectCurrentUser,
  selectIsAdmin,
} from "../../features/auth/authSlice";
import { useGetBreachesQuery } from "../../api/coldlineApi";

interface NavItem {
  to: string;
  label: string;
  adminOnly?: boolean;
}

const NAV: NavItem[] = [
  { to: "/readings", label: "Readings" },
  { to: "/breaches", label: "Breach log" },
  { to: "/commands", label: "Commands", adminOnly: true },
  { to: "/thresholds", label: "Thresholds", adminOnly: true },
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
 * Sidebar — ink-background nav. The signed-in identity comes straight from
 * the login response (`username`/`role`); the backend has no display-name
 * field, so the username itself is shown.
 */
export default function Sidebar() {
  const isAdmin = useAppSelector(selectIsAdmin);
  const currentUser = useAppSelector(selectCurrentUser);
  const { data: breaches = [] } = useGetBreachesQuery();
  const openBreachCount = breaches.filter((b) => b.status === "OPEN").length;
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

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
        {NAV.filter((item) => !item.adminOnly || isAdmin).map((item) => (
          <NavLink key={item.to} to={item.to} className={navLinkClass}>
            {item.label}
            {item.to === "/breaches" && openBreachCount > 0 && (
              <span className="ml-auto rounded-[9px] bg-crit px-[7px] py-[1px] font-mono text-[10px] text-white">
                {openBreachCount > 99 ? "99+" : openBreachCount}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Who */}
      <div className="ml-auto flex shrink-0 items-center gap-2.5 lg:mt-auto lg:ml-0 lg:border-t lg:border-[#2A4552] lg:px-7 lg:pt-5">
        <div className="grid h-7 w-7 flex-none place-items-center rounded-full bg-steel text-[11px] font-bold">
          {currentUser ? initials(currentUser) : "??"}
        </div>
        <div className="hidden lg:block">
          <b className="block text-[12.5px]">{currentUser}</b>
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
