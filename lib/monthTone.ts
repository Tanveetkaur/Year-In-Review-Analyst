import type { Mode } from "@/types/corpus";
import type { MonthTone } from "@/types/findings";
import { translate, type DictionaryKey, type Locale } from "@/lib/i18n/I18nProvider";

export const TONE_EMOJIS: Record<MonthTone, string> = {
  celebrate: "🏆",
  thriving: "🚀",
  steady: "👍",
  mixed: "🌤️",
  setback: "🌱",
  tough: "💪",
  insufficient: "❔",
};

export interface MonthToneMeta {
  tone: MonthTone;
  emoji: string;
  label: string;
  encouragement: string;
  badgeVariant: "emerald" | "indigo" | "neutral" | "amber" | "crimson" | "muted";
}

const BADGE_BY_TONE: Record<MonthTone, MonthToneMeta["badgeVariant"]> = {
  celebrate: "emerald",
  thriving: "emerald",
  steady: "indigo",
  mixed: "amber",
  setback: "amber",
  tough: "crimson",
  insufficient: "muted",
};

/**
 * Deterministic client/server mapping from a model `MonthTone` to emoji,
 * accessible label, and mode-aware localized encouragement line.
 */
export function getMonthToneMeta(tone: MonthTone, mode: Mode, locale: Locale): MonthToneMeta {
  const labelKey = `tone.label.${tone}` as DictionaryKey;
  const copyKey = `tone.${mode}.${tone}` as DictionaryKey;
  return {
    tone,
    emoji: TONE_EMOJIS[tone],
    label: translate(locale, labelKey),
    encouragement: translate(locale, copyKey),
    badgeVariant: BADGE_BY_TONE[tone],
  };
}
