-- Free / Pro plans, v1 (2026-12-14).
--
--   Free: at most 20 owned stories, at most 12 images per story revision,
--         total story views only.
--   Pro:  no story limit, no image limit, per-story view stats.
--
-- Pro is granted by an admin for now (admin_set_user_plan). Payments come
-- later and will write to the same table through their own sanctioned path.
--
-- Design notes:
--   * user_plans is separate from profiles (Rule 4) and from user_roles: a
--     role is a staff permission, a plan is a billing state.
--   * No row = free. pro_until null = Pro with no end date; a past pro_until
--     means free again, with no job needed to downgrade anyone.
--   * Staff (editor / moderator / admin) are never limited, so editorial
--     imports and assigned-editor uploads never hit a contributor's cap.
--   * Limits are enforced HERE, in the security-definer functions that are
--     the only write paths (Rules 2, 3). The UI mirrors them for messaging
--     only.
--   * Downgrading never deletes anything: over-limit stories and images stay;
--     only new stories / new images are refused.
--
-- New SQLSTATEs: WHV20 story limit reached, WHV21 image limit reached,
-- WHV22 Pro plan required.

-- ---------------------------------------------------------------------------
-- 1. Plan data
-- ---------------------------------------------------------------------------

create type public.user_plan as enum ('free', 'pro');

create table public.user_plans (
  user_id uuid primary key references auth.users (id) on delete cascade,
  plan public.user_plan not null default 'free',
  pro_until timestamptz,
  granted_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.user_plans is
  'Billing plan per account; no row means free. Never client-writable: the only writer is admin_set_user_plan() (and, later, a payment webhook). See 20261214100000_free_pro_plans.sql.';

create trigger user_plans_set_updated_at
  before update on public.user_plans
  for each row
  execute function public.set_updated_at();

alter table public.user_plans enable row level security;

revoke all on table public.user_plans from public, anon, authenticated;
grant select on table public.user_plans to authenticated;

-- Read-only: a user sees their own row, an admin sees every row. No
-- insert/update/delete policy exists, so client writes are default-denied.
create policy user_plans_select_own_or_admin
  on public.user_plans
  for select
  to authenticated
  using (user_id = (select auth.uid()) or public.has_role((select auth.uid()), 'admin'));

create or replace function public.effective_plan(p_user_id uuid)
returns public.user_plan
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (
      select 'pro'::public.user_plan
      from public.user_plans up
      where up.user_id = p_user_id
        and up.plan = 'pro'
        and (up.pro_until is null or up.pro_until > now())
    ),
    'free'::public.user_plan
  );
$$;

comment on function public.effective_plan(uuid) is
  'The plan in force right now: pro only while plan = pro and pro_until is null or in the future, otherwise free. Internal helper; no API grant.';

revoke execute on function public.effective_plan(uuid) from public, anon, authenticated;

create or replace function public._is_staff(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    public.has_role(p_user_id, 'editor')
      or public.has_role(p_user_id, 'moderator')
      or public.has_role(p_user_id, 'admin'),
    false
  );
$$;

revoke execute on function public._is_staff(uuid) from public, anon, authenticated;

-- Limits live in exactly one place in SQL. null = unlimited.
create or replace function public._free_story_limit()
returns integer language sql immutable set search_path = '' as $$ select 20 $$;

create or replace function public._free_images_per_revision()
returns integer language sql immutable set search_path = '' as $$ select 12 $$;

revoke execute on function public._free_story_limit() from public, anon, authenticated;
revoke execute on function public._free_images_per_revision() from public, anon, authenticated;

