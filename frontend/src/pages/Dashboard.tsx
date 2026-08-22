import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { listTrips } from "../api/trips";
import type { TripSummary } from "../types";
import Alert from "../components/Alert";

const statusStyles: Record<string, string> = {
  ongoing: "bg-primary-soft text-primary",
  upcoming: "bg-success-soft text-success",
  completed: "bg-bg text-ink-faint",
};

function TripCard({ trip }: { trip: TripSummary }) {
  return (
    <Link
      to={`/trips/${trip.id}`}
      className="block overflow-hidden rounded-card border border-border bg-surface shadow-card transition-shadow hover:shadow-raised"
    >
      <div className="flex h-28 items-center justify-center bg-primary-soft">
        {trip.cover_photo ? (
          <img src={trip.cover_photo} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="text-3xl">🧳</span>
        )}
      </div>
      <div className="p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate font-display text-sm font-bold text-ink">{trip.name}</p>
          <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${statusStyles[trip.status]}`}>
            {trip.status}
          </span>
        </div>
        <p className="mt-1 text-xs text-ink-faint">
          {trip.start_date} → {trip.end_date} · {trip.stop_count} {trip.stop_count === 1 ? "stop" : "stops"}
        </p>
      </div>
    </Link>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [trips, setTrips] = useState<TripSummary[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    listTrips()
      .then(setTrips)
      .catch(() => setError("Couldn't load your trips"));
  }, []);

  const upcomingOrOngoing = trips?.filter((t) => t.status !== "completed") ?? [];
  const previous = trips?.filter((t) => t.status === "completed") ?? [];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between rounded-card border border-border bg-surface p-8 shadow-card">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Welcome back, {user?.first_name || user?.username}</h1>
          <p className="mt-1 text-sm text-ink-muted">Where to next?</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Link
            to="/trips/ai-plan"
            className="inline-flex items-center justify-center gap-2 rounded-control border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-bg"
          >
            ✨ Plan it for me
          </Link>
          <Link
            to="/trips/new"
            className="inline-flex items-center justify-center gap-2 rounded-control bg-primary px-4 py-2.5 text-sm font-semibold text-primary-contrast transition-colors hover:bg-primary-hover"
          >
            + Plan a Trip
          </Link>
        </div>
      </div>

      {error && <Alert>{error}</Alert>}

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-faint">Upcoming &amp; Ongoing</h2>
        {trips === null ? (
          <p className="text-sm text-ink-faint">Loading...</p>
        ) : upcomingOrOngoing.length === 0 ? (
          <div className="rounded-card border border-dashed border-border p-8 text-center text-sm text-ink-faint">
            No trips planned yet. Start with "Plan a Trip" above.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {upcomingOrOngoing.map((t) => (
              <TripCard key={t.id} trip={t} />
            ))}
          </div>
        )}
      </section>

      {previous.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-faint">Previous Trips</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {previous.map((t) => (
              <TripCard key={t.id} trip={t} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}