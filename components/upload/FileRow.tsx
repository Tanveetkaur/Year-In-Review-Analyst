"use client";

import React from "react";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { Switch } from "@/components/ui/Switch";
import type { DictionaryKey } from "@/lib/i18n/I18nProvider";
import { useT } from "@/lib/i18n/useT";
import { describeSource } from "@/lib/parsers";
import { useReview, type UploadItem } from "@/lib/state/ReviewProvider";
import { formatBytes } from "@/lib/validation/files";

const EXT_TINT: Record<string, string> = {
  csv: "bg-accent-soft text-accent border-accent/30",
  ics: "bg-indigo-soft text-indigo border-indigo/30",
  pdf: "bg-danger-soft text-danger border-danger/30",
  json: "bg-warning-soft text-warning border-warning/30",
  md: "bg-info-soft text-info border-info/30",
  docx: "bg-info-soft text-info border-info/30",
  txt: "bg-surface-3 text-fg border-border-strong",
};

export function FileRow({ item }: { item: UploadItem }) {
  const { t } = useT();
  const { toggleFilePrivate, removeFile, retryFile } = useReview();

  const isError = item.status === "error";
  const isBusy = item.status === "validating" || item.status === "parsing";

  const stat = item.parsed ? describeSource(item.parsed) : null;
  const errorMessage =
    isError && item.errorCode
      ? t(`fileError.${item.errorCode}` as DictionaryKey, item.errorParams)
      : null;

  const tint = EXT_TINT[item.ext] ?? EXT_TINT.txt;

  return (
    <li
      className={[
        "flex flex-col gap-2 rounded-card border p-3 transition-colors duration-state",
        isError
          ? "border-danger/50 bg-danger-soft/35"
          : "border-border bg-surface-2/60 hover:bg-surface-2",
      ].join(" ")}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span
            aria-hidden="true"
            className={`flex h-9 w-11 shrink-0 items-center justify-center rounded-control border font-mono text-mono font-semibold uppercase ${tint}`}
          >
            {item.ext ? item.ext.slice(0, 4) : "FILE"}
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <p className="truncate font-mono text-label text-fg" title={item.fileName}>
                {item.fileName}
              </p>
              {item.isPrivate ? (
                <span
                  aria-hidden="true"
                  className="inline-flex items-center text-warning"
                  title={t("upload.private")}
                >
                  <svg viewBox="0 0 16 16" fill="currentColor" className="h-3.5 w-3.5">
                    <path
                      fillRule="evenodd"
                      d="M8 1a3.5 3.5 0 0 0-3.5 3.5V7A1.5 1.5 0 0 0 3 8.5v5A1.5 1.5 0 0 0 4.5 15h7a1.5 1.5 0 0 0 1.5-1.5v-5A1.5 1.5 0 0 0 11.5 7V4.5A3.5 3.5 0 0 0 8 1Zm2 6V4.5a2 2 0 1 0-4 0V7h4Z"
                      clipRule="evenodd"
                    />
                  </svg>
                </span>
              ) : null}
            </div>

            <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-mono text-fg-muted tabular-nums">
              <span>{formatBytes(item.size)}</span>
              <span aria-hidden="true">·</span>
              {isBusy ? (
                <span className="inline-flex items-center gap-1.5 text-info">
                  <Spinner className="h-3 w-3" />
                  {t(item.status === "validating" ? "upload.status.validating" : "upload.status.parsing")}
                </span>
              ) : isError ? (
                <span className="font-sans font-medium text-danger">{t("upload.status.error")}</span>
              ) : stat ? (
                <span>
                  {t(stat.key, { count: stat.count })} · {t("upload.status.ready")}
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {!isError ? (
            <Switch
              size="sm"
              checked={item.isPrivate}
              onChange={() => toggleFilePrivate(item.id)}
              label={t("upload.private")}
              ariaLabel={t("upload.privateAria", { name: item.fileName })}
            />
          ) : item.rawFile ? (
            <Button size="sm" variant="secondary" onClick={() => void retryFile(item.id)}>
              {t("upload.retry")}
            </Button>
          ) : null}

          <button
            type="button"
            aria-label={`${t("upload.remove")} ${item.fileName}`}
            onClick={() => removeFile(item.id)}
            className="rounded-control p-1.5 text-fg-muted transition-colors duration-state hover:bg-surface-3 hover:text-danger focus-ring"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
              <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
            </svg>
          </button>
        </div>
      </div>

      {errorMessage ? (
        <p role="alert" className="text-mono text-danger">
          {errorMessage}
        </p>
      ) : null}
    </li>
  );
}
