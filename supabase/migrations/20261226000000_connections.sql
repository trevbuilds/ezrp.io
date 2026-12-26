-- Live connections to the tools a team already uses (Jira first), and a record
-- of what was sent so a second send updates instead of duplicating.
-- Tokens are encrypted by the server before they get here. Nobody but the
-- server (service role) can read either table.
-- Re-runnable: a second apply must be a no-op.

create table if not exists public.connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  provider text not null,
  site_id text not null,
  site_name text not null default '',
  site_url text not null default '',
  account_label text,
  scopes text not null default '',
  -- One sign-in can cover several sites, which then share one refresh token.
  -- Rows with the same grant_id are always given new tokens together.
  grant_id uuid not null,
  access_token text,
  refresh_token text,
  expires_at timestamptz,
  -- Set when the provider refused the refresh token: the person must connect again.
  needs_reconnect_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Disconnecting is soft: this is set and both tokens are blanked.
  revoked_at timestamptz
);

create unique index if not exists connections_live_site_idx
  on public.connections (user_id, provider, site_id) where revoked_at is null;
create index if not exists connections_grant_idx on public.connections (grant_id);

create table if not exists public.connection_pushes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  connection_id uuid not null references public.connections (id) on delete cascade,
  -- Our saved project. Part of the key: two projects can both hold a task "t1".
  project_key text not null,
  -- Where it went, e.g. a Jira project key.
  target text not null,
  -- Our id for the thing sent.
  external_id text not null,
  remote_id text not null,
  remote_key text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint connection_pushes_once unique (connection_id, target, project_key, external_id)
);

create index if not exists connection_pushes_user_idx on public.connection_pushes (user_id);

alter table public.connections enable row level security;
alter table public.connection_pushes enable row level security;

revoke all on public.connections from anon, authenticated;
revoke all on public.connection_pushes from anon, authenticated;
grant all on public.connections to service_role;
grant all on public.connection_pushes to service_role;
