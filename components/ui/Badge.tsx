import React from "react";

export type BadgeVariant =
  | "emerald"
  | "indigo"
  | "amber"
  | "crimson"
  | "info"
  | "neutral"
  | "muted";

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  emerald: "bg-accent-soft text-accent border-accent/30",
  indigo: "bg-indigo-soft text-indigo border-indigo/30",
  amber: "bg-warning-soft text-warning border-warning/30",
  crimson: "bg-danger-soft text-danger border-danger/30",
  info: "bg-info-soft text-info border-info/30",
  neutral: "bg-surface-2 text-fg border-border",
  muted: "bg-surface-2 text-fg-muted border-border",
};

export function Badge({
  variant = "neutral",
  mono = false,
  className = "",
  children,
}: {
  variant?: BadgeVariant;
  mono?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={[
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-mono font-medium",
        mono ? "font-mono tabular-nums" : "",
        VARIANT_CLASSES[variant],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </span>
  );
}
