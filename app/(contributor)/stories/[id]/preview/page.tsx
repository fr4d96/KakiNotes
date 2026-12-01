import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import {
  getStoryPreview,
  getRevisionSelections,
} from "@/lib/story/contributor-queries";
import { imageBlockMediaIds, storyContentText } from "@/lib/validation/story";
import { normalizeStoryContentJson } from "@/lib/story/legacy-content";
import { PreviewContentBody } from "@/components/story/preview-content-body";
import { PreviewGallery } from "@/components/story/preview-gallery";
import { PublishChoicePanel } from "@/components/story/publish-choice-panel";
import { ContributorReviewPanel } from "@/components/story/contributor-review-panel";
import { WhatsPublicSummary } from "@/components/story/whats-public-summary";
import { StickyVisible } from "@/components/sticky-visible";
import { StoryStepProgress } from "@/components/story/story-steps";
import { ContributorNoteField } from "@/components/story/contributor-note-field";
import { getEditableStoryWithDraft } from "@/lib/story/contributor-queries";
import { ArrowLeftIcon, DownloadIcon, HiddenEyeIcon } from "@/components/icons";
import { StartRevisionButton } from "@/components/story/start-revision-button";
import { ReopenForEditingButton } from "@/components/story/reopen-for-editing-button";
import {
  EDITING_STORY_STEPS,
  missingStoryRequirements,
  type StoryStepId,
} from "@/lib/story/steps";
import { isPrivateStory } from "@/lib/story/story-visibility";
import { canExportStory } from "@/lib/story/story-export";

// Never statically generated or cached — this can show unpublished,
// draft-only content, so every request must re-authorize against the live
// session (Engineering Rules 10-13). Cache-Control: no-store for this path
// is additionally set in proxy.ts, since a page component itself can only
// influence caching, not append arbitrary response headers.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("preview");
  return { title: t("metaTitle"), robots: { index: false, follow: false } };
}

