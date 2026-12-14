-- Publish on submit, review afterwards (owner decision, 2026-12-14).
--
-- Until now a submitted revision waited in the moderation queue and only a
-- moderator's approval made it public. From now on the person who submits a
-- revision publishes it in the same step, and moderators review what is
-- already live: they either mark it reviewed or take it down. A taken-down
-- story goes back to its contributor with the moderator's reason, and they
-- can edit and publish it again. Edits to a published story go live the
-- same way.
--
-- WHAT DOES NOT CHANGE
--
-- The publication path itself. Publishing still runs
-- begin_story_publication_attempt() -> copy each Supabase photo's stripped
-- derivative to the public bucket -> finalize_story_publication(), so every
-- check that path makes still holds: a currently-valid consent grant, every
-- photo processed (EXIF/GPS stripped) before it can be promoted, one active
-- attempt per revision, the atomic pointer swap. Only WHO may drive it
-- widens: the moderator or admin as before, and now also the person who
-- recorded this revision's consent at submission (the owner, the linked
-- contributor approving an editorial import, or the assigned editor
-- recording offline consent). That is re-derived here from
-- story_publication_consents.recorded_by, never taken from the client
-- (Engineering Rule 2).
--
-- If publishing fails part-way, the revision stays `submitted` and sits in
-- the old moderation queue with its story_submitted notification, so a
-- moderator can still publish it by hand. That queue is now the fallback,
-- not the normal path.
--
-- NEW STATE
--
--   story_revisions.auto_published            -- published by its submitter
--   story_revisions.post_publication_reviewed_at / _by
--                                             -- a moderator has looked at it
--   moderation_actions.auto_published         -- the audit row for a self-publish
--                                             -- (moderator_id is null on it)
--   notification_kind 'story_needs_review'    -- to moderators/admins when a
--                                             -- revision is auto-published
--
-- NEW FUNCTIONS (moderator/admin only unless stated)
--
--   get_revision_publication_context(revision) -- submitter or staff: what the
--                                                 app needs to drive publication
--   list_published_awaiting_review()
--   mark_published_revision_reviewed(revision)
--   take_down_published_story(story, version, reason)

-- ---------------------------------------------------------------------------
-- Columns and enum value
-- ---------------------------------------------------------------------------

alter type public.notification_kind add value if not exists 'story_needs_review';

alter table public.story_revisions
  add column auto_published boolean not null default false,
  add column post_publication_reviewed_at timestamptz,
  add column post_publication_reviewed_by uuid references auth.users (id) on delete set null;

comment on column public.story_revisions.auto_published is
  'True when the revision was published by the person who submitted it (publish-on-submit, 20261214075147), not by a moderator.';
comment on column public.story_revisions.post_publication_reviewed_at is
  'When a moderator reviewed an auto-published revision (marked reviewed or took it down). Null on an auto-published revision = still awaiting review.';

-- The review queue: published, auto-published, not yet reviewed.
create index story_revisions_awaiting_post_review_idx
  on public.story_revisions (approved_at)
  where auto_published and post_publication_reviewed_at is null and revision_status = 'approved';

alter table public.moderation_actions
  add column auto_published boolean not null default false;

comment on column public.moderation_actions.auto_published is
  'True for the approved row written when a submitter published their own revision. moderator_id is null on such a row: no moderator decided it.';

-- ---------------------------------------------------------------------------
-- Who submitted this revision?
-- ---------------------------------------------------------------------------

create or replace function public._is_revision_submitter(p_revision_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select c.recorded_by = auth.uid()
    from public.story_publication_consents c
    where c.revision_id = p_revision_id
    order by c.event_number desc
    limit 1
  ), false);
$$;

comment on function public._is_revision_submitter(uuid) is
  'True when the caller recorded the latest consent grant for this revision, i.e. is the one who submitted it. Internal helper; not callable by clients.';

