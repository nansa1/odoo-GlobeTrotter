import type { ButtonHTMLAttributes } from "react";
import clsx from "./clsx";

type Variant = "primary" | "secondary" | "danger" | "ghost";

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  loading?: boolean;
}

const variantClasses: Record<Variant, string> = {
  primary: "bg-primary text-primary-contrast hover:bg-primary-hover disabled:opacity-60",
  secondary: "bg-surface border border-border text-ink hover:bg-bg disabled:opacity-60",
  danger: "bg-danger text-white hover:opacity-90 disabled:opacity-60",
  ghost: "text-ink-muted hover:text-ink hover:bg-bg",
};

export default function Button({ variant = "primary", loading, className, children, disabled, ...rest }: Props) {
  return (
    <button
      className={clsx(
        "inline-flex items-center justify-center gap-2 rounded-control px-4 py-2.5 text-sm font-semibold transition-colors",
        variantClasses[variant],
        className
      )}
      disabled={disabled || loading}
      {...rest}
    >
      {loading && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent opacity-80" />}
      {children}
    </button>
  );
}
