"use client";

import React from "react";
import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import { useT } from "@/lib/i18n/useT";
import type { ChallengeVerdict } from "@/types/findings";

const VERDICT_VARIANT: Record<ChallengeVerdict, BadgeVariant> = {
  revised: "emerald",
  upheld: "indigo",
  withdrawn: "amber",
};

export function ChallengeDiff({
  verdict,
  before,
  after,
}: {
  verdict: ChallengeVerdict;
  before?: string;
  after?: string;
}) {
  const { t } = useT();

  return (
    <div className="mt-3 space-y-2 rounded-control border border-border bg-surface-2/80 p-3">
      <Badge variant={VERDICT_VARIANT[verdict]}>
        {t(`ask.verdict.${verdict}`)}
      </Badge>

      {before ? (
        <div className="text-mono">
          <span className="font-semibold text-fg-muted">{t("ask.before")}: </span>
          <span className="text-fg-muted line-through">{before}</span>
        </div>
      ) : null}

      {after && verdict !== "upheld" ? (
        <div className="text-mono">
          <span className="font-semibold text-accent">{t("ask.after")}: </span>
          <span className="text-fg">{after}</span>
        </div>
      ) : null}
    </div>
  );
}
