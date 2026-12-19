import { z } from "zod";
import { MONTH_TONES } from "@/types/findings";
import { LIMITS } from "./files";

/* ----------------------------- Shared pieces ----------------------------- */

export const localeSchema = z.enum(["en", "es", "fr", "de", "hi"]);
export const modeSchema = z.enum(["personal", "team"]);
export const locatorKindSchema = z.enum(["line", "row", "date"]);
export const toneSchema = z.enum(MONTH_TONES);

const shortText = (max: number) => z.string().trim().max(max);

/** A citation as produced by the model (fileName is filled in server-side). */
export const modelCitationSchema = z.object({
  sourceId: z.string().min(1).max(64),
  locator: z.object({ kind: locatorKindSchema, value: z.string().min(1).max(32) }),
  snippet: z.string().min(1).max(400),
});
export type ModelCitation = z.infer<typeof modelCitationSchema>;

export const citationSchema = modelCitationSchema.extend({ fileName: z.string().max(255) });

/* ------------------------------ Request bodies ---------------------------- */

const MAX_LINES_PER_SOURCE = 100_000;

export const sourcePayloadSchema = z.object({
  id: z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/),
  fileName: z.string().min(1).max(255),
  kind: z.enum(["text", "markdown", "calendar", "table", "pdf", "json", "docx", "context"]),
  locator: locatorKindSchema,
  isPrivate: z.boolean(),
  lines: z.array(z.string().max(5000)).max(MAX_LINES_PER_SOURCE),
  table: z
    .object({
      header: z.array(z.string().max(500)).max(200),
      rows: z.array(z.array(z.string().max(5000)).max(200)).max(MAX_LINES_PER_SOURCE),
    })
    .optional(),
  events: z
    .array(
      z.object({
        summary: z.string().max(1000),
        start: z.string().regex(/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/),
        allDay: z.boolean(),
        durationMin: z.number().min(0).max(1_000_000),
        recurring: z.boolean(),
        line: z.number().int().min(0),
      }),
    )
    .max(MAX_LINES_PER_SOURCE)
    .optional(),
});

const sourcesSchema = z.array(sourcePayloadSchema).min(1).max(LIMITS.maxFiles + 1);

export const findingRefSchema = z.object({
  id: z.string().max(64),
  category: z.enum(["pattern", "turning_point", "blind_spot"]),
  title: shortText(300),
  insight: shortText(2000),
  citations: z.array(citationSchema).max(20),
});

export const analyzeRequestSchema = z.object({
  mode: modeSchema,
  locale: localeSchema,
  question: shortText(LIMITS.maxQuestionChars).optional().default(""),
  sources: sourcesSchema,
});

export const askRequestSchema = z.object({
  mode: modeSchema,
  locale: localeSchema,
  message: z.string().trim().min(1).max(2000),
  sources: sourcesSchema,
  findings: z.array(findingRefSchema).max(40),
  targetFindingId: z.string().max(64).optional(),
  targetMonth: z.number().int().min(1).max(12).optional(),
  currentMonth: z.object({ tone: toneSchema, note: shortText(400) }).optional(),
  history: z
    .array(z.object({ role: z.enum(["user", "analyst"]), text: z.string().max(4000) }))
    .max(8)
    .default([]),
});

export const planRequestSchema = z.object({
  mode: modeSchema,
  locale: localeSchema,
  acceptedFindings: z.array(findingRefSchema).max(40),
});

export const storyRequestSchema = z.object({
  mode: modeSchema,
  locale: localeSchema,
  includeEmoji: z.boolean(),
  privacyShield: z.boolean(),
  sources: z.array(sourcePayloadSchema).max(LIMITS.maxFiles + 1),
  findings: z.array(findingRefSchema).max(40),
  privateSources: z.array(z.object({ id: z.string().max(64), fileName: z.string().max(255) })).max(LIMITS.maxFiles + 1),
});

/* ------------------------------ Model outputs ----------------------------- */

export const analysisOutputSchema = z.object({
  headline: shortText(300),
  overview: shortText(2000),
  coverageNote: shortText(600),
  kpis: z.array(z.object({ label: shortText(60), value: shortText(40), detail: shortText(200) })).max(4),
  findings: z
    .array(
      z.object({
        category: z.enum(["pattern", "turning_point", "blind_spot"]),
        title: shortText(200),
        insight: shortText(1500),
        caveat: shortText(500).default(""),
        citations: z.array(modelCitationSchema).max(8),
      }),
    )
    .max(15),
  months: z
    .array(
      z.object({
        month: z.number().int().min(1).max(12),
        tone: toneSchema,
        energy: z.number().min(0).max(10).nullable(),
        note: shortText(280),
        citations: z.array(modelCitationSchema).max(4),
      }),
    )
    .max(12),
});
export type AnalysisOutput = z.infer<typeof analysisOutputSchema>;

export const askOutputSchema = z.object({
  answer: shortText(3000),
  citations: z.array(modelCitationSchema).max(8),
  verdict: z.enum(["revised", "upheld", "withdrawn", "none"]),
  verdictReason: shortText(600).default(""),
  revisedTitle: shortText(200).default(""),
  revisedInsight: shortText(1500).default(""),
  revisedTone: z.union([toneSchema, z.literal("")]).default(""),
  revisedNote: shortText(280).default(""),
});
export type AskOutput = z.infer<typeof askOutputSchema>;

export const planOutputSchema = z.object({
  items: z
    .array(
      z.object({
        title: shortText(160),
        quarter: z.enum(["Q1", "Q2", "Q3", "Q4"]),
        why: shortText(600),
        findingIds: z.array(z.string().max(64)).max(6),
        firstStep: shortText(300),
        cadence: shortText(120),
        successSignal: shortText(300),
      }),
    )
    .max(6),
});
export type PlanOutput = z.infer<typeof planOutputSchema>;

export const storyOutputSchema = z.object({
  title: shortText(160),
  intro: shortText(1500),
  sections: z
    .array(z.object({ heading: shortText(160), body: shortText(2500), citations: z.array(modelCitationSchema).max(6) }))
    .max(6),
  months: analysisOutputSchema.shape.months,
  closing: shortText(1000),
});
export type StoryOutput = z.infer<typeof storyOutputSchema>;
