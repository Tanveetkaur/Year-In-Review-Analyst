"use client";

import React from "react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { useT } from "@/lib/i18n/useT";
import type { Finding, PlanItem } from "@/types/findings";

export function PlanCard({
  item,
  findingsById,
}: {
  item: PlanItem;
  findingsById: ReadonlyMap<string, Finding>;
}) {
  const { t } = useT();

  return (
    <Card variant="raised" className="flex flex-col justify-between p-5 sm:p-6">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant="emerald" mono>
            {item.quarter}
          </Badge>
          <span className="font-mono text-mono text-fg-muted">{item.cadence}</span>
        </div>

        <h3 className="mt-3 font-display text-h3 text-fg">{item.title}</h3>
        <p className="mt-2 text-body text-fg-muted leading-relaxed">{item.why}</p>

        <dl className="mt-4 grid grid-cols-1 gap-3 rounded-card border border-border bg-surface-2/70 p-3.5 sm:grid-cols-2">
          <div>
            <dt className="font-mono text-mono font-semibold uppercase tracking-wide text-accent">
              {t("plan.firstStep")}
            </dt>
            <dd className="mt-1 text-label text-fg">{item.firstStep}</dd>
          </div>
          <div>
            <dt className="font-mono text-mono font-semibold uppercase tracking-wide text-indigo">
              {t("plan.successSignal")}
            </dt>
            <dd className="mt-1 text-label text-fg">{item.successSignal}</dd>
          </div>
        </dl>
      </div>

      {item.findingIds.length > 0 ? (
        <div className="mt-4 border-t border-border/70 pt-3">
          <span className="block font-mono text-mono text-fg-muted mb-1.5">
            {t("plan.linkedFindings")}:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {item.findingIds.map((fid) => {
              const found = findingsById.get(fid);
              return (
                <Badge key={fid} variant="neutral">
                  {found ? found.title : fid}
                </Badge>
              );
            })}
          </div>
        </div>
      ) : null}
    </Card>
  );
}
