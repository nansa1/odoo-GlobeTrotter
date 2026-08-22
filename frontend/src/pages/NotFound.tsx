import { Link } from "react-router-dom";
import Button from "../components/Button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-bg px-4 text-center">
      <div className="font-display text-6xl font-bold text-ink-faint">404</div>
      <h1 className="font-display text-xl font-bold text-ink">Page not found</h1>
      <Link to="/">
        <Button variant="secondary" className="mt-2">
          Back to dashboard
        </Button>
      </Link>
    </div>
  );
}
