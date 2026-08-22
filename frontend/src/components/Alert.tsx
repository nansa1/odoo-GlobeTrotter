import type { ReactNode } from "react";
import clsx from "./clsx";

export default function Alert({ variant = "danger", children }: { variant?: "danger" | "success"; children: ReactNode }) {
  const styles =
    variant === "danger"
      ? "bg-danger-soft text-danger border-danger/20"
      : "bg-success-soft text-success border-success/20";
  return <div className={clsx("rounded-control border px-3.5 py-2.5 text-sm", styles)}>{children}</div>;
}
