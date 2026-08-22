import type { ReactNode } from "react";
import clsx from "./clsx";

export default function AuthCard({
  title,
  subtitle,
  children,
  wide,
  avatar,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  /** Registration has a lot more fields than login -- give it a wider card. */
  wide?: boolean;
  /** Override the default "Photo" placeholder circle, e.g. with a picker. */
  avatar?: ReactNode;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-bg px-4 py-10">
      <div className={clsx("w-full", wide ? "max-w-2xl" : "max-w-md")}>
        <div className="mb-6 text-center">
          {avatar ?? (
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-border bg-bg text-xs font-medium text-ink-faint">
              Photo
            </div>
          )}
          <h1 className="font-display text-2xl font-bold text-ink">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm text-ink-muted">{subtitle}</p>}
        </div>
        <div className="rounded-card border border-border bg-surface p-8 shadow-card">{children}</div>
      </div>
    </div>
  );
}
