import type { LocatorKind, ParsedSource, SourceKind } from "@/types/corpus";
import { summarizeCsv } from "./csvSummary";
import { summarizeIcs } from "./icsSummary";
import { summarizeText } from "./textSummary";

/** Default character budget across ALL sources sent in ONE consolidated Gemini prompt (~4.5k tokens). */
export const DEFAULT_CORPUS_BUDGET_CHARS = 18_000;
const MIN_SOURCE_BUDGET = 900;

export interface CondensedSource {
  id: string;
  fileName: string;
  kind: SourceKind;
  locator: LocatorKind;
  summary: string;
  rawChars: number;
  truncated: boolean;
}

/**
 * Splits `totalBudget` across sources: small sources only take what they need
 * and donate their leftover budget to larger files.
 */
export function allocateBudgets(sources: ParsedSource[], totalBudget = DEFAULT_CORPUS_BUDGET_CHARS): Map<string, number> {
  const budgets = new Map<string, number>();
  if (sources.length === 0) return budgets;

  const sizes = sources.map((s) => ({
    id: s.id,
    estimated: s.lines.reduce((acc, l) => acc + l.length + 14, 240),
  }));

  let remainingBudget = totalBudget;
  let remaining = [...sizes];

  while (remaining.length > 0) {
    const equalShare = Math.max(MIN_SOURCE_BUDGET, Math.floor(remainingBudget / remaining.length));
    const small = remaining.filter((s) => s.estimated <= equalShare);
    if (small.length === 0) {
      for (const s of remaining) budgets.set(s.id, equalShare);
      break;
    }
    for (const s of small) {
      budgets.set(s.id, s.estimated);
      remainingBudget = Math.max(0, remainingBudget - s.estimated);
    }
    remaining = remaining.filter((s) => s.estimated > equalShare);
  }

  return budgets;
}

export function condenseSource(src: ParsedSource, maxChars: number): CondensedSource {
  const rawChars = src.lines.reduce((acc, l) => acc + l.length + 1, 0);
  let summary: string;

  if (src.kind === "table") {
    summary = summarizeCsv(src, maxChars);
  } else if (src.kind === "calendar") {
    summary = summarizeIcs(src, maxChars);
  } else {
    summary = summarizeText(src, maxChars);
  }

  return {
    id: src.id,
    fileName: src.fileName,
    kind: src.kind,
    locator: src.locator,
    summary,
    rawChars,
    truncated: summary.length < rawChars,
  };
}

export function condenseCorpus(sources: ParsedSource[], totalBudget = DEFAULT_CORPUS_BUDGET_CHARS): CondensedSource[] {
  const budgets = allocateBudgets(sources, totalBudget);
  return sources.map((src) => condenseSource(src, budgets.get(src.id) ?? MIN_SOURCE_BUDGET));
}

/** One-line compression summary placed at the top of the consolidated prompt. */
export function buildCorpusDigestHeader(condensed: CondensedSource[]): string {
  const rawTotal = condensed.reduce((acc, s) => acc + s.rawChars, 0);
  const digestTotal = condensed.reduce((acc, s) => acc + s.summary.length, 0);
  const savedPct = rawTotal > 0 ? Math.max(0, Math.round(((rawTotal - digestTotal) / rawTotal) * 100)) : 0;
  return `Consolidated single-call digest: ${condensed.length} source(s), ${digestTotal.toLocaleString()} chars (trimmed ${savedPct}% from ${rawTotal.toLocaleString()} raw chars).`;
}
