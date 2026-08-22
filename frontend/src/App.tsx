import type { ReactNode } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import SetupGate, { SetupRoute } from "./routes/SetupGate";
import ProtectedRoute from "./routes/ProtectedRoute";
import GuestRoute from "./routes/GuestRoute";
import AppLayout from "./components/AppLayout";
import FullScreenLoader from "./components/FullScreenLoader";

import Login from "./pages/Login";
import Register from "./pages/Register";
import ResetPassword from "./pages/ResetPassword";
import Dashboard from "./pages/Dashboard";
import Unauthorized from "./pages/Unauthorized";
import NotFound from "./pages/NotFound";
import FirstTimeSetup from "./pages/setup/FirstTimeSetup";
import UsersPage from "./pages/system-settings/Users";
import RolesPage from "./pages/system-settings/Roles";
import ItineraryBuilder from "./pages/trips/ItineraryBuilder";
import CreateTrip from "./pages/CreateTrip";
import MyTrips from "./pages/MyTrips";
import ItineraryView from "./pages/trips/ItineraryView";
import Explore from "./pages/Explore";
import Profile from "./pages/Profile";
import PublicItineraryView from "./pages/trips/PublicItineraryView";
import CalendarView from "./pages/trips/CalendarView";
import Community from "./pages/Community";
import AdminPanel from "./pages/AdminPanel";
import AiPlanTrip from "./pages/trips/AiPlanTrip";

// /reset-password needs auth but must NOT run the must_reset_password
// redirect from ProtectedRoute (that would just bounce it back to itself).
// This is a lighter guard: "logged in", full stop.
function RequireLogin({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <FullScreenLoader />;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SetupGate>
          <Routes>
            {/* First-time setup: only reachable while no admin exists yet */}
            <Route
              path="/setup"
              element={
                <SetupRoute>
                  <FirstTimeSetup />
                </SetupRoute>
              }
            />

            {/* Guest-only */}
            <Route
              path="/login"
              element={
                <GuestRoute>
                  <Login />
                </GuestRoute>
              }
            />

            <Route
              path="/register"
              element={
                <GuestRoute>
                  <Register />
                </GuestRoute>
              }
            />

            <Route
              path="/reset-password"
              element={
                <RequireLogin>
                  <ResetPassword />
                </RequireLogin>
              }
            />

            {/* Public shared itinerary -- no login required to view */}
            <Route path="/share/:token" element={<PublicItineraryView />} />

            {/* Everything below requires a full login (reset already done) */}
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <Dashboard />
                  </AppLayout>
                </ProtectedRoute>
              }
            />

            <Route
                path="/trips/new"
                element={
                  <ProtectedRoute>
                    <AppLayout>
                      <CreateTrip />
                    </AppLayout>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/trips/:tripId"
                element={
                  <ProtectedRoute>
                    <AppLayout>
                      <ItineraryBuilder />
                    </AppLayout>
                  </ProtectedRoute>
                }
              />

              <Route
                path="/trips"
                element={
                  <ProtectedRoute>
                    <AppLayout>
                      <MyTrips />
                    </AppLayout>
                  </ProtectedRoute>
                }
              />

              <Route
                path="/trips/:tripId/view"
                element={
                  <ProtectedRoute>
                    <AppLayout>
                      <ItineraryView />
                    </AppLayout>
                  </ProtectedRoute>
                }
              />

              <Route
                path="/explore"
                element={
                  <ProtectedRoute>
                    <AppLayout>
                      <Explore />
                    </AppLayout>
                  </ProtectedRoute>
                }
              />

              <Route
                path="/calendar"
                element={
                  <ProtectedRoute>
                    <AppLayout>
                      <CalendarView />
                    </AppLayout>
                  </ProtectedRoute>
                }
              />

              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <AppLayout>
                      <Profile />
                    </AppLayout>
                  </ProtectedRoute>
                }
              />

              <Route
                path="/community"
                element={
                  <ProtectedRoute>
                    <AppLayout>
                      <Community />
                    </AppLayout>
                  </ProtectedRoute>
                }
              />
            <Route
              path="/system-settings/users"
              element={
                <ProtectedRoute permission={["users:read", "users:manage"]}>
                  <AppLayout>
                    <UsersPage />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/system-settings/roles"
              element={
                <ProtectedRoute permission={["roles:read", "roles:manage"]}>
                  <AppLayout>
                    <RolesPage />
                  </AppLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin"
              element={
                <ProtectedRoute permission={["admin:analytics"]}>
                  <AppLayout>
                    <AdminPanel />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route path="/trips/ai-plan" element={<AiPlanTrip />} />
            <Route path="/unauthorized" element={<Unauthorized />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </SetupGate>
      </AuthProvider>
    </BrowserRouter>
  );
}