import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";
import type { BudgetSummary } from "../types";

const COLORS = ["#6366f1", "#22c55e", "#f59e0b", "#ec4899", "#06b6d4", "#8b5cf6", "#ef4444"];

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- recharts' ValueType
// (number | string | (number|string)[] | undefined) is broader than we need; we
// only ever pass a plain number in, so just coerce it safely at the boundary.
const currencyFormatter = (value: any) => `₹${Number(value ?? 0).toFixed(2)}`;

export default function BudgetChart({ budget }: { budget: BudgetSummary }) {
  const categoryData = budget.by_category.map((c) => ({ name: c.category, value: Number(c.total) }));
  const stopData = budget.by_stop.map((s) => ({ name: s.city, value: Number(s.total) }));

  const hasCategoryData = categoryData.some((d) => d.value > 0);
  const hasStopData = stopData.some((d) => d.value > 0);

  if (!hasCategoryData && !hasStopData) {
    return (
      <div className="rounded-card border border-dashed border-border p-8 text-center text-sm text-ink-faint">
        Add some activities with costs to see your budget breakdown.
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {hasCategoryData && (
        <div className="rounded-card border border-border bg-surface p-5 shadow-card">
          <p className="mb-2 text-sm font-semibold text-ink">Cost by Category</p>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={categoryData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={(d) => d.name}>
                {categoryData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={currencyFormatter} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}

      {hasStopData && (
        <div className="rounded-card border border-border bg-surface p-5 shadow-card">
          <p className="mb-2 text-sm font-semibold text-ink">Cost by Stop</p>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={stopData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip formatter={currencyFormatter} />
              <Bar dataKey="value" fill="#6366f1" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}