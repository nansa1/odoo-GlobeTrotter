import { Link } from "react-router-dom";
import Button from "../components/Button";

export default function Unauthorized() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-bg px-4 text-center">
      <div className="text-5xl">🔒</div>
      <h1 className="font-display text-xl font-bold text-ink">You don't have access to this page</h1>
      <p className="max-w-sm text-sm text-ink-muted">
        Your account doesn't have the permissions needed to view this. If you think that's wrong, ask an admin to update your role.
      </p>
      <Link to="/">
        <Button variant="secondary" className="mt-2">
          Back to dashboard
        </Button>
      </Link>
    </div>
  );
}
