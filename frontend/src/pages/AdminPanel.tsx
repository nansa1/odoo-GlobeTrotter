import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  LineChart, Line, Legend,
} from "recharts";
import Alert from "../components/Alert";
import { getAdminOverview, getPopularCities, getPopularActivities, getAdminTrends } from "../api/admin";
import { extractErrorMessage } from "../api/client";
import type { AdminOverview, PopularCity, PopularActivityCategory, AdminTrends } from "../types";

const COLORS = ["#6366f1", "#22c55e", "#f59e0b", "#ec4899", "#06b6d4", "#8b5cf6", "#ef4444"];

type Tab = "overview" | "cities" | "activities" | "users";

const TABS: { key: Tab; label: string }[] = [
  { key: "overview", label: "User Trends & Analytics" },
  { key: "cities", label: "Popular Cities" },
  { key: "activities", label: "Popular Activities" },
  { key: "users", label: "Manage Users" },
];

function StatCard({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-card border border-border bg-surface p-5 shadow-card">
      <p className="text-xs font-medium uppercase tracking-wide text-ink-faint">{label}</p>
      <p className="mt-1.5 font-display text-2xl font-bold text-ink">{value}</p>
    </div>
  );
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-card border border-border bg-surface p-5 shadow-card">
      <p className="mb-3 text-sm font-semibold text-ink">{title}</p>
      {children}
    </div>
  );
}

function monthLabel(m: string) {
  const [y, mo] = m.split("-");
  return new Date(Number(y), Number(mo) - 1, 1).toLocaleDateString(undefined, { month: "short" });
}

export default function AdminPanel() {
  const [tab, setTab] = useState<Tab>("overview");

  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [cities, setCities] = useState<PopularCity[]>([]);
  const [activities, setActivities] = useState<PopularActivityCategory[]>([]);
  const [trends, setTrends] = useState<AdminTrends | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [o, c, a, t] = await Promise.all([
          getAdminOverview(),
          getPopularCities(),
          getPopularActivities(),
          getAdminTrends(),
        ]);
        setOverview(o);
        setCities(c);
        setActivities(a);
        setTrends(t);
      } catch (err) {
        setError(extractErrorMessage(err, "Couldn't load admin data"));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const statusPie = overview
    ? [
        { name: "Upcoming", value: overview.trips_upcoming },
        { name: "Ongoing", value: overview.trips_ongoing },
        { name: "Completed", value: overview.trips_completed },
      ].filter((d) => d.value > 0)
    : [];

  const trendData =
    trends?.new_users_by_month.map((u, i) => ({
      month: monthLabel(u.month),
      users: u.count,
      trips: trends.new_trips_by_month[i]?.count ?? 0,
    })) ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">Admin Panel</h1>
        <p className="mt-1 text-sm text-ink-muted">Platform-wide stats across all users and trips.</p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={
              "rounded-control px-3.5 py-1.5 text-sm font-medium transition-colors " +
              (tab === t.key ? "bg-primary-soft text-primary" : "text-ink-muted hover:bg-bg hover:text-ink")
            }
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && <Alert>{error}</Alert>}

      {loading ? (
        <p className="text-sm text-ink-muted">Loading...</p>
      ) : (
        <>
          {tab === "overview" && overview && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <StatCard label="Total Users" value={overview.total_users} />
                <StatCard label="Total Trips" value={overview.total_trips} />
                <StatCard label="Community Posts" value={overview.total_community_posts} />
                <StatCard label="New Users (30d)" value={overview.new_users_last_30_days} />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <ChartCard title="Trip Status Breakdown">
                  {statusPie.length === 0 ? (
                    <p className="py-10 text-center text-sm text-ink-faint">No trips yet.</p>
                  ) : (
                    <ResponsiveContainer width="100%" height={220}>
                      <PieChart>
                        <Pie data={statusPie} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={(d) => d.name}>
                          {statusPie.map((_, i) => (
                            <Cell key={i} fill={COLORS[i % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </ChartCard>

                <ChartCard title="New Users & Trips (last 6 months)">
                  <ResponsiveContainer width="100%" height={220}>
                    <LineChart data={trendData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Line type="monotone" dataKey="users" name="New users" stroke="#6366f1" strokeWidth={2} dot={{ r: 4 }} />
                      <Line type="monotone" dataKey="trips" name="New trips" stroke="#22c55e" strokeWidth={2} dot={{ r: 4 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </ChartCard>
              </div>
            </div>
          )}

          {tab === "cities" && (
            <div className="grid gap-4 lg:grid-cols-2">
              <ChartCard title="Trips per City">
                {cities.length === 0 ? (
                  <p className="py-10 text-center text-sm text-ink-faint">No stops added to any trip yet.</p>
                ) : (
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={cities} layout="vertical" margin={{ left: 12 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
                      <YAxis type="category" dataKey="city" tick={{ fontSize: 12 }} width={90} />
                      <Tooltip />
                      <Bar dataKey="trip_count" name="Trips" fill="#6366f1" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </ChartCard>

              <div className="rounded-card border border-border bg-surface p-5 shadow-card">
                <p className="mb-3 text-sm font-semibold text-ink">Ranked</p>
                <div className="space-y-2">
                  {cities.map((c, i) => (
                    <div key={c.city} className="flex items-center justify-between rounded-control border border-border px-3 py-2 text-sm">
                      <span className="text-ink">
                        <span className="mr-2 text-ink-faint">#{i + 1}</span>
                        {c.city}
                        {c.country && <span className="text-ink-faint">, {c.country}</span>}
                      </span>
                      <span className="font-medium text-ink-muted">{c.trip_count} trips</span>
                    </div>
                  ))}
                  {cities.length === 0 && <p className="text-sm text-ink-faint">Nothing to show yet.</p>}
                </div>
              </div>
            </div>
          )}

          {tab === "activities" && (
            <div className="grid gap-4 lg:grid-cols-2">
              <ChartCard title="Activities by Category">
                {activities.length === 0 ? (
                  <p className="py-10 text-center text-sm text-ink-faint">No activities added to any trip yet.</p>
                ) : (
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={activities}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="category" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="count" name="Activities" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </ChartCard>

              <div className="rounded-card border border-border bg-surface p-5 shadow-card">
                <p className="mb-3 text-sm font-semibold text-ink">Ranked</p>
                <div className="space-y-2">
                  {activities.map((a, i) => (
                    <div key={a.category} className="flex items-center justify-between rounded-control border border-border px-3 py-2 text-sm">
                      <span className="text-ink">
                        <span className="mr-2 text-ink-faint">#{i + 1}</span>
                        {a.category}
                      </span>
                      <span className="font-medium text-ink-muted">
                        {a.count} &middot; ₹{a.total_cost.toFixed(0)} total
                      </span>
                    </div>
                  ))}
                  {activities.length === 0 && <p className="text-sm text-ink-faint">Nothing to show yet.</p>}
                </div>
              </div>
            </div>
          )}

          {tab === "users" && (
            <div className="rounded-card border border-dashed border-border p-8 text-center">
              <p className="text-sm text-ink-muted">
                User accounts, roles, and permissions are managed from System Settings.
              </p>
              <Link
                to="/system-settings/users"
                className="mt-3 inline-block rounded-control bg-primary px-4 py-2 text-sm font-medium text-primary-contrast hover:opacity-90"
              >
                Go to Users management
              </Link>
            </div>
          )}
        </>
      )}
    </div>
  );
}