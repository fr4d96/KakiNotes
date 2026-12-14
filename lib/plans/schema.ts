import { z } from "zod";

/**
 * One row of get_my_plan() (20261214100000_free_pro_plans.sql). Parsed
 * rather than cast: the RPC is called through callUntypedRpc until
 * types/database.ts catches up, so this is the only type check the row gets.
 * A limit of null means unlimited.
 */
export const myPlanRowSchema = z.object({
  plan: z.enum(["free", "pro"]),
  pro_until: z.string().nullable(),
  is_staff: z.boolean(),
  stories_owned: z.number().int().min(0),
  story_limit: z.number().int().min(0).nullable(),
  images_per_story_limit: z.number().int().min(0).nullable(),
});

export type MyPlanRow = z.infer<typeof myPlanRowSchema>;

/** The camel-cased view the app works with. */
export type MyPlan = {
  plan: "free" | "pro";
  /** ISO timestamp the Pro plan ends, or null (free, or Pro with no end). */
  proUntil: string | null;
  isStaff: boolean;
  /** null = unknown (the plan could not be read; never show a made-up count). */
  storiesOwned: number | null;
  /** null = unlimited. */
  storyLimit: number | null;
  /** null = unlimited. */
  imagesPerStoryLimit: number | null;
};

export function toMyPlan(row: MyPlanRow): MyPlan {
  return {
    plan: row.plan,
    proUntil: row.pro_until,
    isStaff: row.is_staff,
    storiesOwned: row.stories_owned,
    storyLimit: row.story_limit,
    imagesPerStoryLimit: row.images_per_story_limit,
  };
}

/** get_my_plan() returns exactly one row; anything else is a bad response. */
export function parseMyPlan(data: unknown): MyPlan | null {
  const row = Array.isArray(data) ? data[0] : data;
  const parsed = myPlanRowSchema.safeParse(row);
  return parsed.success ? toMyPlan(parsed.data) : null;
}

/** One row of get_my_story_stats(). `daily` is the last N days with views. */
export const storyStatsRowSchema = z.object({
  story_id: z.uuid(),
  // bigint columns can arrive as numbers or numeric strings through PostgREST.
  total_views: z.coerce.number().int().min(0),
  recent_views: z.coerce.number().int().min(0),
  daily: z
    .array(
      z.object({
        date: z.string(),
        views: z.coerce.number().int().min(0),
      }),
    )
    .default([]),
});

export type StoryStats = z.infer<typeof storyStatsRowSchema>;

export const proContributorRowSchema = z.object({ contributor_id: z.uuid() });
