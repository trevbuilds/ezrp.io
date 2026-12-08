-- Saved projects: a signed-in user's Map → Scope → Plan → Deliver work.
--
-- One row per project. `data` is the working session as the app holds it
-- (intake answers, process outline, maps, scope, gotchas, plan and tracker),
-- minus the raw files the person dropped in: those are read in the browser and
-- never leave it, signed in or not.
--
-- Re-runnable, like saved_scopes: a second apply must be a no-op.

create table if not exists public.saved_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text check (name is null or char_length(btrim(name)) between 1 and 160),
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- A generous ceiling that still stops one row swallowing the database.
  constraint saved_projects_data_size check (pg_column_size(data) < 5000000)
);

create index if not exists saved_projects_user_updated_idx
  on public.saved_projects (user_id, updated_at desc);

alter table public.saved_projects enable row level security;

drop policy if exists "Users read their own projects" on public.saved_projects;
create policy "Users read their own projects" on public.saved_projects
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users create their own projects" on public.saved_projects;
create policy "Users create their own projects" on public.saved_projects
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users update their own projects" on public.saved_projects;
create policy "Users update their own projects" on public.saved_projects
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users delete their own projects" on public.saved_projects;
create policy "Users delete their own projects" on public.saved_projects
  for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.saved_projects from anon, authenticated;
grant select, insert, update, delete on public.saved_projects to authenticated;

create or replace function public.saved_projects_touch()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.saved_projects_touch() from public, anon, authenticated;

drop trigger if exists saved_projects_touch on public.saved_projects;
create trigger saved_projects_touch
  before update on public.saved_projects
  for each row execute function public.saved_projects_touch();
