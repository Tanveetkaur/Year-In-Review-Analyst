import type { ParsedSource } from "@/types/corpus";
import { chunkLines } from "@/lib/parsers/chunk";

const DATE_OR_MONTH_RE =
  /\b(20\d{2}[-/]\d{2}(?:[-/]\d{2})?|jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|q[1-4])\b/i;

const SALIENT_RE =
  /\b(ship(?:ped)?|launch(?:ed)?|milestone|win|achiev\w+|proud|flow|energ\w+|burnout|exhaust\w+|tired|fatigue|setback|delay\w+|block\w+|miss(?:ed)?|incident|outage|retro\w*|lesson|blind\s*spot|goal|leave|move\w*|recover\w*|cap(?:ped)?|focus)\b/i;

const METRIC_RE = /\b\d+(?:\.\d+)?(?:\s*%|\s*h(?:rs?|ours?)?|\s*days?|\s*wks?|x)\b/i;
const MAX_LINE_CHARS = 240;

function scoreLine(line: string): number {
  const trimmed = line.trim();
  if (!trimmed) return -1;
  let score = 0;
  if (/^#{1,4}\s/.test(trimmed)) score += 5;
  if (DATE_OR_MONTH_RE.test(trimmed)) score += 4;
  if (SALIENT_RE.test(trimmed)) score += 4;
  if (METRIC_RE.test(trimmed)) score += 2;
  if (trimmed.length >= 30 && trimmed.length <= 280) score += 1;
  return score;
}

function capLine(text: string): string {
  // Keep an exact prefix so verbatim citation substring verification always matches.
  return text.length > MAX_LINE_CHARS ? text.slice(0, MAX_LINE_CHARS) : text;
}

/**
 * Formats text/markdown/JSON/PDF/DOCX lines with 1-based `[line N]` prefixes.
 * Deduplicates repeated identical lines (common in logs) and caps individual
 * long lines while preserving verbatim prefixes for citation verification.
 */
export function summarizeText(src: ParsedSource, maxChars: number): string {
  const uniqueMap = new Map<string, { lineNo: number; text: string; repeats: number }>();
  const deduped: Array<{ lineNo: number; text: string; repeats: number }> = [];
  let duplicateCount = 0;

  src.lines.forEach((rawText, idx) => {
    const text = rawText.trim();
    if (!text) return;
    const key = text.toLowerCase();
    const existing = uniqueMap.get(key);
    if (existing) {
      existing.repeats++;
      duplicateCount++;
      return;
    }
    const entry = { lineNo: idx + 1, text: capLine(rawText), repeats: 1 };
    uniqueMap.set(key, entry);
    deduped.push(entry);
  });

  const formatEntry = (e: { lineNo: number; text: string; repeats: number }) =>
    e.repeats > 1 ? `[line ${e.lineNo}] ${e.text} [repeated ${e.repeats}x]` : `[line ${e.lineNo}] ${e.text}`;

  const full = deduped.map(formatEntry).join("\n");
  if (full.length <= maxChars) return full;

  const chunks = chunkLines(src.lines, 4000);
  const perChunkBudget = Math.max(350, Math.floor(maxChars / Math.max(1, chunks.length)));
  const byLineNo = new Map(deduped.map((d) => [d.lineNo, d]));
  const selectedLineNos = new Set<number>();

  for (const chunk of chunks) {
    const candidates: Array<{ lineNo: number; text: string; repeats: number; score: number }> = [];
    for (let i = chunk.start; i < chunk.end; i++) {
      const entry = byLineNo.get(i + 1);
      if (!entry) continue;
      const score = scoreLine(entry.text);
      if (score >= 0) candidates.push({ ...entry, score });
    }
    candidates.sort((a, b) => b.score - a.score || a.lineNo - b.lineNo);

    let used = 0;
    for (const c of candidates) {
      const len = formatEntry(c).length + 1;
      if (used + len > perChunkBudget) continue;
      selectedLineNos.add(c.lineNo);
      used += len;
    }
  }

  const ordered = Array.from(selectedLineNos).sort((a, b) => a - b);
  const dedupeNote = duplicateCount > 0 ? `, ${duplicateCount} duplicate log lines collapsed` : "";
  const out: string[] = [
    `Excerpted ${ordered.length} of ${deduped.length} unique lines across ${chunks.length} sections${dedupeNote} (cite with locator kind='line'):`,
  ];
  let total = out[0]!.length;

  for (const lineNo of ordered) {
    const entry = byLineNo.get(lineNo);
    if (!entry) continue;
    const formatted = formatEntry(entry);
    if (total + formatted.length + 1 > maxChars) break;
    out.push(formatted);
    total += formatted.length + 1;
  }

  return out.join("\n");
}
