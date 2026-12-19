import "server-only";
import type { z } from "zod";
import { buildCorpusDigestHeader, condenseCorpus } from "@/lib/summarize/budget";
import { sanitizeMultiline, sanitizeText } from "@/lib/sanitize";
import { verifyCitations } from "@/lib/validation/citations";
import { askOutputSchema, type askRequestSchema } from "@/lib/validation/schemas";
import type { ChallengeVerdict, Citation, MonthTone } from "@/types/findings";
import { generateStructuredJson } from "./client";
import { wrapUntrustedInput, wrapUntrustedSource } from "./delimiters";
import { ASK_RESPONSE_SCHEMA, buildSystemGuardrails, LOCALE_NAMES } from "./prompts";

export type AskInput = z.infer<typeof askRequestSchema>;

export interface AskResult {
  answer: string;
  citations: Citation[];
  verdict: ChallengeVerdict | "none";
  verdictReason: string;
  revisedTitle?: string;
  revisedInsight?: string;
  revisedTone?: MonthTone;
  revisedNote?: string;
}

export async function runAsk(input: AskInput): Promise<AskResult> {
  const condensed = condenseCorpus(input.sources, 14_000);
  const digestHeader = buildCorpusDigestHeader(condensed);
  const corpusBlocks = condensed.map(wrapUntrustedSource).join("\n\n");

  const targetFinding = input.targetFindingId
    ? input.findings.find((f) => f.id === input.targetFindingId)
    : undefined;

  const historyText =
    input.history.length > 0
      ? "RECENT THREAD:\n" +
        input.history
          .map((turn, i) => wrapUntrustedInput(`turn_${i + 1}_${turn.role}`, turn.text))
          .join("\n")
      : "";

  let modeInstruction: string;
  if (targetFinding) {
    modeInstruction = [
      `CHALLENGE FINDING MODE: The user is challenging finding [${targetFinding.id}] (${targetFinding.category}).`,
      `Current title: "${sanitizeText(targetFinding.title)}"`,
      `Current insight: "${sanitizeText(targetFinding.insight)}"`,
      "Re-check the corpus honestly alongside the user's added context:",
      "- Return `verdict: 'revised'` if the evidence + user clarification calls for a more accurate framing, and populate `revisedTitle`, `revisedInsight`, and `verdictReason`.",
      "- Return `verdict: 'withdrawn'` if the original finding is contradicted or unsupported, explaining why in `verdictReason` and providing a brief corrected note in `revisedInsight`.",
      "- Return `verdict: 'upheld'` ONLY if specific verbatim evidence in the corpus still strongly supports the original conclusion despite the challenge; cite that evidence.",
    ].join("\n");
  } else if (input.targetMonth) {
    modeInstruction = [
      `CHALLENGE MONTH MODE: The user is challenging Month ${input.targetMonth} (1=Jan..12=Dec).`,
      input.currentMonth
        ? `Current month tone: "${input.currentMonth.tone}", note: "${sanitizeText(input.currentMonth.note)}"`
        : "",
      "Re-evaluate Month " + input.targetMonth + " using the corpus and the user's context:",
      "- Set `verdict: 'revised'` when the month's tone or note should change, and populate `revisedTone` (one of celebrate, thriving, steady, mixed, setback, tough, insufficient) and `revisedNote` (<= 140 chars).",
      "- Set `verdict: 'upheld'` if the existing tone remains accurate, explaining why in `verdictReason`.",
    ]
      .filter(Boolean)
      .join("\n");
  } else {
    modeInstruction =
      "FOLLOW-UP Q&A MODE: Answer the user's question directly from the corpus with verbatim citations. Set `verdict: 'none'` and leave revision fields empty. If the corpus does not contain enough evidence to answer, admit that explicitly.";
  }

  const prompt = [
    `Respond in ${LOCALE_NAMES[input.locale]}.`,
    modeInstruction,
    historyText,
    "USER MESSAGE:",
    wrapUntrustedInput("user_message", input.message),
    `\n${digestHeader}\nCORPUS:`,
    corpusBlocks,
  ]
    .filter(Boolean)
    .join("\n\n");

  const raw = await generateStructuredJson({
    systemInstruction: buildSystemGuardrails(input.mode, input.locale),
    prompt,
    responseSchema: ASK_RESPONSE_SCHEMA,
    zodSchema: askOutputSchema,
    temperature: 0.2,
  });

  const verified = verifyCitations(raw.citations, input.sources);

  return {
    answer: sanitizeMultiline(raw.answer),
    citations: verified.valid.map((c) => ({ ...c, snippet: sanitizeText(c.snippet) })),
    verdict: raw.verdict,
    verdictReason: sanitizeText(raw.verdictReason),
    revisedTitle: raw.revisedTitle ? sanitizeText(raw.revisedTitle) : undefined,
    revisedInsight: raw.revisedInsight ? sanitizeMultiline(raw.revisedInsight) : undefined,
    revisedTone: raw.revisedTone ? (raw.revisedTone as MonthTone) : undefined,
    revisedNote: raw.revisedNote ? sanitizeText(raw.revisedNote).slice(0, 160) : undefined,
  };
}
