import type { ReactNode } from "react";
import clsx from "./clsx";

export default function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "primary" | "success" | "danger" }) {
  const styles = {
    neutral: "bg-bg text-ink-muted",
    primary: "bg-primary-soft text-primary",
    success: "bg-success-soft text-success",
    danger: "bg-danger-soft text-danger",
  }[tone];
  return <span className={clsx("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium", styles)}>{children}</span>;
}
