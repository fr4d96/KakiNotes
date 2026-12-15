"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { createDraftSchema, countrySlugSchema } from "@/lib/validation/story";
import { getTranslations } from "next-intl/server";
import { firstIssueMessage } from "@/lib/validation/issue-messages";
import { createSelfServiceDraftShell } from "@/lib/story/mutations";
import { getErrorMessage } from "@/lib/errors";
import { planErrorMessage } from "@/lib/plans/errors";
import { getMyPlan } from "@/lib/plans/get-my-plan";
import { storyLimitState, type StoryLimitState } from "@/lib/plans/limits";
import { COUNTRY_COOKIE, newStoryCountry } from "@/lib/story/countries";

export type NewStoryFormState = {
  error?: string;
};

export async function createDraftAction(
  _prevState: NewStoryFormState,
  formData: FormData,
): Promise<NewStoryFormState> {
  const [t, tv, tCommon, tErr] = await Promise.all([
    getTranslations("newStory"),
    getTranslations("validation"),
    getTranslations("common"),
    getTranslations("actionErrors"),
  ]);
  const user = await getCurrentUser();
  if (!user) {
    return { error: tCommon("mustBeSignedIn") };
  }

  const parsed = createDraftSchema.safeParse({
    title: formData.get("title"),
  });
  if (!parsed.success) {
    return {
      error: firstIssueMessage(parsed.error, tv, "common.invalidInput"),
    };
  }

  // Optional -- only present when StartNewStory rendered the hidden
  // "country" field (i.e. /stories/new?country=... carried a valid slug).
  // Re-validated here regardless of the page's own check (Engineering Rule
  // 2: never trust client-supplied data unchecked) -- an invalid value just
  // falls back to create_self_service_draft()'s own default rather than
  // failing the whole submission over a cosmetic default.
  //
  // Without that field (the New story pop-up, opened from a plain
  // "/stories/new" link), the header's remembered country is used, exactly
  // as the /stories/new page itself would have filled the field in.
  const formCountry = formData.get("country");
  const countryParsed = countrySlugSchema.safeParse(
    newStoryCountry(
      typeof formCountry === "string" ? formCountry : undefined,
      (await cookies()).get(COUNTRY_COOKIE)?.value,
    ),
  );

  let result: { story_id: string; revision_id: string } | null;
  try {
    result = await createSelfServiceDraftShell(
      parsed.data.title,
      countryParsed.success ? countryParsed.data : undefined,
    );
  } catch (error) {
    // getErrorMessage(), not `error instanceof Error` -- the Supabase
    // client can reject an RPC call with a plain PostgrestError-shaped
    // object ({ code, details, hint, message }) that fails that check
    // (confirmed live: create_self_service_draft()'s raised "You must set
    // up your contributor identity..." exception never matched the old
    // check, so every dev-account without a contributor row just saw the
    // generic fallback instead of the actionable message).
    // The free plan's story limit (WHV20). The database is the real gate;
    // this only turns its refusal into a plain sentence.
    const planMessage = planErrorMessage(error, (key, values) =>
      tErr(key, values),
    );
    if (planMessage) return { error: planMessage };
    if (/contributor identity/i.test(getErrorMessage(error, ""))) {
      return {
        error: t("errors.needsContributorIdentity"),
      };
    }
    return { error: t("errors.createFailed") };
  }

  if (!result?.story_id) {
    return { error: t("errors.createFailed") };
  }

  redirect(`/stories/${result.story_id}/edit`);
}

/**
 * Where the caller stands against the free story limit, for the New story
 * pop-up's messaging (the /stories/new page reads the same thing on the
 * server). Messaging only: create_self_service_draft() refuses a 21st story
 * (WHV20) whatever this says. A signed-out caller gets "ok"; the draft
 * action itself refuses them.
 */
export async function newStoryLimitAction(): Promise<StoryLimitState> {
  if (!(await getCurrentUser())) return { kind: "ok" };
  return storyLimitState(await getMyPlan());
}
