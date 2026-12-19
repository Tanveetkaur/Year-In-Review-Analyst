import React from "react";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "raised" | "flat" | "inset" | "panel";
}

const VARIANT_STYLES: Record<NonNullable<CardProps["variant"]>, string> = {
  raised: "rounded-card border border-border bg-surface-1 shadow-raised",
  flat: "rounded-card border border-border bg-surface-1 shadow-flat",
  inset: "rounded-card border border-border bg-surface-2",
  panel: "rounded-panel border border-border bg-surface-1 shadow-raised",
};

export function Card({ variant = "flat", className = "", children, ...rest }: CardProps) {
  return (
    <div className={`${VARIANT_STYLES[variant]} ${className}`.trim()} {...rest}>
      {children}
    </div>
  );
}