export default async function StoryPreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const t = await getTranslations("preview");

  let preview;
  try {
    preview = await getStoryPreview(id);
  } catch {
    notFound();
  }
  if (!preview) notFound();

  const parsedContent = normalizeStoryContentJson(preview.contentJson);

  // Same "don't show an inline-placed image twice" rule as the public page
  // (app/(public)/stories/[id]/page.tsx) -- see
  // components/story/story-gallery.tsx's header comment.
  const inlineMediaIds = new Set(
    parsedContent ? imageBlockMediaIds(parsedContent) : [],
  );
  const galleryMedia = preview.media.filter(
    (m) => !inlineMediaIds.has(m.mediaId),
  );

  // Contributor-review "approve"/request-changes/decline (Prompt 4
  // Sub-phase 4): shown only to the linked contributor, only while the
  // story is awaiting THEIR approval of an editor-prepared draft.
  const isAwaitingThisContributorsApproval =
    preview.viewerRelationship === "linked_contributor" &&
    preview.lifecycleStatus === "awaiting_contributor_approval";

  // Ordinary consent-at-submission: owner (self-service) or linked
  // contributor (editorial import, once out of contributor-review limbo),
  // only while the current revision is still a submittable draft -- not
  // already submitted/approved/rejected/etc. Mirrors the server-side
  // submittability rule in submit_revision_with_consent() closely enough
  // for a "should we show this button at all" UI decision; the RPC itself
  // remains the authoritative check regardless of what this renders.
  const canSubmitOwnConsent =
    !isAwaitingThisContributorsApproval &&
    (preview.viewerRelationship === "owner" ||
      preview.viewerRelationship === "linked_contributor") &&
    preview.revisionStatus === "draft" &&
    (preview.lifecycleStatus === "draft" ||
      isPrivateStory(preview.lifecycleStatus) ||
      preview.lifecycleStatus === "published");

  // Mirrors _revision_is_editable() (supabase/migrations/20260803090250_story_internal_helpers.sql):
  // the previewed revision is the story's editable draft only when its own
  // status is still "draft" and the story is in ordinary or replacement
  // authoring -- not frozen for contributor review or any other lifecycle
  // state. get_story_preview() always resolves revisionId to
  // coalesce(current_draft_revision_id, published_revision_id), so a
  // "draft" revisionStatus here can only mean that resolved to the current
  // draft.
  const canEdit =
    preview.revisionStatus === "draft" &&
    (preview.lifecycleStatus === "draft" ||
      isPrivateStory(preview.lifecycleStatus) ||
      preview.lifecycleStatus === "published");

  // The note to editors lives on this page now; read it from the owner's
  // own draft (RLS-scoped RPC) only when the draft is still editable.
  const draftForNote = canEdit
    ? await getEditableStoryWithDraft(preview.storyId).catch(() => null)
    : null;

  // "Download a copy" is for a story that has actually been somewhere --
  // submitted, published, sent back, or deliberately kept private. A plain
  // draft nobody has done anything with yet is work in progress, and the
  // contributor has the editor open on it anyway. canExportStory() is
  // shared with the export Route Handler, which refuses the same cases with
  // a 404 -- this only decides whether to draw the link (Engineering Rule 2:
  // the route is the boundary, not this).
  const canDownloadCopy = canExportStory(
    preview.lifecycleStatus,
    preview.revisionStatus,
  );

  // Nothing in flight, and this is the contributor's own published (or
  // sent-back) story: offer to START a new draft. get_story_preview()
  // resolves the revision as coalesce(current_draft_revision_id,
  // published_revision_id), so a revisionStatus of "approved" here means the
  // page is showing the PUBLISHED revision and no draft exists -- exactly
  // create_next_draft_revision()'s precondition. The RPC re-checks
  // ownership and the in-flight rule itself regardless.
  const canStartRevision =
    (preview.viewerRelationship === "owner" ||
      preview.viewerRelationship === "linked_contributor") &&
    preview.revisionStatus === "approved" &&
    preview.lifecycleStatus === "published";

  // The revision on screen is frozen for a moderator right now, but the
  // owner/contributor can still pull it back out with ReopenForEditingButton
  // (reopen_submission_for_editing()) -- the sibling case to canStartRevision
  // above: there IS something in flight, it's just not editable as-is. Not
  // gated on lifecycleStatus the way canStartRevision is, because "submitted"
  // covers both a first submission (lifecycleStatus "pending_review") and an
  // edit to an already-published story (lifecycleStatus stays "published"
  // throughout, per Engineering Rule 11). The RPC re-checks ownership and the
  // revision's real status regardless.
  const canReopen =
    (preview.viewerRelationship === "owner" ||
      preview.viewerRelationship === "linked_contributor") &&
    preview.revisionStatus === "submitted";

  // Required-before-submit gate: Title/Story content already have their own
  // stricter server-side enforcement (revisionInputSchema rejects an empty
  // title or content on every save), but this is the one place a story
  // could still legitimately reach with an empty title/content -- right
  // after /stories/new creates the shell (content_json defaults to `[]`,
  // which normalizeStoryContentJson() correctly refuses to treat as real
  // content) and before the contributor has written anything yet. Location
  // and tags have no such save-time enforcement at all -- set_locations/
  // set_tags accept an empty selection, by design, since a contributor adds
  // them incrementally. This is deliberately a UI-only gate (the submit
  // form inside PublishChoicePanel stays hidden, the RPC itself is
  // untouched) rather than a new DB
  // constraint: `submit_revision_with_consent()` is exercised by
  // tests/integration/story-rls.integration.test.ts's `publishOwnerStory()`
  // helper across dozens of fixtures that never call set_revision_locations/
  // set_revision_tags, so a hard requirement there would break test:rls, not
  // just this form.
  const selections = canSubmitOwnConsent
    ? await getRevisionSelections(preview.revisionId)
    : null;
  // missingStoryRequirements() (lib/story/steps.ts) rather than an inline
  // list: the editor gates its own "Review & submit" button on the same
  // function, so it can never send a contributor here only for this page to
  // turn them away with a differently-worded complaint. The gate itself is
  // unchanged -- still computed server-side, from this request's own fresh
  // getStoryPreview()/getRevisionSelections() reads, and still only a UI
  // gate on top of submit_revision_with_consent()'s authoritative check.
  //
  // TWO lists, not one, since private stories arrived: the destination is
  // now a choice the contributor makes in the browser, so the server cannot
  // know which gate applies. It computes both from this request's own fresh
  // reads and PublishChoicePanel switches between them; what it must not do
  // is let the client compute either. A public story still needs a tag so it
  // can be found in browse and search; a private one does not, because
  // nobody will ever search for it. Locations are optional for both.
  const requirementInput = {
    title: preview.title,
    hasContent: Boolean(
      parsedContent && storyContentText(parsedContent).trim(),
    ),
    tagCount: selections?.tags.length ?? 0,
  };
  const missingForPublic = canSubmitOwnConsent
    ? missingStoryRequirements({ ...requirementInput, destination: "public" })
    : [];
  const missingForPrivate = canSubmitOwnConsent
    ? missingStoryRequirements({ ...requirementInput, destination: "private" })
    : [];

  // This page is the LAST step of the editor's timeline (see
  // components/story/story-steps.tsx), so it shows the same progress bar,
  // with every earlier step linking back into the editor at that exact
  // step. Only while the draft is still editable -- once it has been
  // submitted there is no step to go back to, and the bar would be
  // offering navigation that 404s on arrival.
  //
  // Completeness is read from the data this page already fetched, not
  // recomputed from a second source: the first three entries are literally
  // the inverse of `missingForPublic` above, so a tick here can never
  // disagree with what the submit gate says.
  const doneSteps: StoryStepId[] = (
    [
      [Boolean(preview.title.trim()), "title"],
      [
        Boolean(parsedContent && storyContentText(parsedContent).trim()),
        "story",
      ],
      [preview.media.length > 0, "photos"],
      [Boolean(selections?.tags.length), "places"],
    ] as const
  )
    .filter(([filled]) => filled)
    .map(([, id]) => id);

  const stepHrefs = Object.fromEntries(
    EDITING_STORY_STEPS.map((s) => [
      s.id,
      `/stories/${preview.storyId}/edit?step=${s.id}`,
    ]),
  ) as Partial<Record<StoryStepId, string>>;

  return (
    <div className="mx-auto max-w-5xl px-4 pt-4 pb-8 sm:px-6 sm:py-12">
      {/* The top row only when it has something on the left (back to
          editing / reopen) or the download has nowhere else to go: on a
          published story the download sits in the "Edit" card
          as an icon, so this row would be a whole line spent on one link. */}
      {(canEdit || canReopen || (canDownloadCopy && !canStartRevision)) && (
        <div className="flex items-center justify-between gap-4 text-sm font-bold">
          {canEdit ? (
            <Link
              href={`/stories/${preview.storyId}/edit?step=places`}
              className="press inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border-subtle pr-4 pl-3 text-accent hover:bg-surface-muted"
            >
              <ArrowLeftIcon className="h-4 w-4" aria-hidden />
              Back to editing
            </Link>
          ) : canReopen ? (
            <ReopenForEditingButton
              storyId={preview.storyId}
              storyTitle={preview.title}
              isPublished={preview.lifecycleStatus === "published"}
              variant="button"
              className="text-accent underline underline-offset-2"
            />
          ) : (
            <span />
          )}
          {/*
          A plain <a>, not next/link: /stories/:id/export is a Route Handler
          that answers with Content-Disposition: attachment, and Link would
          try to client-side navigate rather than let the browser download.

          Hidden while the story is still a plain, never-submitted draft --
          see canExportStory(). The <span /> keeps the row a two-column
          justify-between layout in that case, so "← Back to editing" stays
          left-aligned instead of drifting to the middle.

          A "Back to My Stories" link sat here until 2026-09-07. The route
          out survives in the header, though it costs a tap on a phone:
          checked at 375px, where ContributorNav's inline My Stories link
          collapses into the avatar menu (components/auth/user-avatar-menu.tsx)
          rather than staying on screen. "← Back to editing" beside this is
          unaffected, and is the link a contributor mid-draft actually
          reaches for.
        */}
          {canDownloadCopy && !canStartRevision ? (
            <a
              href={`/stories/${preview.storyId}/export`}
              className="press inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 font-semibold text-foreground/70 hover:bg-surface-muted hover:text-foreground"
            >
              <DownloadIcon className="h-4 w-4" aria-hidden />
              {t("downloadCopy")}
            </a>
          ) : (
            <span />
          )}
        </div>
      )}

      {canStartRevision && (
        <div className="mt-4 flex flex-col gap-2 rounded-md border border-border-subtle p-4 first:mt-0 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            This is your published story. You can change it — it stays live
            while a moderator reviews your update.
          </p>
          <div className="flex shrink-0 items-center gap-2">
            <StartRevisionButton
              storyId={preview.storyId}
              storyTitle={preview.title}
              isPublished
              className="journiq-button inline-flex flex-1 items-center justify-center gap-2 bg-accent text-accent-foreground sm:flex-none"
            />
            {canDownloadCopy && (
              // Same export route as the top-row link (a plain <a>, see
              // above), shrunk to an icon beside Edit.
              <a
                href={`/stories/${preview.storyId}/export`}
                aria-label={t("downloadCopy")}
                title={t("downloadCopy")}
                className="press inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border-subtle text-foreground/80 hover:bg-surface-muted"
              >
                <DownloadIcon className="h-5 w-5" aria-hidden />
              </a>
            )}
          </div>
        </div>
      )}

      {canEdit && (
        <div className="mt-4 border-b border-border-subtle pb-4">
          <StoryStepProgress
            currentStep="review"
            doneSteps={doneSteps}
            hrefs={stepHrefs}
          />
        </div>
      )}

      {/* A quiet note, not a warning: nothing is wrong, the reader only
          needs to know this page is theirs alone. */}
      <div className="mt-4 flex items-start gap-3 rounded-2xl border border-border-subtle bg-surface-muted/60 px-4 py-3 text-sm">
        <HiddenEyeIcon
          className="mt-0.5 h-4 w-4 shrink-0 text-accent"
          aria-hidden
        />
        <p className="text-foreground/80">
          <span className="font-semibold text-foreground">Private preview</span>{" "}
          — exactly how your story looks right now. Only you can see this page,
          and search engines never index it.
        </p>
      </div>

      <h1 className="mt-6 text-2xl font-semibold tracking-tight sm:text-3xl">
        {preview.title}
      </h1>
      {preview.excerpt && (
        <p className="mt-2 text-muted-foreground">{preview.excerpt}</p>
      )}

      <p className="mt-4 text-sm text-muted-foreground">
        Personal experience, not advice — shared by {preview.attributionValue}.
      </p>

      {galleryMedia.length > 0 && (
        <div className="mt-6">
          <PreviewGallery media={galleryMedia} />
        </div>
      )}

      <div className="mt-8">
        {parsedContent ? (
          <PreviewContentBody blocks={parsedContent} media={preview.media} />
        ) : (
          <p className="text-destructive">{t("contentUnavailable")}</p>
        )}
      </div>

      <StickyVisible
        show={isAwaitingThisContributorsApproval || canSubmitOwnConsent}
      >
        <div className="mt-8">
          <WhatsPublicSummary
            attributionType={preview.attributionType}
            attributionValue={preview.attributionValue}
            hasExcerpt={Boolean(preview.excerpt)}
            imageCount={preview.media.length}
            captionedImageCount={
              preview.media.filter((m) => m.caption?.trim()).length
            }
          />
        </div>
      </StickyVisible>

      <StickyVisible show={isAwaitingThisContributorsApproval}>
        <div className="mt-8">
          <ContributorReviewPanel
            storyId={preview.storyId}
            revisionId={preview.revisionId}
            expectedVersion={preview.version}
            hasMedia={preview.media.length > 0}
          />
        </div>
      </StickyVisible>

      {/* The private note to editors, just above the send button (moved
        here from the Places step, 2026-12-01). Only while the draft can
        still change -- the same condition the editor itself uses. */}
      {canEdit && draftForNote && (
        <div className="mt-8">
          <ContributorNoteField
            storyId={preview.storyId}
            initialNote={draftForNote.contributor_note ?? ""}
          />
        </div>
      )}

      <StickyVisible show={canSubmitOwnConsent}>
        <div className="mt-8">
          <PublishChoicePanel
            storyId={preview.storyId}
            revisionId={preview.revisionId}
            expectedVersion={preview.version}
            hasMedia={preview.media.length > 0}
            isEditorialImport={preview.sourceKind === "editorial_import"}
            submitLabel={
              preview.lifecycleStatus === "published"
                ? t("submitCorrection")
                : t("submitForReview")
            }
            /*
              Mirrors keep_revision_private()'s own two refusals so the
              choice is never offered where the database would reject it.
              An editorial import exists because staff prepared it for
              publication, and an already-published story becomes private
              through the governed take-down flow, not through here. The RPC
              re-checks both regardless (Engineering Rule 2).
            */
            allowPrivate={
              preview.sourceKind === "self_submitted" &&
              preview.lifecycleStatus !== "published"
            }
            isAlreadyPrivate={isPrivateStory(preview.lifecycleStatus)}
            missingForPublic={missingForPublic}
            missingForPrivate={missingForPrivate}
            canEdit={canEdit}
          />
        </div>
      </StickyVisible>
    </div>
  );
}
