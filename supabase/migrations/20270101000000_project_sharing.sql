-- Sharing a project with other people, and approvals under a signed-in name.
--
-- Roles: view (read), edit (read and change), approve (read, and record a
-- decision). The account that made the project is its owner and can do all of
-- it, and is the only one who can share, archive or delete it.
--
-- An invitation is a one-time link. Only a hash of it is kept here, and it
-- works only for the email address it was made for, so neither the link nor an
-- account with the right address is enough alone.
--
-- Approvals are kept apart from the project's own data, because anyone who can
-- edit a project can change that. Nobody can change or remove an approval
-- through the app: who and when are filled in by the database.
--
-- Re-runnable: a second apply must be a no-op.

create table if not exists public.project_members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.saved_projects (id) on delete cascade,
  email text not null check (email = lower(btrim(email)) and char_length(email) between 3 and 320),
  role text not null check (role in ('view', 'edit', 'approve')),
  -- Null until the invitation is accepted.
  user_id uuid references auth.users (id) on delete cascade,
  name text,
  token_hash text not null check (token_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null default now() + interval '14 days',
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  -- Taking someone off is soft: the row stays as the record that they had access.
  removed_at timestamptz
);

create unique index if not exists project_members_live_email_idx
  on public.project_members (project_id, email) where removed_at is null;
create unique index if not exists project_members_live_user_idx
  on public.project_members (project_id, user_id) where removed_at is null and user_id is not null;
create index if not exists project_members_user_idx on public.project_members (user_id);
create unique index if not exists project_members_token_idx on public.project_members (token_hash);

create table if not exists public.project_approvals (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.saved_projects (id) on delete cascade,
  -- What was decided on, e.g. "map:<id>" or "scope".
  item text not null check (char_length(item) between 1 and 200),
  title text not null check (char_length(title) between 1 and 300),
  -- Of the content as it stood, so a later change shows.
  fingerprint text not null check (char_length(fingerprint) between 1 and 100),
  decision text not null check (decision in ('approved', 'declined')),
  note text check (note is null or char_length(note) <= 2000),
  user_id uuid references auth.users (id) on delete set null,
  name text,
  email text,
  created_at timestamptz not null default now()
);

create index if not exists project_approvals_project_idx
  on public.project_approvals (project_id, created_at desc);

-- ------------------------------------------------------------ who may do what

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

/* The projects shared with the caller, at one of these roles. Security definer
   so the policies on two tables can lean on each other without recursing. */
create or replace function private.shared_with_me(roles text[])
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.project_id
  from public.project_members m
  where m.user_id = (select auth.uid())
    and m.removed_at is null
    and m.role = any (roles);
$$;

create or replace function private.owns_project(project uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.saved_projects p
    where p.id = project and p.user_id = (select auth.uid())
  );
$$;

revoke all on function private.shared_with_me(text[]) from public, anon;
revoke all on function private.owns_project(uuid) from public, anon;
grant execute on function private.shared_with_me(text[]) to authenticated;
grant execute on function private.owns_project(uuid) to authenticated;

-- ------------------------------------------------------------ the project itself
-- The owner's own policies are unchanged. These add to them. A project its
-- owner has deleted is out of everybody else's reach at once.