revoke execute on function public._is_revision_submitter(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- begin_story_publication_attempt: the submitter may now start one too.
-- Body otherwise identical to 20261125100000_resume_active_publication_attempt.sql.
-- ---------------------------------------------------------------------------

create or replace function public.begin_story_publication_attempt(p_revision_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_revision public.story_revisions;
  v_attempt public.story_publication_attempts;
  v_attempt_id uuid;
begin
  if not (
    public.has_role(auth.uid(), 'moderator')
    or public.has_role(auth.uid(), 'admin')
    or public._is_revision_submitter(p_revision_id)
  ) then
    raise exception 'Only a moderator, an admin, or the person who submitted this revision can publish it';
  end if;

  select * into v_revision from public.story_revisions where id = p_revision_id for update;
  if not found then
    raise exception 'No such revision: %', p_revision_id;
  end if;
  if v_revision.revision_status <> 'submitted' then
    raise exception 'Revision % is not currently submitted', p_revision_id;
  end if;

  select * into v_attempt from public.story_publication_attempts
    where revision_id = p_revision_id and status = 'active';

  if found then
    if v_attempt.initiated_by is distinct from auth.uid()
       and not public.has_role(auth.uid(), 'admin') then
      raise exception 'Revision % already has an active publication attempt started by someone else; only they or an admin can continue it', p_revision_id;
    end if;

    if not exists (
      select 1 from public.story_media_public_copy_attempts
      where approval_attempt_id = v_attempt.id and resolved_at is not null
    ) then
      update public.story_media_public_copy_attempts
        set updated_at = now()
        where approval_attempt_id = v_attempt.id;
      return v_attempt.id;
    end if;

    update public.story_media_public_copy_attempts
      set resolved_at = now(), resolution = 'abandoned', updated_at = now()
      where approval_attempt_id = v_attempt.id and resolved_at is null;

    update public.story_media
      set processing_state = 'processed'
      where processing_state = 'promotion_pending'
        and id in (
          select media_id from public.story_media_public_copy_attempts
          where approval_attempt_id = v_attempt.id
        );

    update public.story_publication_attempts
      set status = 'abandoned', resolved_at = now(), updated_at = now()
      where id = v_attempt.id;
  end if;

  insert into public.story_publication_attempts (revision_id, initiated_by, status)
  values (p_revision_id, auth.uid(), 'active')
  returning id into v_attempt_id;

  return v_attempt_id;
end;
$$;

comment on function public.begin_story_publication_attempt(uuid) is
  'Returns the publication-attempt id to use for a submitted revision. Callable by a moderator/admin, or by the person who submitted the revision (publish-on-submit, 20261214075147). Resumes the caller''s own active attempt (or any, for an admin); refuses an attempt someone else started. Only one attempt may be active per revision (partial unique index).';

-- ---------------------------------------------------------------------------
-- finalize_story_publication: records whether this was a self-publish.
-- Body otherwise identical to 20261007063355_story_media_drive_backend.sql.
-- ---------------------------------------------------------------------------

create or replace function public.finalize_story_publication(
  p_revision_id uuid,
  p_approval_attempt_id uuid,
  p_user_facing_reason text default null,
  p_editor_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_attempt public.story_publication_attempts;
  v_revision public.story_revisions;
  v_story public.stories;
  v_old_published_revision_id uuid;
  v_rm record;
  v_copy public.story_media_public_copy_attempts;
  v_action_id uuid;
  v_is_staff boolean;
begin
  v_is_staff := public.has_role(auth.uid(), 'moderator') or public.has_role(auth.uid(), 'admin');

  select * into v_attempt from public.story_publication_attempts
    where id = p_approval_attempt_id for update;
  if not found then
    raise exception 'No such publication attempt: %', p_approval_attempt_id;
  end if;
  if v_attempt.revision_id <> p_revision_id then
    raise exception 'Publication attempt % does not belong to revision %', p_approval_attempt_id, p_revision_id;
  end if;
  if not (v_attempt.initiated_by = auth.uid() or public.has_role(auth.uid(), 'admin')) then
    raise exception 'Only whoever started this publication attempt, or an admin, may finalize it';
  end if;
  if v_attempt.status = 'finalized' then
    return;
  end if;
  if v_attempt.status <> 'active' then
    raise exception 'Publication attempt % has already been resolved (%)', p_approval_attempt_id, v_attempt.status;
  end if;

  select * into v_revision from public.story_revisions where id = p_revision_id for update;
  if not found then raise exception 'No such revision: %', p_revision_id; end if;
  if v_revision.revision_status <> 'submitted' then
    raise exception 'Revision % is not currently submitted', p_revision_id;
  end if;
  select * into v_story from public.stories where id = v_revision.story_id for update;

  if public._latest_valid_consent_for_revision(v_story.id, p_revision_id) is null then
    raise exception 'Revision % has no currently-valid consent grant', p_revision_id;
  end if;

  v_old_published_revision_id := v_story.published_revision_id;

  for v_rm in
    select rm.media_id, m.processing_state, m.storage_backend
    from public.story_revision_media rm
    join public.story_media m on m.id = rm.media_id
    where rm.revision_id = p_revision_id
  loop
    if v_rm.processing_state = 'promoted' then
      continue;
    end if;

    if v_rm.storage_backend = 'google_drive' then
      if v_rm.processing_state <> 'processed' then
        raise exception 'Media % is not ready for publication (state %)', v_rm.media_id, v_rm.processing_state;
      end if;
      update public.story_media
        set processing_state = 'promoted'
        where id = v_rm.media_id;
      continue;
    end if;

    if v_rm.processing_state <> 'promotion_pending' then
      raise exception 'Media % is not ready for publication (state %)', v_rm.media_id, v_rm.processing_state;
    end if;

    select * into v_copy from public.story_media_public_copy_attempts
      where media_id = v_rm.media_id and approval_attempt_id = p_approval_attempt_id;
    if not found or v_copy.status <> 'verified' then
      raise exception 'Media % has no verified copy for this publication attempt', v_rm.media_id;
    end if;

    update public.story_media
      set approved_public_storage_path = v_copy.public_path, processing_state = 'promoted'
      where id = v_rm.media_id;

    update public.story_media_public_copy_attempts
      set resolved_at = now(), resolution = 'promoted'
      where id = v_copy.id;
  end loop;

  -- auto_published is set in the SAME update as the status change, so the
  -- notification trigger (AFTER UPDATE OF revision_status) sees it.
  update public.story_revisions
    set revision_status = 'approved',
        approved_at = now(),
        updated_by = auth.uid(),
        auto_published = not v_is_staff,
        post_publication_reviewed_at = case when v_is_staff then now() else null end,
        post_publication_reviewed_by = case when v_is_staff then auth.uid() else null end
    where id = p_revision_id;

  if v_old_published_revision_id is not null then
    update public.story_revisions set revision_status = 'superseded', updated_by = auth.uid()
      where id = v_old_published_revision_id;
  end if;

  update public.stories
    set published_revision_id = p_revision_id,
        current_draft_revision_id = null,
        lifecycle_status = 'published',
        visibility = 'public',
        published_at = coalesce(published_at, now()),
        version = version + 1
    where id = v_story.id;

  insert into public.moderation_actions (
    story_id, revision_id, moderator_id, previous_status, new_status, user_facing_reason, auto_published
  )
  values (
    v_story.id, p_revision_id,
    case when v_is_staff then auth.uid() else null end,
    'submitted', 'approved', p_user_facing_reason, not v_is_staff
  )
  returning id into v_action_id;

  if v_is_staff and p_editor_note is not null and char_length(p_editor_note) > 0 then
    insert into public.moderation_action_notes (action_id, internal_note, created_by)
    values (v_action_id, p_editor_note, auth.uid());
  end if;

  update public.story_publication_attempts
    set status = 'finalized', resolved_at = now(), updated_at = now()
    where id = p_approval_attempt_id;
end;
$$;

comment on function public.finalize_story_publication(uuid, uuid, text, text) is
  'The single atomic publication transaction. Finalized by whoever began the attempt (a moderator, or the submitter under publish-on-submit) or an admin. A non-staff finalize marks the revision auto_published and leaves it awaiting post-publication review. Idempotent for an already-finalized attempt.';

-- ---------------------------------------------------------------------------
-- Notifications
-- ---------------------------------------------------------------------------

create or replace function public._notify_on_revision_status_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_story public.stories;
  v_recipient uuid;
begin
  if new.revision_status is not distinct from old.revision_status then
    return new;
  end if;

  select * into v_story from public.stories where id = new.story_id;

  if new.revision_status = 'submitted' then
    -- Kept: if publishing fails part-way this is the moderators' signal that
    -- a story is stuck. On success it is deleted again below.
    insert into public.notifications (
      recipient_user_id, kind, story_id, revision_id, story_title, story_slug
    )
    select ur.user_id, 'story_submitted', v_story.id, new.id, new.title, v_story.slug
    from public.user_roles ur
    where ur.role in ('moderator', 'admin')
      and ur.user_id is distinct from auth.uid();

  elsif new.revision_status = 'approved' and new.auto_published then
    -- Published by its submitter: every moderator/admin is asked to look.
    insert into public.notifications (
      recipient_user_id, kind, story_id, revision_id, story_title, story_slug
    )
    select ur.user_id, 'story_needs_review', v_story.id, new.id, new.title, v_story.slug
    from public.user_roles ur
    where ur.role in ('moderator', 'admin')
      and ur.user_id is distinct from auth.uid();

  elsif new.revision_status = 'approved' then
    v_recipient := public._notification_recipient_for_story(v_story.id);
    if v_recipient is not null then
      insert into public.notifications (
        recipient_user_id, kind, story_id, revision_id, story_title, story_slug
      )
      values (v_recipient, 'story_published', v_story.id, new.id, new.title, v_story.slug)
      on conflict (recipient_user_id, story_id) where kind = 'story_published'
      do update set
        revision_id = excluded.revision_id,
        story_title = excluded.story_title,
        story_slug = excluded.story_slug,
        created_at = now(),
        read_at = null;
    end if;
  end if;

  if old.revision_status = 'submitted' then
    if new.revision_status = 'approved' and new.auto_published then
      -- It never needed a moderator; don't leave a read "needs review" line behind.
      delete from public.notifications
        where revision_id = new.id and kind = 'story_submitted';
    else
      update public.notifications
        set read_at = now()
        where revision_id = new.id
          and kind = 'story_submitted'
          and read_at is null;
    end if;
  end if;

  -- Replaced by a newer edit, or taken down: nothing left to review here.
  if old.revision_status = 'approved' then
    update public.notifications
      set read_at = now()
      where revision_id = new.id
        and kind = 'story_needs_review'
        and read_at is null;
  end if;

  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- get_revision_publication_context: what the app needs to drive publication
-- of a submitted revision. Submitter or staff only; path-free.
-- ---------------------------------------------------------------------------

create or replace function public.get_revision_publication_context(p_revision_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_revision public.story_revisions;
  v_story public.stories;
begin
  if not (
    public.has_role(auth.uid(), 'moderator')
    or public.has_role(auth.uid(), 'admin')
    or public._is_revision_submitter(p_revision_id)
  ) then
    raise exception 'Not allowed to publish this revision';
  end if;

  select * into v_revision from public.story_revisions where id = p_revision_id;
  if not found then
    raise exception 'No such revision: %', p_revision_id;
  end if;
  select * into v_story from public.stories where id = v_revision.story_id;

  return jsonb_build_object(
    'storyId', v_story.id,
    'slug', v_story.slug,
    'title', v_revision.title,
    'revisionStatus', v_revision.revision_status,
    'lifecycleStatus', v_story.lifecycle_status,
    'media', coalesce((
      select jsonb_agg(jsonb_build_object(
        'mediaId', m.id,
        'sortOrder', rm.sort_order,
        'isCover', rm.is_cover,
        'altText', rm.alt_text,
        'caption', rm.caption,
        'decorative', rm.decorative,
        'processingState', m.processing_state,
        'storageBackend', m.storage_backend
      ) order by rm.sort_order)
      from public.story_revision_media rm
      join public.story_media m on m.id = rm.media_id
      where rm.revision_id = p_revision_id
    ), '[]'::jsonb)
  );
end;
$$;

comment on function public.get_revision_publication_context(uuid) is
  'Submitter or moderator/admin. Story id, slug, statuses and a path-free media list for driving publication of a submitted revision (publish-on-submit).';

revoke execute on function public.get_revision_publication_context(uuid) from public, anon, authenticated;
grant execute on function public.get_revision_publication_context(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- The post-publication review queue
-- ---------------------------------------------------------------------------

create or replace function public.list_published_awaiting_review()
returns table (
  story_id uuid,
  revision_id uuid,
  slug text,
  title text,
  contributor_name text,
  published_at timestamptz,
  is_update boolean,
  story_version integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not (public.has_role(auth.uid(), 'moderator') or public.has_role(auth.uid(), 'admin')) then
    raise exception 'Only a moderator or admin can list stories awaiting review';
  end if;

  return query
    select s.id, r.id, s.slug, r.title,
      (select c.attribution_value from public.story_publication_consents c
        where c.revision_id = r.id order by c.event_number desc limit 1),
      r.approved_at,
      exists (
        select 1 from public.story_revisions prev
        where prev.story_id = s.id and prev.revision_status = 'superseded'
      ),
      s.version
    from public.stories s
    join public.story_revisions r on r.id = s.published_revision_id
    where s.lifecycle_status = 'published'
      and r.revision_status = 'approved'
      and r.auto_published
      and r.post_publication_reviewed_at is null
    order by r.approved_at asc;
end;
$$;

comment on function public.list_published_awaiting_review() is
  'Moderator/admin only. Live, auto-published revisions no moderator has reviewed yet, oldest first.';

revoke execute on function public.list_published_awaiting_review() from public, anon, authenticated;
grant execute on function public.list_published_awaiting_review() to authenticated;

create or replace function public.mark_published_revision_reviewed(p_revision_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_revision public.story_revisions;
  v_story public.stories;
begin
  if not (public.has_role(auth.uid(), 'moderator') or public.has_role(auth.uid(), 'admin')) then
    raise exception 'Only a moderator or admin can mark a story reviewed';
  end if;

  select * into v_revision from public.story_revisions where id = p_revision_id for update;
  if not found then
    raise exception 'No such revision: %', p_revision_id;
  end if;
  select * into v_story from public.stories where id = v_revision.story_id;
  if v_story.published_revision_id is distinct from p_revision_id then
    raise exception 'Revision % is no longer the published version of its story', p_revision_id;
  end if;
  if v_revision.post_publication_reviewed_at is not null then
    return; -- another moderator got there first; nothing to do
  end if;

  update public.story_revisions
    set post_publication_reviewed_at = now(), post_publication_reviewed_by = auth.uid()
    where id = p_revision_id;

  update public.notifications
    set read_at = now()
    where revision_id = p_revision_id
      and kind = 'story_needs_review'
      and read_at is null;
end;
$$;

comment on function public.mark_published_revision_reviewed(uuid) is
  'Moderator/admin only. Records that a live, auto-published revision was reviewed and kept. Idempotent.';

revoke execute on function public.mark_published_revision_reviewed(uuid) from public, anon, authenticated;
grant execute on function public.mark_published_revision_reviewed(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- take_down_published_story: unpublish and hand back to the contributor.
-- ---------------------------------------------------------------------------

create or replace function public.take_down_published_story(
  p_story_id uuid,
  p_expected_version integer,
  p_reason text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_story public.stories;
  v_revision_id uuid;
  v_draft_status public.story_revision_status;
begin
  if not (public.has_role(auth.uid(), 'moderator') or public.has_role(auth.uid(), 'admin')) then
    raise exception 'Only a moderator or admin can take a story down';
  end if;
  if p_reason is null or char_length(trim(p_reason)) = 0 then
    raise exception 'A reason is required to take a story down';
  end if;
  if char_length(p_reason) > 2000 then
    raise exception 'Reason is too long';
  end if;

  select * into v_story from public.stories where id = p_story_id for update;
  if not found then raise exception 'No such story: %', p_story_id; end if;
  if v_story.version <> p_expected_version then
    raise exception 'Stale version for story % (expected %, got %)', p_story_id, v_story.version, p_expected_version;
  end if;
  if v_story.lifecycle_status <> 'published' or v_story.published_revision_id is null then
    raise exception 'Story % is not published', p_story_id;
  end if;

  v_revision_id := v_story.published_revision_id;

  -- A revision already submitted on top would otherwise publish straight
  -- over the takedown: withdraw it. An unsubmitted draft is kept, so the
  -- contributor does not lose an edit they were making.
  if v_story.current_draft_revision_id is not null then
    select revision_status into v_draft_status
      from public.story_revisions where id = v_story.current_draft_revision_id;
    if v_draft_status = 'submitted' then
      perform public._terminalize_active_revision(p_story_id);
      select * into v_story from public.stories where id = p_story_id;
    end if;
  end if;

  -- Pointer first: stories_validate_revision_pointers requires
  -- published_revision_id to reference an approved revision.
  update public.stories
    set published_revision_id = null,
        lifecycle_status = case
          when current_draft_revision_id is not null then 'draft'::public.story_lifecycle_status
          else 'changes_requested'::public.story_lifecycle_status
        end,
        visibility = 'private',
        version = version + 1
    where id = p_story_id;

  update public.story_revisions
    set revision_status = 'changes_requested',
        updated_by = auth.uid(),
        post_publication_reviewed_at = now(),
        post_publication_reviewed_by = auth.uid()
    where id = v_revision_id;

  -- Fires _notify_on_moderation_decision: the contributor gets a
  -- story_changes_requested notification carrying this reason.
  insert into public.moderation_actions (
    story_id, revision_id, moderator_id, previous_status, new_status, user_facing_reason
  )
  values (p_story_id, v_revision_id, auth.uid(), 'approved', 'changes_requested', p_reason);
end;
$$;

comment on function public.take_down_published_story(uuid, integer, text) is
  'Moderator/admin only. Unpublishes a live story and returns it to its contributor with a required reason (they are notified, and can edit and publish again). A revision already submitted on top is withdrawn; an unsubmitted draft is kept. Its photos stay promoted, so a republish reuses them.';

revoke execute on function public.take_down_published_story(uuid, integer, text) from public, anon, authenticated;
grant execute on function public.take_down_published_story(uuid, integer, text) to authenticated;
