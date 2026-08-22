import { useEffect, useState } from "react";
import Modal from "./Modal";
import Button from "./Button";
import Alert from "./Alert";
import { listTrips, getTrip, addStop, addActivity } from "../api/trips";
import type { CatalogActivity, CatalogCity, TripSummary } from "../types";

/**
 * Adds a catalog activity (optionally with its city) into one of the
 * user's existing trips. If the target trip doesn't already have a stop
 * for this city, one is created automatically using the trip's own date
 * range so the flow stays one click for the common case.
 */
export default function AddToTripModal({
  city,
  activity,
  onClose,
}: {
  city: CatalogCity;
  activity: CatalogActivity | null;
  onClose: () => void;
}) {
  const [trips, setTrips] = useState<TripSummary[] | null>(null);
  const [selectedTripId, setSelectedTripId] = useState<number | "">("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    listTrips().then(setTrips).catch(() => setError("Couldn't load your trips"));
  }, []);

  const onAdd = async () => {
    if (!selectedTripId) return;
    setError("");
    setLoading(true);
    try {
      const trip = await getTrip(selectedTripId);
      let stop = trip.stops.find((s) => s.city.toLowerCase() === city.name.toLowerCase());
      if (!stop) {
        stop = await addStop(trip.id, {
          city: city.name,
          country: city.country,
          start_date: trip.start_date,
          end_date: trip.end_date,
        });
      }
      if (activity) {
        await addActivity(stop.id, {
          name: activity.name,
          category: activity.category,
          cost: Number(activity.typical_cost),
          day_number: 1,
        });
      }
      setSuccess(`Added to "${trip.name}".`);
    } catch {
      setError("Couldn't add this to that trip");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal title={activity ? `Add "${activity.name}"` : `Add ${city.name}`} onClose={onClose}>
      {error && <div className="mb-3"><Alert>{error}</Alert></div>}
      {success ? (
        <div className="space-y-4">
          <Alert variant="success">{success}</Alert>
          <div className="flex justify-end">
            <Button type="button" onClick={onClose}>Done</Button>
          </div>
        </div>
      ) : trips === null ? (
        <p className="py-6 text-center text-sm text-ink-faint">Loading your trips...</p>
      ) : trips.length === 0 ? (
        <p className="py-6 text-center text-sm text-ink-faint">
          You don't have any trips yet — create one first, then come back to add this.
        </p>
      ) : (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-ink">Choose a trip</label>
            <select
              value={selectedTripId}
              onChange={(e) => setSelectedTripId(e.target.value ? Number(e.target.value) : "")}
              className="h-[42px] w-full rounded-control border border-border bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">Select a trip...</option>
              {trips.map((t) => (
                <option key={t.id} value={t.id}>{t.name} ({t.start_date} → {t.end_date})</option>
              ))}
            </select>
            <p className="text-xs text-ink-faint">
              If the trip doesn't already have a stop in {city.name}, one will be added automatically.
            </p>
          </div>
          <div className="flex justify-end">
            <Button type="button" onClick={onAdd} loading={loading} disabled={!selectedTripId}>
              Add to Trip
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}