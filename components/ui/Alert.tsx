"use client";

import React from "react";
import { Button } from "./Button";

export interface AlertProps {
  variant?: "error" | "warning" | "info";
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  onDismiss?: () => void;
}

const STYLES = {
  error: "bg-danger-soft/80 border-danger/40 text-fg",
  warning: "bg-warning-soft/80 border-warning/40 text-fg",
  info: "bg-info-soft/80 border-info/40 text-fg",
};

const ICON_COLOR = {
  error: "text-danger",
  warning: "text-warning",
  info: "text-info",
};

export function Alert({
  variant = "error",
  title,
  message,
  onRetry,
  retryLabel = "Retry",
  onDismiss,
}: AlertProps) {
  return (
    <div
      role="alert"
      className={`flex flex-wrap items-start justify-between gap-3 rounded-card border p-3.5 ${STYLES[variant]}`}
    >
      <div className="flex items-start gap-2.5 min-w-0 flex-1">
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="currentColor"
          className={`mt-0.5 h-5 w-5 shrink-0 ${ICON_COLOR[variant]}`}
        >
          <path
            fillRule="evenodd"
            d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM9.25 6.5a.75.75 0 0 1 1.5 0v4a.75.75 0 0 1-1.5 0v-4ZM10 13.5a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z"
            clipRule="evenodd"
          />
        </svg>
        <div className="min-w-0">
          {title ? <p className="text-label font-semibold">{title}</p> : null}
          <p className="text-body break-words">{message}</p>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {onRetry ? (
          <Button size="sm" variant="secondary" onClick={onRetry}>
            {retryLabel}
          </Button>
        ) : null}
        {onDismiss ? (
          <button
            type="button"
            aria-label="Dismiss alert"
            onClick={onDismiss}
            className="rounded-control p-1 text-fg-muted hover:text-fg focus-ring"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
              <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
            </svg>
          </button>
        ) : null}
      </div>
    </div>
  );
}
