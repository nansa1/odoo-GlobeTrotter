import { useEffect, useState, type DragEvent, type FormEvent } from "react";
import { useParams, Link } from "react-router-dom";
import { getTrip, addStop, addActivity, deleteStop, deleteActivity, getBudgetSummary, reorderStops } from "../../api/trips";
import type { Trip, BudgetSummary } from "../../types";
import Input from "../../components/Input";
import Button from "../../components/Button";
import Alert from "../../components/Alert";
import BudgetChart from "../../components/BudgetChart";
import { extractErrorMessage } from "../../api/client";
import CityPickerModal from "../../components/CityPickerModal";
import ActivityPickerModal from "../../components/ActivityPickerModal";
import type { CatalogCity, CatalogActivity as CatalogActivityType } from "../../types";
import { searchCities } from "../../api/catalog";
import Modal from "../../components/Modal";
import ShareModal from "../../components/ShareModal";

export default function ItineraryBuilder() {
  const { tripId } = useParams<{ tripId: string }>();
  const id = Number(tripId);

  const [trip, setTrip] = useState<Trip | null>(null);
  const [budget, setBudget] = useState<BudgetSummary | null>(null);
  const [error, setError] = useState("");
  const [shareOpen, setShareOpen] = useState(false);

  const load = () => {
    getTrip(id).then(setTrip).catch(() => setError("Couldn't load this trip"));
    getBudgetSummary(id).then(setBudget).catch(() => {});
  };

  useEffect(load, [id]);

  if (error) return <Alert>{error}</Alert>;
  if (!trip) return <p className="text-sm text-ink-faint">Loading...</p>;

  return (
    <div className="space-y-6">
      <div>
        <Link to="/trips" className="text-xs font-medium text-ink-faint hover:text-ink">← Back to trips</Link>
        <div className="mt-1 flex items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-ink">{trip.name}</h1>
            <p className="text-sm text-ink-muted">
              {trip.start_date} → {trip.end_date}
              {budget && ` · ₹${Number(budget.total_cost).toFixed(2)} total · ₹${Number(budget.avg_cost_per_day).toFixed(2)}/day`}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={() => setShareOpen(true)}
              className="rounded-control border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-bg"
            >
              {trip.is_public ? "🔗 Shared" : "Share"}
            </button>
            <Link
              to={`/trips/${trip.id}/view`}
              className="rounded-control border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-bg"
            >
              View Itinerary →
            </Link>
          </div>
        </div>
      </div>

      {shareOpen && <ShareModal trip={trip} onClose={() => setShareOpen(false)} onChanged={load} />}

      <AddStopForm tripId={id} onAdded={load} />

      {budget && <BudgetChart budget={budget} />}

      <StopsList trip={trip} setTrip={setTrip} onChanged={load} />
    </div>
  );
}

/**
 * Renders the trip's stops in order and supports reordering them by drag
 * and drop (desktop) or the up/down buttons (keyboard/touch fallback).
 * Reordering is optimistic: the local list re-sorts immediately, then
 * PATCH /trips/{id}/stops/reorder persists it; on failure we reload from
 * the server so the UI never drifts from what's actually saved.
 */
