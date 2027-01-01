-- Guide comments (held until the site admin approves them) and saved guides
-- that follow a signed-in account. Run together with
-- 20270101010000_guide_feedback.sql. Re-runnable.

create table if not exists public.guide_comments (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  slug text not null check (char_length(slug) between 1 and 160),
  user_id uuid not null references auth.users (id) on delete cascade,
  author text not null default '' check (char_length(author) <= 80),
  body text not null check (char_length(body) between 2 and 2000),
  status text not null default 'pending' check (status in ('pending','approved','rejected'))
);
create index if not exists guide_comments_slug_idx on public.guide_comments (slug, created_at) where status = 'approved';
create index if not exists guide_comments_status_idx on public.guide_comments (status, created_at desc);
alter table public.guide_comments enable row level security;
revoke all on public.guide_comments from anon, authenticated;
grant select on public.guide_comments to anon, authenticated;
drop policy if exists "Anyone reads approved comments" on public.guide_comments;
create policy "Anyone reads approved comments" on public.guide_comments
  for select to anon, authenticated using (status = 'approved');

create table if not exists public.saved_guides (
  user_id uuid not null references auth.users (id) on delete cascade,
  slug text not null check (char_length(slug) between 1 and 160),
  created_at timestamptz not null default now(),
  primary key (user_id, slug)
);
alter table public.saved_guides enable row level security;
revoke all on public.saved_guides from anon, authenticated;
grant select, insert, delete on public.saved_guides to authenticated;
drop policy if exists "Own saved guides read" on public.saved_guides;
create policy "Own saved guides read" on public.saved_guides
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "Own saved guides add" on public.saved_guides;
create policy "Own saved guides add" on public.saved_guides
  for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "Own saved guides remove" on public.saved_guides;
create policy "Own saved guides remove" on public.saved_guides
  for delete to authenticated using (user_id = (select auth.uid()));
