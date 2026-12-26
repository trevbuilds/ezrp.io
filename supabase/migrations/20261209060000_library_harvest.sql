-- Library web harvest: seed list, page cache, and admin review staging.
-- Ops/admin only (service role). Never auto-fills guides.ts or null wiki defs.
-- Re-runnable: a second apply must be a no-op.

create table if not exists public.library_harvest_seeds (
  id uuid primary key default gen_random_uuid(),
  pack text not null check (pack in ('finance', 'hcm', 'ppm')),
  kind text not null check (kind in ('url', 'query')),
  value text not null check (char_length(btrim(value)) between 3 and 2000),
  label text not null check (char_length(btrim(label)) between 1 and 200),
  facet text check (facet is null or facet in ('au', 'global')),
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  constraint library_harvest_seeds_value_unique unique (pack, kind, value)
);

create index if not exists library_harvest_seeds_pack_idx
  on public.library_harvest_seeds (pack, enabled);

create table if not exists public.library_harvest_pages (
  id uuid primary key default gen_random_uuid(),
  url text not null,
  url_hash text not null,
  title text not null default '',
  raw_text text not null default '',
  content_hash text not null default '',
  status text not null check (status in ('ok', 'paywall', 'error', 'skipped')),
  http_status integer,
  error text,
  fetched_at timestamptz not null default now(),
  constraint library_harvest_pages_url_hash_unique unique (url_hash)
);

create index if not exists library_harvest_pages_fetched_idx
  on public.library_harvest_pages (fetched_at desc);

create table if not exists public.library_harvest_items (
  id uuid primary key default gen_random_uuid(),
  pack text not null check (pack in ('finance', 'hcm', 'ppm')),
  seed_id uuid references public.library_harvest_seeds (id) on delete set null,
  page_id uuid not null references public.library_harvest_pages (id) on delete cascade,
  proposed_slug text,
  proposed_topic text not null default '',
  proposed_intro text not null default '',
  proposed_body text not null default '',
  citation_url text not null,
  citation_title text not null default '',
  source text not null default 'web' check (source = 'web'),
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'rejected')),
  reject_reason text,
  wiki_def_null boolean not null default false,
  classifier_note text not null default '',
  model_passes integer not null default 0 check (model_passes between 0 and 1),
  classified_at timestamptz,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint library_harvest_items_page_unique unique (page_id)
);

create index if not exists library_harvest_items_status_idx
  on public.library_harvest_items (status, updated_at desc);

create index if not exists library_harvest_items_pack_idx
  on public.library_harvest_items (pack, status);

alter table public.library_harvest_seeds enable row level security;
alter table public.library_harvest_pages enable row level security;
alter table public.library_harvest_items enable row level security;

revoke all on public.library_harvest_seeds from anon, authenticated;
revoke all on public.library_harvest_pages from anon, authenticated;
revoke all on public.library_harvest_items from anon, authenticated;
grant all on public.library_harvest_seeds to service_role;
grant all on public.library_harvest_pages to service_role;
grant all on public.library_harvest_items to service_role;

create or replace function public.library_harvest_items_touch()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.library_harvest_items_touch() from public, anon, authenticated;

drop trigger if exists library_harvest_items_touch on public.library_harvest_items;
create trigger library_harvest_items_touch
  before update on public.library_harvest_items
  for each row execute function public.library_harvest_items_touch();
