"use server";

import { getTranslations } from "next-intl/server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import {
  deleteDraftStory,
  discardDraftRevision,
  requestStoryTakedown,
  cancelStoryTakedownRequest,
} from "@/lib/story/mutations";
import { listMyStories } from "@/lib/story/contributor-queries";
import {
  discardDraftSchema,
  requestTakedownSchema,
  cancelTakedownSchema,
} from "@/lib/validation/story";
import { logAppEvent } from "@/lib/log";
import { getErrorMessage } from "@/lib/errors";
import { firstIssueMessage } from "@/lib/validation/issue-messages";

export type DeleteDraftStoryResult =
  { ok: true } | { ok: false; error: string };

/**
 * Maps delete_draft_story() / discard_draft_revision()'s own raised text to
 * a translated, friendly message — same mechanism as
 * withdrawalErrorMessage() below, and for the same reason: those RPCs have
 * no dedicated SQLSTATE, so this is matched on message text, deliberately
 * narrowly.
 *
 * Since 20261213053533_delete_drafts_with_history.sql a draft with prior
 * review history CAN be deleted, so the old "prior reviewed revision
 * history" case is gone. What remains reachable from a stale page (list
 * loaded before a background change) is "it went to review meanwhile" and
 * "it changed meanwhile"; the RPC re-checks regardless (Engineering Rule 2).
 */
function draftRemovalErrorMessage(
  error: unknown,
  tErr: Awaited<ReturnType<typeof getTranslations<"actionErrors">>>,
  fallback: "deleteStoryFailed" | "discardDraftFailed",
): string {
  // The PATTERNS stay English: they match the database function's own
  // raised text, which is not user-facing and never translated. Anything
  // that doesn't match a known case falls back to the generic translated
  // message — this never surfaces raw Postgres text to the contributor.
  const raw = getErrorMessage(error, "");
  if (/waiting for review/i.test(raw)) return tErr("draftInReview");
  if (/stale version/i.test(raw)) return tErr("draftChangedMeanwhile");
  return tErr(fallback);
}

/**
 * Backs the "Delete" action on a never-published story in My Stories
 * (my-stories-view.tsx) — including one that was sent back or rejected by a
 * moderator. No moderator is involved: nothing about it is public.
 * delete_draft_story() (the RPC this calls through lib/story/mutations.ts)
 * is the real safety boundary — it refuses anything ever published or
 * currently waiting for review, and re-checks ownership.
 */
export async function deleteDraftStoryAction(
  storyId: string,
  expectedVersion: number,
): Promise<DeleteDraftStoryResult> {
  const [tErr, tCommon] = await Promise.all([
    getTranslations("actionErrors"),
    getTranslations("common"),
  ]);
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: tCommon("mustBeSignedIn") };
  }

  try {
    await deleteDraftStory(storyId, expectedVersion);
  } catch (error) {
    return {
      ok: false,
      error: draftRemovalErrorMessage(error, tErr, "deleteStoryFailed"),
    };
  }

  // Without this, the deleted story could still come back on the next
  // render of "/my-stories" -- router.refresh() (my-stories-view.tsx) only
  // asks Next to re-render the current route, it does not by itself
  // guarantee a server-rendered result cached under that path gets rebuilt.
  // Every other mutating action in this file (requestStoryTakedownAction,
  // cancelStoryTakedownAction below) already does this on success; this one
  // was missing it.
  revalidatePath("/my-stories");
  logAppEvent({
    event: "story.draft.deleted",
    target: storyId,
    outcome: "success",
  });
  return { ok: true };
}

/**
 * Backs "Discard draft" on a PUBLISHED story that has an unsubmitted edit.
 * Only the edit goes; the published version and public page stay exactly as
 * they are, which is why — unlike "Take down" — this needs no moderator.
 * discard_draft_revision() re-checks ownership, state and version.
 */
export async function discardDraftRevisionAction(
  storyId: string,
  expectedVersion: number,
): Promise<DeleteDraftStoryResult> {
  const [tErr, tv, tCommon] = await Promise.all([
    getTranslations("actionErrors"),
    getTranslations("validation"),
    getTranslations("common"),
  ]);
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: tCommon("mustBeSignedIn") };
  }

  const parsed = discardDraftSchema.safeParse({ storyId, expectedVersion });
  if (!parsed.success) {
    return {
      ok: false,
      error: firstIssueMessage(parsed.error, tv, "common.invalidInput"),
    };
  }

  try {
    await discardDraftRevision(
      parsed.data.storyId,
      parsed.data.expectedVersion,
    );
  } catch (error) {
    return {
      ok: false,
      error: draftRemovalErrorMessage(error, tErr, "discardDraftFailed"),
    };
  }

  // The public page did not change, so only the contributor's own list and
  // editor need refreshing.
  revalidatePath("/my-stories");
  revalidatePath(`/stories/${parsed.data.storyId}/edit`);
  logAppEvent({
    event: "story.draft.discarded",
    target: parsed.data.storyId,
    outcome: "success",
  });
  return { ok: true };
}

export type WithdrawStoryResult = { ok: true } | { ok: false; error: string };

