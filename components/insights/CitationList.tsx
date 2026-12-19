"use client";

import React, { useState } from "react";
import { useT } from "@/lib/i18n/useT";
import type { Citation } from "@/types/findings";

export function CitationList({
  citations,
  collapsible = true,
  defaultOpen = false,
}: {
  citations: Citation[];
  collapsible?: boolean;
  defaultOpen?: boolean;
}) {
  const { t } = useT();
  const [open, setOpen] = useState(defaultOpen || !collapsible);

  if (citations.length === 0) {
    return (
      <p className="font-mono text-mono text-warning">
        {t("insights.noCitations")}
      </p>
    );
  }

  const listNode = (
    <ul className="mt-2 space-y-1.5">
      {citations.map((c, idx) => {
        const locLabel = t(`locator.${c.locator.kind}`, { value: c.locator.value });
        return (
          <li
            key={`${c.sourceId}-${c.locator.value}-${idx}`}
            className="rounded-control border border-border bg-surface-2/80 px-3 py-2"
          >
            <div className="font-mono text-mono font-semibold text-accent tabular-nums">
              {c.fileName} · {locLabel}
            </div>
            <blockquote className="mt-0.5 text-mono text-fg-muted italic">
              &ldquo;{c.snippet}&rdquo;
            </blockquote>
          </li>
        );
      })}
    </ul>
  );

  if (!collapsible) return listNode;

  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1.5 rounded-control px-2 py-1 font-mono text-mono font-medium text-accent hover:bg-surface-2 focus-ring"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="currentColor"
          className={`h-3.5 w-3.5 transition-transform duration-state ${open ? "rotate-90" : ""}`}
        >
          <path d="M6.22 4.22a.75.75 0 0 1 1.06 0l3.25 3.25a.75.75 0 0 1 0 1.06l-3.25 3.25a.75.75 0 0 1-1.06-1.06L8.94 8 6.22 5.28a.75.75 0 0 1 0-1.06Z" />
        </svg>
        <span>
          {open
            ? t("insights.hideCitations")
            : t("insights.showCitations", { count: citations.length })}
        </span>
      </button>
      {open ? listNode : null}
    </div>
  );
}
