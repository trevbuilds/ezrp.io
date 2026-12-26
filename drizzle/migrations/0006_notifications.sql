-- Site notifications inbox for signed-in users and admins.
-- Re-runnable: a second apply must be a no-op.
-- Mirror of supabase/migrations/20261209070000_notifications.sql for Lovable Cloud.
-- Numbered 0006 so it does not collide with 0005_usage_event_meta.

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  audience text not null check (audience in ('user', 'admin')),
  kind text not null check (char_length(btrim(kind)) between 1 and 64),
  title text not null check (char_length(btrim(title)) between 1 and 200),
  body text not null default '' check (char_length(body) <= 2000),
  href text check (href is null or char_length(btrim(href)) between 1 and 500),
  meta jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  constraint notifications_audience_user check (
    (audience = 'user' and user_id is not null)
    or (audience = 'admin')
  )
);

create index if not exists notifications_user_created_idx
  on public.notifications (user_id, created_at desc)
  where audience = 'user';

create index if not exists notifications_user_unread_idx
  on public.notifications (user_id, created_at desc)
  where audience = 'user' and read_at is null;

create index if not exists notifications_admin_created_idx
  on public.notifications (created_at desc)
  where audience = 'admin';

create index if not exists notifications_admin_unread_idx
  on public.notifications (created_at desc)
  where audience = 'admin' and read_at is null;

alter table public.notifications enable row level security;

revoke all on public.notifications from anon, authenticated;
grant select, update on public.notifications to authenticated;
grant all on public.notifications to service_role;

-- Own user-scoped rows only. Admin-scoped rows stay service-role (server fns).
drop policy if exists "Users read their own notifications" on public.notifications;
create policy "Users read their own notifications" on public.notifications
  for select to authenticated
  using (audience = 'user' and (select auth.uid()) = user_id);

drop policy if exists "Users mark their own notifications read" on public.notifications;
create policy "Users mark their own notifications read" on public.notifications
  for update to authenticated
  using (audience = 'user' and (select auth.uid()) = user_id)
  with check (audience = 'user' and (select auth.uid()) = user_id);
