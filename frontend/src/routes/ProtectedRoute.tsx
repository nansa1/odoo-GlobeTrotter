import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import FullScreenLoader from "../components/FullScreenLoader";

export default function ProtectedRoute({
  children,
  permission,
  role,
}: {
  children: ReactNode;
  /** any one of these permission codes is enough */
  permission?: string[];
  /** any one of these role names is enough */
  role?: string[];
}) {
  const { user, loading, hasPermission, hasRole } = useAuth();
  const location = useLocation();

  if (loading) return <FullScreenLoader />;

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (user.must_reset_password && location.pathname !== "/reset-password") {
    return <Navigate to="/reset-password" replace />;
  }

  if (permission && !hasPermission(...permission)) {
    return <Navigate to="/unauthorized" replace />;
  }
  if (role && !hasRole(...role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <>{children}</>;
}
