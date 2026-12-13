-- Contributors can delete their own drafts without a moderator.
--
-- Before this migration delete_draft_story() refused any story with more
-- than one revision, so a draft that had ever been sent to review (rejected,
-- sent back for changes, withdrawn, reopened) could never be thrown away.
-- Underneath that, _protect_revision_child_immutability() refuses to delete
-- the child rows of any revision that has left draft, so simply dropping the
-- revision-count check would not have been enough.
--
-- Two owner-only actions, neither of which needs a moderator, because
-- neither touches anything a reader can see:
--
--   delete_draft_story(story, version)   (same signature, wider rule)
--     Hard-deletes a story that has NEVER been published -- lifecycle draft,
--     private, changes_requested or rejected, no revision ever approved or
--     superseded, nothing currently submitted -- together with every
--     revision, image row and the moderation / consent / editorial records
--     about it. This is a deliberate product decision (2026-12-13): for a
--     never-published story the owner's right to delete outweighs keeping
--     its moderation audit trail.
--
--   discard_draft_revision(story, version)   (new)
--     On a PUBLISHED story, throws away the unsubmitted edit only. The
--     published revision is never touched (Engineering Rules 10-11), so the
--     public page is exactly as it was.
--
-- Backward compatible with the deployed release: delete_draft_story keeps
-- its signature and only accepts more stories; discard_draft_revision and
-- _purge_story_revision are new.

-- 1. Let one trusted purge get past the child-immutability trigger -------
--
-- The flag is a transaction-local setting naming one story. Only the two
-- SECURITY DEFINER functions below set it, and PostgREST clients cannot call
-- set_config(). Even with it set, the trigger never lets a story's published
-- revision lose a child row.
create or replace function public._protect_revision_child_immutability()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_revision_id uuid := coalesce(new.revision_id, old.revision_id);
  v_purging text := nullif(current_setting('kakinotes.purging_story_id', true), '');
begin
  if tg_op = 'DELETE' and v_purging is not null and exists (
    select 1
    from public.story_revisions r
    join public.stories s on s.id = r.story_id
    where r.id = v_revision_id
      and r.story_id::text = v_purging
      and s.published_revision_id is distinct from r.id
  ) then
    return old;
  end if;

  if not public._revision_is_editable(v_revision_id) then
    raise exception 'Cannot modify child rows of a revision that is not currently editable (revision %)', v_revision_id;
  end if;
  return coalesce(new, old);
end;
$$;

