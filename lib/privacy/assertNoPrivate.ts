import type { ParsedSource } from "@/types/corpus";
import type { Citation, Story } from "@/types/findings";
import { enforceMonthEvidence } from "@/lib/validation/citations";
import { redactPii } from "./redact";

export interface PrivateGuardInput {
  /** IDs and file names of every source excluded for privacy. */
  privateRefs: { id: string; fileName: string }[];
  /** Optional full private sources when available, used to scrub 8+ word verbatim leaks. */
  privateSources?: Pick<ParsedSource, "id" | "fileName" | "lines">[];
  privacyShield: boolean;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Builds normalized 8-word windows from private lines to catch verbatim leaks. */
function collectPrivateWindows(sources: Pick<ParsedSource, "lines">[], windowWords = 8): RegExp[] {
  const patterns: RegExp[] = [];
  const seen = new Set<string>();

  for (const src of sources) {
    for (const line of src.lines) {
      const words = line
        .trim()
        .split(/\s+/)
        .map((w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""))
        .filter((w) => w.length > 0);
      if (words.length < windowWords) continue;
      for (let i = 0; i <= words.length - windowWords; i += 2) {
        const slice = words.slice(i, i + windowWords);
        const key = slice.join(" ").toLowerCase();
        if (seen.has(key) || key.length < 24) continue;
        seen.add(key);
        const expr = slice.map(escapeRegExp).join("[\\s\\p{P}]+");
        patterns.push(new RegExp(expr, "giu"));
        if (patterns.length >= 250) return patterns;
      }
    }
  }
  return patterns;
}

/**
 * Defense-in-depth scrubber run on every Story response before it leaves the server:
 * 1. Drops any citation referencing a private source ID or private file name.
 * 2. Scrubs private file names and 8+ word verbatim private excerpts from prose.
 * 3. Re-applies PII redaction when `privacyShield` is active.
 * 4. Downgrades any month left without verified public citations to `insufficient`.
 */
export function assertNoPrivate(story: Story, guard: PrivateGuardInput): Story {
  const privateIds = new Set(guard.privateRefs.map((r) => r.id));
  const privateNames = guard.privateRefs
    .map((r) => r.fileName.trim())
    .filter((n) => n.length > 0);

  for (const src of guard.privateSources ?? []) {
    privateIds.add(src.id);
    if (src.fileName.trim()) privateNames.push(src.fileName.trim());
  }

  const nameRegexes = Array.from(new Set(privateNames)).map((n) => new RegExp(escapeRegExp(n), "gi"));
  const windowRegexes = collectPrivateWindows(guard.privateSources ?? []);

  let extraRedactions = 0;

  const scrubText = (input: string): string => {
    let out = input;
    for (const re of nameRegexes) {
      out = out.replace(re, () => {
        extraRedactions++;
        return "[private-source]";
      });
    }
    for (const re of windowRegexes) {
      out = out.replace(re, () => {
        extraRedactions++;
        return "[redacted-excerpt]";
      });
    }
    if (guard.privacyShield) {
      const pii = redactPii(out);
      extraRedactions += pii.count;
      out = pii.text;
    }
    return out;
  };

  const scrubCitations = (citations: Citation[]): Citation[] =>
    citations
      .filter((c) => !privateIds.has(c.sourceId) && !privateNames.some((n) => n.toLowerCase() === c.fileName.toLowerCase()))
      .map((c) => ({ ...c, snippet: scrubText(c.snippet) }));

  const sections = story.sections.map((sec) => ({
    heading: scrubText(sec.heading),
    body: scrubText(sec.body),
    citations: scrubCitations(sec.citations),
  }));

  const months = story.months.map((m) =>
    enforceMonthEvidence({
      ...m,
      note: scrubText(m.note),
      citations: scrubCitations(m.citations),
    }),
  );

  return {
    ...story,
    title: scrubText(story.title),
    intro: scrubText(story.intro),
    sections,
    months,
    closing: scrubText(story.closing),
    redactions: story.redactions + extraRedactions,
  };
}
