import "server-only";
import { createHash } from "node:crypto";
import { GoogleGenAI, type Schema } from "@google/genai";
import type { z, ZodTypeAny } from "zod";
import { AppError } from "@/lib/errors";
import {
  classifyGeminiError,
  computeBackoffMs,
  PRIMARY_GEMINI_MODEL,
  resolveModelCandidates,
  type ClassifiedGeminiError,
} from "./quota";

const MAX_RPM_RETRIES = 2;
const CACHE_TTL_MS = 5 * 60_000;
const CACHE_MAX_ENTRIES = 30;

const responseCache = new Map<string, { value: unknown; expiresAt: number }>();
let warnedDeprecatedModel: string | null = null;

function getApiKey(): string {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) {
    throw new AppError(
      "missing_api_key",
      "GEMINI_API_KEY is missing on the server. Add it to .env.local and restart the server.",
      503,
    );
  }
  return key;
}

export function getModelName(): string {
  return resolveModelCandidates(process.env.GEMINI_MODEL).candidates[0] ?? PRIMARY_GEMINI_MODEL;
}

let cachedClient: GoogleGenAI | null = null;
let cachedKey: string | null = null;

function getClient(): GoogleGenAI {
  const apiKey = getApiKey();
  if (!cachedClient || cachedKey !== apiKey) {
    cachedClient = new GoogleGenAI({ apiKey });
    cachedKey = apiKey;
  }
  return cachedClient;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function makeCacheKey(primaryModel: string, systemInstruction: string, prompt: string): string {
  return createHash("sha256")
    .update(primaryModel)
    .update("\0")
    .update(systemInstruction)
    .update("\0")
    .update(prompt)
    .digest("hex");
}

function getCachedValue<T>(key: string): T | undefined {
  const hit = responseCache.get(key);
  if (!hit) return undefined;
  if (Date.now() > hit.expiresAt) {
    responseCache.delete(key);
    return undefined;
  }
  return hit.value as T;
}

function setCachedValue(key: string, value: unknown): void {
  if (responseCache.size >= CACHE_MAX_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey !== undefined) responseCache.delete(oldestKey);
  }
  responseCache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
}

function toAppError(classified: ClassifiedGeminiError): AppError {
  if (classified.category === "auth_error") {
    return new AppError("missing_api_key", classified.userMessage, 503);
  }
  if (classified.category === "model_unavailable_free_tier") {
    return new AppError("ai_unavailable", classified.userMessage, 503);
  }
  if (classified.category === "daily_quota_exhausted" || classified.category === "transient_rpm") {
    return new AppError("rate_limited", classified.userMessage, 429);
  }
  return new AppError("ai_unavailable", classified.userMessage, 502);
}

export interface StructuredCallOptions<S extends ZodTypeAny> {
  systemInstruction: string;
  prompt: string;
  responseSchema: Schema;
  zodSchema: S;
  temperature?: number;
}

/**
 * Executes a single consolidated, structured JSON Gemini call with:
 * - Free-tier friendly model defaults (`gemini-3.5-flash-lite` -> `gemini-3.1-flash-lite` fallback)
 * - Zero paid grounding tools
 * - Server-side prompt deduplication cache (5 min TTL)
 * - Exponential backoff with jitter (at most 2 retries) ONLY on transient RPM 429s
 * - No retries on daily quota (RPD) or `limit: 0`
 * - Exact server-side diagnostic logging without exposing `GEMINI_API_KEY`
 */
