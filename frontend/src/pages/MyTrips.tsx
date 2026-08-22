import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listTrips, deleteTrip } from "../api/trips";
import type { TripSummary, TripStatus } from "../types";
import Alert from "../components/Alert";

const statusStyles: Record<string, string> = {
  ongoing: "bg-primary-soft text-primary",
  upcoming: "bg-success-soft text-success",
  completed: "bg-bg text-ink-faint",
};

const tabs: { key: TripStatus; label: string }[] = [
  { key: "ongoing", label: "Ongoing" },
  { key: "upcoming", label: "Upcoming" },
  { key: "completed", label: "Completed" },
];

function TripRow({ trip, onDeleted }: { trip: TripSummary; onDeleted: () => void }) {
  const onDelete = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm(`Delete "${trip.name}"? This can't be undone.`)) return;
    await deleteTrip(trip.id);
    onDeleted();
  };

  return (
    <Link
      to={`/trips/${trip.id}`}
      className="flex items-center justify-between gap-4 rounded-card border border-border bg-surface p-4 shadow-card transition-shadow hover:shadow-raised"
    >
      <div className="flex items-center gap-4 min-w-0">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-control bg-primary-soft text-xl">
          {trip.cover_photo ? (
            <img src={trip.cover_photo} alt="" className="h-full w-full rounded-control object-cover" />
          ) : (
            "🧳"
          )}
        </div>
        <div className="min-w-0">
          <p className="truncate font-display text-sm font-bold text-ink">{trip.name}</p>
          <p className="truncate text-xs text-ink-faint">
            {trip.start_date} → {trip.end_date} · {trip.stop_count} {trip.stop_count === 1 ? "stop" : "stops"}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ${statusStyles[trip.status]}`}>
          {trip.status}
        </span>
        <button
          onClick={onDelete}
          className="text-xs font-medium text-ink-faint hover:text-danger"
          aria-label={`Delete ${trip.name}`}
        >
          Delete
        </button>
      </div>
    </Link>
  );
}

export default function MyTrips() {
  const [trips, setTrips] = useState<TripSummary[] | null>(null);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<TripStatus>("upcoming");

  const load = () => {
    listTrips()
      .then(setTrips)
      .catch(() => setError("Couldn't load your trips"));
  };

  useEffect(load, []);

  const grouped = tabs.map((t) => ({
    ...t,
    trips: trips?.filter((trip) => trip.status === t.key) ?? [],
  }));
  const activeTrips = grouped.find((g) => g.key === activeTab)?.trips ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-ink">My Trips</h1>
        <Link
          to="/trips/new"
          className="inline-flex items-center justify-center gap-2 rounded-control bg-primary px-4 py-2.5 text-sm font-semibold text-primary-contrast transition-colors hover:bg-primary-hover"
        >
          + Plan a Trip
        </Link>
      </div>

      {error && <Alert>{error}</Alert>}

      <div className="flex gap-1 border-b border-border">
        {grouped.map((g) => (
          <button
            key={g.key}
            onClick={() => setActiveTab(g.key)}
            className={`px-4 py-2.5 text-sm font-medium transition-colors ${
              activeTab === g.key
                ? "border-b-2 border-primary text-primary"
                : "text-ink-faint hover:text-ink"
            }`}
          >
            {g.label} <span className="ml-1 text-xs">({g.trips.length})</span>
          </button>
        ))}
      </div>

      {trips === null ? (
        <p className="text-sm text-ink-faint">Loading...</p>
      ) : activeTrips.length === 0 ? (
        <div className="rounded-card border border-dashed border-border p-8 text-center text-sm text-ink-faint">
          No {activeTab} trips.
        </div>
      ) : (
        <div className="space-y-3">
          {activeTrips.map((t) => (
            <TripRow key={t.id} trip={t} onDeleted={load} />
          ))}
        </div>
      )}
    </div>
  );
}