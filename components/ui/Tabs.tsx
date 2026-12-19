"use client";

import React, { useId, useRef } from "react";

export interface TabItem<T extends string> {
  id: T;
  label: string;
  count?: number;
}

export function Tabs<T extends string>({
  ariaLabel,
  tabs,
  activeId,
  onChange,
  children,
}: {
  ariaLabel: string;
  tabs: readonly TabItem<T>[];
  activeId: T;
  onChange: (id: T) => void;
  children: React.ReactNode;
}) {
  const baseId = useId();
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    let nextIdx = -1;
    if (e.key === "ArrowRight") nextIdx = (idx + 1) % tabs.length;
    else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = tabs.length - 1;

    if (nextIdx !== -1) {
      e.preventDefault();
      const target = tabs[nextIdx];
      if (target) {
        onChange(target.id);
        refs.current[nextIdx]?.focus();
      }
    }
  };

  return (
    <div>
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="flex flex-wrap items-center gap-1.5 border-b border-border pb-2"
      >
        {tabs.map((tab, idx) => {
          const selected = tab.id === activeId;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                refs.current[idx] = el;
              }}
              id={`${baseId}-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              onClick={() => onChange(tab.id)}
              className={[
                "inline-flex items-center gap-2 rounded-control px-3.5 py-2 text-label transition-colors duration-state focus-ring",
                selected
                  ? "bg-surface-2 text-fg border border-border-strong shadow-flat"
                  : "text-fg-muted hover:text-fg hover:bg-surface-2/60 border border-transparent",
              ].join(" ")}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined ? (
                <span
                  className={[
                    "rounded-full px-1.5 py-0.5 font-mono text-mono tabular-nums",
                    selected ? "bg-accent-soft text-accent" : "bg-surface-3 text-fg-muted",
                  ].join(" ")}
                >
                  {tab.count}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      <div
        id={`${baseId}-panel-${activeId}`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${activeId}`}
        className="pt-4"
      >
        {children}
      </div>
    </div>
  );
}
