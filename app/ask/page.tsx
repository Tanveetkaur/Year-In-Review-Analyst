"use client";

import Link from "next/link";
import React from "react";
import { FindingStatusList } from "@/components/ask/FindingStatusList";
import { Thread } from "@/components/ask/Thread";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { useT } from "@/lib/i18n/useT";
import { useReview } from "@/lib/state/ReviewProvider";

export default function AskPage() {
  const { t } = useT();
  const { analysis, acceptedFindings, planFindings } = useReview();

  return (
    <div className="space-y-6 animate-fade-up">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-3xl">
          <h1 className="font-display text-display-md text-fg">{t("ask.title")}</h1>
          <p className="mt-1.5 text-body text-fg-muted">{t("ask.subtitle")}</p>
        </div>

        {analysis ? (
          <div className="flex flex-wrap items-center gap-2.5">
            <Link href="/plan" className="focus-ring rounded-control">
              <Button variant="primary">
                {acceptedFindings.length > 0
                  ? t("insights.nextPlan", { count: acceptedFindings.length })
                  : t("insights.nextPlanAll", { count: planFindings.length })}
              </Button>
            </Link>
            <Link href="/story" className="focus-ring rounded-control">
              <Button variant="secondary">{t("step.5.label")}</Button>
            </Link>
          </div>
        ) : null}
      </header>

      {!analysis ? (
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
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          <aside className="lg:col-span-5">
            <FindingStatusList />
          </aside>
          <section className="lg:col-span-7">
            <Thread />
          </section>
        </div>
      )}
    </div>
  );
}
