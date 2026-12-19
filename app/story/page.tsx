"use client";

import Link from "next/link";
import React, { useMemo } from "react";
import { PrivacyExclusionBanner } from "@/components/story/PrivacyExclusionBanner";
import { StoryView } from "@/components/story/StoryView";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useT } from "@/lib/i18n/useT";
import { filterCorpus } from "@/lib/privacy/filterCorpus";
import { useReview } from "@/lib/state/ReviewProvider";

export default function StoryPage() {
  const { t } = useT();
  const {
    analysis,
    readySources,
    privacyShield,
    story,
    busy,
    errors,
    clearError,
    generateStory,
  } = useReview();

  const previewFilter = useMemo(
    () => filterCorpus(readySources, { privacyShield }),
    [privacyShield, readySources],
  );

  const canGenerate = analysis !== null && !busy.story;

  return (
    <div className="space-y-6 animate-fade-up">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-3xl">
          <h1 className="font-display text-display-md text-fg">{t("story.title")}</h1>
          <p className="mt-1.5 text-body text-fg-muted">{t("story.subtitle")}</p>
        </div>

        <Button
          variant="primary"
          loading={busy.story}
          disabled={!canGenerate}
          onClick={() => void generateStory(undefined, { force: story !== null })}
        >
          {busy.story
            ? t("story.generating")
            : story
              ? t("story.regenerate")
              : t("story.generate")}
        </Button>
      </header>

      {errors.story ? (
        <Alert
          message={errors.story}
          onRetry={() => void generateStory(undefined, { force: true })}
          retryLabel={t("upload.retry")}
          onDismiss={() => clearError("story")}
        />
      ) : null}

      {busy.story ? (
        <Card variant="panel" className="p-8 space-y-4">
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-32 w-full" />
        </Card>
      ) : story ? (
        <StoryView story={story} />
      ) : !analysis ? (
        <div className="space-y-4">
          <PrivacyExclusionBanner
            excluded={previewFilter.excluded}
            redactions={previewFilter.redactions}
          />
          <EmptyState
            title={t("empty.needAnalysisTitle")}
            description={t("empty.needAnalysisBody")}
            action={
              <Link href="/" className="focus-ring rounded-control">
                <Button variant="primary" size="lg">
                  {t("empty.goToUpload")}
                </Button>
              </Link>
            }
          />
        </div>
      ) : (
        <div className="space-y-4">
          <PrivacyExclusionBanner
            excluded={previewFilter.excluded}
            redactions={previewFilter.redactions}
          />
          <EmptyState
            title={t("story.emptyTitle")}
            description={t("story.emptyBody")}
            action={
              <Button variant="primary" size="lg" onClick={() => void generateStory()}>
                {t("story.generate")}
              </Button>
            }
          />
        </div>
      )}
    </div>
  );
}
