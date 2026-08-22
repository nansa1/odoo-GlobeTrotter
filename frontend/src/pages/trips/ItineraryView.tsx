import { useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getTrip } from "../../api/trips";
import type { Trip, Activity } from "../../types";
import Alert from "../../components/Alert";
import { type DayEntry, buildDayEntries, categoryColors } from "../../lib/itineraryDays";
import ShareModal from "../../components/ShareModal";

function ActivityRow({ activity }: { activity: Activity }) {
  const badgeClass = (activity.category && categoryColors[activity.category]) || "bg-bg text-ink-muted";
  return (
    <div className="flex items-center justify-between rounded-control bg-bg px-3 py-2.5 text-sm">
      <div className="flex items-center gap-2 min-w-0">
        <span className="truncate font-medium text-ink">{activity.name}</span>
        {activity.category && (
          <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${badgeClass}`}>
            {activity.category}
          </span>
        )}
      </div>
      <span className="shrink-0 text-ink-muted">₹{Number(activity.cost).toFixed(2)}</span>
    </div>
  );
}

function DaySection({ entry, index }: { entry: DayEntry; index: number }) {
  const dayCost = entry.activities.reduce((sum, a) => sum + Number(a.cost), 0);
  const isGap = !entry.stop;
  const isEmpty = !isGap && entry.activities.length === 0;

  const cardClass = isGap
    ? "border-dashed border-warning/40 bg-warning-soft"
    : isEmpty
    ? "border-dashed border-border bg-bg"
    : "border-border bg-surface";

  return (
    <div id={`day-${index}`} className={`rounded-card border p-5 shadow-card scroll-mt-4 ${cardClass}`}>
      <div className="mb-3 flex items-center justify-between">
        <div>
          <p className={`font-display text-sm font-bold ${isEmpty ? "text-ink-muted" : "text-ink"}`}>
            Day {index + 1} <span className="font-normal text-ink-faint">· {entry.dateLabel}</span>
          </p>
          {entry.stop ? (
            <p className={`text-xs ${isEmpty ? "text-ink-faint" : "text-ink-faint"}`}>
              {entry.stop.city}{entry.stop.country ? `, ${entry.stop.country}` : ""}
            </p>
          ) : (
            <p className="flex items-center gap-1 text-xs font-medium text-warning">
              ⚠ No stop scheduled — unplanned day
            </p>
          )}
        </div>
        {entry.activities.length > 0 && (
          <span className="text-xs font-medium text-ink-muted">₹{dayCost.toFixed(2)}</span>
        )}
      </div>

      {entry.activities.length === 0 ? (
        <p className={`text-sm ${isEmpty ? "italic text-ink-faint" : "text-ink-faint"}`}>
          {isGap
            ? "Add a stop covering this date, or leave it as a rest/travel day."
            : "Nothing planned yet for this day."}
        </p>
      ) : (
        <div className="space-y-2">
          {entry.activities.map((a) => (
            <ActivityRow key={a.id} activity={a} />
          ))}
        </div>
      )}
    </div>
  );
}

function CalendarGrid({ entries }: { entries: DayEntry[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
      {entries.map((entry, i) => {
        const isGap = !entry.stop;
        const isEmpty = !isGap && entry.activities.length === 0;
        
        const cardClass = isGap
          ? "border-dashed border-warning/40 bg-warning-soft"
          : isEmpty
          ? "border-dashed border-border bg-bg"
          : "border-border bg-surface";

        return (
            <a
            key={i}
            href={`#day-${i}`}
            className={`rounded-control border p-3 text-left transition-shadow hover:shadow-raised ${cardClass}`}
          >
            <p className={`text-xs font-semibold ${isEmpty ? "text-ink-muted" : "text-ink"}`}>Day {i + 1}</p>
            <p className="text-[11px] text-ink-faint">{entry.dateLabel}</p>

            {isGap ? (
              <p className="mt-1.5 text-xs font-medium text-warning">⚠ Unplanned</p>
            ) : (
              <p className={`mt-1.5 truncate text-xs font-medium ${isEmpty ? "text-ink-faint" : "text-primary"}`}>
                {entry.stop!.city}
              </p>
            )}

            <p className={`text-[11px] ${isEmpty ? "text-ink-faint italic" : "text-ink-faint"}`}>
              {isEmpty ? "Nothing planned" : `${entry.activities.length} ${entry.activities.length === 1 ? "activity" : "activities"}`}
            </p>
          </a>
        );
      })}
    </div>
  );
}

export default function ItineraryView() {
  const { tripId } = useParams<{ tripId: string }>();
  const id = Number(tripId);

  const [trip, setTrip] = useState<Trip | null>(null);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"list" | "calendar">("list");
  const [shareOpen, setShareOpen] = useState(false);

  const load = () => {
    getTrip(id).then(setTrip).catch(() => setError("Couldn't load this trip"));
  };

  useEffect(load, [id]);

  const dayEntries = useMemo(() => (trip ? buildDayEntries(trip) : []), [trip]);

  if (error) return <Alert>{error}</Alert>;
  if (!trip) return <p className="text-sm text-ink-faint">Loading...</p>;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <Link to={`/trips/${trip.id}`} className="text-xs font-medium text-ink-faint hover:text-ink">
            ← Back to editing
          </Link>
          <h1 className="mt-1 font-display text-2xl font-bold text-ink">{trip.name}</h1>
          <p className="text-sm text-ink-muted">
            {trip.start_date} → {trip.end_date} · {dayEntries.length} {dayEntries.length === 1 ? "day" : "days"}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <div className="flex gap-1 rounded-control border border-border bg-surface p-1">
            {(["list", "calendar"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`rounded-control px-3 py-1.5 text-sm font-medium capitalize transition-colors ${
                  mode === m ? "bg-primary-soft text-primary" : "text-ink-faint hover:text-ink"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
          <button
            onClick={() => setShareOpen(true)}
            className="rounded-control border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-bg"
          >
            {trip.is_public ? "🔗 Shared" : "Share"}
          </button>
        </div>
      </div>

      {shareOpen && <ShareModal trip={trip} onClose={() => setShareOpen(false)} onChanged={load} />}

      {mode === "calendar" ? (
        <CalendarGrid entries={dayEntries} />
      ) : (
        <div className="space-y-4">
          {dayEntries.map((entry, i) => (
            <DaySection key={i} entry={entry} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}