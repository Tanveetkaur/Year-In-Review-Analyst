"use client";

import React, { useId } from "react";
import { useT } from "@/lib/i18n/useT";
import { useReview } from "@/lib/state/ReviewProvider";
import { LIMITS } from "@/lib/validation/files";

export function ContextFields() {
  const { t } = useT();
  const { pastedContext, setPastedContext } = useReview();
  const id = useId();

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <label htmlFor={id} className="text-label text-fg">
          {t("upload.contextLabel")}
        </label>
        <span className="font-mono text-mono text-fg-muted tabular-nums">
          {pastedContext.length.toLocaleString()} / {LIMITS.maxContextChars.toLocaleString()}
        </span>
      </div>
      <textarea
        id={id}
        rows={3}
        value={pastedContext}
        onChange={(e) => setPastedContext(e.target.value)}
        placeholder={t("upload.contextPlaceholder")}
        className="w-full rounded-control border border-border bg-surface-2 px-3 py-2 text-body text-fg placeholder:text-fg-muted/75 transition-colors duration-state hover:border-border-strong focus-ring"
      />
    </div>
  );
}
