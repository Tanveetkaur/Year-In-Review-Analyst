import { NextResponse, type NextRequest } from "next/server";
import { runStory } from "@/lib/ai/story";
import { checkRateLimit, handleApiError, readValidatedBody } from "@/lib/apiServer";
import { storyRequestSchema } from "@/lib/validation/schemas";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    checkRateLimit(req, "story", 15);
    const body = await readValidatedBody(req, storyRequestSchema);
    const story = await runStory(body);
    return NextResponse.json(story);
  } catch (err) {
    return handleApiError(err);
  }
}
