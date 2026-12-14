import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { callUntypedRpc } from "@/lib/supabase/call-untyped-rpc";
import { getClientIp } from "@/lib/rate-limit";
import { checkViewRateLimit } from "@/lib/plans/view-rate-limit";

export const runtime = "nodejs";

const bodySchema = z.object({ storyId: z.uuid() });

/**
 * POST /story-view  { storyId }
 *
 * Counts one view of a published story, called once per browser session by
 * StoryViewBeacon. The id is validated, the caller is rate-limited per IP,
 * and the count goes through record_story_view() on the ordinary
 * cookie-aware, publishable-key client (never the service role): the
 * function itself ignores unpublished stories and the owner's own reads
 * (Engineering Rules 2, 3, 12). Always answers 204 for a well-formed
 * request, so the response reveals nothing about whether a story exists.
 */
export async function POST(request: NextRequest) {
  const verdict = checkViewRateLimit(await getClientIp());
  if (!verdict.allowed) {
    return new NextResponse(null, {
      status: 429,
      headers: { "Retry-After": String(verdict.retryAfterSeconds) },
    });
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid story." }, { status: 400 });
  }

  try {
    const supabase = await createClient();
    await callUntypedRpc<null>(supabase, "record_story_view", {
      p_story_id: parsed.data.storyId,
    });
  } catch {
    // A view we could not count is never worth an error for the reader.
  }
  return new NextResponse(null, { status: 204 });
}
