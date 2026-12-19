"use client";

import React from "react";
import { Segmented } from "@/components/ui/Segmented";
import { useT } from "@/lib/i18n/useT";
import { useReview } from "@/lib/state/ReviewProvider";
import type { Mode } from "@/types/corpus";

export function ModeSegmented() {
  const { t } = useT();
  const { mode, setMode } = useReview();

  const options: readonly { value: Mode; label: string }[] = [
    { value: "personal", label: t("upload.mode.personal") },
    { value: "team", label: t("upload.mode.team") },
  ];

  return (
    <div>
      <span className="mb-1.5 block text-label text-fg">{t("upload.modeLabel")}</span>
      <Segmented
        ariaLabel={t("upload.modeLabel")}
        fullWidth
        value={mode}
        options={options}
        onChange={setMode}
      />
      <p className="mt-1.5 text-mono text-fg-muted">
        {mode === "personal" ? t("upload.mode.personalHint") : t("upload.mode.teamHint")}
      </p>
    </div>
  );
}
