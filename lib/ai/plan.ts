import "server-only";
import type { z } from "zod";
import { AppError } from "@/lib/errors";
import { sanitizeMultiline, sanitizeText } from "@/lib/sanitize";
import { planOutputSchema, type planRequestSchema } from "@/lib/validation/schemas";
import type { PlanItem, YearPlan } from "@/types/findings";
import { generateStructuredJson } from "./client";
import { wrapUntrustedInput } from "./delimiters";
import { buildSystemGuardrails, LOCALE_NAMES, PLAN_RESPONSE_SCHEMA } from "./prompts";

export type PlanInput = z.infer<typeof planRequestSchema>;

export async function runPlan(input: PlanInput): Promise<YearPlan> {
  if (input.acceptedFindings.length === 0) {
    throw new AppError(
      "no_accepted_findings",
      "Accept at least one finding before generating a Year-Ahead Plan.",
      400,
    );
  }

  const acceptedIds = new Set(input.acceptedFindings.map((f) => f.id));
  const fallbackId = input.acceptedFindings[0]!.id;

  const findingsDump = input.acceptedFindings
    .map((f) =>
      wrapUntrustedInput(
        `accepted_finding_${f.id}`,
        `id: ${f.id}\ncategory: ${f.category}\ntitle: ${f.title}\ninsight: ${f.insight}`,
      ),
    )
    .join("\n\n");

  const prompt = [
    `Build a realistic Year-Ahead Plan in ${LOCALE_NAMES[input.locale]} derived STRICTLY from the ${input.acceptedFindings.length} accepted finding(s) below.`,
    "Return 3 to 5 concrete, sustainable shifts distributed across Q1–Q4.",
    "Every item must:",
    "- Reference one or more exact accepted `findingIds` from the input.",
    "- State `why` it matters based on the accepted finding.",
    "- Give a specific, low-friction `firstStep`, a sustainable `cadence`, and an observable `successSignal`.",
    "Do NOT invent findings or goals unrelated to the accepted list.",
    "\nACCEPTED FINDINGS:",
    findingsDump,
  ].join("\n");

  const raw = await generateStructuredJson({
    systemInstruction: buildSystemGuardrails(input.mode, input.locale),
    prompt,
    responseSchema: PLAN_RESPONSE_SCHEMA,
    zodSchema: planOutputSchema,
    temperature: 0.3,
  });

  const items: PlanItem[] = raw.items.slice(0, 5).map((item) => {
    const validIds = item.findingIds.filter((id) => acceptedIds.has(id));
    return {
      title: sanitizeText(item.title),
      quarter: item.quarter,
      why: sanitizeMultiline(item.why),
      findingIds: validIds.length > 0 ? validIds : [fallbackId],
      firstStep: sanitizeText(item.firstStep),
      cadence: sanitizeText(item.cadence),
      successSignal: sanitizeText(item.successSignal),
    };
  });

  return {
    items,
    basedOn: input.acceptedFindings.length,
  };
}
