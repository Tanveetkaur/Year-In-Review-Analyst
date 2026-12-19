import "server-only";
import type { z } from "zod";
import { assertNoPrivate } from "@/lib/privacy/assertNoPrivate";
import { filterCorpus } from "@/lib/privacy/filterCorpus";
import { redactPii } from "@/lib/privacy/redact";
import { buildCorpusDigestHeader, condenseCorpus } from "@/lib/summarize/budget";
import { sanitizeMultiline, sanitizeText } from "@/lib/sanitize";
import { enforceMonthEvidence, verifyCitations } from "@/lib/validation/citations";
import { storyOutputSchema, type storyRequestSchema } from "@/lib/validation/schemas";
import type { MonthReview, Story } from "@/types/findings";
import { generateStructuredJson } from "./client";
import { wrapUntrustedInput, wrapUntrustedSource } from "./delimiters";
import { buildSystemGuardrails, LOCALE_NAMES, STORY_RESPONSE_SCHEMA } from "./prompts";

export type StoryInput = z.infer<typeof storyRequestSchema>;

export async function runStory(input: StoryInput): Promise<Story> {
  // Server-side deterministic re-filter (defense in depth even if client already filtered).
  const rawPrivateSources = input.sources.filter(
    (s) => s.isPrivate || (input.privacyShield && s.kind === "context"),
  );
  const filtered = filterCorpus(input.sources, { privacyShield: input.privacyShield });

  // Merge excluded source references from client metadata + server filter.
  const excludedMap = new Map<string, { id: string; fileName: string }>();
  for (const ref of input.privateSources) excludedMap.set(ref.id, ref);
  for (const ref of filtered.excluded) excludedMap.set(ref.id, ref);
  const excluded = Array.from(excludedMap.values());
  const privateIds = new Set(excluded.map((e) => e.id));
  const publicIds = new Set(filtered.sources.map((s) => s.id));

  // If every source was private, return a deterministic zero-leak empty story without calling Gemini.
  if (filtered.sources.length === 0) {
    const emptyMonths: MonthReview[] = Array.from({ length: 12 }, (_, idx) => ({
      month: idx + 1,
      tone: "insufficient",
      energy: null,
      note: "",
      citations: [],
    }));
    return {
      title: "Year in Review",
      intro: "All uploaded sources are marked private or protected by Privacy Shield, so no shareable public story was generated.",
      sections: [],
      months: emptyMonths,
      closing: "",
      locale: input.locale,
      excluded,
      redactions: filtered.redactions,
    };
  }

  // Keep only findings backed by at least one public source citation, scrubbing PII if Shield is ON.
  const safeFindings = input.findings
    .map((f) => {
      const publicCites = f.citations.filter((c) => publicIds.has(c.sourceId) && !privateIds.has(c.sourceId));
      if (publicCites.length === 0) return null;
      const title = input.privacyShield ? redactPii(f.title).text : f.title;
      const insight = input.privacyShield ? redactPii(f.insight).text : f.insight;
      return wrapUntrustedInput(`public_finding_${f.id}`, `${title}: ${insight}`);
    })
    .filter((x): x is string => x !== null);

  const condensed = condenseCorpus(filtered.sources, 16_000);
  const digestHeader = buildCorpusDigestHeader(condensed);
  const corpusBlocks = condensed.map(wrapUntrustedSource).join("\n\n");

  const prompt = [
    `Write a thoughtful, shareable Year-in-Review Story in ${LOCALE_NAMES[input.locale]} using ONLY the non-private sources below.`,
    "Tone: reflective, candid, concrete, and ready to share with peers or teammates without exposing private files.",
    "Include:",
    "- A compelling `title` and 1-paragraph `intro`.",
    "- 3 to 4 `sections` (e.g. Highlights & Momentum, Hard Lessons & Turning Points, Looking Ahead) with verbatim `citations` from the provided public sources.",
    "- All 12 `months` (1 through 12) evaluated STRICTLY from these non-private sources (`tone: 'insufficient'` and `energy: null` for any month without public evidence).",
    "- A short `closing` reflection.",
    safeFindings.length > 0 ? `\nPUBLIC ACCEPTED/REVIEWED FINDINGS:\n${safeFindings.join("\n")}` : "",
    `\n${digestHeader}\nPUBLIC CORPUS:`,
    corpusBlocks,
  ]
    .filter(Boolean)
    .join("\n");

  const raw = await generateStructuredJson({
    systemInstruction: buildSystemGuardrails(input.mode, input.locale),
    prompt,
    responseSchema: STORY_RESPONSE_SCHEMA,
    zodSchema: storyOutputSchema,
    temperature: 0.35,
  });

  const sections = raw.sections.map((sec) => {
    const verified = verifyCitations(sec.citations, filtered.sources);
    return {
      heading: sanitizeText(sec.heading),
      body: sanitizeMultiline(sec.body),
      citations: verified.valid.map((c) => ({ ...c, snippet: sanitizeText(c.snippet) })),
    };
  });

  const rawMonthByNum = new Map(raw.months.map((m) => [m.month, m]));
  const months: MonthReview[] = [];
  for (let m = 1; m <= 12; m++) {
    const entry = rawMonthByNum.get(m);
    if (!entry) {
      months.push({ month: m, tone: "insufficient", energy: null, note: "", citations: [] });
      continue;
    }
    const verified = verifyCitations(entry.citations, filtered.sources);
    months.push(
      enforceMonthEvidence({
        month: m,
        tone: entry.tone,
        energy: entry.energy === null ? null : Math.round(entry.energy * 10) / 10,
        note: sanitizeText(entry.note).slice(0, 160),
        citations: verified.valid.map((c) => ({ ...c, snippet: sanitizeText(c.snippet) })),
      }),
    );
  }

  const draftStory: Story = {
    title: sanitizeText(raw.title),
    intro: sanitizeMultiline(raw.intro),
    sections,
    months,
    closing: sanitizeMultiline(raw.closing),
    locale: input.locale,
    excluded,
    redactions: filtered.redactions,
  };

  return assertNoPrivate(draftStory, {
    privateRefs: excluded,
    privateSources: rawPrivateSources,
    privacyShield: input.privacyShield,
  });
}
