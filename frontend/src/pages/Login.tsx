/**
 * Split-screen login: brand/photo panel on the left, form on the right.
 * Deliberately not built on <AuthCard> -- Register still uses that
 * centered-card layout (it has a lot more fields, wide=true), and this
 * page needed a different shape, not a themed variant of the same one.
 *
 * The background photo lives at /public/login-bg.webp, referenced by
 * plain path below -- Vite serves anything in /public at the site root
 * unchanged, so this works in dev and in the production build with no
 * import needed.
 */
import { useState, type FormEvent } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import Input from "../components/Input";
import Button from "../components/Button";
import Alert from "../components/Alert";
import { useAuth } from "../context/AuthContext";
import { extractErrorMessage } from "../api/client";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation() as { state?: { from?: string } };

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const user = await login(username.trim(), password);
      if (user.must_reset_password) {
        navigate("/reset-password", { replace: true });
      } else {
        navigate(location.state?.from || "/", { replace: true });
      }
    } catch (err) {
      setError(extractErrorMessage(err, "Couldn't sign you in"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-5">
      {/* Photo panel -- hidden below lg so mobile just gets the form. */}
      <div className="relative hidden lg:col-span-3 lg:block">
        <img
          src="/login-bg.webp"
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/10" />

        <div className="relative flex h-full flex-col justify-between p-12">
          <span className="font-display text-xl font-bold tracking-tight text-white">
            GlobeTrotter
          </span>

          <div className="max-w-md">
            <p className="font-display text-3xl font-semibold leading-tight text-white">
              Plan every stop.<br />Stay on budget.
            </p>
            <p className="mt-3 text-sm text-white/80">
              Build multi-city itineraries, track costs as you go, and share the plan with anyone.
            </p>
          </div>
        </div>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center bg-bg px-6 py-12 lg:col-span-2">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <span className="font-display text-xl font-bold tracking-tight text-ink">GlobeTrotter</span>
          </div>

          <h1 className="font-display text-2xl font-bold text-ink">Sign in</h1>
          <p className="mt-1.5 text-sm text-ink-muted">Welcome back, enter your details below</p>

          <form onSubmit={onSubmit} className="mt-8 space-y-4">
            {error && <Alert>{error}</Alert>}
            <Input
              label="Username"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoFocus
            />
            <Input
              label="Password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <Button type="submit" loading={loading} className="w-full">
              Sign in
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-ink-muted">
            Don&apos;t have an account?{" "}
            <Link to="/register" className="font-medium text-primary hover:underline">
              Register
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}