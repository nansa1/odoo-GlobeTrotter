import type { ReactNode } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  LayoutGrid,
  Briefcase,
  Calendar,
  Compass,
  MessageSquare,
  BarChart3,
  Users,
  ShieldCheck,
  LogOut,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { mediaUrl } from "../api/client";
import clsx from "./clsx";

const navItems = [
  { to: "/", label: "Dashboard", icon: LayoutGrid, end: true },
  { to: "/trips", label: "My Trips", icon: Briefcase, end: true },
  { to: "/calendar", label: "Calendar", icon: Calendar, end: true },
  { to: "/explore", label: "Explore", icon: Compass, end: true },
  { to: "/community", label: "Community", icon: MessageSquare, end: true },
];

const settingsPermissions = ["users:read", "users:manage", "roles:read", "roles:manage", "admin:analytics"];

// Shared instead of rebuilt per-item -- the old version duplicated this
// className function five times with emoji swapped in for each icon.
function navLinkClass({ isActive }: { isActive: boolean }) {
  return clsx(
    "group relative flex items-center gap-2.5 rounded-control px-3 py-2 text-sm font-medium",
    "transition-colors duration-150 ease-out",
    isActive ? "bg-primary-soft text-primary" : "text-ink-muted hover:bg-bg hover:text-ink"
  );
}

export default function AppLayout({ children }: { children: ReactNode }) {
  const { user, logout, hasPermission } = useAuth();
  const navigate = useNavigate();

  const canSeeSettings = hasPermission(...settingsPermissions);

  const onLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="flex min-h-screen bg-bg">
      <aside className="flex w-60 shrink-0 flex-col border-r border-border bg-surface">
        <div className="flex items-center gap-2 px-5 py-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-contrast">
            G
          </div>
          <span className="font-display text-sm font-bold tracking-tight text-ink">GlobeTrotter</span>
        </div>

        <nav className="flex-1 space-y-0.5 px-3">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={navLinkClass}>
              <Icon size={17} strokeWidth={2} className="shrink-0" />
              {label}
            </NavLink>
          ))}

          {canSeeSettings && (
            <>
              <p className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
                System Settings
              </p>
              {hasPermission("admin:analytics") && (
                <NavLink to="/admin" className={navLinkClass}>
                  <BarChart3 size={17} strokeWidth={2} className="shrink-0" />
                  Admin Panel
                </NavLink>
              )}
              {hasPermission("users:read", "users:manage") && (
                <NavLink to="/system-settings/users" className={navLinkClass}>
                  <Users size={17} strokeWidth={2} className="shrink-0" />
                  Users
                </NavLink>
              )}
              {hasPermission("roles:read", "roles:manage") && (
                <NavLink to="/system-settings/roles" className={navLinkClass}>
                  <ShieldCheck size={17} strokeWidth={2} className="shrink-0" />
                  Roles &amp; Permissions
                </NavLink>
              )}
            </>
          )}
        </nav>

        <div className="border-t border-border p-3">
          <Link
            to="/profile"
            className="flex items-center gap-2.5 rounded-control px-2 py-2 transition-colors duration-150 ease-out hover:bg-bg"
          >
            <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-primary-soft text-xs font-semibold text-primary">
              {user?.photo_url ? (
                <img src={mediaUrl(user.photo_url)} alt="" className="h-full w-full object-cover" />
              ) : (
                user?.username.slice(0, 2).toUpperCase()
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink">{user?.username}</p>
              <p className="truncate text-xs text-ink-faint">{user?.email}</p>
            </div>
          </Link>
          <button
            onClick={onLogout}
            className="mt-1 flex w-full items-center gap-2.5 rounded-control px-3 py-2 text-left text-sm font-medium text-ink-muted transition-colors duration-150 ease-out hover:bg-bg hover:text-danger"
          >
            <LogOut size={16} strokeWidth={2} />
            Sign out
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto p-8">{children}</main>
    </div>
  );
}