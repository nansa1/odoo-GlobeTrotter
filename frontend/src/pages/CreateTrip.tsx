import { useState, type FormEvent } from "react";
import { useNavigate, Link } from "react-router-dom";
import Input from "../components/Input";
import Button from "../components/Button";
import Alert from "../components/Alert";
import { createTrip } from "../api/trips";
import { extractErrorMessage } from "../api/client";

export default function CreateTrip() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [description, setDescription] = useState("");
  const [coverPhoto, setCoverPhoto] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const trip = await createTrip({
        name: name.trim(),
        description: description.trim() || undefined,
        start_date: startDate,
        end_date: endDate,
        cover_photo: coverPhoto.trim() || undefined,
      });
      navigate(`/trips/${trip.id}`, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, "Couldn't create the trip"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="font-display text-2xl font-bold text-ink">Plan a New Trip</h1>
      <p className="mt-1 text-sm text-ink-muted">Give it a name and rough dates — you'll add stops next.</p>

      <form onSubmit={onSubmit} className="mt-6 space-y-4 rounded-card border border-border bg-surface p-6 shadow-card">
        {error && <Alert>{error}</Alert>}

        <Input label="Trip Name" value={name} onChange={(e) => setName(e.target.value)} required autoFocus />

        <div className="grid grid-cols-2 gap-4">
          <Input label="Start Date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
          <Input label="End Date" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} required />
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-ink">Description</label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What's this trip about?"
            className="w-full rounded-control border border-border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-faint focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>

        <Input
          label="Cover Photo URL (optional)"
          value={coverPhoto}
          onChange={(e) => setCoverPhoto(e.target.value)}
          placeholder="https://..."
        />

        <div className="flex items-center justify-end gap-3 pt-2">
          <Link to="/" className="text-sm font-medium text-ink-muted hover:text-ink">Cancel</Link>
          <Button type="submit" loading={loading}>Create Trip</Button>
        </div>
      </form>
    </div>
  );
}