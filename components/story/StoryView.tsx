"use client";

import React, { useState } from "react";
import { CitationList } from "@/components/insights/CitationList";
import { MonthGlanceStrip } from "@/components/insights/MonthGlanceStrip";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Switch } from "@/components/ui/Switch";
import {
  LOCALE_LABELS,
  SUPPORTED_LOCALES,
  translate,
  type DictionaryKey,
  type Locale,
} from "@/lib/i18n/I18nProvider";
import { useT } from "@/lib/i18n/useT";
import { getMonthToneMeta } from "@/lib/monthTone";
import { useReview } from "@/lib/state/ReviewProvider";
import type { Story } from "@/types/findings";
import { PrivacyExclusionBanner } from "./PrivacyExclusionBanner";

function storyToMarkdown(story: Story, mode: "personal" | "team", includeEmoji: boolean): string {
  const storyLocale = (SUPPORTED_LOCALES as readonly string[]).includes(story.locale)
    ? (story.locale as Locale)
    : "en";

  const lines: string[] = [`# ${story.title}`, "", story.intro, ""];

  for (const sec of story.sections) {
    lines.push(`## ${sec.heading}`, "", sec.body, "");
  }

  lines.push(`## ${translate(storyLocale, "story.yearGlanceHeading")}`, "");
  for (const m of story.months) {
    const meta = getMonthToneMeta(m.tone, mode, storyLocale);
    const monthName = translate(storyLocale, `month.full.${m.month}` as DictionaryKey);
    const prefix = includeEmoji ? `${meta.emoji} ` : "";
    const note = m.note ? ` — ${m.note}` : "";
    lines.push(`- **${monthName}**: ${prefix}${meta.label} (*${meta.encouragement}*)${note}`);
  }

  if (story.closing) {
    lines.push("", "---", "", story.closing);
  }
  return lines.join("\n");
}

export function StoryView({ story }: { story: Story }) {
  const { locale, t } = useT();
  const {
    mode,
    storyIncludeEmoji,
    setStoryIncludeEmoji,
    generateStory,
    busy,
  } = useReview();

  const [copied, setCopied] = useState(false);
  const [targetLang, setTargetLang] = useState<Locale>(locale);

  const handleCopy = async () => {
    const md = storyToMarkdown(story, mode, storyIncludeEmoji);
    try {
      await navigator.clipboard.writeText(md);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked.
    }
  };

  const handleDownload = () => {
    const md = storyToMarkdown(story, mode, storyIncludeEmoji);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `year-in-review-story-${story.locale}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PrivacyExclusionBanner excluded={story.excluded} redactions={story.redactions} />

      {/* Action toolbar */}
      <Card variant="flat" className="flex flex-wrap items-center justify-between gap-3 p-4">
        <Switch
          size="sm"
          checked={storyIncludeEmoji}
          onChange={setStoryIncludeEmoji}
          label={t("story.emojiToggle")}
          ariaLabel={t("story.emojiToggle")}
        />

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => void handleCopy()}>
            {copied ? t("story.copied") : t("story.copy")}
          </Button>
          <Button size="sm" variant="secondary" onClick={handleDownload}>
            {t("story.downloadMd")}
          </Button>

          <div className="inline-flex items-center gap-1.5 pl-1">
            <label htmlFor="story-translate-select" className="sr-only">
              {t("story.translateTo")}
            </label>
            <select
              id="story-translate-select"
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value as Locale)}
              className="rounded-control border border-border bg-surface-2 px-2.5 py-1.5 text-mono text-fg focus-ring"
            >
              {SUPPORTED_LOCALES.map((loc) => (
                <option key={loc} value={loc}>
                  {LOCALE_LABELS[loc]}
                </option>
              ))}
            </select>
            <Button
              size="sm"
              variant="primary"
              loading={busy.story}
              onClick={() => void generateStory(targetLang)}
            >
              {busy.story ? t("story.translating") : t("story.translateTo")}
            </Button>
          </div>
        </div>
      </Card>

      {/* Reading column (~68ch) */}
      <Card variant="panel" className="p-6 sm:p-10">
        <article className="mx-auto max-w-[68ch] space-y-6">
          <header className="border-b border-border pb-5">
            <h2 className="font-display text-display-md text-fg">{story.title}</h2>
            <p className="mt-3 text-body text-fg-muted leading-relaxed whitespace-pre-line">
              {story.intro}
            </p>
          </header>

          {story.sections.map((sec, idx) => (
            <section key={`${sec.heading}-${idx}`} className="space-y-2.5">
              <h3 className="font-display text-h2 text-fg">{sec.heading}</h3>
              <p className="text-body text-fg leading-relaxed whitespace-pre-line">
                {sec.body}
              </p>
              {sec.citations.length > 0 ? (
                <CitationList citations={sec.citations} />
              ) : null}
            </section>
          ))}

          {story.closing ? (
            <footer className="border-t border-border pt-5">
              <p className="text-body font-medium text-fg leading-relaxed whitespace-pre-line">
                {story.closing}
              </p>
            </footer>
          ) : null}
        </article>
      </Card>

      {/* Public-only month snapshot */}
      <MonthGlanceStrip
        months={story.months}
        showEmoji={storyIncludeEmoji}
        allowChallenge={false}
        heading={t("story.yearGlanceHeading")}
        subtitle=""
      />
    </div>
  );
}
