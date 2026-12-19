"use client";

import React from "react";

export interface SwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
  ariaLabel: string;
  disabled?: boolean;
  size?: "sm" | "md";
}

export function Switch({
  checked,
  onChange,
  label,
  ariaLabel,
  disabled = false,
  size = "md",
}: SwitchProps) {
  const trackSize = size === "sm" ? "h-5 w-9" : "h-6 w-11";
  const thumbSize = size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4";
  const translate = size === "sm" ? (checked ? "translate-x-4" : "translate-x-0.5") : checked ? "translate-x-5" : "translate-x-1";

  return (
    <div className="inline-flex items-center gap-2">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={[
          "relative inline-flex shrink-0 items-center rounded-full border transition-colors duration-state focus-ring",
          trackSize,
          checked
            ? "bg-accent-strong border-accent-strong"
            : "bg-surface-3 border-border-strong",
          disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer",
        ].join(" ")}
      >
        <span
          aria-hidden="true"
          className={[
            "inline-block rounded-full transition-transform duration-state",
            thumbSize,
            translate,
            checked ? "bg-accent-on" : "bg-fg-muted",
          ].join(" ")}
        />
      </button>
      {label ? (
        <span
          onClick={() => !disabled && onChange(!checked)}
          className={`text-label select-none ${disabled ? "text-fg-muted" : "text-fg cursor-pointer"}`}
        >
          {label}
        </span>
      ) : null}
    </div>
  );
}
