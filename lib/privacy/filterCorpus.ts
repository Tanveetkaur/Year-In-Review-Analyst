import type { ParsedSource } from "@/types/corpus";
import { redactLines, redactPii } from "./redact";

export interface FilterCorpusOptions {
  /**
   * When ON (default), pasted context is also excluded as private and PII
   * patterns (emails, phone numbers, URLs, @handles) are redacted from all
   * remaining non-private sources.
   */
  privacyShield: boolean;
}

export interface FilteredCorpus {
  sources: ParsedSource[];
  excluded: { id: string; fileName: string }[];
  redactions: number;
}

/**
 * Pure, deterministic privacy filter for Shareable Story generation.
 * Private-flagged sources are ALWAYS excluded regardless of `privacyShield`.
 */
export function filterCorpus(sources: ParsedSource[], options: FilterCorpusOptions): FilteredCorpus {
  const excluded: { id: string; fileName: string }[] = [];
  const kept: ParsedSource[] = [];
  let redactions = 0;

  for (const src of sources) {
    const shouldExclude = src.isPrivate || (options.privacyShield && src.kind === "context");
    if (shouldExclude) {
      excluded.push({ id: src.id, fileName: src.fileName });
      continue;
    }

    if (!options.privacyShield) {
      kept.push({
        ...src,
        lines: [...src.lines],
        table: src.table ? { header: [...src.table.header], rows: src.table.rows.map((r) => [...r]) } : undefined,
        events: src.events ? src.events.map((e) => ({ ...e })) : undefined,
      });
      continue;
    }

    const lineRedacted = redactLines(src.lines);
    redactions += lineRedacted.count;

    const table = src.table
      ? {
          header: src.table.header.map((h) => redactPii(h).text),
          rows: src.table.rows.map((row) => row.map((cell) => redactPii(cell).text)),
        }
      : undefined;

    const events = src.events
      ? src.events.map((ev) => ({
          ...ev,
          summary: redactPii(ev.summary).text,
        }))
      : undefined;

    kept.push({
      ...src,
      lines: lineRedacted.lines,
      table,
      events,
    });
  }

  return { sources: kept, excluded, redactions };
}
