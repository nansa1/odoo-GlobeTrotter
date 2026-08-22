import { useState, useRef, type FormEvent } from "react";
import { useNavigate, Link } from "react-router-dom";
import AuthCard from "../components/AuthCard";
import Input from "../components/Input";
import Button from "../components/Button";
import Alert from "../components/Alert";
import { useAuth } from "../context/AuthContext";
import { extractErrorMessage } from "../api/client";
import { uploadMyPhoto } from "../api/users";

interface FormState {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  city: string;
  country: string;
  additional_info: string;
  username: string;
  password: string;
  confirm_password: string;
}

const initialState: FormState = {
  first_name: "",
  last_name: "",
  email: "",
  phone: "",
  city: "",
  country: "",
  additional_info: "",
  username: "",
  password: "",
  confirm_password: "",
};

export default function Register() {
  const { register, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState<FormState>(initialState);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const set = (field: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  const onPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setPhoto(file);
    setPhotoPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return file ? URL.createObjectURL(file) : null;
    });
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    if (form.password !== form.confirm_password) {
      setError("Passwords don't match");
      return;
    }

    setLoading(true);
    try {
      await register({
        username: form.username.trim(),
        password: form.password,
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        city: form.city.trim() || undefined,
        country: form.country.trim() || undefined,
        additional_info: form.additional_info.trim() || undefined,
      });

      // Account exists and we're logged in at this point -- photo upload is
      // best-effort, so a failure here shouldn't block getting into the app.
      if (photo) {
        try {
          await uploadMyPhoto(photo);
          await refreshUser();
        } catch {
          // ignore -- they can add a photo later from their profile
        }
      }

      navigate("/", { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, "Couldn't create your account"));
    } finally {
      setLoading(false);
    }
  };

  const avatar = (
    <div className="mb-4">
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className="mx-auto flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border border-border bg-bg text-xs font-medium text-ink-faint transition-colors hover:border-primary"
        title="Add a profile photo"
      >
        {photoPreview ? (
          <img src={photoPreview} alt="Profile preview" className="h-full w-full object-cover" />
        ) : (
          "Photo"
        )}
      </button>
      <input ref={fileInputRef} type="file" accept="image/*" onChange={onPhotoChange} className="hidden" />
      <p className="mt-1.5 text-center text-[11px] text-ink-faint">
        {photoPreview ? "Click to change" : "Click to add a photo (optional)"}
      </p>
    </div>
  );

  return (
    <AuthCard title="Create your account" subtitle="Fill in your details to get started" wide avatar={avatar}>
      <form onSubmit={onSubmit} className="space-y-5">
        {error && <Alert>{error}</Alert>}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input label="First Name" value={form.first_name} onChange={set("first_name")} required autoFocus />
          <Input label="Last Name" value={form.last_name} onChange={set("last_name")} required />
          <Input
            label="Email Address"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={set("email")}
            required
          />
          <Input label="Phone Number" type="tel" value={form.phone} onChange={set("phone")} />
          <Input label="City" value={form.city} onChange={set("city")} />
          <Input label="Country" value={form.country} onChange={set("country")} />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="additional-info" className="block text-sm font-medium text-ink">
            Additional Information
          </label>
          <textarea
            id="additional-info"
            rows={3}
            value={form.additional_info}
            onChange={set("additional_info")}
            placeholder="Anything else you'd like us to know..."
            className="w-full rounded-control border border-border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-faint focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>

        {/* Login credentials -- not shown on the wireframe, but a working
            account needs them, so they're collected here. */}
        <div className="grid grid-cols-1 gap-4 border-t border-border pt-5 sm:grid-cols-2">
          <Input
            label="Username"
            autoComplete="username"
            value={form.username}
            onChange={set("username")}
            required
          />
          <div />
          <Input
            label="Password"
            type="password"
            autoComplete="new-password"
            value={form.password}
            onChange={set("password")}
            required
          />
          <Input
            label="Confirm Password"
            type="password"
            autoComplete="new-password"
            value={form.confirm_password}
            onChange={set("confirm_password")}
            required
          />
        </div>

        <Button type="submit" loading={loading} className="w-full">
          Register
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-muted">
        Already have an account?{" "}
        <Link to="/login" className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </AuthCard>
  );
}
