"use client";

import React from "react";
import { Card } from "@/components/ui/Card";
import { useT } from "@/lib/i18n/useT";
import type { Analysis } from "@/types/findings";
import { EvidenceBadge } from "./EvidenceBadge";

export function SummaryHero({ analysis }: { analysis: Analysis }) {
  const { t } = useT();

  return (
    <Card variant="panel" className="p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="font-mono text-mono font-semibold uppercase tracking-wider text-accent">
          {t("insights.heroEyebrow")}
        </span>
        <div className="flex items-center gap-2">
          <span className="text-mono text-fg-muted">{t("insights.coverageLabel")}:</span>
          <EvidenceBadge strength={analysis.evidenceCoverage} />
        </div>
      </div>

      <h1 className="mt-3 font-display text-display-md sm:text-display-lg text-fg">
        {analysis.headline}
      </h1>

      <p className="mt-3 max-w-4xl text-body text-fg-muted leading-relaxed">
        {analysis.overview}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-3 rounded-control border border-border bg-surface-2/70 px-3.5 py-2.5 text-mono text-fg-muted">
        <span>{analysis.coverageNote}</span>
        {analysis.droppedCitations > 0 ? (
          <span className="text-warning">
            · {t("insights.droppedNote", { count: analysis.droppedCitations })}
          </span>
        ) : null}
      </div>
    </Card>
  );
}
