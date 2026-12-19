import { NextResponse, type NextRequest } from "next/server";
import { runPlan } from "@/lib/ai/plan";
import { checkRateLimit, handleApiError, readValidatedBody } from "@/lib/apiServer";
import { planRequestSchema } from "@/lib/validation/schemas";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    checkRateLimit(req, "plan", 15);
    const body = await readValidatedBody(req, planRequestSchema);
    const plan = await runPlan(body);
    return NextResponse.json(plan);
  } catch (err) {
    return handleApiError(err);
  }
}
