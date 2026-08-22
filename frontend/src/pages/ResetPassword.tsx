import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import AuthCard from "../components/AuthCard";
import Input from "../components/Input";
import Button from "../components/Button";
import Alert from "../components/Alert";
import { changePassword } from "../api/auth";
import { useAuth } from "../context/AuthContext";
import { extractErrorMessage } from "../api/client";

export default function ResetPassword() {
  const { refreshUser, logout } = useAuth();
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters");
      return;
    }
    if (newPassword !== confirm) {
      setError("Passwords don't match");
      return;
    }

    setLoading(true);
    try {
      await changePassword(currentPassword, newPassword);
      await refreshUser();
      navigate("/", { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, "Couldn't update your password"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard title="Set a new password" subtitle="For security, you need to set your own password before continuing">
      <form onSubmit={onSubmit} className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <Input
          label="Current (temporary) password"
          type="password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          required
          autoFocus
        />
        <Input
          label="New password"
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          required
          minLength={8}
        />
        <Input
          label="Confirm new password"
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          required
          minLength={8}
        />
        <Button type="submit" loading={loading} className="w-full">
          Update password &amp; continue
        </Button>
      </form>
      <button
        onClick={logout}
        className="mt-6 w-full text-center text-xs text-ink-faint hover:text-ink-muted"
      >
        Sign out instead
      </button>
    </AuthCard>
  );
}
