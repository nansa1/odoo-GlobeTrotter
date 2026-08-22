import { useEffect, useState } from "react";
import { searchCities, getCity } from "../api/catalog";
import type { CatalogActivity, CatalogCity } from "../types";
import Input from "../components/Input";
import Alert from "../components/Alert";
import AddToTripModal from "../components/AddToTripModal";

const costLabel: Record<string, string> = {
  budget: "$ Budget",
  moderate: "$$ Moderate",
  expensive: "$$$ Expensive",
};

const REGIONS = [
  "Western Europe",
  "Southern Europe",
  "Eastern Europe",
  "Southeast Asia",
  "South Asia",
  "East Asia",
  "Middle East",
  "North America",
  "South America",
  "Africa",
  "Oceania",
];

export default function Explore() {
  const [search, setSearch] = useState("");
  const [region, setRegion] = useState("");
  const [cities, setCities] = useState<CatalogCity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeCityId, setActiveCityId] = useState<number | null>(null);

  useEffect(() => {
    setLoading(true);
    setError("");
    const handle = setTimeout(() => {
      searchCities({ search: search || undefined, region: region || undefined })
        .then(setCities)
        .catch(() => setError("Couldn't load cities"))
        .finally(() => setLoading(false));
    }, 250); // debounce so we're not firing a request on every keystroke
    return () => clearTimeout(handle);
  }, [search, region]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">Explore</h1>
        <p className="mt-1 text-sm text-ink-muted">Search cities and browse activities to add straight into a trip.</p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Input
          placeholder="Search by city or country..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1"
        />
        <select
          value={region}
          onChange={(e) => setRegion(e.target.value)}
          className="h-[42px] rounded-control border border-border bg-surface px-3 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 sm:w-56"
        >
          <option value="">All regions</option>
          {REGIONS.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
      </div>

      {error && <Alert>{error}</Alert>}

      {loading ? (
        <p className="text-sm text-ink-faint">Loading...</p>
      ) : cities.length === 0 ? (
        <div className="rounded-card border border-dashed border-border p-8 text-center text-sm text-ink-faint">
          No cities match your search.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cities.map((city) => (
            <CityCard key={city.id} city={city} onOpen={() => setActiveCityId(city.id)} />
          ))}
        </div>
      )}

      {activeCityId !== null && (
        <CityDetailModal cityId={activeCityId} onClose={() => setActiveCityId(null)} />
      )}
    </div>
  );
}

function CityCard({ city, onOpen }: { city: CatalogCity; onOpen: () => void }) {
  return (
    <button
      onClick={onOpen}
      className="overflow-hidden rounded-card border border-border bg-surface text-left shadow-card transition-shadow hover:shadow-raised"
    >
      <div className="flex h-28 items-center justify-center bg-primary-soft">
        {city.image_url ? (
          <img src={city.image_url} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="text-3xl">🌍</span>
        )}
      </div>
      <div className="p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate font-display text-sm font-bold text-ink">{city.name}</p>
          {city.cost_index && (
            <span className="shrink-0 rounded-full bg-bg px-2 py-0.5 text-[11px] font-medium text-ink-muted">
              {costLabel[city.cost_index] ?? city.cost_index}
            </span>
          )}
        </div>
        <p className="mt-1 text-xs text-ink-faint">
          {city.country}{city.region ? ` · ${city.region}` : ""}
        </p>
      </div>
    </button>
  );
}

const ACTIVITY_CATEGORIES = [
  "Sightseeing", "Food", "Adventure", "Transport", "Stay", "Shopping", "Entertainment", "Other",
];

function CityDetailModal({ cityId, onClose }: { cityId: number; onClose: () => void }) {
  const [city, setCity] = useState<(CatalogCity & { activities: CatalogActivity[] }) | null>(null);
  const [category, setCategory] = useState("");
  const [addTarget, setAddTarget] = useState<{ activity: CatalogActivity | null } | null>(null);

  useEffect(() => {
    getCity(cityId).then(setCity);
  }, [cityId]);

  if (addTarget && city) {
    return (
      <AddToTripModal
        city={city}
        activity={addTarget.activity}
        onClose={() => setAddTarget(null)}
      />
    );
  }

  const filtered = city?.activities.filter((a) => !category || a.category === category) ?? [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4" onClick={onClose}>
      <div
        className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-card border border-border bg-surface p-6 shadow-raised"
        onClick={(e) => e.stopPropagation()}
      >
        {!city ? (
          <p className="py-10 text-center text-sm text-ink-faint">Loading...</p>
        ) : (
          <>
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-ink">{city.name}</h2>
                <p className="text-xs text-ink-faint">
                  {city.country}{city.region ? ` · ${city.region}` : ""}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  onClick={() => setAddTarget({ activity: null })}
                  className="rounded-control border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:bg-bg"
                >
                  + Add City to Trip
                </button>
                <button onClick={onClose} className="text-ink-faint hover:text-ink" aria-label="Close">✕</button>
              </div>
            </div>

            <div className="mb-3 flex flex-wrap gap-1.5">
              <button
                onClick={() => setCategory("")}
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                  category === "" ? "bg-primary text-primary-contrast" : "bg-bg text-ink-muted"
                }`}
              >
                All
              </button>
              {ACTIVITY_CATEGORIES.map((c) => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                    category === c ? "bg-primary text-primary-contrast" : "bg-bg text-ink-muted"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              {filtered.length === 0 ? (
                <p className="py-6 text-center text-sm text-ink-faint">No activities in this category yet.</p>
              ) : (
                filtered.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-start justify-between gap-3 rounded-control px-3 py-2.5 text-sm hover:bg-bg"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-ink">{a.name}</p>
                        <span className="shrink-0 rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-medium text-primary">
                          {a.category}
                        </span>
                      </div>
                      {a.description && <p className="mt-0.5 truncate text-xs text-ink-faint">{a.description}</p>}
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className="text-xs font-medium text-ink-muted">₹{Number(a.typical_cost).toFixed(0)}</span>
                      <button
                        onClick={() => setAddTarget({ activity: a })}
                        className="text-xs font-medium text-primary hover:underline"
                      >
                        + Add to Trip
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}