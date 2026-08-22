import { useRef, useState, type FormEvent } from "react";
import { useAuth } from "../context/AuthContext";
import { updateMyProfile, uploadMyPhoto } from "../api/users";
import { changePassword } from "../api/auth";
import { mediaUrl, extractErrorMessage } from "../api/client";
import Input from "../components/Input";
import Button from "../components/Button";
import Alert from "../components/Alert";
import Badge from "../components/Badge";

export default function Profile() {
  const { user, refreshUser } = useAuth();
  if (!user) return null;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">Profile &amp; Settings</h1>
        <p className="mt-1 text-sm text-ink-muted">Update your details and preferences.</p>
      </div>

      <PhotoCard photoUrl={user.photo_url} username={user.username} onUploaded={refreshUser} />
      <AccountDetailsCard user={user} onSaved={refreshUser} />
      <PasswordCard />
    </div>
  );
}

function PhotoCard({
  photoUrl,
  username,
  onUploaded,
}: {
  photoUrl?: string | null;
  username: string;
  onUploaded: () => Promise<void>;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const onPick = () => fileRef.current?.click();

  const onFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setLoading(true);
    try {
      await uploadMyPhoto(file);
      await onUploaded();
    } catch (err) {
      setError(extractErrorMessage(err, "Couldn't upload photo"));
    } finally {
      setLoading(false);
      e.target.value = "";
    }
  };

  return (
    <div className="rounded-card border border-border bg-surface p-6 shadow-card">
      {error && <div className="mb-3"><Alert>{error}</Alert></div>}
      <div className="flex items-center gap-5">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-soft text-2xl font-semibold text-primary">
          {photoUrl ? (
            <img src={mediaUrl(photoUrl)} alt="" className="h-full w-full object-cover" />
          ) : (
            username.slice(0, 2).toUpperCase()
          )}
        </div>
        <div>
          <p className="text-sm font-semibold text-ink">Profile photo</p>
          <p className="mt-0.5 text-xs text-ink-faint">JPEG, PNG, WEBP or GIF · up to 5MB</p>
          <Button type="button" variant="secondary" loading={loading} onClick={onPick} className="mt-2">
            Change photo
          </Button>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={onFileChange} />
        </div>
      </div>
    </div>
  );
}

function AccountDetailsCard({
  user,
  onSaved,
}: {
  user: { username: string; email: string; first_name?: string | null; last_name?: string | null; phone?: string | null; city?: string | null; country?: string | null; additional_info?: string | null; roles: { id: number; name: string }[] };
  onSaved: () => Promise<void>;
}) {
  const [firstName, setFirstName] = useState(user.first_name ?? "");
  const [lastName, setLastName] = useState(user.last_name ?? "");
  const [phone, setPhone] = useState(user.phone ?? "");
  const [city, setCity] = useState(user.city ?? "");
  const [country, setCountry] = useState(user.country ?? "");
  const [additionalInfo, setAdditionalInfo] = useState(user.additional_info ?? "");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess(false);
    setLoading(true);
    try {
      await updateMyProfile({
        first_name: firstName.trim() || undefined,
        last_name: lastName.trim() || undefined,
        phone: phone.trim() || undefined,
        city: city.trim() || undefined,
        country: country.trim() || undefined,
        additional_info: additionalInfo.trim() || undefined,
      });
      await onSaved();
      setSuccess(true);
    } catch (err) {
      setError(extractErrorMessage(err, "Couldn't save your profile"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-card border border-border bg-surface p-6 shadow-card">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-ink">Account details</p>
        <div className="flex flex-wrap gap-1.5">
          {user.roles.map((r) => (
            <Badge key={r.id} tone="primary">{r.name}</Badge>
          ))}
        </div>
      </div>

      {error && <Alert>{error}</Alert>}
      {success && <Alert variant="success">Profile updated.</Alert>}

      <div className="grid grid-cols-2 gap-4">
        <Input label="Username" value={user.username} disabled />
        <Input label="Email" value={user.email} disabled />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Input label="First Name" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
        <Input label="Last Name" value={lastName} onChange={(e) => setLastName(e.target.value)} />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Input label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <div className="grid grid-cols-2 gap-4">
          <Input label="City" value={city} onChange={(e) => setCity(e.target.value)} />
          <Input label="Country" value={country} onChange={(e) => setCountry(e.target.value)} />
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-ink">About / Preferences</label>
        <textarea
          rows={3}
          value={additionalInfo}
          onChange={(e) => setAdditionalInfo(e.target.value)}
          placeholder="Travel preferences, notes..."
          className="w-full rounded-control border border-border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-faint focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
      </div>

      <div className="flex justify-end pt-1">
        <Button type="submit" loading={loading}>Save changes</Button>
      </div>
    </form>
  );
}

function PasswordCard() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess(false);
    if (newPassword !== confirmPassword) {
      setError("New passwords don't match");
      return;
    }
    setLoading(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
      setSuccess(true);
    } catch (err) {
      setError(extractErrorMessage(err, "Couldn't change password"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-card border border-border bg-surface p-6 shadow-card">
      <p className="text-sm font-semibold text-ink">Change password</p>
      {error && <Alert>{error}</Alert>}
      {success && <Alert variant="success">Password changed.</Alert>}

      <Input
        label="Current Password"
        type="password"
        value={currentPassword}
        onChange={(e) => setCurrentPassword(e.target.value)}
        required
      />
      <div className="grid grid-cols-2 gap-4">
        <Input
          label="New Password"
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          minLength={8}
          required
        />
        <Input
          label="Confirm New Password"
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          minLength={8}
          required
        />
      </div>

      <div className="flex justify-end pt-1">
        <Button type="submit" loading={loading}>Update password</Button>
      </div>
    </form>
  );
}