import { useState } from "react";
import { enableShare, disableShare } from "../api/trips";
import { extractErrorMessage } from "../api/client";
import type { Trip } from "../types";
import Modal from "./Modal";
import Button from "./Button";
import Alert from "./Alert";

export default function ShareModal({
  trip,
  onClose,
  onChanged,
}: {
  trip: Trip;
  onClose: () => void;
  /** Re-fetch the parent trip after a toggle so trip.is_public/share_token stay in sync. */
  onChanged: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const shareUrl = trip.share_token ? `${window.location.origin}/share/${trip.share_token}` : "";

  const toggle = async () => {
    setLoading(true);
    setError("");
    try {
      if (trip.is_public) {
        await disableShare(trip.id);
      } else {
        await enableShare(trip.id);
      }
      onChanged();
    } catch (err) {
      setError(extractErrorMessage(err, "Couldn't update sharing"));
    } finally {
      setLoading(false);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard API unavailable (e.g. insecure context) -- link is still
      // shown and selectable, so this just skips the one-click convenience
    }
  };

  return (
    <Modal title="Share this trip" onClose={onClose}>
      <div className="space-y-4">
        {error && <Alert>{error}</Alert>}

        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-ink">Public link</p>
            <p className="text-xs text-ink-faint">
              {trip.is_public
                ? "Anyone with the link can view a read-only copy of this itinerary."
                : "Turn this on to get a link anyone can view, without needing an account."}
            </p>
          </div>
          <button
            role="switch"
            aria-checked={trip.is_public}
            onClick={toggle}
            disabled={loading}
            className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-60 ${
              trip.is_public ? "bg-primary" : "bg-border"
            }`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                trip.is_public ? "translate-x-5" : "translate-x-0.5"
              }`}
            />
          </button>
        </div>

        {trip.is_public && shareUrl && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 rounded-control border border-border bg-bg px-3 py-2.5">
              <input
                readOnly
                value={shareUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="min-w-0 flex-1 truncate bg-transparent text-sm text-ink-muted outline-none"
              />
              <button
                onClick={copyLink}
                className="shrink-0 rounded-control bg-surface border border-border px-2.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-bg"
              >
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
            <p className="text-xs text-ink-faint">
              Viewers can see the full itinerary and copy it into their own account. They can't edit yours.
            </p>
          </div>
        )}

        <div className="flex justify-end pt-1">
          <Button variant="secondary" onClick={onClose}>Done</Button>
        </div>
      </div>
    </Modal>
  );
}