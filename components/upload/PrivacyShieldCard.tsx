"use client";

import React from "react";
import { Switch } from "@/components/ui/Switch";
import { useT } from "@/lib/i18n/useT";
import { useReview } from "@/lib/state/ReviewProvider";

export function PrivacyShieldCard() {
  const { t } = useT();
  const { privacyShield, setPrivacyShield, readySources } = useReview();

  const totalCount = readySources.length;
  const privateCount = readySources.filter(
    (s) => s.isPrivate || (privacyShield && s.kind === "context"),
  ).length;

  return (
    <div className="rounded-card border border-border bg-surface-2/80 p-3.5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className={`flex h-7 w-7 items-center justify-center rounded-control ${
              privacyShield ? "bg-accent-soft text-accent" : "bg-warning-soft text-warning"
            }`}
          >
            <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
              <path
                fillRule="evenodd"
                d="M9.661 2.237a.531.531 0 0 1 .678 0 11.947 11.947 0 0 0 7.078 2.749.5.5 0 0 1 .479.425c.069.52.104 1.05.104 1.59 0 5.162-3.26 9.563-7.834 11.256a.48.48 0 0 1-.332 0C5.26 16.564 2 12.163 2 7c0-.538.035-1.069.104-1.589a.5.5 0 0 1 .48-.425 11.947 11.947 0 0 0 7.077-2.75Z"
                clipRule="evenodd"
              />
            </svg>
          </span>
          <span className="text-label font-semibold text-fg">{t("upload.shieldTitle")}</span>
        </div>
        <Switch
          checked={privacyShield}
          onChange={setPrivacyShield}
          ariaLabel={t("upload.shieldSwitchAria")}
        />
      </div>

      <p className="mt-2 text-mono text-fg-muted">
        {privacyShield ? t("upload.shieldOnDesc") : t("upload.shieldOffDesc")}
      </p>

      <p className="mt-2 rounded-control border border-border bg-surface-1 px-2.5 py-1.5 font-mono text-mono text-fg tabular-nums">
        {t("upload.shieldSummary", {
          privateCount,
          totalCount,
          piiState: privacyShield ? t("upload.piiOn") : t("upload.piiOff"),
        })}
      </p>
    </div>
  );
}
