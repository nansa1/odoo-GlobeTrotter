import type { InputHTMLAttributes } from "react";
import clsx from "./clsx";

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export default function Input({ label, error, className, id, ...rest }: Props) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, "-");
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-ink">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={clsx(
          "w-full rounded-control border border-border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-faint",
          "transition-[border-color,box-shadow] duration-150 ease-out",
          // 3px/20% ring read heavy at this radius -- 2px/12% is closer to
          // what Linear/Stripe use: visible, not a glow.
          "focus:border-primary focus:outline-none focus:ring-[3px] focus:ring-primary/12",
          error && "border-danger focus:border-danger focus:ring-danger/12",
          className
        )}
        {...rest}
      />
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}