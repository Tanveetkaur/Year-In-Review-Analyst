"use client";

import React, { useId } from "react";
import { LOCALE_LABELS, SUPPORTED_LOCALES, type Locale } from "@/lib/i18n/I18nProvider";
import { useT } from "@/lib/i18n/useT";

export function LanguageSwitcher() {
  const { locale, setLocale, t } = useT();
  const id = useId();

  return (
    <div className="inline-flex items-center">
      <label htmlFor={id} className="sr-only">
        {t("header.language")}
      </label>
      <select
        id={id}
        aria-label={t("header.language")}
        value={locale}
        onChange={(e) => setLocale(e.target.value as Locale)}
        className="rounded-control border border-border bg-surface-2 px-2.5 py-1.5 text-mono font-medium text-fg transition-colors duration-state hover:border-border-strong focus-ring cursor-pointer"
      >
        {SUPPORTED_LOCALES.map((loc) => (
          <option key={loc} value={loc}>
            {LOCALE_LABELS[loc]}
          </option>
        ))}
      </select>
    </div>
  );
}
