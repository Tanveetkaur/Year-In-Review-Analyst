"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { DictionaryKey } from "@/lib/i18n/I18nProvider";
import { useT } from "@/lib/i18n/useT";
import { getMonthToneMeta } from "@/lib/monthTone";
import { useReview } from "@/lib/state/ReviewProvider";
import type { MonthReview } from "@/types/findings";

export function CadenceChart({
  months,
  onSelectMonth,
}: {
  months: MonthReview[];
  onSelectMonth?: (month: number) => void;
}) {
  const { locale, t } = useT();
  const { mode } = useReview();
  const [tableView, setTableView] = useState(false);

  return (
    <Card variant="raised" className="p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-h2 text-fg">{t("insights.cadenceTitle")}</h2>
          <p className="mt-0.5 text-mono text-fg-muted">{t("insights.cadenceSubtitle")}</p>
        </div>
        <Button size="sm" variant="secondary" onClick={() => setTableView((v) => !v)}>
          {tableView ? t("insights.showChart") : t("insights.showTable")}
        </Button>
      </div>

      {tableView ? (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-label">
            <thead>
              <tr className="border-b border-border text-mono text-fg-muted">
                <th scope="col" className="py-2 pr-3">{t("insights.tableMonth")}</th>
                <th scope="col" className="py-2 pr-3">{t("insights.tableTone")}</th>
                <th scope="col" className="py-2 pr-3 font-mono">{t("insights.tableEnergy")}</th>
                <th scope="col" className="py-2">{t("insights.tableNote")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {months.map((m) => {
                const meta = getMonthToneMeta(m.tone, mode, locale);
                const fullName = t(`month.full.${m.month}` as DictionaryKey);
                return (
                  <tr key={m.month}>
                    <td className="py-2 pr-3 font-medium text-fg">{fullName}</td>
                    <td className="py-2 pr-3">
                      <span role="img" aria-label={meta.label} className="mr-1.5">
                        {meta.emoji}
                      </span>
                      <span>{meta.label}</span>
                    </td>
                    <td className="py-2 pr-3 font-mono tabular-nums text-fg">
                      {m.energy !== null ? `${m.energy.toFixed(1)} / 10` : "—"}
                    </td>
                    <td className="py-2 text-fg-muted">{m.note || meta.encouragement}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-12 items-end gap-1.5 sm:gap-3 h-52 pt-6">
          {months.map((m) => {
            const meta = getMonthToneMeta(m.tone, mode, locale);
            const shortName = t(`month.short.${m.month}` as DictionaryKey);
            const fullName = t(`month.full.${m.month}` as DictionaryKey);
            const pct = m.energy !== null ? Math.max(10, Math.round((m.energy / 10) * 100)) : 8;
            const barClass =
              m.tone === "insufficient"
                ? "bg-surface-3 border border-dashed border-border-strong"
                : "bg-indigo hover:brightness-110";

            return (
              <button
                key={m.month}
                type="button"
                onClick={() => onSelectMonth?.(m.month)}
                aria-label={`${fullName}: ${meta.label}${m.energy !== null ? `, ${m.energy.toFixed(1)}/10` : ""}`}
                className="group flex h-full flex-col items-center justify-end gap-1.5 rounded-control px-0.5 focus-ring"
              >
                <span role="img" aria-label={meta.label} className="text-base leading-none">
                  {meta.emoji}
                </span>
                <span className="font-mono text-[11px] text-fg-muted tabular-nums">
                  {m.energy !== null ? m.energy.toFixed(1) : "—"}
                </span>
                <div className="flex w-full flex-1 items-end justify-center">
                  <div
                    className={`w-full max-w-[30px] rounded-t-[6px] transition-all duration-enter ${barClass}`}
                    style={{ height: `${pct}%` }}
                  />
                </div>
                <span className="font-mono text-mono text-fg-muted group-hover:text-fg">
                  {shortName}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </Card>
  );
}
