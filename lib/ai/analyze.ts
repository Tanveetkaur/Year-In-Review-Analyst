import "server-only";
import type { z } from "zod";
import { buildCorpusDigestHeader, condenseCorpus } from "@/lib/summarize/budget";
import { sanitizeMultiline, sanitizeText } from "@/lib/sanitize";
import { enforceMonthEvidence, scoreCoverage, scoreEvidence, verifyCitations } from "@/lib/validation/citations";
import { analysisOutputSchema, type analyzeRequestSchema } from "@/lib/validation/schemas";
import type { Analysis, Finding, MonthReview } from "@/types/findings";
import { generateStructuredJson } from "./client";
import { wrapUntrustedInput, wrapUntrustedSource } from "./delimiters";
import { ANALYSIS_RESPONSE_SCHEMA, buildSystemGuardrails, LOCALE_NAMES } from "./prompts";

export type AnalyzeInput = z.infer<typeof analyzeRequestSchema>;

export async function runAnalyze(input: AnalyzeInput): Promise<Analysis> {
  const condensed = condenseCorpus(input.sources);
  const digestHeader = buildCorpusDigestHeader(condensed);
  const corpusBlocks = condensed.map(wrapUntrustedSource).join("\n\n");

  const questionSection = input.question
    ? `\n\nThe user also asked an opening focus question (address it directly in overview and findings where evidence supports it):\n${wrapUntrustedInput("opening_question", input.question)}`
    : "";

  const prompt = [
    `Analyze the following ${condensed.length} uploaded year-in-review source(s) in ${LOCALE_NAMES[input.locale]}.`,
    "Produce:",
    "1. An honest synthesis `headline`, `overview`, and `coverageNote` (explicitly noting missing months or thin single-source areas).",
    "2. 3–4 grounded `kpis` with concrete numbers from the data.",
    "3. 6–9 `findings` balanced across `pattern` (recurring behaviors/correlations), `turning_point` (pivotal moments/shifts), and `blind_spot` (unnoticed risks, unused budgets, dropped habits, or contradictions). Include 1–4 verbatim `citations` per finding.",
    "4. All 12 `months` (1 through 12). Assign a non-`insufficient` `tone` and `energy` (0–10) ONLY when you attach at least 1 verbatim citation for that month; otherwise set `tone: 'insufficient'` and `energy: null`.",
    questionSection,
    `\n${digestHeader}\nCORPUS:`,
    corpusBlocks,
  ].join("\n");

  const raw = await generateStructuredJson({
    systemInstruction: buildSystemGuardrails(input.mode, input.locale),
    prompt,
    responseSchema: ANALYSIS_RESPONSE_SCHEMA,
    zodSchema: analysisOutputSchema,
    temperature: 0.2,
  });

  let droppedCitations = 0;

  const findings: Finding[] = raw.findings.map((f, idx) => {
    const verified = verifyCitations(f.citations, input.sources);
    droppedCitations += verified.dropped;
    const strength = scoreEvidence(verified.valid);
    const defaultThinCaveat =
      strength === "thin" && !f.caveat.trim()
        ? "Direct multi-source evidence for this point is limited in the uploaded files."
        : f.caveat;

    return {
      id: `f-${idx + 1}`,
      category: f.category,
      title: sanitizeText(f.title),
      insight: sanitizeMultiline(f.insight),
      caveat: sanitizeText(defaultThinCaveat),
      citations: verified.valid.map((c) => ({ ...c, snippet: sanitizeText(c.snippet) })),
      evidenceStrength: strength,
      status: "pending",
      revisions: [],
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
    const verified = verifyCitations(entry.citations, input.sources);
    droppedCitations += verified.dropped;
    const checked = enforceMonthEvidence({
      month: m,
      tone: entry.tone,
      energy: entry.energy === null ? null : Math.round(entry.energy * 10) / 10,
      note: sanitizeText(entry.note).slice(0, 160),
      citations: verified.valid.map((c) => ({ ...c, snippet: sanitizeText(c.snippet) })),
    });
    months.push(checked);
  }

  return {
    headline: sanitizeText(raw.headline),
    overview: sanitizeMultiline(raw.overview),
    evidenceCoverage: scoreCoverage(findings.map((f) => f.evidenceStrength)),
    coverageNote: sanitizeText(raw.coverageNote),
    kpis: raw.kpis.map((k) => ({
      label: sanitizeText(k.label),
      value: sanitizeText(k.value),
      detail: sanitizeText(k.detail),
    })),
    findings,
    months,
    droppedCitations,
  };
}
