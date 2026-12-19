import { NextResponse, type NextRequest } from "next/server";
import { runAnalyze } from "@/lib/ai/analyze";
import { checkRateLimit, handleApiError, readValidatedBody } from "@/lib/apiServer";
import { analyzeRequestSchema } from "@/lib/validation/schemas";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    checkRateLimit(req, "analyze", 30);
    const body = await readValidatedBody(req, analyzeRequestSchema);
    const analysis = await runAnalyze(body);
    return NextResponse.json(analysis);
  } catch (err) {
    return handleApiError(err);
  }
}
