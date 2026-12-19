"use client";

import Link from "next/link";
import React, { useMemo } from "react";
import { PlanCard } from "@/components/plan/PlanCard";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useT } from "@/lib/i18n/useT";
import { useReview } from "@/lib/state/ReviewProvider";

export default function PlanPage() {
  const { t } = useT();
  const {
    analysis,
    acceptedFindings,
    planFindings,
    plan,
    busy,
    errors,
    clearError,
    generatePlan,
  } = useReview();

  const findingsById = useMemo(
    () => new Map((analysis?.findings ?? []).map((f) => [f.id, f])),
    [analysis?.findings],
  );

  const canGenerate = planFindings.length > 0 && !busy.plan;

  return (
    <div className="space-y-6 animate-fade-up">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-3xl">
          <h1 className="font-display text-display-md text-fg">{t("plan.title")}</h1>
          <p className="mt-1.5 text-body text-fg-muted">{t("plan.subtitle")}</p>
          {planFindings.length > 0 ? (
            <div className="mt-3">
              <Badge variant="emerald">
                {acceptedFindings.length > 0
                  ? t("plan.basedOnNotice", { count: acceptedFindings.length })
                  : t("plan.basedOnAllNotice", { count: planFindings.length })}
              </Badge>
            </div>
          ) : null}
        </div>

        <Button
          variant="primary"
          loading={busy.plan}
          disabled={!canGenerate}
          onClick={() => void generatePlan({ force: plan !== null })}
        >
          {busy.plan
            ? t("plan.generating")
            : plan
              ? t("plan.regenerate")
              : t("plan.generate")}
        </Button>
      </header>

      {errors.plan ? (
        <Alert
          message={errors.plan}
          onRetry={() => void generatePlan({ force: true })}
          retryLabel={t("upload.retry")}
          onDismiss={() => clearError("plan")}
        />
      ) : null}

      {busy.plan ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {[1, 2, 3].map((k) => (
            <Card key={k} variant="raised" className="p-6 space-y-3">
              <Skeleton className="h-5 w-16" />
              <Skeleton className="h-7 w-2/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-20 w-full" />
            </Card>
          ))}
        </div>
      ) : plan ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {plan.items.map((item, idx) => (
              <PlanCard key={`${item.quarter}-${idx}`} item={item} findingsById={findingsById} />
            ))}
          </div>

          <div className="flex justify-end border-t border-border pt-5">
            <Link href="/story" className="focus-ring rounded-control">
              <Button variant="primary" size="lg">
                {t("plan.nextStory")}
              </Button>
            </Link>
          </div>
        </div>
      ) : !analysis ? (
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
        <EmptyState
          title={t("plan.emptyTitle")}
          description={t("plan.emptyBody")}
          action={
            <Button
              variant="primary"
              size="lg"
              disabled={!canGenerate}
              onClick={() => void generatePlan()}
            >
              {t("plan.generate")}
            </Button>
          }
        />
      )}
    </div>
  );
}
