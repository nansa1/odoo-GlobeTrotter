import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { listTrips } from "../../api/trips";
import type { TripSummary, TripStatus } from "../../types";
import Alert from "../../components/Alert";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MAX_ROWS = 4; // bars beyond this many concurrent trips in a week are hidden (rare for a hackathon demo)
const MS_PER_DAY = 86400000;

const statusBarStyles: Record<TripStatus, string> = {
  ongoing: "bg-primary text-primary-contrast",
  upcoming: "bg-success text-white",
  completed: "bg-ink-faint text-white",
};

const statusDotStyles: Record<TripStatus, string> = {
  ongoing: "bg-primary",
  upcoming: "bg-success",
  completed: "bg-ink-faint",
};

function toLocalDate(iso: string): Date {
  return new Date(iso + "T00:00:00");
}

function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function addMonths(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth() + n, 1);
}

function addDays(d: Date, n: number): Date {
  const copy = new Date(d);
  copy.setDate(copy.getDate() + n);
  return copy;
}

function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function diffInDays(a: Date, b: Date): number {
  return Math.round((a.getTime() - b.getTime()) / MS_PER_DAY);
}

interface WeekRow {
  days: Date[];
}

/** Builds the 6-row grid (or fewer if the month fits in less) covering the
 * given month, padded with the trailing days of the previous/next month so
 * every row is a full Sun-Sat week -- standard calendar-grid layout. */
function buildWeeks(monthCursor: Date): WeekRow[] {
  const firstOfMonth = startOfMonth(monthCursor);
  const gridStart = addDays(firstOfMonth, -firstOfMonth.getDay());
  const lastOfMonth = new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 0);
  const trailing = 6 - lastOfMonth.getDay();
  const gridEnd = addDays(lastOfMonth, trailing);

  const totalDays = diffInDays(gridEnd, gridStart) + 1;
  const weeks: WeekRow[] = [];
  for (let i = 0; i < totalDays; i += 7) {
    weeks.push({ days: Array.from({ length: 7 }, (_, j) => addDays(gridStart, i + j)) });
  }
  return weeks;
}

interface RowAssignedTrip extends TripSummary {
  row: number;
  start: Date;
  end: Date;
}

/** Classic calendar event-packing: sort trips, then give each the lowest
 * row index that doesn't collide with anything already placed there. Trips
 * keep the same row across every week they appear in, which is what makes
 * a bar read as one continuous strip when it crosses a week boundary. */
function assignRows(trips: TripSummary[], sortBy: "start_date" | "name"): RowAssignedTrip[] {
  const sorted = [...trips].sort((a, b) =>
    sortBy === "name" ? a.name.localeCompare(b.name) : a.start_date.localeCompare(b.start_date)
  );

  const rowEnds: Date[] = []; // last-occupied end date, per row
  const result: RowAssignedTrip[] = [];

  for (const trip of sorted) {
    const start = toLocalDate(trip.start_date);
    const end = toLocalDate(trip.end_date);
    let row = rowEnds.findIndex((endDate) => start > endDate);
    if (row === -1) {
      row = rowEnds.length;
      rowEnds.push(end);
    } else {
      rowEnds[row] = end;
    }
    result.push({ ...trip, row, start, end });
  }
  return result;
}

