import type { Trip, PublicTrip, Stop, Activity } from "../types";

export interface DayEntry {
  date: Date;
  dateLabel: string;
  stop: Stop | null;
  localDayNumber: number | null;
  activities: Activity[];
}

export function toLocalDate(iso: string): Date {
  return new Date(iso + "T00:00:00");
}

export function daysBetweenInclusive(start: Date, end: Date): number {
  return Math.max(Math.round((end.getTime() - start.getTime()) / 86400000) + 1, 1);
}

/** Walks every calendar day of the trip, finds which stop covers it (if any),
 *  and attaches that stop's activities scheduled for the matching local day
 *  number (day_number is relative to each stop's own start_date). Works for
 *  both a full Trip (owner view) and a PublicTrip (shared/read-only view) --
 *  they carry the same start_date/end_date/stops shape. */
export function buildDayEntries(trip: Trip | PublicTrip): DayEntry[] {
  const tripStart = toLocalDate(trip.start_date);
  const tripEnd = toLocalDate(trip.end_date);
  const totalDays = daysBetweenInclusive(tripStart, tripEnd);

  return Array.from({ length: totalDays }, (_, i) => {
    const date = new Date(tripStart);
    date.setDate(date.getDate() + i);

    const stop = trip.stops.find((s) => {
      const stopStart = toLocalDate(s.start_date);
      const stopEnd = toLocalDate(s.end_date);
      return date >= stopStart && date <= stopEnd;
    }) ?? null;

    let localDayNumber: number | null = null;
    let activities: Activity[] = [];
    if (stop) {
      const stopStart = toLocalDate(stop.start_date);
      localDayNumber = Math.round((date.getTime() - stopStart.getTime()) / 86400000) + 1;
      activities = stop.activities.filter((a) => a.day_number === localDayNumber);
    }

    return {
      date,
      dateLabel: date.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }),
      stop,
      localDayNumber,
      activities,
    };
  });
}

export const categoryColors: Record<string, string> = {
  Sightseeing: "bg-primary-soft text-primary",
  Food: "bg-success-soft text-success",
  Adventure: "bg-danger-soft text-danger",
  Transport: "bg-bg text-ink-muted",
  Stay: "bg-bg text-ink-muted",
  Shopping: "bg-primary-soft text-primary",
  Entertainment: "bg-primary-soft text-primary",
};