-- Image limit for a story's revisions, judged against the CALLER (staff are
-- unlimited) and the story's OWNER's plan (a Pro owner's story is unlimited).
-- An editorial story with no owner is only ever edited by staff.
create or replace function public._image_limit_for_story(p_story_id uuid)
returns integer
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_owner uuid;
begin
  if public._is_staff(auth.uid()) then
    return null;
  end if;

  select s.owner_user_id into v_owner from public.stories s where s.id = p_story_id;

  if v_owner is null or public.effective_plan(v_owner) = 'pro' then
    return null;
  end if;

  return public._free_images_per_revision();
end;
$$;

revoke execute on function public._image_limit_for_story(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Admin grant
-- ---------------------------------------------------------------------------

create or replace function public.admin_set_user_plan(
  p_target_user_id uuid,
  p_plan public.user_plan,
  p_pro_until timestamptz default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.has_role(auth.uid(), 'admin') then
    raise exception 'Only admins can change user plans';
  end if;

  if not exists (select 1 from auth.users where id = p_target_user_id) then
    raise exception 'No such user %', p_target_user_id;
  end if;

  if p_plan = 'pro' and p_pro_until is not null and p_pro_until <= now() then
    raise exception 'pro_until must be in the future';
  end if;

  insert into public.user_plans (user_id, plan, pro_until, granted_by)
  values (
    p_target_user_id,
    p_plan,
    case when p_plan = 'pro' then p_pro_until else null end,
    auth.uid()
  )
  on conflict (user_id) do update
    set plan = excluded.plan,
        pro_until = excluded.pro_until,
        granted_by = excluded.granted_by;
end;
$$;

comment on function public.admin_set_user_plan(uuid, public.user_plan, timestamptz) is
  'Only sanctioned way to change a plan for now. Re-checks the caller is an admin server-side. Free clears pro_until. Payments will get their own writer later.';

revoke execute on function public.admin_set_user_plan(uuid, public.user_plan, timestamptz) from public, anon, authenticated;
grant execute on function public.admin_set_user_plan(uuid, public.user_plan, timestamptz) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. The caller's own plan + usage, for UI messaging
-- ---------------------------------------------------------------------------

create or replace function public.get_my_plan()
returns table (
  plan public.user_plan,
  pro_until timestamptz,
  is_staff boolean,
  stories_owned integer,
  story_limit integer,
  images_per_story_limit integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_plan public.user_plan;
  v_staff boolean;
begin
  if v_uid is null then
    raise exception 'Not signed in';
  end if;

  v_plan := public.effective_plan(v_uid);
  v_staff := public._is_staff(v_uid);

  return query
  select
    v_plan,
    (select up.pro_until from public.user_plans up where up.user_id = v_uid and v_plan = 'pro'),
    v_staff,
    (select count(*)::integer from public.stories s where s.owner_user_id = v_uid),
    case when v_plan = 'pro' or v_staff then null else public._free_story_limit() end,
    case when v_plan = 'pro' or v_staff then null else public._free_images_per_revision() end;
end;
$$;

comment on function public.get_my_plan() is
  'The caller''s plan in force, whether they are staff, how many stories they own, and their limits (null = unlimited). For UI messaging only: the write paths enforce the limits themselves.';

revoke execute on function public.get_my_plan() from public, anon, authenticated;
grant execute on function public.get_my_plan() to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Story limit: create_self_service_draft (body otherwise verbatim from
--    20261119120000_drop_travel_style.sql)
-- ---------------------------------------------------------------------------

create or replace function public.create_self_service_draft(
  p_title text,
  p_excerpt text default null,
  p_content_json jsonb default '[]'::jsonb,
  p_trip_start_date date default null,
  p_trip_end_date date default null,
  p_trip_year smallint default null,
  p_total_expense_nzd_cents integer default null,
  p_contributor_note text default null,
  p_country_slug text default 'new-zealand'
)
returns table (story_id uuid, revision_id uuid)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_contributor_id uuid;
  v_country_id uuid;
  v_story_id uuid;
  v_revision_id uuid;
  v_owned integer;
begin
  select id into v_contributor_id from public.contributors where linked_user_id = auth.uid();
  if v_contributor_id is null then
    raise exception 'You must set up your contributor identity before creating a story';
  end if;

  -- Plan limit. The per-user advisory lock serialises two "new story" calls
  -- from the same account, so they cannot both pass the count at 19.
  if not public._is_staff(auth.uid()) and public.effective_plan(auth.uid()) = 'free' then
    perform pg_advisory_xact_lock(hashtextextended('create_self_service_draft:' || auth.uid()::text, 0));

    select count(*) into v_owned from public.stories s where s.owner_user_id = auth.uid();

    if v_owned >= public._free_story_limit() then
      raise exception 'Free plan story limit reached (% of %)', v_owned, public._free_story_limit()
        using errcode = 'WHV20';
    end if;
  end if;

  select co.id into v_country_id from public.countries co where co.slug = p_country_slug and co.active = true;
  if v_country_id is null then
    raise exception 'Unknown country: %', p_country_slug;
  end if;

  insert into public.stories (contributor_id, owner_user_id, source_kind, slug, created_by, country_id)
  values (v_contributor_id, auth.uid(), 'self_submitted', public._generate_story_slug(p_title), auth.uid(), v_country_id)
  returning id into v_story_id;

  insert into public.story_revisions (
    story_id, revision_number, title, excerpt, content_json, trip_start_date, trip_end_date,
    trip_year, total_expense_nzd_cents, contributor_note, created_by, updated_by
  )
  values (
    v_story_id, 1, p_title, p_excerpt, coalesce(p_content_json, '[]'::jsonb), p_trip_start_date,
    p_trip_end_date, p_trip_year, p_total_expense_nzd_cents, p_contributor_note,
    auth.uid(), auth.uid()
  )
  returning id into v_revision_id;

  update public.stories set current_draft_revision_id = v_revision_id where id = v_story_id;

  return query select v_story_id, v_revision_id;
end;
$$;

comment on function public.create_self_service_draft(text, text, jsonb, date, date, smallint, integer, text, text) is
  'Creates the story-shell + first draft revision a contributor edits from. Free-plan, non-staff callers are refused (SQLSTATE WHV20) once they own 20 stories, under a per-user advisory lock (20261214100000). p_country_slug defaults to new-zealand. Region selections are enforced by story_revision_locations_validate_country() to belong to the same country.';

revoke execute on function public.create_self_service_draft(text, text, jsonb, date, date, smallint, integer, text, text) from public, anon, authenticated;
grant execute on function public.create_self_service_draft(text, text, jsonb, date, date, smallint, integer, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Image limit: both upload-reservation functions (bodies otherwise
--    verbatim from 20260827090000 and 20261123090000)
-- ---------------------------------------------------------------------------

create or replace function public.begin_story_media_upload(
  p_revision_id uuid,
  p_source_mime_type text
)
returns table (media_id uuid, reserved_path text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_story_id uuid;
  v_media_id uuid;
  v_ext text;
  v_reserved_path text;
  v_attached_count integer;
  v_pending_count integer;
  v_limit integer;
begin
  select public._authorize_revision_edit(p_revision_id) into v_story_id;

  if p_source_mime_type not in ('image/jpeg', 'image/png', 'image/webp', 'image/heic') then
    raise exception 'Unsupported source MIME type: %', p_source_mime_type;
  end if;
  v_ext := case p_source_mime_type
    when 'image/jpeg' then 'jpg'
    when 'image/png' then 'png'
    when 'image/webp' then 'webp'
    when 'image/heic' then 'heic'
  end;

  perform 1 from public.story_revisions where id = p_revision_id for update;

  v_limit := public._image_limit_for_story(v_story_id);

  if v_limit is not null then
    select count(*) into v_attached_count
    from public.story_revision_media where revision_id = p_revision_id;
    select count(*) into v_pending_count
    from public.story_media
    where reserved_for_revision_id = p_revision_id and processing_state = 'pending_upload';

    if v_attached_count + v_pending_count >= v_limit then
      raise exception 'Revision % already has % images attached or reserved (max %)',
        p_revision_id, v_attached_count + v_pending_count, v_limit
        using errcode = 'WHV21';
    end if;
  end if;

  v_media_id := gen_random_uuid();
  v_reserved_path := v_story_id::text || '/' || v_media_id::text || '/original.' || v_ext;

  insert into public.story_media (
    id, story_id, owner_user_id, uploaded_by, private_storage_path, source_mime_type,
    reserved_for_revision_id, processing_state
  )
  select
    v_media_id, v_story_id,
    case when s.source_kind = 'self_submitted' then auth.uid() else null end,
    auth.uid(), v_reserved_path, p_source_mime_type, p_revision_id, 'pending_upload'
  from public.stories s where s.id = v_story_id;

  return query select v_media_id, v_reserved_path;
end;
$$;

comment on function public.begin_story_media_upload(uuid, text) is
  'Reserves a media slot and a private storage path for an upload, uploaded directly by the client afterward. image/heic reserves a transient .heic path, rewritten to .jpg by record_heic_transcoded_original before it can ever be finalized. Enforces the plan image limit (12 per revision on free, none on Pro or for staff; SQLSTATE WHV21) transactionally, under a lock on the revision row (20261214100000).';

revoke execute on function public.begin_story_media_upload(uuid, text) from public, anon, authenticated;
grant execute on function public.begin_story_media_upload(uuid, text) to authenticated;

create or replace function public.begin_drive_media_upload(
  p_revision_id uuid,
  p_source_mime_type text
)
returns table (media_id uuid)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_story_id uuid;
  v_media_id uuid;
  v_attached_count integer;
  v_pending_count integer;
  v_limit integer;
  reservation_ttl constant interval := interval '30 minutes';
begin
  select public._authorize_revision_edit(p_revision_id) into v_story_id;

  if not public._is_self_submitted_story_owner(v_story_id) then
    raise exception 'Drive mode is only available to a self-submitted story''s own contributor';
  end if;

  if not exists (
    select 1 from public.contributor_drive_connections
    where user_id = auth.uid() and status = 'active'
  ) then
    raise exception 'No active Google Drive connection for this user';
  end if;

  if p_source_mime_type not in ('image/jpeg', 'image/png', 'image/webp', 'image/heic') then
    raise exception 'Unsupported source MIME type: %', p_source_mime_type;
  end if;

  perform 1 from public.story_revisions where id = p_revision_id for update;

  -- Reclaim this revision's expired Drive reservations (see 20261123090000).
  delete from public.story_media
  where reserved_for_revision_id = p_revision_id
    and storage_backend = 'google_drive'
    and processing_state = 'pending_upload'
    and created_at < now() - reservation_ttl;

  v_limit := public._image_limit_for_story(v_story_id);

  if v_limit is not null then
    select count(*) into v_attached_count
    from public.story_revision_media where revision_id = p_revision_id;
    select count(*) into v_pending_count
    from public.story_media
    where reserved_for_revision_id = p_revision_id and processing_state = 'pending_upload';

    if v_attached_count + v_pending_count >= v_limit then
      raise exception 'Revision % already has % images attached or reserved (max %)',
        p_revision_id, v_attached_count + v_pending_count, v_limit
        using errcode = 'WHV21';
    end if;
  end if;

  v_media_id := gen_random_uuid();

  insert into public.story_media (
    id, story_id, owner_user_id, uploaded_by, storage_backend, source_mime_type,
    reserved_for_revision_id, processing_state
  )
  select
    v_media_id, v_story_id,
    case when s.source_kind = 'self_submitted' then auth.uid() else null end,
    auth.uid(), 'google_drive', p_source_mime_type, p_revision_id, 'pending_upload'
  from public.stories s where s.id = v_story_id;

  return query select v_media_id;
end;
$$;

comment on function public.begin_drive_media_upload(uuid, text) is
  'Drive-mode sibling of begin_story_media_upload: reserves a media slot (storage_backend = google_drive) with NO storage path. Independently re-checks for an active Drive connection server-side. Same plan image limit (SQLSTATE WHV21, lock then count); first deletes this revision''s own google_drive reservations older than 30 minutes (20261123090000, 20261214100000).';

revoke execute on function public.begin_drive_media_upload(uuid, text) from public, anon, authenticated;
grant execute on function public.begin_drive_media_upload(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 6. Story views (private stats)
-- ---------------------------------------------------------------------------
--
-- One counter row per story per day. No visitor identifiers of any kind
-- (no IP, no user id, no cookie value) are stored. Only currently-published
-- stories are ever counted (Rule 12); the owner's own views are skipped.
-- Dedup (one count per browser session per story) is done in the app; the
-- route that calls record_story_view is rate-limited per client IP.

create table public.story_view_days (
  story_id uuid not null references public.stories (id) on delete cascade,
  view_date date not null,
  views integer not null default 0 check (views >= 0),
  primary key (story_id, view_date)
);

comment on table public.story_view_days is
  'Daily view counters for published stories. No visitor data. No client access at all: written by record_story_view(), read by get_my_story_view_total() / get_my_story_stats().';

alter table public.story_view_days enable row level security;
revoke all on table public.story_view_days from public, anon, authenticated;

create or replace function public.record_story_view(p_story_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid;
begin
  select s.owner_user_id into v_owner
  from public.stories s
  where s.id = p_story_id
    and s.lifecycle_status = 'published';

  if not found then
    return; -- not published (or no such story): silently not counted
  end if;

  if auth.uid() is not null and v_owner = auth.uid() then
    return; -- the owner reading their own story is not a view
  end if;

  insert into public.story_view_days (story_id, view_date, views)
  values (p_story_id, (now() at time zone 'Pacific/Auckland')::date, 1)
  on conflict (story_id, view_date) do update
    set views = public.story_view_days.views + 1;
end;
$$;

comment on function public.record_story_view(uuid) is
  'Counts one view of a currently-published story for today (NZ date). Silently ignores unpublished stories and the owner''s own views. Stores no visitor data.';

revoke execute on function public.record_story_view(uuid) from public, anon, authenticated;
grant execute on function public.record_story_view(uuid) to anon, authenticated;

-- Free and Pro: one number, all-time views across every story the caller owns.
create or replace function public.get_my_story_view_total()
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(v.views), 0)::bigint
  from public.story_view_days v
  join public.stories s on s.id = v.story_id
  where s.owner_user_id = auth.uid();
$$;

revoke execute on function public.get_my_story_view_total() from public, anon, authenticated;
grant execute on function public.get_my_story_view_total() to authenticated;

-- Pro only: per-story totals plus a daily series for the last p_days days.
create or replace function public.get_my_story_stats(p_days integer default 30)
returns table (
  story_id uuid,
  total_views bigint,
  recent_views bigint,
  daily jsonb
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_since date;
begin
  if v_uid is null then
    raise exception 'Not signed in';
  end if;

  if public.effective_plan(v_uid) <> 'pro' then
    raise exception 'Per-story stats need a Pro plan' using errcode = 'WHV22';
  end if;

  if p_days is null or p_days < 1 or p_days > 365 then
    raise exception 'p_days must be between 1 and 365';
  end if;

  v_since := (now() at time zone 'Pacific/Auckland')::date - (p_days - 1);

  return query
  select
    s.id,
    coalesce((select sum(v.views) from public.story_view_days v where v.story_id = s.id), 0)::bigint,
    coalesce((select sum(v.views) from public.story_view_days v
              where v.story_id = s.id and v.view_date >= v_since), 0)::bigint,
    coalesce((
      select jsonb_agg(jsonb_build_object('date', v.view_date, 'views', v.views) order by v.view_date)
      from public.story_view_days v
      where v.story_id = s.id and v.view_date >= v_since
    ), '[]'::jsonb)
  from public.stories s
  where s.owner_user_id = v_uid;
end;
$$;

comment on function public.get_my_story_stats(integer) is
  'Pro only (SQLSTATE WHV22 otherwise): per-story all-time views, views in the last p_days NZ days, and that daily series, for every story the caller owns. Titles come from the existing my-stories queries.';

revoke execute on function public.get_my_story_stats(integer) from public, anon, authenticated;
grant execute on function public.get_my_story_stats(integer) to authenticated;

-- ---------------------------------------------------------------------------
-- 7. Pro badge (public)
-- ---------------------------------------------------------------------------
--
-- Given contributor ids, returns the subset whose linked account is Pro right
-- now AND who have at least one published story. A contributor with nothing
-- published is never revealed, so this cannot be used to probe accounts.

create or replace function public.get_pro_contributor_ids(p_contributor_ids uuid[])
returns table (contributor_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id
  from public.contributors c
  where c.id = any (p_contributor_ids[1:100])
    and c.linked_user_id is not null
    and public.effective_plan(c.linked_user_id) = 'pro'
    and exists (
      select 1 from public.stories s
      where s.contributor_id = c.id and s.lifecycle_status = 'published'
    );
$$;

comment on function public.get_pro_contributor_ids(uuid[]) is
  'Public Pro badge lookup: the subset of up to 100 given contributors whose account is Pro now and who have a published story. Exposes nothing else.';

revoke execute on function public.get_pro_contributor_ids(uuid[]) from public, anon, authenticated;
grant execute on function public.get_pro_contributor_ids(uuid[]) to anon, authenticated;
