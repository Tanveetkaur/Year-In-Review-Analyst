"use client";

import React from "react";
import { Spinner } from "./Spinner";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary:
    "bg-accent-strong text-accent-on border border-transparent hover:brightness-110 shadow-flat font-semibold",
  secondary:
    "bg-surface-2 text-fg border border-border hover:bg-surface-3 hover:border-border-strong font-medium",
  ghost:
    "bg-transparent text-fg-muted border border-transparent hover:text-fg hover:bg-surface-2 font-medium",
  danger:
    "bg-danger-soft text-danger border border-danger/30 hover:bg-danger/20 font-medium",
};

const SIZE_CLASSES: Record<NonNullable<ButtonProps["size"]>, string> = {
  sm: "px-2.5 py-1.5 text-mono rounded-control gap-1.5",
  md: "px-3.5 py-2 text-label rounded-control gap-2",
  lg: "px-5 py-2.5 text-body rounded-control gap-2.5",
};

export function Button({
  variant = "secondary",
  size = "md",
  loading = false,
  fullWidth = false,
  disabled,
  className = "",
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading;
  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={[
        "inline-flex items-center justify-center transition-all duration-state focus-ring select-none",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        fullWidth ? "w-full" : "",
        isDisabled ? "opacity-55 cursor-not-allowed pointer-events-none" : "cursor-pointer",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    >
      {loading ? <Spinner className="h-4 w-4 shrink-0" /> : null}
      {children}
    </button>
  );
}
