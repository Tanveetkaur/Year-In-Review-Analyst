"use client";

import React from "react";
import { useT } from "@/lib/i18n/useT";

export function SkipLink() {
  const { t } = useT();
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-control focus:bg-accent-strong focus:px-3.5 focus:py-2 focus:text-label focus:font-semibold focus:text-accent-on focus-ring"
    >
      {t("app.skipToMain")}
    </a>
  );
}
