/**
 * "Plan it for me" -- describe a trip, get an AI-drafted itinerary back,
 * drop anything you don't want, then confirm to actually create it.
 *
 * Nothing is saved until the user hits "Create Trip". The draft returned
 * by generateAiPlan() lives entirely in local state (`draft`); removing a
 * stop or activity is just a state update, no API call. Only
 * confirmAiPlan() touches the database, in one transaction on the
 * backend (see routers/ai_plan.py).
 */
import { useState, type FormEvent } from "react";
import { useNavigate, Link } from "react-router-dom";
import Input from "../../components/Input";
import Button from "../../components/Button";
import Alert from "../../components/Alert";
import { generateAiPlan, confirmAiPlan, type AiPlanDraft } from "../../api/aiPlan";
import { extractErrorMessage } from "../../api/client";

export default function AiPlanTrip() {
  const navigate = useNavigate();

  const [destinationHint, setDestinationHint] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [budgetHint, setBudgetHint] = useState("");
  const [travelers, setTravelers] = useState(1);

  const [draft, setDraft] = useState<AiPlanDraft | null>(null);
  const [generating, setGenerating] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");

  const onGenerate = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setGenerating(true);
    setDraft(null);
    try {
      const result = await generateAiPlan({
        destination_hint: destinationHint.trim(),
        start_date: startDate,
        end_date: endDate,
        budget_hint: budgetHint.trim() || undefined,
        travelers,
      });
      setDraft(result);
    } catch (err) {
      setError(extractErrorMessage(err, "AI planning failed. Try again or add stops manually."));
    } finally {
      setGenerating(false);
    }
  };

  const removeStop = (stopIndex: number) => {
    if (!draft) return;
    setDraft({ ...draft, stops: draft.stops.filter((_, i) => i !== stopIndex) });
  };

  const removeActivity = (stopIndex: number, activityIndex: number) => {
    if (!draft) return;
    const stops = draft.stops.map((stop, i) =>
      i === stopIndex ? { ...stop, activities: stop.activities.filter((_, j) => j !== activityIndex) } : stop
    );
    setDraft({ ...draft, stops });
  };

  const onConfirm = async () => {
    if (!draft) return;
    setError("");
    setConfirming(true);
    try {
      const trip = await confirmAiPlan(draft);
      navigate(`/trips/${trip.id}`, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, "Couldn't create the trip from this plan"));
    } finally {
      setConfirming(false);
    }
  };

  const stopTotal = (stop: AiPlanDraft["stops"][number]) =>
    stop.activities.reduce((sum, a) => sum + Number(a.cost || 0), 0);

  const tripTotal = draft?.stops.reduce((sum, s) => sum + stopTotal(s), 0) ?? 0;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link to="/trips" className="text-xs font-medium text-ink-faint hover:text-ink">← Back to trips</Link>
        <h1 className="mt-1 font-display text-2xl font-bold text-ink">Plan it for me</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Describe the trip, get a draft itinerary back, then tweak and confirm.
        </p>
      </div>

      {error && <Alert>{error}</Alert>}

      <form onSubmit={onGenerate} className="space-y-4 rounded-card border border-border bg-surface p-6 shadow-card">
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-ink">What kind of trip?</label>
          <textarea
            rows={2}
            required
            value={destinationHint}
            onChange={(e) => setDestinationHint(e.target.value)}
            placeholder="e.g. Japan, food and culture, moderate pace"
            className="w-full rounded-control border border-border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-faint focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input label="Start Date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
          <Input label="End Date" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} required />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Budget (optional)"
            value={budgetHint}
            onChange={(e) => setBudgetHint(e.target.value)}
            placeholder="e.g. moderate, or $2000 total"
          />
          <Input
            label="Travelers"
            type="number"
            min={1}
            value={travelers}
            onChange={(e) => setTravelers(Number(e.target.value) || 1)}
          />
        </div>

        <Button type="submit" loading={generating} className="w-full">
          {generating ? "Planning..." : "Generate Draft"}
        </Button>
      </form>

      {draft && (
        <div className="space-y-4 rounded-card border border-border bg-surface p-6 shadow-card">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">{draft.trip_name}</h2>
            {draft.description && <p className="mt-1 text-sm text-ink-muted">{draft.description}</p>}
            <p className="mt-1 text-xs text-ink-faint">
              {draft.start_date} → {draft.end_date} · est. ${tripTotal.toFixed(2)} total
            </p>
          </div>

          {draft.warning && (
            <p className="rounded-control bg-bg px-3 py-2 text-xs text-ink-muted">⚠ {draft.warning}</p>
          )}

          <div className="space-y-3">
            {draft.stops.map((stop, stopIndex) => (
              <div key={stopIndex} className="rounded-control border border-border p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      {stop.city}{stop.country ? `, ${stop.country}` : ""}
                    </p>
                    <p className="text-xs text-ink-faint">
                      {stop.start_date} → {stop.end_date} · ${stopTotal(stop).toFixed(2)}
                    </p>
                  </div>
                  <button
                    onClick={() => removeStop(stopIndex)}
                    className="text-xs font-medium text-danger hover:opacity-80"
                    type="button"
                  >
                    Remove stop
                  </button>
                </div>

                {stop.activities.length > 0 && (
                  <ul className="mt-3 space-y-1.5">
                    {stop.activities.map((activity, activityIndex) => (
                      <li key={activityIndex} className="flex items-center justify-between gap-3 text-sm">
                        <span className="text-ink-muted">
                          Day {activity.day_number} · {activity.name}
                          <span className="ml-1.5 text-ink-faint">({activity.category})</span>
                        </span>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="text-ink-faint">${Number(activity.cost).toFixed(2)}</span>
                          <button
                            onClick={() => removeActivity(stopIndex, activityIndex)}
                            className="text-xs text-danger hover:opacity-80"
                            type="button"
                          >
                            ✕
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>

          <Button onClick={onConfirm} loading={confirming} disabled={draft.stops.length === 0} className="w-full">
            {confirming ? "Creating..." : "Create Trip"}
          </Button>
        </div>
      )}
    </div>
  );
}