"use client";

import React from "react";
import { Segmented } from "@/components/ui/Segmented";
import { useT } from "@/lib/i18n/useT";
import { useTheme } from "@/lib/theme/ThemeProvider";
import type { ThemeChoice } from "@/lib/theme/themeScript";

export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  const { t } = useT();

  const options: readonly { value: ThemeChoice; label: string }[] = [
    { value: "system", label: t("theme.system") },
    { value: "light", label: t("theme.light") },
    { value: "dark", label: t("theme.dark") },
  ];

  return (
    <Segmented
      ariaLabel={t("header.theme")}
      size="sm"
      value={theme}
      options={options}
      onChange={setTheme}
    />
  );
}
