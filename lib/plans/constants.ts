/**
 * Free-plan limits. Dependency-free on purpose: imported by Client
 * Components, server code and lib/story/image-validation.ts alike.
 *
 * These MIRROR the database (public._free_story_limit() and
 * public._free_images_per_revision() in
 * supabase/migrations/20261214100000_free_pro_plans.sql), which is the real
 * gate. They are used for fallbacks and for messaging only, never as
 * authorization (Engineering Rules 2 and 3). The limit a viewer is actually
 * under comes from get_my_plan() (lib/plans/get-my-plan.ts).
 */
export const FREE_STORY_LIMIT = 20;
export const FREE_IMAGES_PER_STORY = 12;

/** From this many owned stories a free user sees an "X of 20" counter. */
export const STORY_LIMIT_WARNING_AT = 15;

/** The window get_my_story_stats() is asked for on My Stories. */
export const STORY_STATS_DAYS = 30;
