import { useEffect, useState, type FormEvent } from "react";
import { useParams, Link } from "react-router-dom";
import { getTrip, addStop, addActivity, deleteStop, deleteActivity, getBudgetSummary } from "../../api/trips";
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

export default function ItineraryBuilder() {
  const { tripId } = useParams<{ tripId: string }>();
  const id = Number(tripId);

  const [trip, setTrip] = useState<Trip | null>(null);
  const [budget, setBudget] = useState<BudgetSummary | null>(null);
  const [error, setError] = useState("");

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
          <Link
            to={`/trips/${trip.id}/view`}
            className="shrink-0 rounded-control border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-bg"
          >
            View Itinerary →
          </Link>
        </div>
      </div>

      <AddStopForm tripId={id} onAdded={load} />

      {budget && <BudgetChart budget={budget} />}

      <div className="space-y-4">
        {trip.stops.length === 0 && (
          <div className="rounded-card border border-dashed border-border p-8 text-center text-sm text-ink-faint">
            No stops yet — add your first city above.
          </div>
        )}
        {trip.stops.map((stop) => (
          <div key={stop.id} className="rounded-card border border-border bg-surface p-5 shadow-card">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-ink">
                  {stop.city}{stop.country ? `, ${stop.country}` : ""}
                </h3>
                <p className="text-xs text-ink-faint">{stop.start_date} → {stop.end_date}</p>
              </div>
              <button
                onClick={() => deleteStop(stop.id).then(load)}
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
                      onClick={() => deleteActivity(a.id).then(load)}
                      className="text-ink-faint hover:text-danger"
                      aria-label="Remove activity"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <AddActivityForm stopId={stop.id} stopCity={stop.city} startDate={stop.start_date} endDate={stop.end_date} onAdded={load} />
          </div>
        ))}
      </div>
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

  const onCatalogPick = async (activity: CatalogActivityType) => {
    setPickerOpen(false);
    await submitActivity({
      name: activity.name,
      category: activity.category,
      cost: Number(activity.typical_cost),
      day_number: dayOptions[0].dayNumber,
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
        <ActivityCityResolver stopCity={stopCity} onClose={() => setPickerOpen(false)} onSelect={onCatalogPick} />
      )}
    </div>
  );
}
function ActivityCityResolver({
  stopCity,
  onClose,
  onSelect,
}: {
  stopCity: string;
  onClose: () => void;
  onSelect: (activity: CatalogActivityType) => void;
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
  return <ActivityPickerModal cityId={cityId} cityName={stopCity} onClose={onClose} onSelect={onSelect} />;
}
