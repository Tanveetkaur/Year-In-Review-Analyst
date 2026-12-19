"use client";

import { useRouter } from "next/navigation";
import React from "react";
import { Button } from "@/components/ui/Button";
import { useT } from "@/lib/i18n/useT";
import { useReview } from "@/lib/state/ReviewProvider";
import { SampleDatasetButton } from "./SampleDatasetButton";

export function AnalyzeBar() {
  const { t } = useT();
  const router = useRouter();
  const { readySources, items, busy, analyzeYear } = useReview();

  const stillParsing = items.some((it) => it.status === "validating" || it.status === "parsing");
  const canAnalyze = readySources.length > 0 && !stillParsing && !busy.analyze;

  const phaseText =
    busy.analyzePhase === 1
      ? t("upload.phase.1")
      : busy.analyzePhase === 2
        ? t("upload.phase.2")
        : t("upload.phase.3");

  const handleAnalyze = async () => {
    const ok = await analyzeYear();
    if (ok) router.push("/insights");
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-col gap-2.5 sm:flex-row lg:flex-col">
        <Button
          variant="primary"
          size="lg"
          fullWidth
          loading={busy.analyze}
          disabled={!canAnalyze}
          onClick={() => void handleAnalyze()}
        >
          {busy.analyze ? t("upload.analyzingCta") : t("upload.analyzeCta")}
        </Button>
        <SampleDatasetButton fullWidth />
      </div>

      {busy.analyze ? (
        <p aria-live="polite" className="text-center font-mono text-mono text-accent">
          {phaseText}
        </p>
      ) : readySources.length === 0 ? (
        <p className="text-center text-mono text-fg-muted">{t("upload.disabledReason")}</p>
      ) : null}
    </div>
  );
}
