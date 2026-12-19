import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import type { z, ZodTypeAny } from "zod";
import { AppError, ParseError } from "@/lib/errors";
import type { ApiErrorBody } from "@/types/api";

/* ------------------------- In-memory rate limiter ------------------------ */

interface RateBucket {
  timestamps: number[];
}

const buckets = new Map<string, RateBucket>();
const WINDOW_MS = 60_000;

export function checkRateLimit(req: NextRequest, routeKey: string, maxPerMinute = 30): void {
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || req.headers.get("x-real-ip") || "local";
  const key = `${routeKey}:${ip}`;
  const now = Date.now();

  let bucket = buckets.get(key);
  if (!bucket) {
    bucket = { timestamps: [] };
    buckets.set(key, bucket);
  }
  bucket.timestamps = bucket.timestamps.filter((t) => now - t < WINDOW_MS);
  if (bucket.timestamps.length >= maxPerMinute) {
    throw new AppError("rate_limited", "Local request throttle reached — wait 15 seconds before retrying.", 429);
  }
  bucket.timestamps.push(now);

  if (buckets.size > 2000) {
    for (const [k, v] of buckets) {
      if (v.timestamps.every((t) => now - t >= WINDOW_MS)) buckets.delete(k);
    }
  }
}

/* --------------------- Bounded JSON body validation ---------------------- */

const DEFAULT_MAX_BODY_BYTES = 10 * 1024 * 1024;

export async function readValidatedBody<S extends ZodTypeAny>(
  req: NextRequest,
  schema: S,
  maxBytes = DEFAULT_MAX_BODY_BYTES,
): Promise<z.output<S>> {
  const declaredLen = Number(req.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLen) && declaredLen > maxBytes) {
    throw new AppError("payload_too_large", "Request payload exceeds the maximum allowed size.", 413);
  }

  let rawText: string;
  try {
    rawText = await req.text();
  } catch {
    throw new AppError("bad_request", "Could not read request body.", 400);
  }

  if (Buffer.byteLength(rawText, "utf8") > maxBytes) {
    throw new AppError("payload_too_large", "Request payload exceeds the maximum allowed size.", 413);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new AppError("bad_request", "Malformed JSON body.", 400);
  }

  const result = schema.safeParse(parsed);
  if (!result.success) {
    const detail = result.error.issues
      .slice(0, 3)
      .map((i) => `${i.path.join(".") || "body"}: ${i.message}`)
      .join("; ");
    throw new AppError("bad_request", `Invalid request payload (${detail}).`, 400);
  }
  return result.data;
}

/* ------------------------ Unified JSON error mapper ---------------------- */

export function handleApiError(err: unknown): NextResponse<ApiErrorBody> {
  if (err instanceof AppError) {
    return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: err.status });
  }
  if (err instanceof ParseError) {
    return NextResponse.json({ error: { code: "parse_failed", message: err.message } }, { status: 422 });
  }
  const fallback = err instanceof Error ? err.message.slice(0, 200) : "Unexpected server error";
  return NextResponse.json({ error: { code: "internal", message: fallback } }, { status: 500 });
}