/**
 * revoke_publication_consent() raises plain, developer-facing exceptions
 * with no dedicated SQLSTATE (unlike submit_revision_with_consent()'s
 * WHV01/WHV03 — see lib/story/rpc-errors.ts), and several of them embed the
 * raw story UUID. Matched on message text here, deliberately narrowly, and
 * translated into something a contributor can act on; anything unrecognised
 * falls through to the generic message rather than leaking a Postgres string
 * into the UI. If those messages ever gain real SQLSTATEs, switch to those —
 * this is the weaker of the two mechanisms and is only used because the
 * stronger one does not exist for this function.
 */
async function withdrawalErrorMessage(error: unknown): Promise<string> {
  const t = await getTranslations("takedown");
  const raw = getErrorMessage(error, "");
  // The PATTERNS stay English: they match the database function's own
  // raised text, which is not user-facing and never translated.
  if (/already been revoked/i.test(raw)) return t("alreadyDown");
  if (/stale version/i.test(raw)) return t("changedWhileOpen");
  if (/only the story owner/i.test(raw)) return t("notYours");
  if (/already awaiting review/i.test(raw)) return t("alreadyRequested");
  if (/already been decided/i.test(raw)) return t("alreadyReviewed");
  if (/only a published story/i.test(raw)) return t("onlyPublished");
  if (/no such story/i.test(raw)) return t("gone");
  return t("failed");
}

/**
 * Backs "Take down" on a PUBLISHED story in My Stories — which, as of
 * migration 20260903100000, ASKS rather than acts. The story stays publicly
 * visible until a moderator decides.
 *
 * That window is a deliberate product decision and a real cost: a story its
 * own author has asked to remove stays up meanwhile. The contributor-facing
 * copy says so rather than implying the story is already gone, and the
 * moderation queue orders oldest-first for the same reason.
 *
 * The old direct path is gone at the database level too, not merely hidden:
 * revoke_publication_consent() is admin-only now, so a hand-crafted
 * PostgREST call cannot skip the approval step (Engineering Rules 2/3).
 *
 * Ownership and publication state are re-derived here from list_my_stories()
 * — an owner-scoped RPC that only ever returns the caller's own stories —
 * never read from the client. `expectedVersion` is the one value that
 * legitimately comes from the client: it is an optimistic-concurrency token,
 * and re-deriving it server-side would defeat the check rather than harden
 * it.
 */
export async function requestStoryTakedownAction(
  storyId: string,
  expectedVersion: number,
  note?: string,
): Promise<WithdrawStoryResult> {
  const [tErr, tv, tCommon, tTakedown] = await Promise.all([
    getTranslations("actionErrors"),
    getTranslations("validation"),
    getTranslations("common"),
    getTranslations("takedown"),
  ]);
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: tCommon("mustBeSignedIn") };
  }

  const parsed = requestTakedownSchema.safeParse({
    storyId,
    expectedVersion,
    note,
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: firstIssueMessage(parsed.error, tv, "common.invalidInput"),
    };
  }

  let story;
  try {
    const stories = await listMyStories();
    story = stories.find((row) => row.id === parsed.data.storyId);
  } catch (error) {
    return {
      ok: false,
      error: getErrorMessage(error, tErr("loadStoryFailed")),
    };
  }

  // Not found means "not yours" as far as this RPC is concerned — the same
  // answer either way, so there is nothing here to probe for.
  if (!story) {
    return { ok: false, error: tTakedown("notYours") };
  }
  if (story.lifecycle_status !== "published") {
    return { ok: false, error: tTakedown("onlyPublished") };
  }

  try {
    await requestStoryTakedown(
      parsed.data.storyId,
      parsed.data.expectedVersion,
      parsed.data.note || null,
    );
  } catch (error) {
    return { ok: false, error: await withdrawalErrorMessage(error) };
  }

  // Deliberately NO public-cache invalidation here: nothing about the public
  // page changed. The story is still published, and pretending otherwise
  // would be the one thing this flow must not do.
  revalidatePath("/my-stories");
  logAppEvent({
    event: "story.takedown.requested",
    target: parsed.data.storyId,
    outcome: "success",
  });
  return { ok: true };
}

/** The contributor changes their mind before anyone has acted. */
export async function cancelStoryTakedownAction(
  requestId: string,
): Promise<WithdrawStoryResult> {
  const [tErr, tCommon] = await Promise.all([
    getTranslations("actionErrors"),
    getTranslations("common"),
  ]);
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: tCommon("mustBeSignedIn") };
  }

  const parsed = cancelTakedownSchema.safeParse({ requestId });
  if (!parsed.success) {
    return { ok: false, error: tErr("invalidRequest") };
  }

  try {
    // Ownership is checked inside the RPC against the request's own story —
    // there is no owner-scoped list to re-derive a request id from, so the
    // database is the only boundary here, which is exactly what it is for.
    await cancelStoryTakedownRequest(parsed.data.requestId);
  } catch (error) {
    return { ok: false, error: await withdrawalErrorMessage(error) };
  }

  revalidatePath("/my-stories");
  logAppEvent({
    event: "story.takedown.cancelled",
    target: parsed.data.requestId,
    outcome: "success",
  });
  return { ok: true };
}
