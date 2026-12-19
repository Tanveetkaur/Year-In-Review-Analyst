"use client";

import React, { useRef, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { useT } from "@/lib/i18n/useT";
import { useReview } from "@/lib/state/ReviewProvider";
import { ALLOWED_EXTENSIONS } from "@/types/corpus";

export function Dropzone() {
  const { t } = useT();
  const { addFiles, busy } = useReview();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const openPicker = () => {
    if (!busy.analyze) inputRef.current?.click();
  };

  const handleDrop = (e: React.DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (busy.analyze) return;
    if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
      void addFiles(e.dataTransfer.files);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      void addFiles(e.target.files);
      e.target.value = "";
    }
  };

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ALLOWED_EXTENSIONS.map((ext) => `.${ext}`).join(",")}
        onChange={handleFileChange}
        className="sr-only"
        tabIndex={-1}
      />
      <button
        type="button"
        onClick={openPicker}
        onDragEnter={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        disabled={busy.analyze}
        className={[
          "group flex w-full flex-col items-center justify-center rounded-card border-2 border-dashed px-5 py-7 text-center transition-all duration-state focus-ring",
          dragOver
            ? "border-accent bg-accent-soft/40"
            : "border-border-strong bg-surface-2/60 hover:border-accent/70 hover:bg-surface-2",
          busy.analyze ? "opacity-60 cursor-not-allowed" : "cursor-pointer",
        ].join(" ")}
      >
        <span className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface-1 text-accent shadow-flat transition-transform duration-state group-hover:scale-105">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
            <path d="M12 16V4m0 0-4 4m4-4 4 4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M4 16.5v1.25A2.25 2.25 0 0 0 6.25 20h11.5A2.25 2.25 0 0 0 20 17.75V16.5" strokeLinecap="round" />
          </svg>
        </span>

        <span className="font-display text-h3 text-fg">
          {dragOver ? t("upload.dropActive") : t("upload.dropTitle")}
        </span>

        <span className="mt-1.5 font-mono text-mono text-fg-muted tabular-nums">
          {t("upload.limits")}
        </span>

        <span className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
          {ALLOWED_EXTENSIONS.map((ext) => (
            <Badge key={ext} variant="neutral" mono>
              .{ext}
            </Badge>
          ))}
        </span>
      </button>
    </div>
  );
}
