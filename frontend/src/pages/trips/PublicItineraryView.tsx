import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { getPublicTrip, copyPublicTrip } from "../../api/public";
import { useAuth } from "../../context/AuthContext";
import { extractErrorMessage } from "../../api/client";
import type { PublicTrip } from "../../types";
import Alert from "../../components/Alert";
import Button from "../../components/Button";
import { buildDayEntries, categoryColors } from "../../lib/itineraryDays";

/** Public, unauthenticated view of a shared trip (Screen 11 / "Shared
 *  Itinerary View"). Lives outside AppLayout -- no sidebar, no login
 *  required to look at it. Copying it into your own account is the one
 *  action that needs auth, handled inline below via a login redirect. */
export default function PublicItineraryView() {
  const { token } = useParams<{ token: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [trip, setTrip] = useState<PublicTrip | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [copyError, setCopyError] = useState("");
  const [copying, setCopying] = useState(false);

  useEffect(() => {
    if (!token) return;
    getPublicTrip(token)
      .then(setTrip)
      .catch(() => setNotFound(true));
  }, [token]);

  const dayEntries = useMemo(() => (trip ? buildDayEntries(trip) : []), [trip]);
  const totalCost = useMemo(
    () => dayEntries.reduce((sum, d) => sum + d.activities.reduce((s, a) => s + Number(a.cost), 0), 0),
    [dayEntries]
  );

  const onCopyTrip = async () => {
    if (!token) return;
    if (!user) {
      // Not logged in -- send to login, then bounce right back to this
      // share link so they can finish the copy once authenticated.
      navigate("/login", { state: { from: `/share/${token}` } });
      return;
    }
    setCopying(true);
    setCopyError("");
    try {
      const newTrip = await copyPublicTrip(token);
      navigate(`/trips/${newTrip.id}`);
    } catch (err) {
      setCopyError(extractErrorMessage(err, "Couldn't copy this trip"));
    } finally {
      setCopying(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-contrast">
              A
            </div>
            <span className="font-display text-sm font-bold text-ink">GlobeTrotter</span>
          </Link>
          <span className="text-xs font-medium text-ink-faint">Shared itinerary · read-only</span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-8">
        {notFound && (
          <Alert>This trip isn't shared, or the link is no longer valid. Ask the owner for a fresh link.</Alert>
        )}

        {!notFound && !trip && <p className="text-sm text-ink-faint">Loading...</p>}

        {trip && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="font-display text-2xl font-bold text-ink">{trip.name}</h1>
                {trip.description && <p className="mt-1 text-sm text-ink-muted">{trip.description}</p>}
                <p className="mt-1 text-sm text-ink-faint">
                  {trip.start_date} → {trip.end_date} · {dayEntries.length}{" "}
                  {dayEntries.length === 1 ? "day" : "days"} · ₹{totalCost.toFixed(2)} total
                </p>
              </div>
              <div className="shrink-0 text-right">
                <Button onClick={onCopyTrip} loading={copying}>
                  Copy this trip
                </Button>
                {!user && <p className="mt-1 text-[11px] text-ink-faint">You'll be asked to log in first</p>}
              </div>
            </div>

            {copyError && <Alert>{copyError}</Alert>}

            <div className="space-y-4">
              {dayEntries.map((entry, i) => {
                const dayCost = entry.activities.reduce((sum, a) => sum + Number(a.cost), 0);
                const isGap = !entry.stop;
                const isEmpty = !isGap && entry.activities.length === 0;
                const cardClass = isGap
                  ? "border-dashed border-border bg-bg"
                  : isEmpty
                  ? "border-dashed border-border bg-bg"
                  : "border-border bg-surface";

                return (
                  <div key={i} className={`rounded-card border p-5 shadow-card ${cardClass}`}>
                    <div className="mb-3 flex items-center justify-between">
                      <div>
                        <p className={`font-display text-sm font-bold ${isEmpty ? "text-ink-muted" : "text-ink"}`}>
                          Day {i + 1} <span className="font-normal text-ink-faint">· {entry.dateLabel}</span>
                        </p>
                        {entry.stop ? (
                          <p className="text-xs text-ink-faint">
                            {entry.stop.city}{entry.stop.country ? `, ${entry.stop.country}` : ""}
                          </p>
                        ) : (
                          <p className="text-xs text-ink-faint">No stop scheduled</p>
                        )}
                      </div>
                      {entry.activities.length > 0 && (
                        <span className="text-xs font-medium text-ink-muted">₹{dayCost.toFixed(2)}</span>
                      )}
                    </div>

                    {entry.activities.length === 0 ? (
                      <p className="text-sm italic text-ink-faint">Nothing planned for this day.</p>
                    ) : (
                      <div className="space-y-2">
                        {entry.activities.map((a) => {
                          const badgeClass = (a.category && categoryColors[a.category]) || "bg-bg text-ink-muted";
                          return (
                            <div
                              key={a.id}
                              className="flex items-center justify-between rounded-control bg-bg px-3 py-2.5 text-sm"
                            >
                              <div className="flex min-w-0 items-center gap-2">
                                <span className="truncate font-medium text-ink">{a.name}</span>
                                {a.category && (
                                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${badgeClass}`}>
                                    {a.category}
                                  </span>
                                )}
                              </div>
                              <span className="shrink-0 text-ink-muted">₹{Number(a.cost).toFixed(2)}</span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}