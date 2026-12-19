"use client";

import { useRouter } from "next/navigation";
import React from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useT } from "@/lib/i18n/useT";
import { useReview } from "@/lib/state/ReviewProvider";
import type { Finding } from "@/types/findings";
import { CitationList } from "./CitationList";
import { EvidenceBadge } from "./EvidenceBadge";

export function FindingCard({ finding }: { finding: Finding }) {
  const { t } = useT();
  const { setFindingStatus, setChallengeTarget } = useReview();
  const router = useRouter();

  const isAccepted = finding.status === "accepted";
  const isRejected = finding.status === "rejected";
  const latestRevision = finding.revisions[finding.revisions.length - 1];

  const handleChallenge = () => {
    setChallengeTarget({ kind: "finding", findingId: finding.id });
    router.push("/ask");
  };

  return (
    <Card
      variant="raised"
      className={[
        "p-5 transition-colors duration-state",
        isAccepted
          ? "border-accent/60"
          : isRejected
            ? "opacity-65 border-border"
            : "",
      ].join(" ")}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <EvidenceBadge strength={finding.evidenceStrength} />
          {latestRevision ? (
            <Badge variant="info">
              {t(`ask.verdict.${latestRevision.verdict}`)}
            </Badge>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            size="sm"
            variant={isAccepted ? "primary" : "secondary"}
            aria-pressed={isAccepted}
            onClick={() => setFindingStatus(finding.id, isAccepted ? "pending" : "accepted")}
          >
            {isAccepted ? t("insights.accepted") : t("insights.accept")}
          </Button>
          <Button
            size="sm"
            variant={isRejected ? "danger" : "ghost"}
            aria-pressed={isRejected}
            onClick={() => setFindingStatus(finding.id, isRejected ? "pending" : "rejected")}
          >
            {isRejected ? t("insights.rejected") : t("insights.reject")}
          </Button>
          <Button size="sm" variant="secondary" onClick={handleChallenge}>
            {t("insights.challenge")}
          </Button>
        </div>
      </div>

      <h3 className="mt-3 font-display text-h3 text-fg">{finding.title}</h3>
      <p className="mt-1.5 text-body text-fg-muted leading-relaxed whitespace-pre-line">
        {finding.insight}
      </p>

      {finding.caveat ? (
        <div
          className={[
            "mt-3 rounded-control border px-3 py-2 text-mono",
            finding.evidenceStrength === "thin"
              ? "border-warning/40 bg-warning-soft/50 text-fg"
              : "border-border bg-surface-2/60 text-fg-muted",
          ].join(" ")}
        >
          <span className="font-semibold text-warning">{t("insights.caveatLabel")}: </span>
          <span>{finding.caveat}</span>
        </div>
      ) : null}

      <div className="mt-3 pt-2 border-t border-border/70">
        <CitationList citations={finding.citations} defaultOpen={finding.evidenceStrength === "thin"} />
      </div>
    </Card>
  );
}
