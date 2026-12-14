import { z } from "zod";

// Admin tooling (Phase 1) trust boundaries: the /admin/users query string
// and the one Server Action that can change a role. Mirrors
// lib/validation/moderation.ts's convention exactly -- every search-param
// field parses independently and a bad value is silently dropped rather
// than failing the whole page, while the Server Action schema is strict
// and rejects outright.

export const APP_ROLES = ["user", "editor", "moderator", "admin"] as const;
export type AppRoleValue = (typeof APP_ROLES)[number];

const userAccountsFieldSchemas = {
  search: z.string().trim().min(1).max(200),
  role: z.enum(APP_ROLES),
  page: z.coerce.number().int().min(1),
};

export type UserAccountsSearchFilters = {
  search?: string;
  role?: AppRoleValue;
  page: number;
};

// Matches list_user_accounts()'s own default; the RPC independently clamps
// whatever it receives to [1,50], so this is a UI page size, never a trust
// boundary on its own.
export const USER_ACCOUNTS_PAGE_SIZE = 25;

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** Never throws -- same convention as parseModerationQueueSearchParams. */
export function parseUserAccountsSearchParams(
  searchParams: Record<string, string | string[] | undefined>,
): UserAccountsSearchFilters {
  const result: UserAccountsSearchFilters = { page: 1 };
  for (const key of Object.keys(
    userAccountsFieldSchemas,
  ) as (keyof typeof userAccountsFieldSchemas)[]) {
    const raw = firstValue(searchParams[key]);
    if (raw === undefined) continue;
    const parsed = userAccountsFieldSchemas[key].safeParse(raw);
    if (!parsed.success) continue;
    if (key === "page") {
      result.page = parsed.data as number;
    } else if (key === "role") {
      result.role = parsed.data as AppRoleValue;
    } else {
      result.search = parsed.data as string;
    }
  }
  return result;
}

/**
 * The only Server Action input in this phase. `userId` is validated as a
 * uuid here purely so a malformed value gets a friendly message instead of
 * a Postgres cast error -- it is never trusted as authorization
 * (Engineering Rule 2). admin_set_user_role() re-derives the caller's own
 * admin status from the database and applies both the self-demotion and
 * last-admin guards regardless of what this form sent.
 */
export const setUserRoleSchema = z.object({
  userId: z.uuid(),
  role: z.enum(APP_ROLES),
});

export type SetUserRoleInput = z.infer<typeof setUserRoleSchema>;

export const USER_PLANS = ["free", "pro"] as const;
export type UserPlanValue = (typeof USER_PLANS)[number];

/**
 * The plan form's one input. `proUntil` is the LAST DAY Pro is in force, as
 * a YYYY-MM-DD from <input type="date">; it becomes the end of that day
 * (UTC) so "until 31 Dec" includes the 31st. Empty = Pro with no end, and
 * Free always clears it. A Pro end in the past is refused here for a
 * friendly message; admin_set_user_plan() refuses it again regardless
 * (Engineering Rule 2), as it does a non-admin caller.
 */
export const setUserPlanSchema = z
  .object({
    userId: z.uuid(),
    plan: z.enum(USER_PLANS),
    proUntil: z.preprocess(
      (value) => (value === "" || value === null ? undefined : value),
      z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a valid end date.")
        .refine((value) => !Number.isNaN(Date.parse(`${value}T23:59:59Z`)), {
          message: "Choose a valid end date.",
        })
        .optional(),
    ),
  })
  .transform((input, ctx) => {
    if (input.plan === "free" || input.proUntil === undefined) {
      return { userId: input.userId, plan: input.plan, proUntil: null };
    }
    const proUntil = `${input.proUntil}T23:59:59.000Z`;
    if (Date.parse(proUntil) <= Date.now()) {
      ctx.addIssue({
        code: "custom",
        path: ["proUntil"],
        message: "The end date must be in the future.",
      });
      return z.NEVER;
    }
    return { userId: input.userId, plan: input.plan, proUntil };
  });

export type SetUserPlanInput = z.output<typeof setUserPlanSchema>;
