"use client";

import { useRouter } from "next/navigation";
import React from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import type { DictionaryKey } from "@/lib/i18n/I18nProvider";
import { useT } from "@/lib/i18n/useT";
import { getMonthToneMeta } from "@/lib/monthTone";
import { useReview } from "@/lib/state/ReviewProvider";
import type { MonthReview } from "@/types/findings";
import { CitationList } from "./CitationList";

export function MonthTile({
  review,
  expanded,
  onToggle,
  showEmoji = true,
  allowChallenge = true,
}: {
  review: MonthReview;
  expanded: boolean;
  onToggle: () => void;
  showEmoji?: boolean;
  allowChallenge?: boolean;
}) {
  const { locale, t } = useT();
  const { mode, setChallengeTarget } = useReview();
  const router = useRouter();

  const meta = getMonthToneMeta(review.tone, mode, locale);
  const monthName = t(`month.full.${review.month}` as DictionaryKey);

  const handleChallenge = (e: React.MouseEvent) => {
    e.stopPropagation();
    setChallengeTarget({ kind: "month", month: review.month });
    router.push("/ask");
  };

  return (
    <div
      className={[
        "flex flex-col justify-between rounded-card border p-3.5 transition-colors duration-state",
        expanded
          ? "border-accent bg-surface-1 shadow-raised"
          : "border-border bg-surface-1/80 hover:border-border-strong hover:bg-surface-1",
      ].join(" ")}
    >
      <button
        type="button"
        aria-expanded={expanded}
        onClick={onToggle}
        className="w-full text-left rounded-control focus-ring"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-display text-label font-bold text-fg">{monthName}</span>
          {showEmoji ? (
            <span role="img" aria-label={meta.label} className="text-lg leading-none">
              {meta.emoji}
            </span>
          ) : null}
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <Badge variant={meta.badgeVariant}>{meta.label}</Badge>
          {review.energy !== null ? (
            <span className="font-mono text-mono text-fg-muted tabular-nums">
              {review.energy.toFixed(1)}/10
            </span>
          ) : null}
        </div>

        <p className="mt-2 text-label font-medium text-fg">{meta.encouragement}</p>
        {review.note ? (
          <p className="mt-1 text-mono text-fg-muted line-clamp-3">{review.note}</p>
        ) : null}
      </button>

      {expanded ? (
        <div className="mt-3 border-t border-border pt-3 space-y-2.5">
          <CitationList citations={review.citations} collapsible={false} defaultOpen />
          {allowChallenge ? (
            <Button size="sm" variant="ghost" onClick={handleChallenge}>
              {t("insights.challengeMonth")}
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
