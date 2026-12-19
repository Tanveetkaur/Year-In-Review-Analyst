"use client";

import React from "react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import type { DictionaryKey } from "@/lib/i18n/I18nProvider";
import { useT } from "@/lib/i18n/useT";
import { getMonthToneMeta } from "@/lib/monthTone";
import { useReview } from "@/lib/state/ReviewProvider";

export function FindingStatusList() {
  const { locale, t } = useT();
  const {
    analysis,
    mode,
    challengeTarget,
    setChallengeTarget,
    setFindingStatus,
  } = useReview();

  if (!analysis) return null;

  return (
    <div className="space-y-4">
      <Card variant="flat" className="p-4">
        <h2 className="font-display text-h3 text-fg">{t("ask.findingsList")}</h2>
        <ul className="mt-3 space-y-2">
          {analysis.findings.map((f) => {
            const selected =
              challengeTarget?.kind === "finding" && challengeTarget.findingId === f.id;
            const statusVariant =
              f.status === "accepted"
                ? "emerald"
                : f.status === "rejected"
                  ? "crimson"
                  : "muted";
            const statusText =
              f.status === "accepted"
                ? t("insights.accepted")
                : f.status === "rejected"
                  ? t("insights.rejected")
                  : t("insights.challenge");

            return (
              <li
                key={f.id}
                className={[
                  "rounded-control border p-2.5 transition-colors duration-state",
                  selected
                    ? "border-accent bg-accent-soft/30"
                    : "border-border bg-surface-2/60 hover:border-border-strong",
                ].join(" ")}
              >
                <button
                  type="button"
                  onClick={() =>
                    setChallengeTarget(
                      selected ? null : { kind: "finding", findingId: f.id },
                    )
                  }
                  className="w-full text-left rounded-control focus-ring"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-label font-semibold text-fg">
                      {f.title}
                    </span>
                    <Badge variant={statusVariant}>{statusText}</Badge>
                  </div>
                  <p className="mt-1 line-clamp-2 text-mono text-fg-muted">{f.insight}</p>
                </button>

                <div className="mt-2 flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-pressed={f.status === "accepted"}
                    onClick={() =>
                      setFindingStatus(f.id, f.status === "accepted" ? "pending" : "accepted")
                    }
                    className={[
                      "rounded-control border px-2 py-0.5 font-mono text-mono transition-colors duration-state focus-ring",
                      f.status === "accepted"
                        ? "border-accent bg-accent-strong text-accent-on font-semibold"
                        : "border-border bg-surface-1 text-fg-muted hover:text-fg",
                    ].join(" ")}
                  >
                    {t("insights.accept")}
                  </button>
                  <button
                    type="button"
                    aria-pressed={f.status === "rejected"}
                    onClick={() =>
                      setFindingStatus(f.id, f.status === "rejected" ? "pending" : "rejected")
                    }
                    className={[
                      "rounded-control border px-2 py-0.5 font-mono text-mono transition-colors duration-state focus-ring",
                      f.status === "rejected"
                        ? "border-danger/50 bg-danger-soft text-danger font-semibold"
                        : "border-border bg-surface-1 text-fg-muted hover:text-fg",
                    ].join(" ")}
                  >
                    {t("insights.reject")}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card variant="flat" className="p-4">
        <h2 className="font-display text-h3 text-fg">{t("ask.monthsList")}</h2>
        <div className="mt-3 grid grid-cols-4 gap-1.5">
          {analysis.months.map((m) => {
            const meta = getMonthToneMeta(m.tone, mode, locale);
            const shortName = t(`month.short.${m.month}` as DictionaryKey);
            const selected =
              challengeTarget?.kind === "month" && challengeTarget.month === m.month;

            return (
              <button
                key={m.month}
                type="button"
                aria-pressed={selected}
                onClick={() =>
                  setChallengeTarget(selected ? null : { kind: "month", month: m.month })
                }
                className={[
                  "flex items-center justify-center gap-1 rounded-control border px-2 py-1.5 font-mono text-mono transition-colors duration-state focus-ring",
                  selected
                    ? "border-accent bg-accent-soft text-accent font-semibold"
                    : "border-border bg-surface-2/70 text-fg hover:border-border-strong",
                ].join(" ")}
              >
                <span role="img" aria-label={meta.label}>
                  {meta.emoji}
                </span>
                <span>{shortName}</span>
              </button>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
