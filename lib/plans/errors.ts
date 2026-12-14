import { FREE_IMAGES_PER_STORY, FREE_STORY_LIMIT } from "@/lib/plans/constants";

/**
 * Maps the plan SQLSTATEs raised by 20261214100000_free_pro_plans.sql onto
 * message keys, the same way lib/story/rpc-errors.ts does for WHV10-WHV18:
 * Supabase/PostgREST surfaces the SQLSTATE as `.code` on the error object.
 *
 *   WHV20  free plan story limit reached (create_self_service_draft)
 *   WHV21  free plan image limit reached (begin_story_media_upload,
 *          begin_drive_media_upload)
 *   WHV22  Pro plan required (get_my_story_stats)
 *
 * The keys live under `actionErrors.*` in i18n/messages/<locale>.json.
 */
const PLAN_ERROR_KEYS = {
  WHV20: "storyLimitReached",
  WHV21: "imageLimitReached",
  WHV22: "proRequired",
} as const;

export type PlanErrorKey =
  (typeof PLAN_ERROR_KEYS)[keyof typeof PLAN_ERROR_KEYS];

function errorCode(error: unknown): string | null {
  if (typeof error !== "object" || error === null || !("code" in error)) {
    return null;
  }
  const code = (error as { code?: unknown }).code;
  return typeof code === "string" ? code : null;
}

/** The actionErrors.* key for a plan refusal, or null for anything else. */
export function planErrorKey(error: unknown): PlanErrorKey | null {
  const code = errorCode(error);
  return code !== null && Object.hasOwn(PLAN_ERROR_KEYS, code)
    ? PLAN_ERROR_KEYS[code as keyof typeof PLAN_ERROR_KEYS]
    : null;
}

export const isStoryLimitError = (error: unknown) =>
  planErrorKey(error) === "storyLimitReached";
export const isImageLimitError = (error: unknown) =>
  planErrorKey(error) === "imageLimitReached";
export const isProRequiredError = (error: unknown) =>
  planErrorKey(error) === "proRequired";

/**
 * The friendly, translated sentence for a plan refusal, or null when the
 * error is something else. `translate` is the caller's
 * getTranslations("actionErrors"), wrapped so its key type narrows:
 *
 *   planErrorMessage(error, (key, values) => tErr(key, values))
 */
export function planErrorMessage(
  error: unknown,
  translate: (key: PlanErrorKey, values: { limit: number }) => string,
): string | null {
  const key = planErrorKey(error);
  if (key === null) return null;
  const limit =
    key === "imageLimitReached" ? FREE_IMAGES_PER_STORY : FREE_STORY_LIMIT;
  return translate(key, { limit });
}