function StopsList({
  trip,
  setTrip,
  onChanged,
}: {
  trip: Trip;
  setTrip: (t: Trip) => void;
  onChanged: () => void;
}) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [savingOrder, setSavingOrder] = useState(false);

  const persistOrder = async (stops: Trip["stops"]) => {
    setTrip({ ...trip, stops });
    setSavingOrder(true);
    try {
      await reorderStops(trip.id, stops.map((s) => s.id));
    } catch {
      onChanged(); // out of sync with the server -- reload the source of truth
    } finally {
      setSavingOrder(false);
    }
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= trip.stops.length || from === to) return;
    const next = [...trip.stops];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    persistOrder(next);
  };

  const onDragStart = (index: number) => (e: DragEvent) => {
    setDragIndex(index);
    e.dataTransfer.effectAllowed = "move";
  };

  const onDragOver = (index: number) => (e: DragEvent) => {
    e.preventDefault(); // required to allow a drop
    if (dragIndex === null || dragIndex === index) return;
  };

  const onDrop = (index: number) => (e: DragEvent) => {
    e.preventDefault();
    if (dragIndex === null || dragIndex === index) return;
    move(dragIndex, index);
    setDragIndex(null);
  };

  if (trip.stops.length === 0) {
    return (
      <div className="rounded-card border border-dashed border-border p-8 text-center text-sm text-ink-faint">
        No stops yet — add your first city above.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {savingOrder && <p className="text-xs text-ink-faint">Saving order...</p>}
      {trip.stops.map((stop, index) => (
        <div
          key={stop.id}
          draggable
          onDragStart={onDragStart(index)}
          onDragOver={onDragOver(index)}
          onDrop={onDrop(index)}
          className={`rounded-card border border-border bg-surface p-5 shadow-card transition-opacity ${
            dragIndex === index ? "opacity-50" : ""
          }`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span
                className="cursor-grab select-none text-ink-faint active:cursor-grabbing"
                title="Drag to reorder"
                aria-hidden
              >
                ⠿
              </span>
              <div className="flex flex-col">
                <button
                  onClick={() => move(index, index - 1)}
                  disabled={index === 0}
                  className="leading-none text-ink-faint hover:text-ink disabled:opacity-30"
                  aria-label="Move stop earlier"
                >
                  ▲
                </button>
                <button
                  onClick={() => move(index, index + 1)}
                  disabled={index === trip.stops.length - 1}
                  className="leading-none text-ink-faint hover:text-ink disabled:opacity-30"
                  aria-label="Move stop later"
                >
                  ▼
                </button>
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-ink">
                  {index + 1}. {stop.city}{stop.country ? `, ${stop.country}` : ""}
                </h3>
                <p className="text-xs text-ink-faint">{stop.start_date} → {stop.end_date}</p>
              </div>
            </div>
            <button
              onClick={() => deleteStop(stop.id).then(onChanged)}
              className="text-xs font-medium text-ink-faint hover:text-danger"
            >
              Remove stop
            </button>
          </div>

          <div className="mt-3 space-y-2">
            {stop.activities.map((a) => (
              <div key={a.id} className="flex items-center justify-between rounded-control bg-bg px-3 py-2 text-sm">
                <div>
                  <span className="font-medium text-ink">Day {a.day_number}: {a.name}</span>
                  {a.category && <span className="ml-2 text-xs text-ink-faint">{a.category}</span>}
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-ink-muted">₹{Number(a.cost).toFixed(2)}</span>
                  <button
                    onClick={() => deleteActivity(a.id).then(onChanged)}
                    className="text-ink-faint hover:text-danger"
                    aria-label="Remove activity"
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}
          </div>

          <AddActivityForm stopId={stop.id} stopCity={stop.city} startDate={stop.start_date} endDate={stop.end_date} onAdded={onChanged} />
        </div>
      ))}
    </div>
  );
}

function AddStopForm({ tripId, onAdded }: { tripId: number; onAdded: () => void }) {
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await addStop(tripId, { city: city.trim(), country: country.trim() || undefined, start_date: startDate, end_date: endDate });
      setCity(""); setCountry(""); setStartDate(""); setEndDate("");
      onAdded();
    } catch (err) {
      setError(extractErrorMessage(err, "Couldn't add stop"));
    } finally {
      setLoading(false);
    }
  };

  const onCitySelected = (picked: CatalogCity) => {
    setCity(picked.name);
    setCountry(picked.country);
    setPickerOpen(false);
  };

  return (
    <form onSubmit={onSubmit} className="rounded-card border border-border bg-surface p-5 shadow-card">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-semibold text-ink">Add a Stop</p>
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="text-xs font-medium text-primary hover:underline"
        >
          🔍 Browse Cities
        </button>
      </div>
      {error && <div className="mb-3"><Alert>{error}</Alert></div>}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Input placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} required />
        <Input placeholder="Country" value={country} onChange={(e) => setCountry(e.target.value)} />
        <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
        <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} required />
      </div>
      <Button type="submit" loading={loading} className="mt-3" variant="secondary">+ Add Stop</Button>

      {pickerOpen && <CityPickerModal onClose={() => setPickerOpen(false)} onSelect={onCitySelected} />}
    </form>
  );
}

const ACTIVITY_CATEGORIES = [
  "Sightseeing",
  "Food",
  "Adventure",
  "Transport",
  "Stay",
  "Shopping",
  "Entertainment",
  "Other",
];

/** Builds { dayNumber, label } for every day in a stop's date range, e.g.
 *  Day 1 = the stop's start_date, Day 2 = start_date + 1, ... up to end_date. */
function buildDayOptions(startDate: string, endDate: string) {
  const start = new Date(startDate + "T00:00:00");
  const end = new Date(endDate + "T00:00:00");
  const dayCount = Math.max(Math.round((end.getTime() - start.getTime()) / 86400000) + 1, 1);

  return Array.from({ length: dayCount }, (_, i) => {
    const date = new Date(start);
    date.setDate(date.getDate() + i);
    const label = date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
    return { dayNumber: i + 1, label: `Day ${i + 1} (${label})` };
  });
}

