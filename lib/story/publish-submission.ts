import "server-only";
import {
  beginStoryPublicationAttempt,
  finalizeStoryPublication,
  getRevisionPublicationContext,
} from "@/lib/story/moderation";
import { copyStoryMediaToPublic } from "@/lib/story/image-pipeline";
import { runApproveOrchestration } from "@/lib/story/publish-orchestration";
import { invalidatePublicCacheSafely } from "@/lib/story/approve-revision";
import { logAppEvent } from "@/lib/log";
import { getErrorMessage } from "@/lib/errors";

export type PublishSubmissionResult =
  { ok: true; slug: string } | { ok: false; error: string };

/**
 * Publish-on-submit (owner decision 2026-12-14): publish a revision the
 * caller has JUST submitted, as the caller.
 *
 * This is the same publication path a moderator's approval takes --
 * begin attempt -> copy each Supabase photo's stripped derivative to the
 * public bucket -> finalize -- so every check it makes still holds. The
 * database decides who may drive it: begin_story_publication_attempt() and
 * get_revision_publication_context() accept a moderator/admin, or the person
 * who recorded this revision's consent (Engineering Rules 2-3). Only the
 * revision id comes from the caller; the story, slug and photos are read
 * server-side.
 *
 * Never throws. On failure the revision stays `submitted`, sits in the
 * moderation queue with a story_submitted notification, and a moderator can
 * publish it by hand -- the caller only has to tell the user.
 */
export async function publishSubmission(
  revisionId: string,
  action: string,
  deps: {
    getContext: typeof getRevisionPublicationContext;
    beginAttempt: typeof beginStoryPublicationAttempt;
    copyMedia: typeof copyStoryMediaToPublic;
    finalize: typeof finalizeStoryPublication;
    invalidate: typeof invalidatePublicCacheSafely;
  } = {
    getContext: getRevisionPublicationContext,
    beginAttempt: beginStoryPublicationAttempt,
    copyMedia: copyStoryMediaToPublic,
    finalize: finalizeStoryPublication,
    invalidate: invalidatePublicCacheSafely,
  },
): Promise<PublishSubmissionResult> {
  let context;
  try {
    context = await deps.getContext(revisionId);
  } catch (error) {
    const message = getErrorMessage(error, "Could not load the story.");
    logAppEvent({
      event: action,
      target: revisionId,
      outcome: "error",
      detail: `context: ${message}`,
    });
    return { ok: false, error: message };
  }

  const result = await runApproveOrchestration(
    { revisionId, media: context.media },
    {
      beginAttempt: deps.beginAttempt,
      copyMedia: deps.copyMedia,
      finalize: deps.finalize,
    },
  );

  if (!result.ok) {
    logAppEvent({
      event: action,
      target: revisionId,
      outcome: "error",
      detail: `${result.stage}${result.mediaId ? ` ${result.mediaId}` : ""}: ${result.error}`,
    });
    return { ok: false, error: result.error };
  }

  deps.invalidate(context.slug, action);
  logAppEvent({ event: action, target: revisionId, outcome: "success" });
  return { ok: true, slug: context.slug };
}
