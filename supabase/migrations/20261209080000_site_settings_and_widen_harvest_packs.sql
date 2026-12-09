-- Mirror of drizzle/migrations/0007_site_settings_and_widen_harvest_packs.sql
-- Applied on Lovable Cloud 2026-12-09.

create table if not exists public.site_settings (
  key text primary key check (char_length(btrim(key)) between 1 and 64),
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
revoke all on public.site_settings from anon, authenticated;
grant all on public.site_settings to service_role;
alter table public.site_settings enable row level security;

alter table public.library_harvest_seeds drop constraint if exists library_harvest_seeds_pack_check;
alter table public.library_harvest_seeds add constraint library_harvest_seeds_pack_check check (pack in ('finance','hcm','ppm','customer','operations','assets','data','delivery','other'));
alter table public.library_harvest_items drop constraint if exists library_harvest_items_pack_check;
alter table public.library_harvest_items add constraint library_harvest_items_pack_check check (pack in ('finance','hcm','ppm','customer','operations','assets','data','delivery','other'));