function AddActivityForm({
  stopId,
  stopCity,
  startDate,
  endDate,
  onAdded,
}: {
  stopId: number;
  stopCity: string;
  startDate: string;
  endDate: string;
  onAdded: () => void;
}) {
  const dayOptions = buildDayOptions(startDate, endDate);

  const [name, setName] = useState("");
  const [category, setCategory] = useState(ACTIVITY_CATEGORIES[0]);
  const [customCategory, setCustomCategory] = useState("");
  const [cost, setCost] = useState("");
  const [dayNumber, setDayNumber] = useState(dayOptions[0].dayNumber);
  const [loading, setLoading] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerCityId, setPickerCityId] = useState<number | null>(null);

  const isCustom = category === "Custom";
  const resolvedCategory = isCustom ? customCategory.trim() : category;

  const submitActivity = async (data: { name: string; category?: string; cost: number; day_number: number }) => {
    setLoading(true);
    try {
      await addActivity(stopId, data);
      onAdded();
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await submitActivity({
      name: name.trim(),
      category: resolvedCategory || undefined,
      cost: cost ? Number(cost) : 0,
      day_number: dayNumber,
    });
    setName(""); setCategory(ACTIVITY_CATEGORIES[0]); setCustomCategory(""); setCost("");
    setDayNumber(dayOptions[0].dayNumber);
  };

  const onCatalogPick = async (activity: CatalogActivityType, pickedDayNumber: number) => {
    setPickerOpen(false);
    await submitActivity({
      name: activity.name,
      category: activity.category,
      cost: Number(activity.typical_cost),
      day_number: pickedDayNumber,
    });
  };

  const selectClass =
    "h-[42px] rounded-control border border-border bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20";

  return (
    <div className="mt-3 border-t border-border pt-3">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-xs font-medium text-ink-faint">Add an activity</p>
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="text-xs font-medium text-primary hover:underline"
        >
          🔍 Browse Activities in {stopCity}
        </button>
      </div>
      <form onSubmit={onSubmit} className="flex flex-wrap items-end gap-2">
        <Input placeholder="Activity" value={name} onChange={(e) => setName(e.target.value)} required className="flex-1 min-w-[140px]" />

        <select value={category} onChange={(e) => setCategory(e.target.value)} className={`${selectClass} w-36`}>
          {ACTIVITY_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
          <option value="Custom">Custom...</option>
        </select>

        {isCustom && (
          <Input
            placeholder="Custom category"
            value={customCategory}
            onChange={(e) => setCustomCategory(e.target.value)}
            className="w-36"
          />
        )}

        <select
          value={dayNumber}
          onChange={(e) => setDayNumber(Number(e.target.value))}
          className={`${selectClass} w-36`}
        >
          {dayOptions.map((d) => (
            <option key={d.dayNumber} value={d.dayNumber}>{d.label}</option>
          ))}
        </select>

        <Input placeholder="Cost" type="number" min={0} step="0.01" value={cost} onChange={(e) => setCost(e.target.value)} className="w-24" />
        <Button type="submit" loading={loading} variant="secondary">Add</Button>
      </form>

      {pickerOpen && (
        <ActivityCityResolver
          stopCity={stopCity}
          dayOptions={dayOptions}
          initialDayNumber={dayNumber}
          onClose={() => setPickerOpen(false)}
          onSelect={onCatalogPick}
        />
      )}
    </div>
  );
}
function ActivityCityResolver({
  stopCity,
  dayOptions,
  initialDayNumber,
  onClose,
  onSelect,
}: {
  stopCity: string;
  dayOptions: { dayNumber: number; label: string }[];
  initialDayNumber: number;
  onClose: () => void;
  onSelect: (activity: CatalogActivityType, dayNumber: number) => void;
}) {
  const [cityId, setCityId] = useState<number | null | "not-found">(null);

  useEffect(() => {
    searchCities({ search: stopCity }).then((results) => {
      const exact = results.find((c) => c.name.toLowerCase() === stopCity.toLowerCase());
      setCityId(exact ? exact.id : results[0]?.id ?? "not-found");
    });
  }, [stopCity]);

  if (cityId === null) return null; // resolving, no modal yet
  if (cityId === "not-found") {
    return (
      <Modal title={`Popular in ${stopCity}`} onClose={onClose}>
        <p className="py-6 text-center text-sm text-ink-faint">
          No catalog activities for "{stopCity}" yet — try the free-text form above instead.
        </p>
      </Modal>
    );
  }
  return (
    <ActivityPickerModal
      cityId={cityId}
      cityName={stopCity}
      dayOptions={dayOptions}
      initialDayNumber={initialDayNumber}
      onClose={onClose}
      onSelect={onSelect}
    />
  );
}