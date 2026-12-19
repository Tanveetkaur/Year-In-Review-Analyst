"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import React from "react";
import { Button } from "@/components/ui/Button";
import { useT } from "@/lib/i18n/useT";
import { useReview } from "@/lib/state/ReviewProvider";
import { BrandMark } from "./BrandMark";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { ThemeSwitcher } from "./ThemeSwitcher";

export function AppHeader() {
  const { t } = useT();
  const { items, pastedContext, analysis, resetAll } = useReview();
  const router = useRouter();

  const hasData = items.length > 0 || pastedContext.trim().length > 0 || analysis !== null;

  const handleStartOver = () => {
    if (typeof window !== "undefined" && !window.confirm(t("header.startOverConfirm"))) {
      return;
    }
    resetAll();
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-canvas/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="group inline-flex items-center gap-3 rounded-control focus-ring"
        >
          <BrandMark className="h-9 w-9 shrink-0 transition-transform duration-state group-hover:scale-[1.03]" />
          <div>
            <span className="block font-display text-h3 leading-tight text-fg">
              {t("app.name")}
            </span>
            <span className="hidden text-mono text-fg-muted sm:block">
              {t("app.tagline")}
            </span>
          </div>
        </Link>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <LanguageSwitcher />
          <ThemeSwitcher />
          {hasData ? (
            <Button variant="ghost" size="sm" onClick={handleStartOver}>
              {t("header.startOver")}
            </Button>
          ) : null}
        </div>
      </div>
    </header>
  );
}
