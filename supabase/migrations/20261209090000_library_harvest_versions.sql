-- Per-seed harvest history with version numbers and update detection.
-- Keeps prior page snapshots when content_hash changes; ops/admin only.
-- Re-runnable: a second apply must be a no-op.

create table if not exists public.library_harvest_versions (
  id uuid primary key default gen_random_uuid(),
  seed_id uuid not null references public.library_harvest_seeds (id) on delete cascade,
  page_id uuid not null references public.library_harvest_pages (id) on delete cascade,
  version integer not null check (version >= 1),
  url text not null,
  title text not null default '',
  raw_text text not null default '',
  content_hash text not null default '',
  status text not null check (status in ('ok', 'paywall', 'error', 'skipped')),
  http_status integer,
  error text,
  -- True when this snapshot differs from the previous version for the same seed+url.
  changed boolean not null default false,
  fetched_at timestamptz not null default now(),
  constraint library_harvest_versions_seed_url_ver unique (seed_id, url, version)
);

create index if not exists library_harvest_versions_seed_fetched_idx
  on public.library_harvest_versions (seed_id, fetched_at desc);

create index if not exists library_harvest_versions_page_idx
  on public.library_harvest_versions (page_id, version desc);

alter table public.library_harvest_versions enable row level security;

revoke all on public.library_harvest_versions from anon, authenticated;
grant all on public.library_harvest_versions to service_role;
