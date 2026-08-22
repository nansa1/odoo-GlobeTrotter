import type { ReactNode } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { mediaUrl } from "../api/client";
import clsx from "./clsx";

const navItems = [
  { to: "/", label: "Dashboard", icon: "▦", end: true },
  { to: "/trips", label: "My Trips", icon: "🧳", end: true },
  { to: "/calendar", label: "Calendar", icon: "📅", end: true },
  { to: "/explore", label: "Explore", icon: "🔍", end: true },
  { to: "/community", label: "Community", icon: "💬", end: true },
];

const settingsPermissions = ["users:read", "users:manage", "roles:read", "roles:manage", "admin:analytics"];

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
            A
          </div>
          <span className="font-display text-sm font-bold text-ink">GlobeTrotter</span>
        </div>

        <nav className="flex-1 space-y-1 px-3">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                clsx(
                  "flex items-center gap-2.5 rounded-control px-3 py-2 text-sm font-medium transition-colors",
                  isActive ? "bg-primary-soft text-primary" : "text-ink-muted hover:bg-bg hover:text-ink"
                )
              }
            >
              <span className="text-base leading-none">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}

          {canSeeSettings && (
            <>
              <p className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
                System Settings
              </p>
              {hasPermission("admin:analytics") && (
                <NavLink
                  to="/admin"
                  className={({ isActive }) =>
                    clsx(
                      "flex items-center gap-2.5 rounded-control px-3 py-2 text-sm font-medium transition-colors",
                      isActive ? "bg-primary-soft text-primary" : "text-ink-muted hover:bg-bg hover:text-ink"
                    )
                  }
                >
                  <span className="text-base leading-none">📊</span>
                  Admin Panel
                </NavLink>
              )}
              {hasPermission("users:read", "users:manage") && (
                <NavLink
                  to="/system-settings/users"
                  className={({ isActive }) =>
                    clsx(
                      "flex items-center gap-2.5 rounded-control px-3 py-2 text-sm font-medium transition-colors",
                      isActive ? "bg-primary-soft text-primary" : "text-ink-muted hover:bg-bg hover:text-ink"
                    )
                  }
                >
                  <span className="text-base leading-none">👤</span>
                  Users
                </NavLink>
              )}
              {hasPermission("roles:read", "roles:manage") && (
                <NavLink
                  to="/system-settings/roles"
                  className={({ isActive }) =>
                    clsx(
                      "flex items-center gap-2.5 rounded-control px-3 py-2 text-sm font-medium transition-colors",
                      isActive ? "bg-primary-soft text-primary" : "text-ink-muted hover:bg-bg hover:text-ink"
                    )
                  }
                >
                  <span className="text-base leading-none">🛡️</span>
                  Roles &amp; Permissions
                </NavLink>
              )}
            </>
          )}
        </nav>

        <div className="border-t border-border p-3">
          <Link
            to="/profile"
            className="flex items-center gap-2.5 rounded-control px-2 py-2 transition-colors hover:bg-bg"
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
            className="mt-1 w-full rounded-control px-3 py-2 text-left text-sm font-medium text-ink-muted transition-colors hover:bg-bg hover:text-danger"
          >
            Sign out
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto p-8">{children}</main>
    </div>
  );
}