drop policy if exists "Members read shared projects" on public.saved_projects;
create policy "Members read shared projects" on public.saved_projects
  for select to authenticated
  using (
    id in (select private.shared_with_me(array['view', 'edit', 'approve']))
    and (data #>> '{project,deletedAt}') is null
  );

drop policy if exists "Editors change shared projects" on public.saved_projects;
create policy "Editors change shared projects" on public.saved_projects
  for update to authenticated
  using (
    id in (select private.shared_with_me(array['edit']))
    and (data #>> '{project,deletedAt}') is null
  )
  with check (id in (select private.shared_with_me(array['edit'])));

/* Nobody can hand a project to another account, and only its owner can archive
   or delete it: both are kept inside `data`, which an editor can write. */
create or replace function public.saved_projects_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    return new; -- the server
  end if;
  if new.user_id is distinct from old.user_id then
    raise exception 'A project cannot change owner' using errcode = '42501';
  end if;
  if me <> old.user_id and (
    (new.data #>> '{project,deletedAt}') is distinct from (old.data #>> '{project,deletedAt}')
    or coalesce(new.data #>> '{project,archived}', 'false')
       <> coalesce(old.data #>> '{project,archived}', 'false')
  ) then
    raise exception 'Only the owner can archive or delete a project' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke all on function public.saved_projects_guard() from public, anon, authenticated;

drop trigger if exists saved_projects_guard on public.saved_projects;
create trigger saved_projects_guard
  before update on public.saved_projects
  for each row execute function public.saved_projects_guard();

-- ------------------------------------------------------------ members

alter table public.project_members enable row level security;
revoke all on public.project_members from anon, authenticated;
-- token_hash can be written but never read back.
grant select (id, project_id, email, role, user_id, name, expires_at, created_at, accepted_at, removed_at)
  on public.project_members to authenticated;
grant insert (project_id, email, role, token_hash) on public.project_members to authenticated;
grant update (role, token_hash, expires_at, removed_at) on public.project_members to authenticated;
grant all on public.project_members to service_role;

drop policy if exists "Owners and members see who is on a project" on public.project_members;
create policy "Owners and members see who is on a project" on public.project_members
  for select to authenticated
  using (
    private.owns_project(project_id)
    or (
      removed_at is null
      and project_id in (select private.shared_with_me(array['view', 'edit', 'approve']))
    )
  );

drop policy if exists "Owners invite" on public.project_members;
create policy "Owners invite" on public.project_members
  for insert to authenticated
  with check (private.owns_project(project_id));

drop policy if exists "Owners change access" on public.project_members;
create policy "Owners change access" on public.project_members
  for update to authenticated
  using (private.owns_project(project_id) and removed_at is null)
  with check (private.owns_project(project_id));

/* Opens an invitation for the signed-in person. Says what went wrong without
   saying whose invitation it was. */
create or replace function public.accept_project_share(token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  mine text := lower(btrim(coalesce(auth.jwt() ->> 'email', '')));
  m public.project_members;
  shown text;
begin
  if me is null then
    return jsonb_build_object('status', 'signed-out');
  end if;
  select * into m from public.project_members
  where token_hash = encode(sha256(convert_to(coalesce(token, ''), 'UTF8')), 'hex')
  for update;
  if not found or m.removed_at is not null then
    return jsonb_build_object('status', 'not-found');
  end if;
  if m.user_id = me then
    return jsonb_build_object('status', 'ok', 'project_id', m.project_id, 'role', m.role);
  end if;
  if m.user_id is not null then
    return jsonb_build_object('status', 'not-found');
  end if;
  if mine = '' or mine <> m.email then
    return jsonb_build_object('status', 'wrong-account');
  end if;
  if m.expires_at < now() then
    return jsonb_build_object('status', 'expired');
  end if;
  if not exists (
    select 1 from public.saved_projects p
    where p.id = m.project_id and (p.data #>> '{project,deletedAt}') is null
  ) then
    return jsonb_build_object('status', 'not-found');
  end if;
  select nullif(btrim(p.display_name), '') into shown from public.profiles p where p.id = me;
  update public.project_members
  set user_id = me,
      accepted_at = now(),
      name = left(coalesce(
        shown,
        auth.jwt() #>> '{user_metadata,full_name}',
        auth.jwt() #>> '{user_metadata,name}'
      ), 200)
  where id = m.id;
  return jsonb_build_object('status', 'ok', 'project_id', m.project_id, 'role', m.role);
end;
$$;

/* Taking yourself off a project somebody shared with you. */
create or replace function public.leave_project(project uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.project_members
  set removed_at = now()
  where project_id = project and user_id = (select auth.uid()) and removed_at is null;
$$;

revoke all on function public.accept_project_share(text) from public, anon;
revoke all on function public.leave_project(uuid) from public, anon;
grant execute on function public.accept_project_share(text) to authenticated;
grant execute on function public.leave_project(uuid) to authenticated;

-- ------------------------------------------------------------ approvals

alter table public.project_approvals enable row level security;
revoke all on public.project_approvals from anon, authenticated;
grant select on public.project_approvals to authenticated;
grant insert (project_id, item, title, fingerprint, decision, note)
  on public.project_approvals to authenticated;
grant all on public.project_approvals to service_role;

drop policy if exists "People on a project read its approvals" on public.project_approvals;
create policy "People on a project read its approvals" on public.project_approvals
  for select to authenticated
  using (
    private.owns_project(project_id)
    or project_id in (select private.shared_with_me(array['view', 'edit', 'approve']))
  );

drop policy if exists "Owners and approvers decide" on public.project_approvals;
create policy "Owners and approvers decide" on public.project_approvals
  for insert to authenticated
  with check (
    private.owns_project(project_id)
    or project_id in (select private.shared_with_me(array['approve']))
  );

/* Who and when come from the sign-in, never from what the browser sent. */
create or replace function public.project_approvals_sign()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  shown text;
begin
  select nullif(btrim(p.display_name), '') into shown
  from public.profiles p where p.id = auth.uid();
  new.user_id := auth.uid();
  new.email := auth.jwt() ->> 'email';
  new.name := left(coalesce(
    shown,
    auth.jwt() #>> '{user_metadata,full_name}',
    auth.jwt() #>> '{user_metadata,name}'
  ), 200);
  new.created_at := now();
  return new;
end;
$$;
revoke all on function public.project_approvals_sign() from public, anon, authenticated;

drop trigger if exists project_approvals_sign on public.project_approvals;
create trigger project_approvals_sign
  before insert on public.project_approvals
  for each row execute function public.project_approvals_sign();

notify pgrst, 'reload schema';