-- 2. Remove one revision and everything keyed off it ---------------------
--
-- CHILD-TABLE CHECKLIST (now site 2 of 2 together with
-- create_next_draft_revision, which COPIES the per-revision content tables).
-- Every reference to story_revisions is `on delete restrict` except
-- notifications (cascade) and story_media.reserved_for_revision_id (set
-- null), so each table below must be cleared before the revision goes:
--   moderation_action_notes -> moderation_actions
--   editorial_actions
--   story_publication_consent_notes -> story_publication_consents
--   story_media_public_copy_attempts -> story_publication_attempts
--   story_launch_verifications
--   story_reports (+ story_report_notes)   only ever on a published revision
--   story_revision_editor_notes
--   story_revision_media, _locations, _work_types, _tags, _expenses
-- The caller must have cleared stories.current_draft_revision_id /
-- published_revision_id first and set kakinotes.purging_story_id.
create or replace function public._purge_story_revision(p_revision_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.moderation_action_notes
    where action_id in (select id from public.moderation_actions where revision_id = p_revision_id);
  delete from public.moderation_actions where revision_id = p_revision_id;
  delete from public.editorial_actions where revision_id = p_revision_id;

  delete from public.story_publication_consent_notes
    where consent_id in (select id from public.story_publication_consents where revision_id = p_revision_id);
  delete from public.story_publication_consents where revision_id = p_revision_id;

  delete from public.story_media_public_copy_attempts
    where revision_id = p_revision_id
       or approval_attempt_id in (select id from public.story_publication_attempts where revision_id = p_revision_id);
  delete from public.story_publication_attempts where revision_id = p_revision_id;

  delete from public.story_launch_verifications where revision_id = p_revision_id;

  delete from public.story_report_notes
    where report_id in (select id from public.story_reports where published_revision_id = p_revision_id);
  delete from public.story_reports where published_revision_id = p_revision_id;

  delete from public.story_revision_editor_notes where revision_id = p_revision_id;

  delete from public.story_revision_media where revision_id = p_revision_id;
  delete from public.story_revision_locations where revision_id = p_revision_id;
  delete from public.story_revision_work_types where revision_id = p_revision_id;
  delete from public.story_revision_tags where revision_id = p_revision_id;
  delete from public.story_revision_expenses where revision_id = p_revision_id;

  delete from public.story_revisions where id = p_revision_id;
end;
$$;
comment on function public._purge_story_revision(uuid) is
  'Internal: deletes one story revision and every row keyed off it. Called only by delete_draft_story and discard_draft_revision, which check ownership and state first. Not executable by any API role.';
revoke execute on function public._purge_story_revision(uuid) from public, anon, authenticated, service_role;

-- 3. Delete a never-published story, review history and all -------------
create or replace function public.delete_draft_story(
  p_story_id uuid, p_expected_version integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_story public.stories;
  v_revision_id uuid;
begin
  select * into v_story from public.stories where id = p_story_id for update;
  if not found then
    raise exception 'No such story: %', p_story_id;
  end if;
  if not public._is_story_owner(p_story_id) then
    raise exception 'Only the story owner can delete this story';
  end if;
  if v_story.version <> p_expected_version then
    raise exception 'Stale version for story % (expected %, got %)', p_story_id, v_story.version, p_expected_version;
  end if;

  if v_story.lifecycle_status not in ('draft', 'private', 'changes_requested', 'rejected')
     or v_story.published_revision_id is not null
     or exists (
       select 1 from public.story_revisions
       where story_id = p_story_id and revision_status in ('approved', 'superseded')
     ) then
    raise exception 'Only a never-published draft or private story can be deleted (story %)', p_story_id;
  end if;
  if exists (
    select 1 from public.story_revisions
    where story_id = p_story_id and revision_status = 'submitted'
  ) then
    raise exception 'Story % is waiting for review and cannot be deleted', p_story_id;
  end if;

  perform set_config('kakinotes.purging_story_id', p_story_id::text, true);

  update public.stories set current_draft_revision_id = null where id = p_story_id;

  for v_revision_id in
    select id from public.story_revisions where story_id = p_story_id order by revision_number desc
  loop
    perform public._purge_story_revision(v_revision_id);
  end loop;

  -- Story-level rows (some carry a null revision_id, or none at all).
  delete from public.moderation_action_notes
    where action_id in (select id from public.moderation_actions where story_id = p_story_id);
  delete from public.moderation_actions where story_id = p_story_id;
  delete from public.editorial_actions where story_id = p_story_id;
  delete from public.story_publication_consent_notes
    where consent_id in (select id from public.story_publication_consents where story_id = p_story_id);
  delete from public.story_publication_consents where story_id = p_story_id;
  delete from public.story_launch_verifications where story_id = p_story_id;
  delete from public.story_report_notes
    where report_id in (select id from public.story_reports where story_id = p_story_id);
  delete from public.story_reports where story_id = p_story_id;
  delete from public.story_takedown_requests where story_id = p_story_id;
  delete from public.story_publication_state_actions where story_id = p_story_id;
  -- story_media_card_sizes and story_media_move_jobs cascade from here.
  delete from public.story_media where story_id = p_story_id;

  -- story_drive_folders and notifications cascade; folder children
  -- (stories.parent_story_id) are set null.
  delete from public.stories where id = p_story_id;

  perform set_config('kakinotes.purging_story_id', '', true);
end;
$$;
comment on function public.delete_draft_story(uuid, integer) is
  'Owner-only hard delete of a story that has never been published (draft, private, changes_requested or rejected; no approved/superseded revision; nothing submitted), including all revisions, image rows and the moderation, consent and editorial records about it. No moderator involved. See 20261213053533_delete_drafts_with_history.sql.';

revoke execute on function public.delete_draft_story(uuid, integer) from public, anon, authenticated;
grant execute on function public.delete_draft_story(uuid, integer) to authenticated;

-- 4. Discard the unsubmitted edit of a published story -------------------
create or replace function public.discard_draft_revision(
  p_story_id uuid, p_expected_version integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_story public.stories;
  v_draft public.story_revisions;
  v_media_ids uuid[];
begin
  select * into v_story from public.stories where id = p_story_id for update;
  if not found then
    raise exception 'No such story: %', p_story_id;
  end if;
  if not public._is_story_owner(p_story_id) then
    raise exception 'Only the story owner can discard this draft';
  end if;
  if v_story.version <> p_expected_version then
    raise exception 'Stale version for story % (expected %, got %)', p_story_id, v_story.version, p_expected_version;
  end if;
  if v_story.lifecycle_status <> 'published' or v_story.published_revision_id is null then
    raise exception 'Only a published story''s unsubmitted edit can be discarded (story %)', p_story_id;
  end if;
  if v_story.current_draft_revision_id is null then
    raise exception 'Story % has no draft edit to discard', p_story_id;
  end if;

  select * into v_draft from public.story_revisions
    where id = v_story.current_draft_revision_id for update;
  if v_draft.revision_status <> 'draft' then
    raise exception 'Story % edit is waiting for review and cannot be discarded', p_story_id;
  end if;

  -- Images that only this edit uses. Anything another revision (above all
  -- the published one) still links to stays.
  select coalesce(array_agg(m.id), '{}') into v_media_ids
  from public.story_media m
  where m.story_id = p_story_id
    and (
      exists (select 1 from public.story_revision_media rm
              where rm.media_id = m.id and rm.revision_id = v_draft.id)
      or m.reserved_for_revision_id = v_draft.id
    )
    and not exists (select 1 from public.story_revision_media rm
                    where rm.media_id = m.id and rm.revision_id <> v_draft.id)
    and not exists (select 1 from public.story_media_public_copy_attempts a
                    where a.media_id = m.id and a.revision_id <> v_draft.id);

  perform set_config('kakinotes.purging_story_id', p_story_id::text, true);

  update public.stories
    set current_draft_revision_id = null, version = version + 1
    where id = p_story_id;

  perform public._purge_story_revision(v_draft.id);

  delete from public.story_media where id = any(v_media_ids);

  perform set_config('kakinotes.purging_story_id', '', true);
end;
$$;
comment on function public.discard_draft_revision(uuid, integer) is
  'Owner-only: throws away the unsubmitted draft edit of a published story and the images only that edit used. The published revision and public page are untouched, so no moderator is involved. See 20261213053533_delete_drafts_with_history.sql.';

revoke execute on function public.discard_draft_revision(uuid, integer) from public, anon, authenticated;
grant execute on function public.discard_draft_revision(uuid, integer) to authenticated;
