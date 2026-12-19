import type { ParsedSource } from "@/types/corpus";
import type { Citation, EvidenceStrength, MonthReview, MonthTone } from "@/types/findings";
import type { ModelCitation } from "./schemas";

/** Lowercases, unifies quotes/dashes and collapses whitespace for fuzzy matching. */
export function normalizeForMatch(s: string): string {
  return s
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/…/g, "...")
    .replace(/\s+/g, " ")
    .trim();
}

/** Strips trailing/leading ellipses the model sometimes adds around quotes. */
function cleanSnippet(s: string): string {
  return s.replace(/^["'\s.…]+|["'\s.…]+$/g, "");
}

const LINE_WINDOW = 2;
const MIN_SNIPPET = 4;

export interface VerifyResult {
  valid: Citation[];
  dropped: number;
}

/**
 * Verifies each model citation against the real corpus:
 *  - the source must exist (unknown/private sources are dropped),
 *  - the snippet must literally occur in the source (normalized),
 *  - line/row locators must be in range; if the snippet sits on a different
 *    line, the locator is corrected to the true line,
 *  - date locators must match the date of a line containing the snippet.
 */
export function verifyCitations(citations: ModelCitation[], sources: ParsedSource[]): VerifyResult {
  const byId = new Map(sources.map((s) => [s.id, s]));
  const valid: Citation[] = [];
  let dropped = 0;
  const seen = new Set<string>();

  for (const c of citations) {
    const src = byId.get(c.sourceId);
    const snippet = cleanSnippet(c.snippet);
    const needle = normalizeForMatch(snippet);
    if (!src || needle.length < MIN_SNIPPET) {
      dropped++;
      continue;
    }
    const lineIndex = locate(src, needle, c.locator);
    if (lineIndex === -1) {
      dropped++;
      continue;
    }
    const locator =
      src.locator === "date"
        ? { kind: "date" as const, value: src.lines[lineIndex]!.slice(0, 10) }
        : { kind: src.locator, value: String(lineIndex + 1) };
    const key = `${src.id}|${locator.value}|${needle}`;
    if (seen.has(key)) continue;
    seen.add(key);
    valid.push({ sourceId: src.id, fileName: src.fileName, locator, snippet });
  }
  return { valid, dropped };
}

function locate(src: ParsedSource, needle: string, locator: ModelCitation["locator"]): number {
  const lines = src.lines.map(normalizeForMatch);

  if (src.locator === "date") {
    const date = locator.value.slice(0, 10);
    const hit = lines.findIndex((l) => l.startsWith(date) && l.includes(needle));
    if (hit !== -1) return hit;
    return -1;
  }

  const n = Number.parseInt(locator.value, 10);
  if (Number.isFinite(n) && n >= 1 && n <= lines.length) {
    for (let i = Math.max(0, n - 1 - LINE_WINDOW); i <= Math.min(lines.length - 1, n - 1 + LINE_WINDOW); i++) {
      if (lines[i]!.includes(needle)) return i;
    }
  }
  // Snippet may span lines or the locator may be off: search the whole source.
  const single = lines.findIndex((l) => l.includes(needle));
  if (single !== -1) return single;
  for (let i = 0; i < lines.length - 1; i++) {
    if (`${lines[i]} ${lines[i + 1]}`.includes(needle)) return i;
  }
  return -1;
}

/** Evidence strength is computed from verified citations, never self-reported. */
export function scoreEvidence(citations: Citation[]): EvidenceStrength {
  const distinctSources = new Set(citations.map((c) => c.sourceId)).size;
  if (citations.length >= 3 && distinctSources >= 2) return "strong";
  if (citations.length >= 2) return "moderate";
  return "thin";
}

/** A month with no verified evidence cannot claim a tone. */
export function enforceMonthEvidence(month: Omit<MonthReview, "citations"> & { citations: Citation[] }): MonthReview {
  if (month.citations.length === 0 && !month.userAdjusted) {
    return { ...month, tone: "insufficient" as MonthTone, energy: null };
  }
  return month;
}

/** Overall coverage across findings. */
export function scoreCoverage(strengths: EvidenceStrength[]): EvidenceStrength {
  if (strengths.length === 0) return "thin";
  const strong = strengths.filter((s) => s === "strong").length;
  const thin = strengths.filter((s) => s === "thin").length;
  if (strong / strengths.length >= 0.5) return "strong";
  if (thin / strengths.length > 0.5) return "thin";
  return "moderate";
}
