"use client";

import { useRouter } from "next/navigation";
import React from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { AnalyzeBar } from "@/components/upload/AnalyzeBar";
import { ContextFields } from "@/components/upload/ContextFields";
import { Dropzone } from "@/components/upload/Dropzone";
import { FileList } from "@/components/upload/FileList";
import { ModeSegmented } from "@/components/upload/ModeSegmented";
import { PrivacyShieldCard } from "@/components/upload/PrivacyShieldCard";
import { QuestionSuggestions } from "@/components/upload/QuestionSuggestions";
import { StorageMeter } from "@/components/upload/StorageMeter";
import { useT } from "@/lib/i18n/useT";
import { useReview } from "@/lib/state/ReviewProvider";

export default function UploadPage() {
  const { t } = useT();
  const router = useRouter();
  const { busy, errors, clearError, analyzeYear, readySources, items } = useReview();

  const stillParsing = items.some((it) => it.status === "validating" || it.status === "parsing");
  const canAnalyze = readySources.length > 0 && !stillParsing && !busy.analyze;

  const handleRetryAnalyze = async () => {
    const ok = await analyzeYear();
    if (ok) router.push("/insights");
  };

  return (
    <div className="space-y-6 pb-20 lg:pb-6 animate-fade-up">
      <header className="max-w-3xl">
        <h1 className="font-display text-display-md sm:text-display-lg text-fg">
          {t("upload.heading")}
        </h1>
        <p className="mt-2 text-body text-fg-muted leading-relaxed">
          {t("upload.subheading")}
        </p>
      </header>

      {errors.analyze ? (
        <Alert
          message={errors.analyze}
          onRetry={() => void handleRetryAnalyze()}
          retryLabel={t("upload.retry")}
          onDismiss={() => clearError("analyze")}
        />
      ) : null}

      {/* Two-column workspace on desktop */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left 7 columns: Sources */}
        <section aria-labelledby="sources-heading" className="lg:col-span-7 space-y-4">
          <Card variant="panel" className="p-5 sm:p-6 space-y-4">
            <div>
              <h2 id="sources-heading" className="font-display text-h2 text-fg">
                {t("upload.sourcesTitle")}
              </h2>
              <p className="mt-0.5 text-mono text-fg-muted">{t("upload.sourcesSubtitle")}</p>
            </div>

            <Dropzone />
            <FileList />
            <StorageMeter />
          </Card>

          {/* Shaped skeleton preview during analysis */}
          {busy.analyze ? (
            <Card variant="flat" className="p-5 space-y-3" aria-hidden="true">
              <Skeleton className="h-6 w-2/3" />
              <Skeleton className="h-4 w-full" />
              <div className="grid grid-cols-3 gap-3 pt-2">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            </Card>
          ) : null}
        </section>

        {/* Right 5 columns: Sticky Analysis Setup */}
        <section
          aria-labelledby="setup-heading"
          className="lg:col-span-5 lg:sticky lg:top-24"
        >
          <Card variant="panel" className="p-5 sm:p-6 space-y-5">
            <h2 id="setup-heading" className="font-display text-h2 text-fg">
              {t("upload.setupTitle")}
            </h2>

            <ModeSegmented />
            <ContextFields />
            <QuestionSuggestions />
            <PrivacyShieldCard />

            <div className="hidden lg:block pt-1">
              <AnalyzeBar />
            </div>
          </Card>
        </section>
      </div>

      {/* Mobile & tablet sticky bottom CTA bar */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-canvas/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-7xl items-center gap-2.5">
          <Button
            variant="primary"
            size="lg"
            fullWidth
            loading={busy.analyze}
            disabled={!canAnalyze}
            onClick={() => void handleRetryAnalyze()}
          >
            {busy.analyze ? t("upload.analyzingCta") : t("upload.analyzeCta")}
          </Button>
        </div>
      </div>
    </div>
  );
}
