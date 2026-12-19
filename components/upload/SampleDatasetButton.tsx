"use client";

import React from "react";
import { Button } from "@/components/ui/Button";
import { useT } from "@/lib/i18n/useT";
import { useReview } from "@/lib/state/ReviewProvider";

export function SampleDatasetButton({ variant = "secondary", fullWidth = false }: { variant?: "secondary" | "ghost"; fullWidth?: boolean }) {
  const { t } = useT();
  const { loadSampleDataset, busy } = useReview();

  return (
    <Button
      variant={variant}
      fullWidth={fullWidth}
      disabled={busy.analyze}
      onClick={() => void loadSampleDataset()}
    >
      <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 text-accent">
        <path d="M3.5 4A1.5 1.5 0 0 0 2 5.5v2A1.5 1.5 0 0 0 3.5 9h13A1.5 1.5 0 0 0 18 7.5v-2A1.5 1.5 0 0 0 16.5 4h-13ZM2 12.5A1.5 1.5 0 0 1 3.5 11h13a1.5 1.5 0 0 1 1.5 1.5v2a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 2 14.5v-2Z" />
      </svg>
      <span>{t("upload.loadSample")}</span>
    </Button>
  );
}
