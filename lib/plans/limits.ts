import {
  FREE_IMAGES_PER_STORY,
  FREE_STORY_LIMIT,
  STORY_LIMIT_WARNING_AT,
} from "@/lib/plans/constants";
import type { MyPlan } from "@/lib/plans/schema";

/**
 * What the New story entry should show. Messaging only: the database
 * (create_self_service_draft, WHV20) is the real gate.
 */
export type StoryLimitState =
  | { kind: "unlimited" }
  | { kind: "ok" }
  | { kind: "near"; owned: number; limit: number }
  | { kind: "reached"; owned: number; limit: number };

export function storyLimitState(
  plan: Pick<MyPlan, "storiesOwned" | "storyLimit">,
): StoryLimitState {
  const { storiesOwned: owned, storyLimit: limit } = plan;
  if (limit === null) return { kind: "unlimited" };
  if (owned === null) return { kind: "ok" };
  if (owned >= limit) return { kind: "reached", owned, limit };
  // The warning threshold is relative to the real limit so a changed limit
  // keeps the same "last five" feel.
  const warnAt = Math.min(STORY_LIMIT_WARNING_AT, limit);
  if (owned >= warnAt) return { kind: "near", owned, limit };
  return { kind: "ok" };
}

/**
 * Slots left for images on a revision. null limit = unlimited, returned as
 * Infinity so callers can `slice(0, remaining)` without a branch.
 */
export function remainingImageSlots(
  limit: number | null | undefined,
  used: number,
): number {
  const cap = limit === undefined ? FREE_IMAGES_PER_STORY : limit;
  if (cap === null) return Number.POSITIVE_INFINITY;
  return Math.max(0, cap - used);
}

/** Free-plan defaults, used when the viewer's plan could not be read. */
export const FALLBACK_FREE_PLAN: MyPlan = {
  plan: "free",
  proUntil: null,
  isStaff: false,
  storiesOwned: null,
  storyLimit: FREE_STORY_LIMIT,
  imagesPerStoryLimit: FREE_IMAGES_PER_STORY,
};

/** Whether a stored Pro row's end date has passed (so it is free in effect). */
export function proHasEnded(proUntil: string | null): boolean {
  return proUntil !== null && new Date(proUntil).getTime() <= Date.now();
}
