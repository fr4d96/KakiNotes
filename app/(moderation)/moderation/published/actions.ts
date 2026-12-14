"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUserRole, resolveStaffAccess } from "@/lib/auth/roles";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import {
  markPublishedRevisionReviewed,
  takeDownPublishedStory,
} from "@/lib/story/moderation";
import { invalidatePublicCacheSafely } from "@/lib/story/approve-revision";
import {
  markReviewedSchema,
  takeDownSchema,
} from "@/lib/validation/moderation";
import { logStaffAction } from "@/lib/log";
import { getErrorMessage } from "@/lib/errors";

export type PublishedReviewResult = { ok: true } | { ok: false; error: string };

/**
 * The role is re-derived here to fail fast with a readable message; the RPCs
 * re-check it and are the boundary that actually holds (Engineering Rules 2-3).
 */
async function requireModeratorOrAdmin(): Promise<string | null> {
  const role = await getCurrentUserRole();
  return resolveStaffAccess(role, ["moderator", "admin"]).ok
    ? null
    : "Only a moderator or admin can do this.";
}

/** Keep a live story: it leaves the review queue and its notifications clear. */
export async function markReviewedAction(
  revisionId: string,
): Promise<PublishedReviewResult> {
  const authError = await requireModeratorOrAdmin();
  if (authError) return { ok: false, error: authError };

  const parsed = markReviewedSchema.safeParse({ revisionId });
  if (!parsed.success) return { ok: false, error: "Invalid story." };

  const actor = (await getCurrentUser())?.id ?? null;
  try {
    await markPublishedRevisionReviewed(parsed.data.revisionId);
  } catch (error) {
    logStaffAction({
      actor,
      action: "moderation.mark_reviewed",
      target: parsed.data.revisionId,
      outcome: "error",
    });
    return {
      ok: false,
      error: getErrorMessage(error, "Could not mark this story reviewed."),
    };
  }

  logStaffAction({
    actor,
    action: "moderation.mark_reviewed",
    target: parsed.data.revisionId,
    outcome: "success",
  });
  revalidatePath("/moderation/published");
  return { ok: true };
}

/**
 * Take a live story down. It goes back to its contributor with the reason
 * (they are notified, and can edit and publish again). Public pages and the
 * photo cache are purged only after the RPC has committed, and a purge
 * failure never turns a successful takedown into an error.
 */
export async function takeDownAction(input: {
  storyId: string;
  expectedVersion: number;
  slug: string;
  reason: string;
}): Promise<PublishedReviewResult> {
  const authError = await requireModeratorOrAdmin();
  if (authError) return { ok: false, error: authError };

  const parsed = takeDownSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid request.",
    };
  }

  const actor = (await getCurrentUser())?.id ?? null;
  try {
    await takeDownPublishedStory({
      storyId: parsed.data.storyId,
      expectedVersion: parsed.data.expectedVersion,
      reason: parsed.data.reason,
    });
  } catch (error) {
    logStaffAction({
      actor,
      action: "moderation.take_down",
      target: parsed.data.storyId,
      outcome: "error",
    });
    return {
      ok: false,
      error: getErrorMessage(error, "Could not take this story down."),
    };
  }

  invalidatePublicCacheSafely(parsed.data.slug, "moderation.take_down");
  logStaffAction({
    actor,
    action: "moderation.take_down",
    target: parsed.data.storyId,
    outcome: "success",
  });
  revalidatePath("/moderation/published");
  return { ok: true };
}
