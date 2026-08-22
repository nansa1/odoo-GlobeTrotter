import { useEffect, useState, type ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { getSetupStatus } from "../api/setup";
import FullScreenLoader from "../components/FullScreenLoader";

/**
 * Runs on every load. If no admin account exists yet, force the visitor to
 * /setup no matter what URL they hit. Once setup is done, /setup itself
 * redirects away (see SetupRoute below) so it can't be replayed.
 */
export default function SetupGate({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<"loading" | "needs-setup" | "ready">("loading");
  const location = useLocation();

  useEffect(() => {
    getSetupStatus()
      .then((s) => setStatus(s.is_completed ? "ready" : "needs-setup"))
      .catch(() => setStatus("ready")); // if the API is unreachable, don't hard-lock the UI on this check
  }, []);

  if (status === "loading") return <FullScreenLoader />;

  if (status === "needs-setup" && location.pathname !== "/setup") {
    return <Navigate to="/setup" replace />;
  }

  return <>{children}</>;
}

export function SetupRoute({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<"loading" | "needs-setup" | "ready">("loading");

  useEffect(() => {
    getSetupStatus()
      .then((s) => setStatus(s.is_completed ? "ready" : "needs-setup"))
      .catch(() => setStatus("needs-setup"));
  }, []);

  if (status === "loading") return <FullScreenLoader />;
  if (status === "ready") return <Navigate to="/login" replace />;

  return <>{children}</>;
}
