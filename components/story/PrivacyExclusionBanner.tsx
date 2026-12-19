"use client";

import React from "react";
import { useT } from "@/lib/i18n/useT";

export function PrivacyExclusionBanner({
  excluded,
  redactions,
}: {
  excluded: { id: string; fileName: string }[];
  redactions: number;
}) {
  const { t } = useT();
  const names = excluded.map((e) => e.fileName).join(", ");

  return (
    <div
      role="region"
      aria-label={t("story.privacyBannerTitle")}
      className="rounded-card border border-accent/40 bg-accent-soft/30 p-4"
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-control bg-accent-strong text-accent-on"
        >
          <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
            <path
              fillRule="evenodd"
              d="M9.661 2.237a.531.531 0 0 1 .678 0 11.947 11.947 0 0 0 7.078 2.749.5.5 0 0 1 .479.425c.069.52.104 1.05.104 1.59 0 5.162-3.26 9.563-7.834 11.256a.48.48 0 0 1-.332 0C5.26 16.564 2 12.163 2 7c0-.538.035-1.069.104-1.589a.5.5 0 0 1 .48-.425 11.947 11.947 0 0 0 7.077-2.75Z"
              clipRule="evenodd"
            />
          </svg>
        </span>

        <div className="space-y-1">
          <p className="text-label font-semibold text-fg">{t("story.privacyBannerTitle")}</p>
          <p className="font-mono text-mono text-fg-muted">
            {excluded.length > 0
              ? t("story.privacyBannerExcluded", { names })
              : t("story.privacyBannerNoneExcluded")}
          </p>
          {redactions > 0 ? (
            <p className="font-mono text-mono text-accent tabular-nums">
              {t("story.privacyBannerRedactions", { count: redactions })}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
