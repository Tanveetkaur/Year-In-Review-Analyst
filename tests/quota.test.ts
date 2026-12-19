import { describe, expect, it } from "vitest";
import {
  classifyGeminiError,
  computeBackoffMs,
  FALLBACK_GEMINI_MODEL,
  PRIMARY_GEMINI_MODEL,
  resolveModelCandidates,
} from "@/lib/ai/quota";

describe("Gemini model resolution, quota classification, and backoff", () => {
  it("defaults to gemini-3.5-flash-lite with gemini-3.1-flash-lite fallback and rejects deprecated IDs", () => {
    expect(resolveModelCandidates()).toEqual({
      candidates: [PRIMARY_GEMINI_MODEL, FALLBACK_GEMINI_MODEL],
    });
    expect(PRIMARY_GEMINI_MODEL).toBe("gemini-3.5-flash-lite");
    expect(FALLBACK_GEMINI_MODEL).toBe("gemini-3.1-flash-lite");

    for (const deprecated of ["gemini-2.0-flash", "gemini-2.5-flash", "gemini-4-argon", "models/gemini-2.5-pro"]) {
      const res = resolveModelCandidates(deprecated);
      expect(res.candidates).toEqual([PRIMARY_GEMINI_MODEL, FALLBACK_GEMINI_MODEL]);
      expect(res.ignoredDeprecated).toBeDefined();
    }

    expect(resolveModelCandidates("gemini-3.1-flash-lite").candidates).toEqual([
      "gemini-3.1-flash-lite",
      "gemini-3.5-flash-lite",
    ]);
  });

  it("classifies transient 429 RPM errors as retryable and extracts Retry-After / retryDelay", () => {
    const rpcErr = {
      status: 429,
      message: JSON.stringify({
        error: {
          code: 429,
          status: "RESOURCE_EXHAUSTED",
          message: "Rate limit exceeded. Please retry in 8.2s.",
          details: [
            {
              "@type": "type.googleapis.com/google.rpc.QuotaFailure",
              violations: [
                {
                  quotaMetric: "generativelanguage.googleapis.com/generate_content_free_tier_requests",
                  quotaId: "GenerateRequestsPerMinutePerProjectPerModel-FreeTier",
                  quotaValue: "15",
                },
              ],
            },
            {
              "@type": "type.googleapis.com/google.rpc.RetryInfo",
              retryDelay: "8s",
            },
          ],
        },
      }),
    };

    const classified = classifyGeminiError(rpcErr, PRIMARY_GEMINI_MODEL);
    expect(classified.category).toBe("transient_rpm");
    expect(classified.retrySameModel).toBe(true);
    expect(classified.retryAfterMs).toBe(8000);
    expect(classified.quotaMetric).toBe("generativelanguage.googleapis.com/generate_content_free_tier_requests");
    expect(classified.userMessage).toContain("RPM");
    expect(classified.userMessage).toContain("8 seconds");

    const plainHeaderErr = {
      status: 429,
      headers: { "Retry-After": "12" },
      message: "Too many requests",
    };
    expect(classifyGeminiError(plainHeaderErr, PRIMARY_GEMINI_MODEL).retryAfterMs).toBe(12000);

    const genericRpm = classifyGeminiError({ status: 429, message: "RESOURCE_EXHAUSTED" }, PRIMARY_GEMINI_MODEL);
    expect(genericRpm.userMessage).toContain("15 seconds");
  });

  it("never auto-retries daily quota (RPD) or limit: 0 / unavailable free-tier models", () => {
    const rpdErr = {
      status: 429,
      message: JSON.stringify({
        error: {
          code: 429,
          status: "RESOURCE_EXHAUSTED",
          message: "You exceeded your current quota.",
          details: [
            {
              "@type": "type.googleapis.com/google.rpc.QuotaFailure",
              violations: [
                {
                  quotaMetric: "generativelanguage.googleapis.com/generate_requests_per_model_per_day",
                  quotaId: "GenerateRequestsPerDayPerProjectPerModel-FreeTier",
                  quotaValue: "20",
                },
              ],
            },
          ],
        },
      }),
    };
    const rpd = classifyGeminiError(rpdErr, PRIMARY_GEMINI_MODEL);
    expect(rpd.category).toBe("daily_quota_exhausted");
    expect(rpd.retrySameModel).toBe(false);
    expect(rpd.tryFallbackModel).toBe(true);
    expect(rpd.userMessage).toContain("RPD");

    const limitZeroErr = {
      status: 429,
      message: JSON.stringify({
        error: {
          code: 429,
          status: "RESOURCE_EXHAUSTED",
          message: "Quota exceeded for metric: generate_content_free_tier_requests, limit: 0, model: gemini-2.5-pro",
          details: [
            {
              "@type": "type.googleapis.com/google.rpc.QuotaFailure",
              violations: [
                {
                  quotaMetric: "generativelanguage.googleapis.com/generate_content_free_tier_requests",
                  quotaValue: "0",
                },
              ],
            },
          ],
        },
      }),
    };
    const unavailable = classifyGeminiError(limitZeroErr, "gemini-2.5-pro");
    expect(unavailable.category).toBe("model_unavailable_free_tier");
    expect(unavailable.retrySameModel).toBe(false);
    expect(unavailable.tryFallbackModel).toBe(true);
    expect(unavailable.userMessage).toContain("unavailable on the free tier");
  });

  it("distinguishes HTML proxy/firewall 403 blocks from invalid API keys", () => {
    const proxyErr = {
      status: 403,
      message: "<!DOCTYPE HTML><html><head><title>Zscaler Blocked</title></head><body>Blocked</body></html>",
    };
    const classified = classifyGeminiError(proxyErr, PRIMARY_GEMINI_MODEL);
    expect(classified.category).toBe("service_error");
    expect(classified.retrySameModel).toBe(false);
    expect(classified.tryFallbackModel).toBe(false);
    expect(classified.userMessage).toContain("network proxy or firewall");
  });

  it("scrubs accidental API key strings from logged summaries", () => {
    const leaky = new Error("Request failed for https://example.com?key=AIzaSySecretKey12345678901234567890");
    const classified = classifyGeminiError(leaky, PRIMARY_GEMINI_MODEL);
    expect(classified.rawSummary).not.toContain("AIzaSySecretKey");
    expect(classified.rawSummary).toContain("[redacted]");
  });

  it("computes exponential backoff with jitter and respects Retry-After", () => {
    expect(computeBackoffMs(0, undefined, () => 0)).toBe(1500);
    expect(computeBackoffMs(1, undefined, () => 0)).toBe(3000);
    expect(computeBackoffMs(0, undefined, () => 0.5)).toBe(1800);
    expect(computeBackoffMs(0, 12_000, () => 0)).toBe(12_000);
    expect(computeBackoffMs(0, 12_000, () => 0.5)).toBe(12_200);
    expect(computeBackoffMs(1, 30_000, () => 0.9)).toBe(20_000);
  });
});
