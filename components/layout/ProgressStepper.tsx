"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import React from "react";
import { useT } from "@/lib/i18n/useT";
import { useReview } from "@/lib/state/ReviewProvider";

interface StepDef {
  num: 1 | 2 | 3 | 4 | 5;
  href: "/" | "/insights" | "/ask" | "/plan" | "/story";
  label: string;
  statusText: string;
  unlocked: boolean;
  complete: boolean;
  lockedReason?: string;
}

export function ProgressStepper() {
  const pathname = usePathname();
  const { t } = useT();
  const { readySources, analysis, acceptedFindings, plan, story } = useReview();

  const hasInsights = analysis !== null;
  const hasAccepted = acceptedFindings.length >= 1;

  const steps: StepDef[] = [
    {
      num: 1,
      href: "/",
      label: t("step.1.label"),
      statusText:
        readySources.length > 0
          ? t("step.status.sources", { count: readySources.length })
          : t("step.status.noSources"),
      unlocked: true,
      complete: readySources.length > 0 && hasInsights,
    },
    {
      num: 2,
      href: "/insights",
      label: t("step.2.label"),
      statusText: hasInsights
        ? t("step.status.findings", { count: analysis.findings.length })
        : t("step.status.open"),
      unlocked: true,
      complete: hasInsights,
    },
    {
      num: 3,
      href: "/ask",
      label: t("step.3.label"),
      statusText:
        hasInsights && acceptedFindings.length > 0
          ? t("step.status.accepted", { count: acceptedFindings.length })
          : t("step.status.open"),
      unlocked: true,
      complete: hasInsights && hasAccepted,
    },
    {
      num: 4,
      href: "/plan",
      label: t("step.4.label"),
      statusText: plan
        ? t("step.status.shifts", { count: plan.items.length })
        : hasInsights
          ? t("step.status.ready")
          : t("step.status.open"),
      unlocked: true,
      complete: plan !== null,
    },
    {
      num: 5,
      href: "/story",
      label: t("step.5.label"),
      statusText:
        story || hasInsights
          ? t("step.status.ready")
          : t("step.status.open"),
      unlocked: true,
      complete: story !== null,
    },
  ];

  const activeStep = steps.find((s) => s.href === pathname) ?? steps[0]!;
  const pct = (activeStep.num / steps.length) * 100;

  return (
    <nav aria-label={t("step.navLabel")} className="border-b border-border bg-surface-1/70">
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
        {/* Compact mobile progress header */}
        <div className="md:hidden">
          <div className="flex items-center justify-between text-label">
            <span className="font-mono text-mono text-fg-muted">
              {t("step.of", { current: activeStep.num, total: steps.length })}
            </span>
            <span className="font-semibold text-fg">{activeStep.label}</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-3">
            <div
              className="h-full rounded-full bg-accent-strong transition-all duration-enter"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="mt-2 flex items-center gap-1.5 overflow-x-auto pb-1">
            {steps.map((step) => {
              const isCurrent = step.href === pathname;
              if (!step.unlocked) {
                return (
                  <span
                    key={step.num}
                    title={step.lockedReason}
                    aria-disabled="true"
                    className="shrink-0 rounded-control border border-border bg-surface-2/50 px-2 py-1 text-mono text-fg-muted opacity-60"
                  >
                    {step.num}. {step.label}
                  </span>
                );
              }
              return (
                <Link
                  key={step.num}
                  href={step.href}
                  aria-current={isCurrent ? "step" : undefined}
                  className={[
                    "shrink-0 rounded-control border px-2 py-1 text-mono font-medium focus-ring",
                    isCurrent
                      ? "border-accent bg-accent-soft text-accent"
                      : "border-border bg-surface-2 text-fg hover:border-border-strong",
                  ].join(" ")}
                >
                  {step.num}. {step.label}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Full 5-step desktop stepper */}
        <ol className="hidden md:grid md:grid-cols-5 md:gap-2.5">
          {steps.map((step) => {
            const isCurrent = step.href === pathname;
            const badgeNode =
              step.complete && !isCurrent ? (
                <span
                  aria-hidden="true"
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-strong text-accent-on"
                >
                  <svg viewBox="0 0 16 16" fill="currentColor" className="h-3.5 w-3.5">
                    <path
                      fillRule="evenodd"
                      d="M12.416 3.376a.75.75 0 0 1 .208 1.04l-5 7.5a.75.75 0 0 1-1.154.114l-3-3a.75.75 0 0 1 1.06-1.06l2.353 2.353 4.493-6.74a.75.75 0 0 1 1.04-.207Z"
                      clipRule="evenodd"
                    />
                  </svg>
                </span>
              ) : (
                <span
                  aria-hidden="true"
                  className={[
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-mono font-semibold tabular-nums",
                    isCurrent
                      ? "bg-accent-strong text-accent-on"
                      : step.unlocked
                        ? "bg-surface-3 text-fg"
                        : "bg-surface-2 text-fg-muted",
                  ].join(" ")}
                >
                  {step.num}
                </span>
              );

            if (!step.unlocked) {
              return (
                <li key={step.num}>
                  <div
                    role="link"
                    aria-disabled="true"
                    title={step.lockedReason}
                    className="flex items-center gap-2.5 rounded-control border border-border/70 bg-surface-2/40 px-3 py-2 opacity-60 cursor-not-allowed"
                  >
                    {badgeNode}
                    <div className="min-w-0">
                      <p className="truncate text-label text-fg-muted">{step.label}</p>
                      <p className="truncate font-mono text-mono text-fg-muted">{step.statusText}</p>
                    </div>
                  </div>
                </li>
              );
            }

            return (
              <li key={step.num}>
                <Link
                  href={step.href}
                  aria-current={isCurrent ? "step" : undefined}
                  className={[
                    "flex items-center gap-2.5 rounded-control border px-3 py-2 transition-colors duration-state focus-ring",
                    isCurrent
                      ? "border-accent bg-surface-1 shadow-flat"
                      : "border-border bg-surface-2/70 hover:bg-surface-2 hover:border-border-strong",
                  ].join(" ")}
                >
                  {badgeNode}
                  <div className="min-w-0">
                    <p className={`truncate text-label ${isCurrent ? "text-accent font-semibold" : "text-fg"}`}>
                      {step.label}
                    </p>
                    <p className="truncate font-mono text-mono text-fg-muted tabular-nums">
                      {step.statusText}
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}
