import { NextResponse, type NextRequest } from "next/server";
import { runAsk } from "@/lib/ai/ask";
import { checkRateLimit, handleApiError, readValidatedBody } from "@/lib/apiServer";
import { askRequestSchema } from "@/lib/validation/schemas";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    checkRateLimit(req, "ask", 25);
    const body = await readValidatedBody(req, askRequestSchema);
    const result = await runAsk(body);
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