export async function generateStructuredJson<S extends ZodTypeAny>(
  opts: StructuredCallOptions<S>,
): Promise<z.output<S>> {
  const ai = getClient();
  const { candidates, ignoredDeprecated } = resolveModelCandidates(process.env.GEMINI_MODEL);

  if (ignoredDeprecated && warnedDeprecatedModel !== ignoredDeprecated) {
    warnedDeprecatedModel = ignoredDeprecated;
    console.warn(
      `[Gemini API] Ignoring deprecated/blocked GEMINI_MODEL='${ignoredDeprecated}'. Using '${candidates.join("' -> '")}' instead.`,
    );
  }

  const cacheKey = makeCacheKey(candidates[0] ?? PRIMARY_GEMINI_MODEL, opts.systemInstruction, opts.prompt);
  const cached = getCachedValue<z.output<S>>(cacheKey);
  if (cached !== undefined) {
    console.info(`[Gemini API] cache=hit model=${candidates[0]} promptChars=${opts.prompt.length}`);
    return cached;
  }

  let lastError: ClassifiedGeminiError | null = null;

  for (const model of candidates) {
    let lastValidationMsg = "";
    let schemaRepairUsed = false;

    for (let rpmRetry = 0; rpmRetry <= MAX_RPM_RETRIES; ) {
      const prompt = schemaRepairUsed
        ? `${opts.prompt}\n\n[SCHEMA REPAIR NOTICE]: Previous JSON failed validation (${lastValidationMsg}). Return strictly valid JSON matching the schema.`
        : opts.prompt;

      let rawText: string | undefined;
      try {
        console.info(
          `[Gemini API] request model=${model} promptChars=${prompt.length} rpmRetry=${rpmRetry}/${MAX_RPM_RETRIES}`,
        );
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            systemInstruction: opts.systemInstruction,
            responseMimeType: "application/json",
            responseSchema: opts.responseSchema,
            temperature: opts.temperature ?? 0.2,
          },
        });
        rawText = response.text;
      } catch (err) {
        const classified = classifyGeminiError(err, model);
        lastError = classified;

        console.error(
          `[Gemini API] status=${classified.status} model=${model} category=${classified.category} quotaMetric=${classified.quotaMetric ?? "n/a"} retryAfterMs=${classified.retryAfterMs ?? "n/a"} rpmRetry=${rpmRetry}/${MAX_RPM_RETRIES} — ${classified.rawSummary}`,
        );

        if (classified.category === "auth_error") {
          throw toAppError(classified);
        }

        if (classified.retrySameModel && rpmRetry < MAX_RPM_RETRIES) {
          const waitMs = computeBackoffMs(rpmRetry, classified.retryAfterMs);
          console.info(`[Gemini API] transient RPM 429 on model=${model}; backing off ${waitMs}ms before retry ${rpmRetry + 1}/${MAX_RPM_RETRIES}`);
          await sleep(waitMs);
          rpmRetry++;
          continue;
        }

        // Do NOT auto-retry daily quota (RPD) or limit: 0 on the same model; move to fallback if eligible.
        if (classified.tryFallbackModel) {
          break;
        }
        throw toAppError(classified);
      }

      if (!rawText || rawText.trim() === "") {
        lastValidationMsg = "Empty model response";
        if (!schemaRepairUsed) {
          schemaRepairUsed = true;
          continue;
        }
        break;
      }

      let parsedJson: unknown;
      try {
        parsedJson = JSON.parse(rawText);
      } catch (err) {
        lastValidationMsg = `Invalid JSON syntax: ${(err as Error).message}`;
        if (!schemaRepairUsed) {
          schemaRepairUsed = true;
          continue;
        }
        break;
      }

      const checked = opts.zodSchema.safeParse(parsedJson);
      if (checked.success) {
        setCachedValue(cacheKey, checked.data);
        return checked.data;
      }

      lastValidationMsg = checked.error.issues
        .slice(0, 4)
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ");

      if (!schemaRepairUsed) {
        schemaRepairUsed = true;
        continue;
      }

      throw new AppError(
        "ai_invalid_output",
        `The AI model (${model}) returned output that did not match the expected schema (${lastValidationMsg}). Please retry.`,
        502,
      );
    }

    if (lastError && lastError.tryFallbackModel && model !== candidates[candidates.length - 1]) {
      console.warn(
        `[Gemini API] falling back from model=${model} (category=${lastError.category}) to next candidate.`,
      );
      continue;
    }
  }

  if (lastError) {
    throw toAppError(lastError);
  }

  throw new AppError(
    "ai_unavailable",
    "Gemini could not complete the request. Please retry in a moment.",
    502,
  );
}
