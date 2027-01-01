-- Feedback and suggested edits sent from the Library guide pages.
-- Anyone can send one (no sign-in), through the server only. Nobody reads them
-- through the public API: the site admin reads them in /admin/feedback.
-- Re-runnable.

create table if not exists public.guide_feedback (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  slug text not null check (char_length(slug) between 1 and 160),
  kind text not null check (kind in ('helpful','not_helpful','comment','suggestion')),
  section text not null default '' check (char_length(section) <= 160),
  body text not null default '' check (char_length(body) <= 3000),
  contact text not null default '' check (char_length(contact) <= 200),
  user_id uuid references auth.users (id) on delete set null,
  status text not null default 'new' check (status in ('new','done','dismissed'))
);
create index if not exists guide_feedback_slug_idx on public.guide_feedback (slug, created_at desc);
create index if not exists guide_feedback_status_idx on public.guide_feedback (status, created_at desc);
alter table public.guide_feedback enable row level security;
revoke all on public.guide_feedback from anon, authenticated;