export default function CalendarView() {
  const [trips, setTrips] = useState<TripSummary[] | null>(null);
  const [error, setError] = useState("");
  const [monthCursor, setMonthCursor] = useState(() => startOfMonth(new Date()));

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<TripStatus | "all">("all");
  const [sortBy, setSortBy] = useState<"start_date" | "name">("start_date");
  const [groupBy, setGroupBy] = useState<"none" | "status">("none");

  useEffect(() => {
    listTrips()
      .then(setTrips)
      .catch(() => setError("Couldn't load your trips"));
  }, []);

  const filteredTrips = useMemo(() => {
    if (!trips) return [];
    const q = search.trim().toLowerCase();
    return trips.filter((t) => {
      const matchesSearch = !q || t.name.toLowerCase().includes(q) || (t.description ?? "").toLowerCase().includes(q);
      const matchesStatus = statusFilter === "all" || t.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [trips, search, statusFilter]);

  const weeks = useMemo(() => buildWeeks(monthCursor), [monthCursor]);
  const gridStart = weeks[0]?.days[0];
  const gridEnd = weeks[weeks.length - 1]?.days[6];

  const visibleTrips = useMemo(() => {
    if (!gridStart || !gridEnd) return [];
    return filteredTrips.filter((t) => {
      const start = toLocalDate(t.start_date);
      const end = toLocalDate(t.end_date);
      return start <= gridEnd && end >= gridStart;
    });
  }, [filteredTrips, gridStart, gridEnd]);

  const rowAssigned = useMemo(() => assignRows(visibleTrips, sortBy), [visibleTrips, sortBy]);

  const today = new Date();
  const monthLabel = monthCursor.toLocaleDateString(undefined, { month: "long", year: "numeric" });

  const groupedLegend = useMemo(() => {
    if (groupBy === "none") return [{ label: null as string | null, trips: filteredTrips }];
    const order: TripStatus[] = ["ongoing", "upcoming", "completed"];
    return order
      .map((status) => ({
        label: status.charAt(0).toUpperCase() + status.slice(1),
        trips: filteredTrips.filter((t) => t.status === status),
      }))
      .filter((g) => g.trips.length > 0);
  }, [filteredTrips, groupBy]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold text-ink">Calendar</h1>
        <Link
          to="/trips/new"
          className="rounded-control bg-primary px-4 py-2.5 text-sm font-semibold text-primary-contrast transition-colors hover:bg-primary-hover"
        >
          + Plan a Trip
        </Link>
      </div>

      {error && <Alert>{error}</Alert>}

      {/* Search + Group by / Filter / Sort by -- mirrors the Screen 11 wireframe header */}
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search trips..."
          className="min-w-[200px] flex-1 rounded-control border border-border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-faint focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
        <select
          value={groupBy}
          onChange={(e) => setGroupBy(e.target.value as typeof groupBy)}
          className="rounded-control border border-border bg-surface px-3 py-2.5 text-sm font-medium text-ink focus:border-primary focus:outline-none"
        >
          <option value="none">Group by: None</option>
          <option value="status">Group by: Status</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="rounded-control border border-border bg-surface px-3 py-2.5 text-sm font-medium text-ink focus:border-primary focus:outline-none"
        >
          <option value="all">Filter: All</option>
          <option value="ongoing">Filter: Ongoing</option>
          <option value="upcoming">Filter: Upcoming</option>
          <option value="completed">Filter: Completed</option>
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
          className="rounded-control border border-border bg-surface px-3 py-2.5 text-sm font-medium text-ink focus:border-primary focus:outline-none"
        >
          <option value="start_date">Sort by: Start date</option>
          <option value="name">Sort by: Name</option>
        </select>
      </div>

      {/* Month navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => setMonthCursor((m) => addMonths(m, -1))}
          className="rounded-control border border-border bg-surface px-3 py-2 text-sm text-ink-muted transition-colors hover:bg-bg hover:text-ink"
          aria-label="Previous month"
        >
          ←
        </button>
        <div className="flex items-center gap-3">
          <h2 className="font-display text-lg font-bold text-ink">{monthLabel}</h2>
          <button
            onClick={() => setMonthCursor(startOfMonth(new Date()))}
            className="rounded-control border border-border bg-surface px-2.5 py-1 text-xs font-medium text-ink-muted transition-colors hover:bg-bg hover:text-ink"
          >
            Today
          </button>
        </div>
        <button
          onClick={() => setMonthCursor((m) => addMonths(m, 1))}
          className="rounded-control border border-border bg-surface px-3 py-2 text-sm text-ink-muted transition-colors hover:bg-bg hover:text-ink"
          aria-label="Next month"
        >
          →
        </button>
      </div>

      {/* Month grid */}
      {trips === null ? (
        <p className="text-sm text-ink-faint">Loading...</p>
      ) : (
        <div className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
          <div className="grid grid-cols-7 border-b border-border bg-bg">
            {WEEKDAYS.map((d) => (
              <div key={d} className="px-2 py-2 text-center text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
                {d}
              </div>
            ))}
          </div>

          {weeks.map((week, wi) => {
            const weekStart = week.days[0];
            const weekEnd = week.days[6];

            const barsThisWeek = rowAssigned
              .filter((t) => t.start <= weekEnd && t.end >= weekStart && t.row < MAX_ROWS)
              .map((t) => ({
                ...t,
                startCol: Math.max(0, diffInDays(t.start, weekStart)),
                endCol: Math.min(6, diffInDays(t.end, weekStart)),
              }));

            const overflowCount = rowAssigned.filter(
              (t) => t.start <= weekEnd && t.end >= weekStart && t.row >= MAX_ROWS
            ).length;

            return (
              <div
                key={wi}
                className="relative grid grid-cols-7 border-b border-border last:border-b-0"
                style={{ gridTemplateRows: `28px repeat(${MAX_ROWS}, 22px)` }}
              >
                {week.days.map((day, di) => {
                  const inMonth = day.getMonth() === monthCursor.getMonth();
                  const isToday = sameDay(day, today);
                  return (
                    <div
                      key={di}
                      style={{ gridColumn: di + 1, gridRow: "1 / -1" }}
                      className={`border-r border-border p-1 last:border-r-0 ${inMonth ? "bg-surface" : "bg-bg"}`}
                    >
                      <span
                        className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-medium ${
                          isToday
                            ? "bg-primary text-primary-contrast"
                            : inMonth
                            ? "text-ink"
                            : "text-ink-faint"
                        }`}
                      >
                        {day.getDate()}
                      </span>
                    </div>
                  );
                })}

                {barsThisWeek.map((bar) => (
                  <Link
                    key={bar.id}
                    to={`/trips/${bar.id}`}
                    style={{ gridColumn: `${bar.startCol + 1} / ${bar.endCol + 2}`, gridRow: bar.row + 2 }}
                    className={`mx-0.5 flex items-center truncate rounded px-1.5 text-[11px] font-medium leading-[18px] transition-opacity hover:opacity-90 ${statusBarStyles[bar.status]}`}
                    title={`${bar.name} · ${bar.start_date} → ${bar.end_date}`}
                  >
                    {bar.name}
                  </Link>
                ))}

                {overflowCount > 0 && (
                  <div
                    style={{ gridColumn: "1 / 8", gridRow: MAX_ROWS + 1 }}
                    className="px-1.5 text-[10px] font-medium text-ink-faint"
                  >
                    +{overflowCount} more
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Legend / trip list for the filtered set, respecting Group by */}
      {filteredTrips.length > 0 && (
        <div className="space-y-4">
          {groupedLegend.map((group) => (
            <div key={group.label ?? "all"}>
              {group.label && (
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-faint">{group.label}</p>
              )}
              <div className="flex flex-wrap gap-2">
                {group.trips.map((t) => (
                  <Link
                    key={t.id}
                    to={`/trips/${t.id}`}
                    className="flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-bg"
                  >
                    <span className={`h-2 w-2 rounded-full ${statusDotStyles[t.status]}`} />
                    {t.name}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}