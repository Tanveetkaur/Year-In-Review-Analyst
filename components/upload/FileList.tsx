"use client";

import React from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { useT } from "@/lib/i18n/useT";
import { useReview } from "@/lib/state/ReviewProvider";
import { FileRow } from "./FileRow";
import { SampleDatasetButton } from "./SampleDatasetButton";

export function FileList() {
  const { t } = useT();
  const { items } = useReview();

  if (items.length === 0) {
    return (
      <EmptyState
        title={t("upload.emptyTitle")}
        description={t("upload.emptyBody")}
        action={<SampleDatasetButton />}
      />
    );
  }

  return (
    <ul className="space-y-2.5" aria-label={t("upload.sourcesTitle")}>
      {items.map((item) => (
        <FileRow key={item.id} item={item} />
      ))}
    </ul>
  );
}
