-- Objects that existed only on the previous database, so a fresh project matches it.
-- Re-runnable.

alter table public.usage_events add column if not exists meta jsonb;

create table if not exists public.library_lessons (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  status text not null default 'pending' check (status in ('pending','accepted','rejected')),
  kind text not null check (kind in ('addition','new_topic','gotcha')),
  target_slug text,
  stream text not null default '',
  title text not null,
  body text not null,
  au_only boolean not null default false,
  sources jsonb not null default '[]'::jsonb,
  checks jsonb not null default '{}'::jsonb,
  nearest text not null default '',
  sightings integer not null default 1,
  reject_reason text,
  reviewed_at timestamptz
);
create index if not exists library_lessons_status_idx on public.library_lessons (status, updated_at desc);
create index if not exists library_lessons_target_idx on public.library_lessons (target_slug) where status = 'accepted';
alter table public.library_lessons enable row level security;
revoke all on public.library_lessons from anon, authenticated;
grant select on public.library_lessons to anon, authenticated;
drop policy if exists "Anyone reads accepted lessons" on public.library_lessons;
create policy "Anyone reads accepted lessons" on public.library_lessons
  for select to anon, authenticated using (status = 'accepted');
create or replace function public.library_lessons_touch() returns trigger language plpgsql set search_path = ''
as $$ begin new.updated_at = now(); return new; end; $$;
revoke all on function public.library_lessons_touch() from public, anon, authenticated;
drop trigger if exists library_lessons_touch on public.library_lessons;
create trigger library_lessons_touch before update on public.library_lessons
  for each row execute function public.library_lessons_touch();

create table if not exists public.stripe_payments (
  session_id text primary key,
  user_id uuid not null,
  pack text not null,
  credits integer not null check (credits > 0),
  amount integer not null,
  currency text not null,
  created_at timestamptz not null default now()
);
create index if not exists stripe_payments_user_idx on public.stripe_payments (user_id, created_at desc);
alter table public.stripe_payments enable row level security;
revoke all on public.stripe_payments from anon, authenticated;

-- The server uses the service role on every table.
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
