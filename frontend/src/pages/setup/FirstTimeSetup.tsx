import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import AuthCard from "../../components/AuthCard";
import Input from "../../components/Input";
import Button from "../../components/Button";
import Alert from "../../components/Alert";
import { initializeSetup } from "../../api/setup";
import { setToken } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { extractErrorMessage } from "../../api/client";

export default function FirstTimeSetup() {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    if (password !== confirm) {
      setError("Passwords don't match");
      return;
    }

    setLoading(true);
    try {
      const res = await initializeSetup(username.trim(), email.trim(), password);
      setToken(res.access_token);
      await refreshUser();
      navigate("/", { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, "Couldn't complete setup"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard title="Welcome" subtitle="Let's create the first admin account for this app">
      <form onSubmit={onSubmit} className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <Input
          label="Admin username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
          autoFocus
          minLength={3}
        />
        <Input
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <Input
          label="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={8}
        />
        <Input
          label="Confirm password"
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          required
          minLength={8}
        />
        <Button type="submit" loading={loading} className="w-full">
          Create admin account &amp; continue
        </Button>
      </form>
      <p className="mt-6 text-center text-xs text-ink-faint">
        This screen only ever appears once. After this account is created,
        everyone else signs in from the regular login page.
      </p>
    </AuthCard>
  );
}
