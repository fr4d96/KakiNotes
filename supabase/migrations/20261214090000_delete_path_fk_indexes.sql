-- Speed up delete_draft_story() / discard_draft_revision().
--
-- Deleting a story runs _purge_story_revision() per revision plus a set of
-- story-level deletes. Every parent-row delete (story_revisions, stories)
-- makes Postgres check each referencing foreign key, and every
-- `delete ... where revision_id = $1` in the purge needs the same lookup.
-- The columns below had no index, so each of those became a sequential scan
-- of a whole table. Indexes only; no behaviour, RLS or policy change.
--
-- Plain CREATE INDEX (not CONCURRENTLY) because migrations run in a
-- transaction; these tables are small enough that the brief lock is fine.

create index if not exists story_media_public_copy_attempts_revision_id_idx
  on public.story_media_public_copy_attempts (revision_id);
create index if not exists story_publication_consents_revision_id_idx
  on public.story_publication_consents (revision_id);
create index if not exists story_launch_verifications_revision_id_idx
  on public.story_launch_verifications (revision_id);
create index if not exists editorial_actions_revision_id_idx
  on public.editorial_actions (revision_id);
create index if not exists story_reports_published_revision_id_idx
  on public.story_reports (published_revision_id);
-- Checked when a story_revisions row is deleted (on delete restrict).
create index if not exists stories_current_draft_revision_id_idx
  on public.stories (current_draft_revision_id);
create index if not exists stories_published_revision_id_idx
  on public.stories (published_revision_id);
-- Cascade from stories.
create index if not exists notifications_story_id_idx
  on public.notifications (story_id);
create index if not exists story_media_move_jobs_story_id_idx
  on public.story_media_move_jobs (story_id);
