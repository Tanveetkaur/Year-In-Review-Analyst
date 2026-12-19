"use client";

import React, { useState } from "react";
import { CitationList } from "@/components/insights/CitationList";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import type { DictionaryKey } from "@/lib/i18n/I18nProvider";
import { useT } from "@/lib/i18n/useT";
import { getMonthToneMeta } from "@/lib/monthTone";
import { useReview } from "@/lib/state/ReviewProvider";
import { ChallengeDiff } from "./ChallengeDiff";

export function Thread() {
  const { locale, t } = useT();
  const {
    analysis,
    mode,
    thread,
    challengeTarget,
    setChallengeTarget,
    busy,
    errors,
    clearError,
    sendAsk,
  } = useReview();

  const [draft, setDraft] = useState("");

  if (!analysis) return null;

  const targetFinding =
    challengeTarget?.kind === "finding"
      ? analysis.findings.find((f) => f.id === challengeTarget.findingId)
      : undefined;
  const targetMonth =
    challengeTarget?.kind === "month"
      ? analysis.months.find((m) => m.month === challengeTarget.month)
      : undefined;

  const targetMonthMeta = targetMonth
    ? getMonthToneMeta(targetMonth.tone, mode, locale)
    : undefined;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || busy.ask) return;
    const text = draft;
    setDraft("");
    const ok = await sendAsk(text);
    if (!ok) setDraft(text);
  };

  return (
    <Card variant="panel" className="flex flex-col p-5 sm:p-6">
      {/* Active mode / target banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2 min-w-0">
          {targetFinding ? (
            <Badge variant="amber">
              {t("ask.challengingFinding", { title: targetFinding.title })}
            </Badge>
          ) : targetMonth && targetMonthMeta ? (
            <Badge variant="amber">
              {t("ask.challengingMonth", {
                month: t(`month.full.${targetMonth.month}` as DictionaryKey),
                tone: targetMonthMeta.label,
              })}
            </Badge>
          ) : (
            <Badge variant="indigo">{t("ask.generalMode")}</Badge>
          )}
        </div>

        {challengeTarget ? (
          <Button size="sm" variant="ghost" onClick={() => setChallengeTarget(null)}>
            {t("ask.clearTarget")}
          </Button>
        ) : null}
      </div>

      {/* Conversation turns */}
      <div className="my-4 flex-1 space-y-3.5 min-h-[260px]">
        {thread.length === 0 ? (
          <EmptyState title={t("ask.emptyTitle")} description={t("ask.emptyBody")} />
        ) : (
          thread.map((turn) => (
            <div
              key={turn.id}
              className={[
                "rounded-card border p-4",
                turn.role === "user"
                  ? "ml-auto max-w-2xl border-accent/40 bg-accent-soft/25"
                  : "mr-auto max-w-3xl border-border bg-surface-2/60",
              ].join(" ")}
            >
              <p className="text-body text-fg whitespace-pre-line">{turn.text}</p>

              {turn.verdict ? (
                <ChallengeDiff
                  verdict={turn.verdict}
                  before={turn.before}
                  after={turn.after}
                />
              ) : null}

              {turn.role === "analyst" && turn.citations && turn.citations.length > 0 ? (
                <div className="mt-3 pt-2 border-t border-border/60">
                  <CitationList citations={turn.citations} />
                </div>
              ) : null}
            </div>
          ))
        )}
      </div>

      {errors.ask ? (
        <div className="mb-3">
          <Alert message={errors.ask} onDismiss={() => clearError("ask")} />
        </div>
      ) : null}

      {/* Composer */}
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-2.5 border-t border-border pt-3">
        <label htmlFor="ask-composer" className="sr-only">
          {challengeTarget ? t("ask.placeholderChallenge") : t("ask.placeholderGeneral")}
        </label>
        <textarea
          id="ask-composer"
          rows={3}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          disabled={busy.ask}
          placeholder={
            challengeTarget ? t("ask.placeholderChallenge") : t("ask.placeholderGeneral")
          }
          className="w-full rounded-control border border-border bg-surface-2 px-3.5 py-2.5 text-body text-fg placeholder:text-fg-muted/75 focus-ring"
        />
        <div className="flex justify-end">
          <Button
            type="submit"
            variant="primary"
            loading={busy.ask}
            disabled={!draft.trim() || busy.ask}
          >
            {busy.ask ? t("ask.sending") : t("ask.send")}
          </Button>
        </div>
      </form>
    </Card>
  );
}
