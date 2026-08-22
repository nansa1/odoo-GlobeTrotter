import { useEffect, useState } from "react";
import Modal from "./Modal";
import { getCityActivities } from "../api/catalog";
import type { CatalogActivity } from "../types";

export default function ActivityPickerModal({
  cityId,
  cityName,
  onClose,
  onSelect,
}: {
  cityId: number;
  cityName: string;
  onClose: () => void;
  onSelect: (activity: CatalogActivity) => void;
}) {
  const [activities, setActivities] = useState<CatalogActivity[] | null>(null);

  useEffect(() => {
    getCityActivities(cityId).then(setActivities);
  }, [cityId]);

  return (
    <Modal title={`Popular in ${cityName}`} onClose={onClose}>
      <div className="max-h-96 space-y-1.5 overflow-y-auto">
        {activities === null ? (
          <p className="py-6 text-center text-sm text-ink-faint">Loading...</p>
        ) : activities.length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-faint">No catalog activities for this city yet.</p>
        ) : (
          activities.map((a) => (
            <button
              key={a.id}
              onClick={() => onSelect(a)}
              className="flex w-full items-start justify-between gap-3 rounded-control px-3 py-2.5 text-left text-sm transition-colors hover:bg-bg"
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
              <span className="shrink-0 text-xs font-medium text-ink-muted">₹{Number(a.typical_cost).toFixed(0)}</span>
            </button>
          ))
        )}
      </div>
    </Modal>
  );
}