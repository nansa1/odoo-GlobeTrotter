import { useAuth } from "../context/AuthContext";

export default function Dashboard() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">
          Welcome back, {user?.username}
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          This is a placeholder dashboard -- swap it for your app's real home page.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-card border border-border bg-surface p-5 shadow-card">
          <p className="text-xs font-medium uppercase tracking-wide text-ink-faint">Your roles</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {user?.roles.map((r) => (
              <span key={r.id} className="rounded-full bg-primary-soft px-2.5 py-1 text-xs font-medium text-primary">
                {r.name}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-card border border-border bg-surface p-5 shadow-card sm:col-span-2 lg:col-span-2">
          <p className="text-xs font-medium uppercase tracking-wide text-ink-faint">Your permissions</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {user?.permissions.map((p) => (
              <code key={p} className="rounded bg-bg px-2 py-1 text-xs text-ink-muted">
                {p}
              </code>
            ))}
            {user?.permissions.length === 0 && (
              <p className="text-sm text-ink-faint">No permissions assigned yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
