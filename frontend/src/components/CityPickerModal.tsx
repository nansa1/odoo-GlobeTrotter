import { useEffect, useState } from "react";
import Modal from "./Modal";
import Input from "./Input";
import { searchCities } from "../api/catalog";
import type { CatalogCity } from "../types";

const costLabel: Record<string, string> = {
  budget: "$ Budget",
  moderate: "$$ Moderate",
  expensive: "$$$ Expensive",
};

export default function CityPickerModal({
  onClose,
  onSelect,
}: {
  onClose: () => void;
  onSelect: (city: CatalogCity) => void;
}) {
  const [search, setSearch] = useState("");
  const [cities, setCities] = useState<CatalogCity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const handle = setTimeout(() => {
      searchCities({ search: search || undefined })
        .then(setCities)
        .finally(() => setLoading(false));
    }, 250); // debounce so we're not firing a request on every keystroke
    return () => clearTimeout(handle);
  }, [search]);

  return (
    <Modal title="Browse Cities" onClose={onClose}>
      <Input
        placeholder="Search by city or country..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        autoFocus
        className="mb-3"
      />
      <div className="max-h-80 space-y-1.5 overflow-y-auto">
        {loading ? (
          <p className="py-6 text-center text-sm text-ink-faint">Loading...</p>
        ) : cities.length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-faint">No cities match "{search}".</p>
        ) : (
          cities.map((city) => (
            <button
              key={city.id}
              onClick={() => onSelect(city)}
              className="flex w-full items-center justify-between rounded-control px-3 py-2.5 text-left text-sm transition-colors hover:bg-bg"
            >
              <div>
                <p className="font-medium text-ink">{city.name}</p>
                <p className="text-xs text-ink-faint">{city.country}{city.region ? ` · ${city.region}` : ""}</p>
              </div>
              {city.cost_index && (
                <span className="shrink-0 rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-medium text-primary">
                  {costLabel[city.cost_index] ?? city.cost_index}
                </span>
              )}
            </button>
          ))
        )}
      </div>
    </Modal>
  );
}