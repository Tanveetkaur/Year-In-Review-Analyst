import { describe, expect, it } from "vitest";
import { DICTIONARIES, SUPPORTED_LOCALES } from "@/lib/i18n/I18nProvider";
import { getMonthToneMeta, TONE_EMOJIS } from "@/lib/monthTone";
import type { Mode } from "@/types/corpus";
import { MONTH_TONES } from "@/types/findings";

describe("monthTone & i18n dictionary coverage", () => {
  it("maps every tone across both modes and all 5 locales with non-empty localized copy and emoji", () => {
    const modes: Mode[] = ["personal", "team"];

    for (const locale of SUPPORTED_LOCALES) {
      for (const mode of modes) {
        for (const tone of MONTH_TONES) {
          const meta = getMonthToneMeta(tone, mode, locale);
          expect(meta.emoji).toBe(TONE_EMOJIS[tone]);
          expect(meta.label.trim().length).toBeGreaterThan(0);
          expect(meta.encouragement.trim().length).toBeGreaterThan(0);
          // Ensure it didn't fall back to a raw dictionary key string
          expect(meta.label).not.toContain("tone.label.");
          expect(meta.encouragement).not.toContain(`tone.${mode}.`);
        }
      }
    }
  });

  it("maintains 100% key parity across en, es, fr, de, and hi dictionaries", () => {
    const baseKeys = Object.keys(DICTIONARIES.en).sort();
    for (const locale of SUPPORTED_LOCALES) {
      const keys = Object.keys(DICTIONARIES[locale]).sort();
      expect(keys, `Dictionary key mismatch in locale '${locale}'`).toEqual(baseKeys);
      for (const k of keys) {
        const val = DICTIONARIES[locale][k as keyof typeof DICTIONARIES.en];
        expect(val.trim().length, `Empty translation for '${k}' in '${locale}'`).toBeGreaterThan(0);
      }
    }
  });
});
