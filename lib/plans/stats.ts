import "server-only";
import { z } from "zod";
import { callUntypedRpc } from "@/lib/supabase/call-untyped-rpc";
import { createClient } from "@/lib/supabase/server";
import { STORY_STATS_DAYS } from "@/lib/plans/constants";
import { storyStatsRowSchema, type StoryStats } from "@/lib/plans/schema";

/**
 * All-time views across every story the caller owns (any plan). Returns
 * null when it cannot be read, so the page can leave the number out rather
 * than show a wrong zero.
 */
export async function getMyStoryViewTotal(): Promise<number | null> {
  try {
    const supabase = await createClient();
    const data = await callUntypedRpc<unknown>(
      supabase,
      "get_my_story_view_total",
    );
    const parsed = z.coerce.number().int().min(0).safeParse(data);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/**
 * Per-story views for a Pro viewer, keyed by story id. Only call this for a
 * Pro viewer: the RPC refuses anyone else (WHV22). Returns an empty map on
 * any failure.
 */
export async function getMyStoryStats(
  days: number = STORY_STATS_DAYS,
): Promise<Map<string, StoryStats>> {
  try {
    const supabase = await createClient();
    const data = await callUntypedRpc<unknown>(supabase, "get_my_story_stats", {
      p_days: days,
    });
    const rows = z.array(storyStatsRowSchema).safeParse(data ?? []);
    if (!rows.success) return new Map();
    return new Map(rows.data.map((row) => [row.story_id, row]));
  } catch {
    return new Map();
  }
}
