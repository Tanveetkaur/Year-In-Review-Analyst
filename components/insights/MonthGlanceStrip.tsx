"use client";

import React, { useState } from "react";
import { useT } from "@/lib/i18n/useT";
import type { MonthReview } from "@/types/findings";
import { MonthTile } from "./MonthTile";

export function MonthGlanceStrip({
  months,
  selectedMonth,
  onSelectMonth,
  showEmoji = true,
  allowChallenge = true,
  heading,
  subtitle,
}: {
  months: MonthReview[];
  selectedMonth?: number | null;
  onSelectMonth?: (month: number | null) => void;
  showEmoji?: boolean;
  allowChallenge?: boolean;
  heading?: string;
  subtitle?: string;
}) {
  const { t } = useT();
  const [internalSelected, setInternalSelected] = useState<number | null>(null);

  const active = selectedMonth !== undefined ? selectedMonth : internalSelected;
  const toggle = (m: number) => {
    const next = active === m ? null : m;
    if (onSelectMonth) onSelectMonth(next);
    else setInternalSelected(next);
  };

  return (
    <section aria-label={heading ?? t("insights.glanceTitle")}>
      <div className="mb-3">
        <h2 className="font-display text-h2 text-fg">{heading ?? t("insights.glanceTitle")}</h2>
        {subtitle !== "" ? (
          <p className="mt-0.5 text-mono text-fg-muted">{subtitle ?? t("insights.glanceSubtitle")}</p>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {months.map((m) => (
          <MonthTile
            key={m.month}
            review={m}
            expanded={active === m.month}
            onToggle={() => toggle(m.month)}
            showEmoji={showEmoji}
            allowChallenge={allowChallenge}
          />
        ))}
      </div>
    </section>
  );
}
