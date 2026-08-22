import { useEffect, useState, type FormEvent } from "react";
import { useParams, Link } from "react-router-dom";
import { getTrip, addStop, addActivity, deleteStop, deleteActivity, getBudgetSummary } from "../../api/trips";
import type { Trip, BudgetSummary } from "../../types";
import Input from "../../components/Input";
import Button from "../../components/Button";
import Alert from "../../components/Alert";
import { extractErrorMessage } from "../../api/client";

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
        <Link to="/" className="text-xs font-medium text-ink-faint hover:text-ink">← Back to trips</Link>
        <h1 className="mt-1 font-display text-2xl font-bold text-ink">{trip.name}</h1>
        <p className="text-sm text-ink-muted">
          {trip.start_date} → {trip.end_date}
          {budget && ` · ₹${budget.total_cost} total · ₹${Number(budget.avg_cost_per_day).toFixed(0)}/day`}
        </p>
      </div>

      <AddStopForm tripId={id} onAdded={load} />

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
                    <span className="text-ink-muted">₹{a.cost}</span>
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

            <AddActivityForm stopId={stop.id} onAdded={load} />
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

  return (
    <form onSubmit={onSubmit} className="rounded-card border border-border bg-surface p-5 shadow-card">
      <p className="mb-3 text-sm font-semibold text-ink">Add a Stop</p>
      {error && <div className="mb-3"><Alert>{error}</Alert></div>}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Input placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} required />
        <Input placeholder="Country" value={country} onChange={(e) => setCountry(e.target.value)} />
        <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
        <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} required />
      </div>
      <Button type="submit" loading={loading} className="mt-3" variant="secondary">+ Add Stop</Button>
    </form>
  );
}

function AddActivityForm({ stopId, onAdded }: { stopId: number; onAdded: () => void }) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [cost, setCost] = useState("");
  const [dayNumber, setDayNumber] = useState("1");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await addActivity(stopId, {
        name: name.trim(),
        category: category.trim() || undefined,
        cost: cost ? Number(cost) : 0,
        day_number: Number(dayNumber) || 1,
      });
      setName(""); setCategory(""); setCost(""); setDayNumber("1");
      onAdded();
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="mt-3 flex flex-wrap items-end gap-2 border-t border-border pt-3">
      <Input placeholder="Activity" value={name} onChange={(e) => setName(e.target.value)} required className="flex-1 min-w-[140px]" />
      <Input placeholder="Category" value={category} onChange={(e) => setCategory(e.target.value)} className="w-32" />
      <Input placeholder="Day #" type="number" min={1} value={dayNumber} onChange={(e) => setDayNumber(e.target.value)} className="w-20" />
      <Input placeholder="Cost" type="number" min={0} step="0.01" value={cost} onChange={(e) => setCost(e.target.value)} className="w-24" />
      <Button type="submit" loading={loading} variant="secondary">Add</Button>
    </form>
  );
}