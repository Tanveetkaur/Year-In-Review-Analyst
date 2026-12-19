"use client";

import Link from "next/link";
import React, { useState } from "react";
import { CadenceChart } from "@/components/insights/CadenceChart";
import { FindingCard } from "@/components/insights/FindingCard";
import { KpiStrip } from "@/components/insights/KpiStrip";
import { MonthGlanceStrip } from "@/components/insights/MonthGlanceStrip";
import { SummaryHero } from "@/components/insights/SummaryHero";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tabs, type TabItem } from "@/components/ui/Tabs";
import { useT } from "@/lib/i18n/useT";
import { useReview } from "@/lib/state/ReviewProvider";
import type { FindingCategory } from "@/types/findings";

type CategoryFilter = "all" | FindingCategory;

export default function InsightsPage() {
  const { t } = useT();
  const { analysis, acceptedFindings, planFindings, busy } = useReview();
  const [selectedMonth, setSelectedMonth] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<CategoryFilter>("all");

  if (!analysis) {
    if (busy.analyze) {
      return (
        <div className="space-y-5">
          <Card variant="panel" className="p-8 space-y-4">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-4 w-full" />
          </Card>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-6 animate-fade-up">
        <header className="max-w-3xl">
          <h1 className="font-display text-display-md text-fg">{t("step.2.label")}</h1>
        </header>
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
    );
  }

  const patterns = analysis.findings.filter((f) => f.category === "pattern");
  const turningPoints = analysis.findings.filter((f) => f.category === "turning_point");
  const blindSpots = analysis.findings.filter((f) => f.category === "blind_spot");

  const tabs: readonly TabItem<CategoryFilter>[] = [
    {
      id: "all",
      label: `${t("insights.patterns")} · ${t("insights.turningPoints")} · ${t("insights.blindSpots")}`,
      count: analysis.findings.length,
    },
    { id: "pattern", label: t("insights.patterns"), count: patterns.length },
    { id: "turning_point", label: t("insights.turningPoints"), count: turningPoints.length },
    { id: "blind_spot", label: t("insights.blindSpots"), count: blindSpots.length },
  ];

  const groups: Array<{ key: FindingCategory; title: string; list: typeof patterns }> = [
    { key: "pattern", title: t("insights.patterns"), list: patterns },
    { key: "turning_point", title: t("insights.turningPoints"), list: turningPoints },
    { key: "blind_spot", title: t("insights.blindSpots"), list: blindSpots },
  ];

  const visibleGroups =
    activeTab === "all" ? groups : groups.filter((g) => g.key === activeTab);

  return (
    <div className="space-y-8 animate-fade-up">
      <SummaryHero analysis={analysis} />
      <KpiStrip kpis={analysis.kpis} />

      <CadenceChart
        months={analysis.months}
        onSelectMonth={(m) => setSelectedMonth((cur) => (cur === m ? null : m))}
      />

      <MonthGlanceStrip
        months={analysis.months}
        selectedMonth={selectedMonth}
        onSelectMonth={setSelectedMonth}
      />

      <section aria-label={t("step.2.label")}>
        <Tabs
          ariaLabel={t("step.2.label")}
          tabs={tabs}
          activeId={activeTab}
          onChange={setActiveTab}
        >
          <div className="space-y-8">
            {visibleGroups.map((group) =>
              group.list.length > 0 ? (
                <div key={group.key} className="space-y-3.5">
                  <h2 className="font-display text-h2 text-fg">{group.title}</h2>
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {group.list.map((finding) => (
                      <FindingCard key={finding.id} finding={finding} />
                    ))}
                  </div>
                </div>
              ) : null,
            )}
          </div>
        </Tabs>
      </section>

      {/* Step progression actions */}
      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-5">
        <Link href="/ask" className="focus-ring rounded-control">
          <Button variant="secondary" size="lg">
            {t("insights.nextAsk")}
          </Button>
        </Link>
        <Link href="/plan" className="focus-ring rounded-control">
          <Button variant="primary" size="lg">
            {acceptedFindings.length > 0
              ? t("insights.nextPlan", { count: acceptedFindings.length })
              : t("insights.nextPlanAll", { count: planFindings.length })}
          </Button>
        </Link>
        <Link href="/story" className="focus-ring rounded-control">
          <Button variant="secondary" size="lg">
            {t("step.5.label")}
          </Button>
        </Link>
      </div>
    </div>
  );
}
