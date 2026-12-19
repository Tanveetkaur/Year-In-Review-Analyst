"use client";

import React, { useRef } from "react";

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
}

export interface SegmentedProps<T extends string> {
  ariaLabel: string;
  value: T;
  options: readonly SegmentOption<T>[];
  onChange: (next: T) => void;
  size?: "sm" | "md";
  fullWidth?: boolean;
}

export function Segmented<T extends string>({
  ariaLabel,
  value,
  options,
  onChange,
  size = "md",
  fullWidth = false,
}: SegmentedProps<T>) {
  const btnRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const onKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft" && e.key !== "ArrowDown" && e.key !== "ArrowUp") {
      return;
    }
    e.preventDefault();
    const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1;
    const nextIdx = (idx + dir + options.length) % options.length;
    const next = options[nextIdx];
    if (next) {
      onChange(next.value);
      btnRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={[
        "inline-flex items-center rounded-control border border-border bg-surface-2 p-1 gap-1",
        fullWidth ? "w-full" : "",
      ].join(" ")}
    >
      {options.map((opt, idx) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            ref={(el) => {
              btnRefs.current[idx] = el;
            }}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onKeyDown={(e) => onKeyDown(e, idx)}
            onClick={() => onChange(opt.value)}
            className={[
              "inline-flex items-center justify-center gap-1.5 rounded-[7px] transition-all duration-state focus-ring",
              size === "sm" ? "px-2.5 py-1 text-mono font-medium" : "px-3 py-1.5 text-label",
              fullWidth ? "flex-1" : "",
              active
                ? "bg-surface-1 text-fg shadow-flat border border-border"
                : "text-fg-muted hover:text-fg border border-transparent",
            ].join(" ")}
          >
            {opt.icon}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
