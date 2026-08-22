/**
 * Register, redesigned to match the new split-screen Login. Same photo
 * panel treatment, but the ratio flips (image narrower, form wider) since
 * this form has far more fields than Login and needs the room. Still not
 * built on <AuthCard> -- see Login.tsx's comment for why.
 */
import { useState, useRef, type FormEvent } from "react";
import { useNavigate, Link } from "react-router-dom";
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

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-5">
      {/* Photo panel -- narrower than Login's (2/5 vs 3/5), since this form
          needs the room. Hidden below lg, same as Login. */}
      <div className="relative hidden lg:col-span-2 lg:block">
        <img src="/login-bg.webp" alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/10" />

        <div className="relative flex h-full flex-col justify-between p-10">
          <span className="font-display text-xl font-bold tracking-tight text-white">GlobeTrotter</span>
          <div>
            <p className="font-display text-2xl font-semibold leading-tight text-white">
              Every trip starts here.
            </p>
            <p className="mt-3 text-sm text-white/80">
              Create your account and start building your first itinerary.
            </p>
          </div>
        </div>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center bg-bg px-6 py-12 lg:col-span-3">
        <div className="w-full max-w-xl">
          <div className="mb-8 lg:hidden">
            <span className="font-display text-xl font-bold tracking-tight text-ink">GlobeTrotter</span>
          </div>

          <div className="flex items-start justify-between gap-6">
            <div>
              <h1 className="font-display text-2xl font-bold text-ink">Create your account</h1>
              <p className="mt-1.5 text-sm text-ink-muted">Fill in your details to get started</p>
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-surface text-[11px] font-medium text-ink-faint transition-colors hover:border-primary"
              title="Add a profile photo"
            >
              {photoPreview ? (
                <img src={photoPreview} alt="Profile preview" className="h-full w-full object-cover" />
              ) : (
                "Photo"
              )}
            </button>
            <input ref={fileInputRef} type="file" accept="image/*" onChange={onPhotoChange} className="hidden" />
          </div>

          <form onSubmit={onSubmit} className="mt-8 space-y-5">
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
              Create account
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-ink-muted">
            Already have an account?{" "}
            <Link to="/login" className="font-medium text-primary hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}