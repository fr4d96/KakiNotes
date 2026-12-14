# Content Governance — Kakinotes

This governs how stories and images get from a contributor or editor into public view, and how they
can be corrected or removed afterward. It exists because the product's core value proposition is
trust: every published story must be a real person's account, published with their actual permission,
using images they actually have the rights to share.

## Contributor attribution

- Every story has exactly one contributor of record, recorded internally with an account/identity link.
- The contributor chooses how they are displayed publicly: full name, first name + initial, or a
  pseudonym. This choice is stored explicitly per contributor (or per story, if a contributor wants
  different display names on different stories) — never inferred or defaulted without their input.
- A public contributor profile shows only fields the contributor has explicitly marked public
  (Engineering Rule 16). Nothing is public by default beyond the display name and their published
  stories.

**Implemented as of Prompt 2** (see
[docs/architecture.md](architecture.md#rls-strategy--prompt-2-authprofilesrolescontributors)):
`contributors.attribution_type` (`real_name` / `display_name` / `pseudonym` / `anonymous`) and
`contributors.display_name` are the contributor's explicit, stored choice — set via the account
page's "Contributor identity" form, never defaulted or inferred. `contributors.public_status`
(`private` / `public` / `archived`) gates public visibility: `private` (the default) is visible only
to the linked owner and staff; only `public` is visible to anonymous/other-user queries.
`profiles.public_profile_enabled` + `profiles.public_slug` is the equivalent opt-in for the
account-level profile page (separate concept from a contributor's public byline — see
[docs/architecture.md](architecture.md) "Data-access conventions"). A contributor record may exist
before any linked account (`linked_user_id IS NULL`) for the founding-catalogue import case below;
linking it to a real account afterward is a trusted, staff-only, audited operation
(`public.link_contributor_to_user()`), never a self-service claim of an existing record.

**The byline avatar travels with the name (owner decision 2026-11-18).** A contributor's avatar
— one emoji from the fixed set in `lib/avatar.ts`, never a photo or free text — is public wherever
their name is: a published story's byline and card show it unless the story's consent or the
contributor's own attribution is `anonymous`, whether or not their profile is `public`. It is
treated as part of the display name the contributor chose, not as a separate profile field, so it
needs no opt-in of its own under Engineering Rule 16. The profile page, the profile link on a
byline and the directory listing still require `public_status = 'public'`. See
`supabase/migrations/20261118090000_byline_avatar_follows_name.sql`.

**Implemented as of Prompt 5: the public contributor directory (`/contributors`).** Listing is
narrower than `public_status = 'public'` alone — a contributor also needs a usable `public_slug`,
`attribution_type` other than `anonymous` (choosing to be anonymous and also getting a named public
profile page are in tension), and at least one published story (an empty public profile page isn't
useful, and avoids a public directory of accounts with nothing to show). See
`list_public_contributors()`/`get_public_contributor()` in
[docs/architecture.md](architecture.md#public-discovery-and-seo-prompt-5).

## Publication consent

- No story is submitted for moderation without an explicit, recorded publication-permission
  confirmation from the contributor (or, for founding-catalogue imports, from the person who supplied
  the original story to the editor).
- Consent is recorded as data tied to the specific story/revision being published — a generic
  "I agree to terms" is not sufficient; the record should make clear the contributor understood this
  specific story would be public.
- Consent for a revision does not automatically carry over in a way that lets an editor invent new
  content on a contributor's behalf; substantive changes during editorial preparation should be
  confirmed with the contributor before submission where practical.

**Implemented as of Prompt 3** (see
[docs/architecture.md](architecture.md#story-domain-prompt-3--schema-lifecycle-and-access-model)):
`story_publication_consents` is append-only — every grant row is bound to one specific, immutable
`revision_id` (a revision is frozen the instant it leaves `draft`, so binding consent to a
`revision_id` _is_ binding to a frozen content snapshot), recorded by exactly one function,
`submit_revision_with_consent()`, atomically with the submission it authorizes — there is no
standalone "consent recorded early, trusted later" path. An editor's preparatory evidence gathered
during import prep can be logged as a plain audit note (`log_editorial_action()`) but authorizes
nothing until it's re-confirmed at the moment of submission, against the exact revision being
submitted — this is exactly "consent for a revision does not automatically carry over": editing a
revision after a grant produces a new revision with a new id, and the old grant no longer matches,
so submission requires a fresh one. `confirmation_method = 'account'` requires the caller to be the
story's linked contributor; the four offline methods require the caller to be the assigned editor or
an admin, on an editorial-import story only. Revocation
(`revoke_publication_consent()`, contributor or admin) is a terminal, story-wide flag — no function
ever re-grants after it, matching "full deletion/restoration is a slower, human-reviewed path" below
for the analogous case; a published story is archived automatically in the same transaction.

**Implemented as of Prompt 4 (Sub-phase 4):** `submit_revision_with_consent()` gained a required
`p_expected_terms_version` parameter and a `WHV01` safety check (a stable Postgres SQLSTATE, not
just a message prefix, so `lib/story/rpc-errors.ts` can detect it structurally) — if the terms
version the caller last agreed to no longer matches `current_terms_version()`, submission is
rejected until the contributor re-confirms against the current terms, even for a revision they'd
otherwise be free to resubmit. Four offline confirmation methods (`email`, `written_message`,
`in_person`, `other`) were added alongside the original `confirmation_method = 'account'` path,
for the founding editorial-import catalogue where the contributor's permission was recorded
before the platform existed: callable only by the story's assigned editor or an admin, and only on
an `editorial_import`-source story (never for a contributor's own self-service submission, which
must always use `'account'`). Every offline confirmation still requires the same
`image_rights_confirmed_at`/`identifiable_people_state` data as the self-service path — "offline"
only changes who's asserting consent happened and how, never what's required to have happened. A
related narrow exception: the contributor's own "approve" action in the editorial-review workflow
below (Editorial assistance section) is allowed to resubmit the exact revision the story is
currently `awaiting_contributor_approval` on, in addition to the ordinary editable-draft path.

**Implemented as of 2026-09-07 (private stories):** a contributor can now finish a story and keep it
private, and that path records **no consent row at all**. This is the governance point, not an
implementation detail: `story_publication_consents` is the one place we look to answer "were we
allowed to publish this", so filing a grant for a story whose author explicitly chose _not_ to
publish it would corrupt exactly the record it exists to protect. The private form therefore never
asks the publication-permission, image-rights or identifiable-people questions either — collecting
an answer to a question nobody needed to ask is how a permission that was never given ends up on
file. `keep_revision_private()` takes no `p_publication_confirmed`, no `p_expected_terms_version`
(the terms govern publication, and nothing is being published) and no image-rights parameters, so
there is no code path from the private branch into the consent table.

Choosing to publish a private story later is the _ordinary_ submission, not a shortcut past it: the
revision is still an editable draft, so it goes through `submit_revision_with_consent()` with a full
consent record and a normal moderator review. There is deliberately no promote-to-public function.
The reverse — making an already-published story private — is **not** offered here; that is a
take-down, and keeps its existing audited flow (`request_story_takedown()` /
`revoke_publication_consent()`, "Corrections, withdrawal, and deletion" below) rather than gaining a
second, unaudited route.

## Image rights

- Every image attached to a story requires a recorded confirmation that the uploader/contributor has
  the right to share it publicly (their own photo, or explicit permission from whoever took it).
- Draft images are stored in a private bucket and are never publicly reachable before approval
  (Engineering Rule 13).
- Only processed, approved derivatives with metadata stripped (EXIF/GPS and similar) are promoted to
  the public bucket on approval (Engineering Rule 14). Originals are not published.
- The platform does not collect or store passport scans, visa/immigration documents, bank credentials,
  exact live locations, or medical records in any image or field, including seed/test data
  (Engineering Rule 15) — editors and moderators should reject/redact any submission that includes
  these even incidentally (e.g. a photo of a visa approval letter).

**Implemented as of Prompt 3, schema-level:** `submit_revision_with_consent()` requires
`image_rights_confirmed_at` and a resolved `identifiable_people_state` (`confirmed`/`not_applicable`
— never `pending`/`declined`) whenever the revision has at least one attached image.

**Implemented as of Prompt 4 (Sub-phases 2 and 4), end to end:** the placeholder
`promote_story_media()` referenced by earlier revisions of this document was dropped outright
(`supabase/migrations/20260804090200_story_media_processing_functions.sql`) and never shipped with
any grants — nothing should go looking for it. What actually ships and runs, live-verified
end-to-end (including a real Storage byte round trip) by `tests/e2e/editorial-upload.spec.ts`:

- `lib/story/image-pipeline.ts` decodes every upload with `sharp`, independently re-verifies the
  real magic bytes (never trusting the client's declared content type or the upload Route
  Handler's own earlier sniff), strips all metadata (EXIF/GPS and similar), and resizes it —
  running server-side, using the service-role admin client only inside this one module.
- `record_processed_story_media()` (service-role only, never reachable via the public API) records
  the processed result once that pipeline has actually succeeded — it is the only function allowed
  to write the processed-image columns, and rejects any storage path that doesn't match the
  expected content-addressed naming convention.
- `finalize_story_publication()` is the single atomic publication transaction: it promotes each
  attached image from the private bucket to the public one (verifying the copy landed, per
  Engineering Rule 14) and flips the story's published pointer, all in one transaction — replacing
  the old `moderate_revision()` approve path entirely (that function now only handles
  reject/changes-requested; calling it with `'approve'` raises, directing callers to
  `begin_story_publication_attempt()`/`finalize_story_publication()` instead). If an approval fails
  part-way, the moderator who started it, or an admin, can approve again and it continues the same
  attempt; another moderator cannot
  (`20261125100000_resume_active_publication_attempt.sql`). If the story instead leaves review, the
  attempt ends and its photos are released; any copy already in the public bucket is removed by the
  cleanup script (`npm run media:cleanup:pending`), which is run by hand.

Draft images remain private-bucket-only until this pipeline runs and a moderator's approval
actually promotes them (Engineering Rules 13–14) — nothing here changes that invariant, it's the
concrete implementation of it.

**Raw originals are not kept (2026-10-03).** The unprocessed upload — the only copy that still
carries EXIF/GPS — is deleted from the private bucket as soon as processing succeeds. If processing
fails, the raw is kept for 30 days from upload so a pipeline problem can be repaired; after that it
is deleted too, and the contributor is asked to upload the photo again. From then on the processed
derivative is the only copy of a contributor's photo that the platform holds. Nobody — contributor,
editor or moderator — can download a raw original through the app. Mechanics:
[docs/architecture.md](architecture.md#raw-original-retention-2026-10-03).

## Editorial assistance

- Editors may structure, lightly copyedit, and format a contributor-supplied story into the platform's
  block schema for the founding catalogue.
- Editorial assistance is preparation, not moderation: an editor readying an import for submission is
  a distinct step and, where the data model allows, a distinct role from the moderator who later
  approves it (Engineering Rule 5). The same person may hold both roles operationally, but the
  workflow and any audit trail treat them as separate actions.
- Editors record attribution, publication consent, and image rights confirmations as part of import
  prep — a story cannot be submitted for moderation without these recorded.

**Implemented as of Prompt 2:** an editor (or admin) can create an unlinked `contributors` row
(`linked_user_id IS NULL`) to prepare a founding-catalogue contributor's identity ahead of an
account existing. **Publication consent and image-rights confirmation records are implemented as of
Prompt 3**, per the sections above.

**Implemented as of Prompt 4 (Sub-phase 4) — the actual editorial import workflow, this
principle's first real implementation:**

- `create_editorial_import_draft()` starts a new `editorial_import`-source story, either against an
  existing unlinked contributor or a freshly-created one, and assigns the calling editor as
  `assigned_editor_id`.
- The editor pastes the contributor's existing plain text or HTML into the import panel
  (`components/story/content-import-panel.tsx`); `lib/story/content-import.ts`'s
  `plainTextToBlocks()`/`sanitizeHtmlToBlocks()` convert it into the platform's controlled block
  schema (Engineering Rule 6) and sanitize any HTML before it ever becomes structured content
  (Engineering Rule 7) — never `dangerouslySetInnerHTML` on the pasted input. Both return a full
  `ImportReport` (blocks produced, anything dropped or rewritten) so the editor can see exactly what
  changed before accepting it.
- `log_editorial_action()` records the editor's preparatory evidence (e.g. "contributor emailed
  permission on file") as a plain, non-authorizing audit note — logging it grants nothing on its
  own; only the actual consent RPC (`submit_revision_with_consent()`, see Publication consent above)
  turns it into a real publication grant.
- `mark_editorial_draft_awaiting_approval()` (surfaced as "Mark ready for contributor review" in
  `app/(editor)/editorial/[id]/editorial-controls.tsx`) freezes the draft and flips the story to
  `awaiting_contributor_approval` — the editor cannot keep editing it once handed off.
- The contributor's own review step (`components/story/contributor-review-panel.tsx`, rendered only
  to the linked contributor while the story is in that state) is the actual moderation-adjacent
  decision point named in this section's second bullet: approve (submits the editor-prepared
  revision under the contributor's own consent, via the narrow `awaiting_contributor_approval`
  submission exception described in Publication consent above), request changes
  (`request_editorial_changes()`, hands the draft back to the editor with a note), or decline
  (`decline_editorial_publication()`, ends the import without publishing). None of these three are
  reachable by the editor who prepared the draft — only by the contributor it's actually about,
  keeping "preparation" (editor) and the contributor's own publication decision structurally
  separate, the same way Engineering Rule 5 keeps editorial prep separate from staff moderation.

**Implemented as of Prompt 6 Stage 1:** `reassign_editorial_story()` lets an editorial-import story's
preparation be handed off between editors — an admin may reassign any such story to any eligible
editor; a non-admin editor may only claim a currently-unassigned story for themselves or hand off a
story already assigned to them, never take over a colleague's assignment directly. Every reassignment
is recorded in `editorial_actions` (`action_type = 'reassigned'`), the same append-only audit trail as
every other editorial-preparation action.

## Moderation boundaries

### Publish on submit, review afterwards (owner decision, 2026-12-14)

This supersedes the "approve before publish" model described in the rest of this section.

- When a contributor publishes (the "Everyone" choice), their consent is recorded and the story goes
  live in the same step. An edit to a published story goes live the same way and replaces the
  public version. An editor recording offline consent for an editorial import publishes it the same
  way, and so does a contributor approving an editor-prepared story.
- Publication still runs through the single publication path (begin attempt, then copy each
  Supabase photo's metadata-stripped derivative, then finalize). So a story still can't go live
  without valid consent, readable text and fully processed photos. The only change is who may drive
  that path: a moderator or admin, as before, or the person who recorded this revision's consent
  (`_is_revision_submitter`, decided in the database).
- Every auto-published story or edit notifies all moderators and admins (`story_needs_review`) and
  appears in **Moderation → Published** (`/moderation/published`). A moderator either:
  - **keeps it** (`mark_published_revision_reviewed`), which clears it from the queue and the bell, or
  - **takes it down** (`take_down_published_story`) with a required reason. The story leaves public
    view at once, the contributor gets a "changes requested" notification carrying the reason, and
    they can edit it and publish again. A revision they had already submitted on top is withdrawn;
    an unsubmitted draft is kept. Its photos stay promoted, so republishing reuses them.
- If an automatic publish fails part-way, the revision stays `submitted` and lands in the old
  queue (now **Moderation → Queue**) with a `story_submitted` notification, and a moderator can
  publish it by hand. A moderator's own approval counts as reviewed.
- Unchanged: keep-private stories, reports, contributor takedown requests, archive, and consent
  withdrawal.
- Known limitation: a taken-down story's Supabase-backed photos keep their public-bucket object
  (same as `archive_story` today). The pages and the Drive proxy stop serving them.


- A moderator's decision is binary at the revision level: approve or reject with a reason. Moderators
  do not silently edit contributor content to make it publishable; if changes are needed, the revision
  is rejected with a reason and returned to the contributor/editor.
- Approving a revision publishes it via the revision-pointer mechanism (see
  [docs/architecture.md](architecture.md#story-domain-prompt-3--schema-lifecycle-and-access-model)) —
  it never overwrites a previously published revision in place, so a bad approval can be corrected by
  publishing a new approved revision rather than needing to reconstruct history.
- Moderators act on submitted (pending) revisions only; they do not have blanket edit rights over all
  contributor content.
- Several submissions can be approved in one go from the queue (2026-11-25). Each is still its own
  approval, with its own moderation record, and each is checked again on the server first; a story
  with no readable text, no valid consent or an unprocessed photo can't be approved this way.

**Implemented as of Prompt 3:** `moderate_revision()` is the only path from `submitted` to
`approved`/`rejected`/`changes_requested`, structurally — no role, including admin, has a direct
`UPDATE` path to `revision_status`; a `BEFORE UPDATE` trigger additionally freezes every content
column the instant a revision leaves `draft`, so a moderator (or anyone) literally cannot rewrite
content, not just by convention. Every decision is recorded, append-only, in `moderation_actions`
(user-facing reason) with staff-only internal notes in a sibling table
(`moderation_action_notes`) — never visible to the contributor or to editors (a deliberate
`get_story_for_editor()`/`get_story_for_moderator()` split, so one role's private material is never
handed to another by default).

**Implemented as of Prompt 6 Stage 1 (backend) and Stage 2 (the real approve/reject/archive UI) —
archiving/unpublishing requires a reason, serious reports require a note to close:**
`archive_story()` requires a non-empty `p_reason` (moderator/admin only) — an optional `p_note` is
also accepted, and both are recorded in a new append-only `story_publication_state_actions` audit
row. This applies **only** to a moderator/admin-initiated archive — a contributor's own withdrawal
(`revoke_publication_consent()`, see "Corrections, withdrawal, and deletion" below) stays
reason-free, unchanged, and gets its own audit row (`action_type = 'consent_withdrawn'`) with no
reason required. Separately, `resolve_report()` requires a non-empty internal note (staff-only,
never shown to the reporter, stored in a `story_report_notes` table) when **closing**
(`resolved`/`dismissed`, not the `reviewing` transition) a report in one of four serious categories:
`misinformation`, `unsafe_employment_advice`, `harassment`, `copyright_privacy`. `spam_commercial`/
`other` remain optional either way — these tend to be lower-stakes, more mechanical closures.
`app/(moderation)/moderation/stories/[id]/{page,actions}.tsx` (Stage 2) is the real UI for
approve/reject-or-request-changes/archive, each independently re-checking moderator/admin
server-side; the real reason/note requirements above are enforced both by Zod at the Server Action
boundary and, non-bypassably, by the RPCs themselves (Engineering Rule 3). See
[docs/architecture.md](architecture.md#editorial-and-moderation-workspace-backend-prompt-6-stage-1)
and
[docs/architecture.md](architecture.md#moderationeditorial-workspace-ui-and-orchestration-prompt-6-stage-2)
for the full technical account. **[docs/moderation-guidelines.md](moderation-guidelines.md) (Prompt
6 Stage 3) is the plain-language companion to this section** — concrete request-changes-vs.-reject
criteria tied to this app's actual two-decision `moderateRevision()` lifecycle, the four "serious"
report categories in practice, and an explicit statement that admin escalation is a process/
communication step today, not an in-app feature.

**Implemented 2026-09-02 — an empty story can no longer reach moderation:**
`submit_revision_with_consent()` now refuses a revision whose `content_json` contains no
non-whitespace text at all, raising `WHV03` with a message the contributor reads verbatim. This was
previously only a UI gate (`missingStoryRequirements()`), and the queue had accumulated 14
title-only shells submitted before that gate existed — a moderator opening any of them was shown
"Could not render submitted content.", which read as a system fault rather than a reviewable fact
about the submission. What counts as content is deliberately the same test the contributor-facing
gate applies ("is there any text"), not a minimum length: how long a story must be is editorial
policy for [docs/moderation-guidelines.md](moderation-guidelines.md), not a number to bury in a
migration. Revisions submitted **before** this rule are still fully reviewable — the review page
now names them as empty and suggests request-changes with a pre-filled reason, rather than showing
a rendering error. The queue itself flags them ("No story content") so they need not be opened at
all.

### Editing a story that is under review

A submitted revision is never unfrozen — the trigger above stays absolute, so a moderator is never
reviewing a moving target. "Edit while under review" instead means: pull the submission back and
start a new draft, in one step. **Implemented 2026-09-20:**
`reopen_submission_for_editing()` calls `withdraw_unstarted_submission()` (the submitted revision
becomes `withdrawn` — a terminal state, not editable — and leaves the moderation queue) and
`create_next_draft_revision()` (copies it into a fresh `draft`) atomically. Leaving the queue also
marks the moderators' `story_submitted` notification read, through the same cascade that already
does this for any other revision that stops being `submitted`. The contributor keeps everything they
wrote and submits again through the ordinary consent path — a fresh `story_publication_consents` row,
because consent is bound to the specific revision id being published (see "Publication consent"
above), and the withdrawn revision's old grant no longer matches anything. A published story stays
`published` throughout (Engineering Rule 11) — this only ever affects the in-review submission, never
what readers currently see. It only works on a revision still genuinely `submitted`; once a moderator
has acted on it, it is no longer `submitted` and the contributor instead gets the normal
"changes requested → start a new draft" path (`request_editorial_changes()`/`create_next_draft_revision()`).

### Story folders go live without review (exception to Rule 11)

Filing one of a contributor's own stories under another (as its main story) is **not** moderated
(decided 2026-10-03; reworked into free, undirected links on 2026-10-13; reworked back into a
one-level folder shape on 2026-10-21). The product owner chose this over "file on a draft, then
review": filing only says one story belongs under another, and both stories have already been
approved on their own. Each rework changed the shape — a two-level hierarchy, then unlimited
undirected links, now one level of folders — but not this safety story — every point below held
for every earlier design too.

What keeps it safe:

- **Both stories must already be published** to file one under the other. Drafts and stories in
  review can't be filed, so nothing unreviewed ever appears through a folder.
- **Only the owner** can file a story, and only involving their **own** stories, so nobody can
  attach their story to someone else's. An assigned editor can't do this either. Removing a story
  from its folder is always allowed for the owner, regardless of either story's state — removing
  can only ever reduce what's shown.
- **One level only**: a sub story can't have sub stories of its own, and a story that already has
  sub stories can't be filed under another main story.
- Filing adds no new text: readers see the two stories' already-approved titles, excerpts and
  covers.
- If either story is later archived, taken down or loses consent, the folder relationship stops
  showing at once (the public read checks both ends every time).
- Each change is logged as `story.folder.set` / `story.folder.cleared` (the two story ids only).

Moderators don't see folders on the review page, because they aren't part of a revision.

### Journey pins go live without review (exception to Rule 11) (2026-10-29)

A contributor has one **journey map**: each pin is a **place** (a short name they write plus a spot
on New Zealand) attached to one of their own **published New Zealand stories**. Main stories are
the main pins; their sub stories (story folders) sit inside the main story's pin. Readers see it as
the Journey tab on the contributor's public profile, and opening a pin links to that story (see
"Story journey illustration" in `docs/product-spec.md`).

This **replaces** the earlier per-revision design (a story carrying its own stops, reviewed with the
revision, 2026-10-29 morning). Pins are **not moderated** — the same documented exception to Rule 11
as story folders, for the same reason: a pin only says where an already-approved story belongs on a
map, and adds one short label. It was chosen by the product owner over "pin on a draft, then
review". Every point below mirrors the folders rules:

- **The story must already be published, and in New Zealand**, to be pinned
  (`set_story_journey_place()` refuses otherwise: WHV15 / WHV17). Drafts and stories in review
  can't be pinned, so nothing unreviewed ever appears on the map. Clearing a pin is always allowed
  for the owner, whatever the story's state — clearing can only reduce what's shown.
- **Only the owner** can pin or clear, and only their own stories (WHV11). An assigned editor
  can't.
- **The place name is the one new piece of public text.** Plain text, 60 characters at most,
  rendered only through React (no HTML). Because it goes live immediately, a moderator who finds a
  bad one (a personal detail, advertising) takes the _story_ down or asks the contributor to change
  it; there is no per-label review step. Reports against a story cover its pin.
- **Position is privacy-rounded and never shown.** The database rounds to two decimals (about 1 km),
  and rejects (not clamps) anything outside New Zealand (WHV18). Readers only see the label and a
  pin on a stylised picture; coordinates are never printed (Rule 15).
- **"Add from a Google Maps link" never stores the link.** The pasted link is parsed for a position
  and a place name only; the link is not saved or logged. Short links (`maps.app.goo.gl`) are
  resolved by the server with one outbound request to Google (Google hosts only, https, at most 3
  redirects, only the `Location` header is read), for a signed-in user only.
- **If the story is later archived, taken down or loses consent, its pin stops showing at once**
  (the public read checks `_story_is_publicly_visible()` per story, every time) without the place
  being cleared. A sub story whose main story drops off becomes a pin of its own.
- Each change is logged as `story.journey.set` / `story.journey.cleared` (the story id only —
  never the label or position).

Moderators don't see journey pins on the review page, because they aren't part of a revision.

### A story's country locks after first publication (Rule 11)

`stories.country_id` (added 2026-10-14 for the China section) is a property of the **story** row,
not the revision — unlike title/content/locations, which are revision-scoped, so an unapproved
draft edit can never overwrite what is publicly visible. Country has no such revision-scoped shadow
copy, so once a story has ever been published (`published_revision_id is not null`), its country is
locked: `set_story_country()` refuses unconditionally, even while the story is reopened for editing
after publication. Changing it would move already-public content between country sections (NZ
Working Holiday stories vs. China general-travel stories — different framing, different disclaimer
copy) with no moderation step in between. The editor's Places step shows the country as read-only
text, with a short hint, once a story is published; it only offers the `<select>` on a
never-published draft.

### Free-text region labels are moderated like any other contributor text

`story_revision_locations.custom_region_label` (2026-10-15, alongside the existing
`custom_destination_label`) is a contributor-typed region/area name, for a place not in the curated
`regions` table — most relevant to the China section, whose five seeded provinces are a much
thinner list than New Zealand's sixteen regions. It carries **no separate moderation path**: it is
stored on the revision like the title, excerpt and body, so a moderator reviewing that revision
(`get_story_for_moderator()`) sees it in the claimed-regions list and approves or rejects the
revision as a whole, exactly as they already do for `custom_destination_label` and a tag's
`custom_label`. There is no mechanism to approve a story while rejecting only its typed region —
the same "a revision is one unit" rule every other contributor-authored free-text field already
follows.

## Affirmation notes (private, outside the publication pipeline)

Added 2026-10-31 (owner decision; see [docs/product-spec.md](product-spec.md) non-goals). A
contributor can share a link that lets anyone, with no account, leave them a short plain-text note
(1–1000 characters, optional name up to 60).

- These notes are **not** stories or images and never enter the publication pipeline: no draft,
  revision, consent, moderation or publication state. They are never public, never in any public
  query, sitemap, metadata or preview, and the writing page is `noindex`/`nofollow` and disallowed in
  `robots.txt`. Only the link owner (and admins, by RLS) can read a note; only the link owner can
  delete one.
- **Because nothing is moderated, nothing is shown to anyone but the person addressed.** Deleting a
  note, switching a link off, or deleting a link (which deletes its notes) is the recipient's remedy
  for an unkind one. There is no reporting flow for these notes yet; if unkind notes become a
  pattern, revisit before adding any visibility beyond the owner.
- Anonymous submission is throttled (per IP and per link) and has a honeypot. The writing page names
  the recipient only if their contributor profile is already public (Engineering Rule 16).
- Notes are plain text, rendered as text (Engineering Rule 7). No real contributor content is seeded
  (Rule 22).

## Reporting

- Any reader can report a published story or image for review (e.g. suspected impersonation, rights
  dispute, factual concern, inappropriate content).
- A report puts the associated published revision up for re-review by a moderator; it does not
  automatically unpublish the story. Repeated or credible reports are a moderator judgment call,
  documented at implementation time.

**Implemented as of Prompt 3:** `create_story_report()` requires the target to be currently public
and published, snapshots `published_revision_id` at report time, and derives `reporter_id` from the
session (never client-supplied) — a signed-in reader is required for MVP, per the brief.
`list_my_reports()` lets a reporter see only their own; `resolve_report()` (moderator/admin) is the
only path from `open`/`reviewing` to `resolved`/`dismissed`. A partial unique index prevents the same
reporter opening a second report on the same story while one is still open.

**Implemented as of Prompt 5: the actual reader-facing UI.** The Prompt 3 backend above had no
caller until now — `components/story/report-story-form.tsx` (on the public story detail page) +
`app/(public)/stories/[id]/actions.ts#reportStoryAction` are the first. Category selection is the
same 6-value set the `story_reports_category_check` constraint already enforced (misinformation,
unsafe employment advice, harassment, copyright/privacy, spam/commercial, other); details are
optional and length-capped to match. A signed-out visitor sees a sign-in prompt instead of a broken
form — the report widget itself carries no auth check of its own (the story detail page stays a
plain Server Component that never inspects the session), so a signed-out submission is only
discovered when `createStoryReport()` raises, translated into that prompt. A duplicate open report
(the partial unique index above, surfaced as Postgres `23505`) and a genuine new report resolve to
the exact same neutral confirmation text — the UI never reveals whether the caller already has an
open report on a given story, keeping reporter identity/state private per this document's own
requirement, not just at the RLS layer.

**Implemented as of Prompt 6 Stage 3: the staff-facing triage workspace.** Stage 2 only ever
surfaced a story's own open reports inline on its moderation review page
(`listReportsForStaff({ storyId })`); `app/(moderation)/moderation/reports/{page,[id]/page}.tsx` is
the first standalone, cross-story reports queue — filterable by status/category/date range, with a
per-report detail/resolution page. Each queue row links to the report's snapshotted
`published_revision_id` (the exact revision that was live and public at report time, per
`create_story_report()` above — never a re-derived "current" revision, which could be a different,
unrelated in-flight draft for the same story). The detail page renders the report's own internal
notes (`getReportNotes()`, moderator/admin only) and the resolution form
(`resolveReportAction()` → `resolve_report()`); the internal note is never returned to, or rendered
for, the reporter, the contributor, or any public surface — grepped the repo and confirmed
`getReportNotes()`'s only call site is this staff-gated page. See
[docs/architecture.md](architecture.md#reports-triage-and-operational-hardening-prompt-6-stage-3)
for the full technical account, and [docs/moderation-guidelines.md](moderation-guidelines.md) for
how a moderator should actually use this workspace.

## Corrections, withdrawal, and deletion

- A contributor can submit a correcting revision at any time; the previously published revision stays
  live until the correction is itself approved (Engineering Rule 11).
- A contributor can request withdrawal of their own published story. Withdrawal removes it from public
  view; the underlying record should be retained (not hard-deleted) unless the contributor specifically
  requests deletion, to preserve moderation history and support future audits.
- A contributor can request full deletion of their story and images. This is a slower, explicit,
  human-reviewed path (not a self-service one-click hard delete in MVP) given the founding-catalogue
  content may have been imported on someone else's behalf — the exact mechanics are an implementation
  decision to make explicitly, not something to leave implicit.

**Self-service draft deletion (2026-12-13, owner decision).** Deleting something that was never
public is the contributor's own call and needs no moderator:

- **Delete** (`delete_draft_story()`): a story that has never been published — lifecycle `draft`,
  `private`, `changes_requested` or `rejected`, no revision ever `approved`/`superseded`, nothing
  currently `submitted` — is hard-deleted with every revision, image row, and the moderation,
  consent and editorial records about it. This deliberately drops the audit trail for that
  never-public story: the owner chose deletion over retention for content no reader ever saw.
- **Discard draft** (`discard_draft_revision()`): on a published story, throws away only the
  unsubmitted edit and the images only that edit used. The published revision is untouched, so the
  public page does not change (Engineering Rule 11).
- Anything ever published still goes through **Take down**, which asks a moderator and deletes
  nothing. Anything waiting for review must be reopened for editing before it can be deleted.

See `supabase/migrations/20261213053533_delete_drafts_with_history.sql`.

**Implemented as of Prompt 3:** corrections and withdrawal are built; full deletion is not (as
planned above). `create_next_draft_revision()` is the correcting-revision path — the previously
published revision stays live, untouched, through the entire lifecycle of the correction attempt,
including if it's rejected or changes are requested. `revoke_publication_consent()` is the
withdrawal path — it archives a published story (removing it from every public-read function) and
retains every underlying record; no function ever deletes a story, revision, consent, or moderation
row (every structural foreign key in the domain is `on delete restrict`, deliberately, so this is
enforced at the schema level, not just by which functions happen to exist). Full deletion remains
out of scope, exactly as planned.

**Reachable by contributors as of 2026-09-02.** Until then `create_next_draft_revision()` had no
caller anywhere in the app — the correcting-revision path existed in the database and could only be
started by hand. My Stories and the private preview page now offer "Edit" on a published story,
behind a confirmation that states the policy above in the contributor's own words before anything
is created: their published story stays up, unchanged, until the correction is approved. Nothing
about the policy or the lifecycle functions changed; only the way in.

## Operational readiness (Prompt 7)

The founding-catalogue import process this document describes now has an operational tooling layer
— `/readiness` (editor/moderator/admin), backed by `get_content_readiness_queue()`
(`supabase/migrations/20260806090000_content_readiness_and_metrics.sql`) — that surfaces, per
story, whether each of the steps above (attribution, consent, image rights, identifiable-people
resolution, editorial review, moderation) is actually complete. **This is explicitly an operational
checklist, not legal advice**, and it never gates or bypasses anything: recording a checklist item
or a post-publication launch verification (`record_story_launch_verification()`) has no effect on
`stories.lifecycle_status` or any publication column — the RPCs and RLS policies described
throughout this document remain the only source of truth for what's actually enforced. See
[docs/founding-catalogue-runbook.md](founding-catalogue-runbook.md),
[docs/content-inventory-template.md](content-inventory-template.md), and
[docs/launch-content-checklist.md](launch-content-checklist.md) for the operational process this
tooling supports, and [docs/architecture.md](architecture.md#content-readiness-operational-metrics-and-launch-tooling-prompt-7)
for the technical account. A moderator can publish several stories in
one go (see "Moderation boundaries" above), but each is still read by a person and approved and
recorded on its own, checklist or not.
