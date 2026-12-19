"use client";

import React from "react";
import { useT } from "@/lib/i18n/useT";
import { useReview } from "@/lib/state/ReviewProvider";
import { formatBytes, LIMITS } from "@/lib/validation/files";

export function StorageMeter() {
  const { t } = useT();
  const { items, totalBytes } = useReview();

  const byteRatio = totalBytes / LIMITS.maxTotalBytes;
  const fileRatio = items.length / LIMITS.maxFiles;
  const peak = Math.max(byteRatio, fileRatio);
  const pct = Math.min(100, Math.round(byteRatio * 100));

  const barColor =
    peak >= 1 ? "bg-danger" : peak >= 0.8 ? "bg-warning" : "bg-accent-strong";

  return (
    <div className="rounded-control border border-border bg-surface-2/60 px-3.5 py-2.5">
      <div className="flex items-center justify-between font-mono text-mono text-fg-muted tabular-nums">
        <span>
          {t("upload.storageUsed", {
            used: formatBytes(totalBytes),
            limit: formatBytes(LIMITS.maxTotalBytes),
            files: items.length,
            maxFiles: LIMITS.maxFiles,
          })}
        </span>
        <span>{pct}%</span>
      </div>
      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-3">
        <div
          className={`h-full rounded-full transition-all duration-enter ${barColor}`}
          style={{ width: `${Math.max(items.length > 0 ? 3 : 0, pct)}%` }}
        />
      </div>
    </div>
  );
}
