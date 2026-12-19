/**
 * Pure Gemini model-selection, quota/rate-limit classification, and
 * exponential-backoff helpers (safe to unit-test without `server-only`).
 */

export const PRIMARY_GEMINI_MODEL = "gemini-3.5-flash-lite";
export const FALLBACK_GEMINI_MODEL = "gemini-3.1-flash-lite";

const BLOCKED_OR_DEPRECATED_EXACT = new Set([
  "gemini-2.0-flash",
  "gemini-2.0-flash-lite",
  "gemini-2.5-flash",
  "gemini-2.5-pro",
  "gemini-2.5-flash-lite",
  "gemini-4-argon",
]);

export function isBlockedOrDeprecatedModel(modelId: string): boolean {
  const normalized = modelId.trim().toLowerCase().replace(/^models\//, "");
  if (BLOCKED_OR_DEPRECATED_EXACT.has(normalized)) return true;
  if (normalized.startsWith("gemini-1.5-") || normalized.startsWith("gemini-2.0-")) return true;
  return false;
}

export function resolveModelCandidates(envModel?: string): {
  candidates: string[];
  ignoredDeprecated?: string;
} {
  const cleaned = envModel?.trim().replace(/^models\//, "") ?? "";
  if (!cleaned) {
    return { candidates: [PRIMARY_GEMINI_MODEL, FALLBACK_GEMINI_MODEL] };
  }
  if (isBlockedOrDeprecatedModel(cleaned)) {
    return {
      candidates: [PRIMARY_GEMINI_MODEL, FALLBACK_GEMINI_MODEL],
      ignoredDeprecated: cleaned,
    };
  }
  return {
    candidates: Array.from(new Set([cleaned, PRIMARY_GEMINI_MODEL, FALLBACK_GEMINI_MODEL])),
  };
}

export type GeminiErrorCategory =
  | "transient_rpm"
  | "daily_quota_exhausted"
  | "model_unavailable_free_tier"
  | "auth_error"
  | "service_error";

export interface ClassifiedGeminiError {
  category: GeminiErrorCategory;
  status: number;
  model: string;
  quotaMetric?: string;
  quotaId?: string;
  quotaValue?: string;
  retryAfterMs?: number;
  retrySameModel: boolean;
  tryFallbackModel: boolean;
  userMessage: string;
  rawSummary: string;
}

function scrubSecrets(text: string): string {
  return text.replace(/([?&]key=)[^&\s"']+/gi, "$1[redacted]").replace(/AIza[0-9A-Za-z_-]{20,}/g, "[redacted-key]");
}

function parseDurationToMs(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;

  // Numeric seconds (e.g. HTTP Retry-After: "15" or "12.5")
  if (/^\d+(?:\.\d+)?$/.test(trimmed)) {
    const secs = Number(trimmed);
    return Number.isFinite(secs) && secs >= 0 ? Math.round(secs * 1000) : undefined;
  }

  // Google RPC RetryInfo format (e.g. "14s", "12.5s", "450ms")
  const msMatch = /^(\d+(?:\.\d+)?)ms$/i.exec(trimmed);
  if (msMatch) {
    const ms = Number(msMatch[1]);
    return Number.isFinite(ms) && ms >= 0 ? Math.round(ms) : undefined;
  }
  const sMatch = /^(\d+(?:\.\d+)?)s$/i.exec(trimmed);
  if (sMatch) {
    const secs = Number(sMatch[1]);
    return Number.isFinite(secs) && secs >= 0 ? Math.round(secs * 1000) : undefined;
  }

  // HTTP-date Retry-After fallback
  const dateMs = Date.parse(trimmed);
  if (Number.isFinite(dateMs)) {
    const diff = dateMs - Date.now();
    return diff > 0 ? diff : 0;
  }
  return undefined;
}

function extractRetryAfterHeader(err: unknown): number | undefined {
  if (!err || typeof err !== "object") return undefined;
  const headers = (err as { headers?: unknown }).headers;
  if (!headers) return undefined;

  let value: string | null | undefined;
  if (typeof (headers as { get?: unknown }).get === "function") {
    value = (headers as Headers).get("retry-after");
  } else if (typeof headers === "object") {
    for (const [k, v] of Object.entries(headers as Record<string, unknown>)) {
      if (k.toLowerCase() === "retry-after" && typeof v === "string") {
        value = v;
        break;
      }
    }
  }
  return value ? parseDurationToMs(value) : undefined;
}

interface ParsedRpcError {
  code?: number;
  status?: string;
  message?: string;
  details?: Array<Record<string, unknown>>;
}

function tryParseRpcError(rawMessage: string): ParsedRpcError | undefined {
  const start = rawMessage.indexOf("{");
  if (start === -1) return undefined;
  try {
    const parsed = JSON.parse(rawMessage.slice(start)) as { error?: ParsedRpcError };
    if (parsed && typeof parsed === "object" && parsed.error && typeof parsed.error === "object") {
      return parsed.error;
    }
  } catch {
    // Ignore non-JSON error text.
  }
  return undefined;
}

export function classifyGeminiError(err: unknown, model: string): ClassifiedGeminiError {
  const extractedMessage =
    err instanceof Error
      ? err.message
      : err && typeof err === "object" && typeof (err as { message?: unknown }).message === "string"
        ? (err as { message: string }).message
        : String(err);
  const rawMessage = scrubSecrets(extractedMessage);
  const rpc = tryParseRpcError(rawMessage);

  const errObj = err && typeof err === "object" ? (err as Record<string, unknown>) : {};
  const statusFromErr =
    typeof errObj.status === "number"
      ? errObj.status
      : typeof errObj.statusCode === "number"
        ? errObj.statusCode
        : undefined;

  let status = statusFromErr ?? (typeof rpc?.code === "number" ? rpc.code : 0);
  if (status === 0) {
    if (/\b429\b/.test(rawMessage) || /RESOURCE_EXHAUSTED/i.test(rawMessage)) status = 429;
    else if (/\b404\b/.test(rawMessage) || /NOT_FOUND/i.test(rawMessage)) status = 404;
    else if (/\b403\b/.test(rawMessage) || /PERMISSION_DENIED/i.test(rawMessage)) status = 403;
    else if (/\b401\b/.test(rawMessage) || /UNAUTHENTICATED/i.test(rawMessage)) status = 401;
    else if (/\b503\b/.test(rawMessage) || /UNAVAILABLE/i.test(rawMessage)) status = 503;
    else status = 502;
  }

  let quotaMetric: string | undefined;
  let quotaId: string | undefined;
  let quotaValue: string | undefined;
  let retryAfterMs = extractRetryAfterHeader(err);

  if (Array.isArray(rpc?.details)) {
    for (const detail of rpc.details) {
      const typeStr = typeof detail["@type"] === "string" ? detail["@type"] : "";
      if (typeStr.endsWith("QuotaFailure") && Array.isArray(detail.violations)) {
        const v = detail.violations[0] as Record<string, unknown> | undefined;
        if (v) {
          if (typeof v.quotaMetric === "string") quotaMetric = v.quotaMetric;
          if (typeof v.quotaId === "string") quotaId = v.quotaId;
          if (v.quotaValue !== undefined && v.quotaValue !== null) quotaValue = String(v.quotaValue);
        }
      }
      if (typeStr.endsWith("RetryInfo") && typeof detail.retryDelay === "string") {
        retryAfterMs ??= parseDurationToMs(detail.retryDelay);
      }
    }
  }

  // Regex fallbacks on error message text
  if (!quotaMetric) {
    const m = /quotaMetric["']?\s*[:=]\s*["']?([^"',}\s]+)/i.exec(rawMessage) ?? /metric:\s*([^,\s)]+)/i.exec(rawMessage);
    if (m?.[1]) quotaMetric = m[1];
  }
  if (!quotaId) {
    const m = /quotaId["']?\s*[:=]\s*["']?([^"',}\s]+)/i.exec(rawMessage);
    if (m?.[1]) quotaId = m[1];
  }
  if (!quotaValue) {
    const m = /limit:\s*(\d+)/i.exec(rawMessage) ?? /quotaValue["']?\s*[:=]\s*["']?(\d+)/i.exec(rawMessage);
    if (m?.[1]) quotaValue = m[1];
  }
  if (retryAfterMs === undefined) {
    const m = /retry\s+(?:in|after)\s+(\d+(?:\.\d+)?)\s*(ms|s|sec(?:onds?)?)/i.exec(rawMessage);
    if (m?.[1]) {
      const num = Number(m[1]);
      const unit = (m[2] ?? "s").toLowerCase();
      if (Number.isFinite(num) && num >= 0) {
        retryAfterMs = Math.round(unit === "ms" ? num : num * 1000);
      }
    }
  }

  const combinedText = [
    rawMessage,
    rpc?.message ?? "",
    rpc?.status ?? "",
    quotaMetric ?? "",
    quotaId ?? "",
  ].join(" ");
  const lower = combinedText.toLowerCase();

  const rawSummary = scrubSecrets((rpc?.message ?? rawMessage).replace(/\s+/g, " ").trim()).slice(0, 260);
  const metricSuffix = quotaMetric ? ` (metric: ${quotaMetric})` : "";

  // 1. Distinguish corporate firewall/proxy HTML 403 block pages from real API key rejection.
  const isHtmlResponse = /<(!doctype\s+)?html\b/i.test(rawMessage);
  if (isHtmlResponse && (status === 403 || status === 407)) {
    return {
      category: "service_error",
      status,
      model,
      quotaMetric,
      quotaId,
      quotaValue,
      retryAfterMs,
      retrySameModel: false,
      tryFallbackModel: false,
      userMessage:
        "Outbound request to the Gemini API was blocked by a network proxy or firewall (HTTP " +
        status +
        "). Your GEMINI_API_KEY was not rejected — check corporate proxy/Zscaler rules or try on a non-proxied network.",
      rawSummary,
    };
  }

  // 2. Auth error (401/403 API key failure) — never retry, never mask as quota.
  if (status === 401 || status === 403 || lower.includes("api key not valid") || lower.includes("api_key_invalid")) {
    return {
      category: "auth_error",
      status,
      model,
      quotaMetric,
      quotaId,
      quotaValue,
      retryAfterMs,
      retrySameModel: false,
      tryFallbackModel: false,
      userMessage: "Gemini API key was rejected. Check GEMINI_API_KEY in .env.local and restart the server.",
      rawSummary,
    };
  }

  // 2. Model unavailable on free tier (limit: 0, 404 NOT_FOUND, billing-only).
  const isLimitZero =
    quotaValue === "0" ||
    /\blimit:\s*0\b/i.test(combinedText) ||
    /"limit"\s*:\s*0\b/.test(combinedText) ||
    /"quotavalue"\s*:\s*"0"/i.test(combinedText);
  const isUnavailableModel =
    status === 404 ||
    lower.includes("not_found") ||
    lower.includes("not found") ||
    lower.includes("no longer available") ||
    lower.includes("billing") && lower.includes("required") ||
    lower.includes("free tier") && lower.includes("not available");

  if (isLimitZero || isUnavailableModel) {
    return {
      category: "model_unavailable_free_tier",
      status,
      model,
      quotaMetric,
      quotaId,
      quotaValue,
      retryAfterMs,
      retrySameModel: false,
      tryFallbackModel: true,
      userMessage: `Model '${model}' is unavailable on the free tier${isLimitZero ? " (limit: 0)" : ""}. Switch GEMINI_MODEL to '${PRIMARY_GEMINI_MODEL}' or '${FALLBACK_GEMINI_MODEL}', or enable billing in Google AI Studio.`,
      rawSummary,
    };
  }

  // 3. 429 / RESOURCE_EXHAUSTED — distinguish RPD (daily) vs transient RPM.
  const isRateOrQuota =
    status === 429 ||
    lower.includes("resource_exhausted") ||
    lower.includes("quota") ||
    lower.includes("rate limit") ||
    lower.includes("rate_limit");

  if (isRateOrQuota) {
    const isDailyQuota =
      /perday|per_day|\brpd\b|requests?\s+per\s+day|tokens?\s+per\s+day|daily\s+quota|daily\s+limit/i.test(
        combinedText,
      );

    if (isDailyQuota) {
      return {
        category: "daily_quota_exhausted",
        status: 429,
        model,
        quotaMetric,
        quotaId,
        quotaValue,
        retryAfterMs,
        retrySameModel: false,
        tryFallbackModel: true,
        userMessage: `Daily quota exhausted (RPD) for '${model}'${metricSuffix}. Free-tier daily limits reset at midnight Pacific Time.`,
        rawSummary,
      };
    }

    const waitSeconds =
      retryAfterMs !== undefined && retryAfterMs > 0
        ? Math.max(1, Math.ceil(retryAfterMs / 1000))
        : 15;

    return {
      category: "transient_rpm",
      status: 429,
      model,
      quotaMetric,
      quotaId,
      quotaValue,
      retryAfterMs,
      retrySameModel: retryAfterMs === undefined || retryAfterMs <= 20_000,
      tryFallbackModel: true,
      userMessage: `Gemini rate limit reached (RPM) on '${model}'${metricSuffix}. Please wait ${waitSeconds} seconds and try again.`,
      rawSummary,
    };
  }

  // 4. Generic service/network error
  return {
    category: "service_error",
    status,
    model,
    quotaMetric,
    quotaId,
    quotaValue,
    retryAfterMs,
    retrySameModel: false,
    tryFallbackModel: true,
    userMessage: `Gemini service error on '${model}': ${rawSummary.slice(0, 180)}`,
    rawSummary,
  };
}

/**
 * Exponential backoff with jitter for transient 429 RPM errors (at most 2 retries).
 * Respects `retryAfterMs` when provided by the server.
 */
export function computeBackoffMs(
  retryAttempt: number,
  retryAfterMs?: number,
  rng: () => number = Math.random,
): number {
  const safeAttempt = Math.max(0, Math.min(2, retryAttempt));
  const expDelay = 1500 * Math.pow(2, safeAttempt);
  const jitter = Math.floor(rng() * (retryAfterMs !== undefined && retryAfterMs > 0 ? 400 : 600));
  if (retryAfterMs !== undefined && retryAfterMs > 0) {
    return Math.min(20_000, Math.max(expDelay, retryAfterMs) + jitter);
  }
  return Math.min(20_000, expDelay + jitter);
}
