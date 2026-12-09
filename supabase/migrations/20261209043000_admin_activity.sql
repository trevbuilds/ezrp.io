-- Admin portal: who is around, and a short log of what they did.
--
-- Last seen lives in user_presence, not on profiles. Profiles stay a display
-- name only (they must not carry permissions, and last seen is not one either).
-- A signed-in browser calls touch_presence() at most every five minutes, which
-- sets last_seen_at to the database clock, so a person cannot write their own
-- timestamp. Sign-in does the same write from the server. "Active" in the
-- portal means last_seen_at is within the last 15 minutes.
--
-- activity_events is the audit log the app did not already have: sign-ins, and
-- project or scope creates and edits. AI runs, credit grants and usage
-- requests already have their own tables; the portal reads those directly.
-- Project and scope rows are written by the browser under row level security,
-- so the log is filled by triggers. Edits are throttled to one line per
-- project or scope per 15 minutes, because autosave would otherwise write a
-- line on every keystroke.
--
-- The log is service-role only. The triggers are security definer so a normal
-- save can append a line without the browser being able to insert one itself.
-- Authenticated needs execute on those functions or PostgreSQL will refuse to
-- fire the trigger and the save will fail. A failure inside the log is caught:
-- losing a line is better than losing the person's work.
--
-- Re-runnable, like saved_projects: a second apply must be a no-op.

create table if not exists public.user_presence (
  user_id uuid primary key references auth.users (id) on delete cascade,
  last_seen_at timestamptz not null default now()
);

alter table public.user_presence enable row level security;
revoke all on public.user_presence from anon, authenticated;
grant all on public.user_presence to service_role;

create table if not exists public.activity_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (char_length(kind) between 1 and 40),
  summary text not null check (char_length(summary) between 1 and 240),
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists activity_events_created_idx
  on public.activity_events (created_at desc);
create index if not exists activity_events_user_kind_idx
  on public.activity_events (user_id, kind, created_at desc);

alter table public.activity_events enable row level security;
revoke all on public.activity_events from anon, authenticated;
grant all on public.activity_events to service_role;

create or replace function public.touch_presence()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    return;
  end if;
  insert into public.user_presence (user_id, last_seen_at)
  values (auth.uid(), now())
  on conflict (user_id) do update set last_seen_at = now();
end;
$$;

revoke all on function public.touch_presence() from public, anon;
grant execute on function public.touch_presence() to authenticated;

create or replace function public.log_saved_project_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := left(btrim(coalesce(new.name, '')), 120);
  v_summary text;
begin
  begin
    if tg_op = 'INSERT' then
      v_summary := case when v_name = '' then 'Created a project' else 'Created project ' || v_name end;
      insert into public.activity_events (user_id, kind, summary, detail)
      values (
        new.user_id,
        'project_created',
        v_summary,
        jsonb_build_object('project_id', new.id, 'name', nullif(v_name, ''))
      );
    else
      if exists (
        select 1 from public.activity_events
        where user_id = new.user_id
          and kind = 'project_updated'
          and detail->>'project_id' = new.id::text
          and created_at > now() - interval '15 minutes'
      ) then
        return new;
      end if;
      v_summary := case when v_name = '' then 'Edited a project' else 'Edited project ' || v_name end;
      insert into public.activity_events (user_id, kind, summary, detail)
      values (
        new.user_id,
        'project_updated',
        v_summary,
        jsonb_build_object('project_id', new.id, 'name', nullif(v_name, ''))
      );
    end if;
  exception
    when others then
      raise warning 'ezrp activity log (project): %', sqlerrm;
  end;
  return new;
end;
$$;

revoke all on function public.log_saved_project_activity() from public, anon;
grant execute on function public.log_saved_project_activity() to authenticated;

drop trigger if exists saved_projects_activity on public.saved_projects;
create trigger saved_projects_activity
  after insert or update on public.saved_projects
  for each row execute function public.log_saved_project_activity();

create or replace function public.log_saved_scope_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := left(btrim(coalesce(new.name, '')), 120);
  v_count integer := coalesce(cardinality(new.picks), 0);
  v_summary text;
  v_kind text;
begin
  begin
    if tg_op = 'INSERT' then
      v_kind := 'scope_created';
      v_summary := case when v_name = '' then 'Saved a scope' else 'Saved scope ' || v_name end;
    else
      if exists (
        select 1 from public.activity_events
        where user_id = new.user_id
          and kind = 'scope_updated'
          and detail->>'scope_id' = new.id::text
          and created_at > now() - interval '15 minutes'
      ) then
        return new;
      end if;
      v_kind := 'scope_updated';
      v_summary := case when v_name = '' then 'Updated a scope' else 'Updated scope ' || v_name end;
    end if;
    if v_count > 0 then
      v_summary := v_summary || ' (' || v_count || case when v_count = 1 then ' topic)' else ' topics)' end;
    end if;
    insert into public.activity_events (user_id, kind, summary, detail)
    values (
      new.user_id,
      v_kind,
      left(v_summary, 240),
      jsonb_build_object('scope_id', new.id, 'name', nullif(v_name, ''), 'topics', v_count)
    );
  exception
    when others then
      raise warning 'ezrp activity log (scope): %', sqlerrm;
  end;
  return new;
end;
$$;

revoke all on function public.log_saved_scope_activity() from public, anon;
grant execute on function public.log_saved_scope_activity() to authenticated;

drop trigger if exists saved_scopes_activity on public.saved_scopes;
create trigger saved_scopes_activity
  after insert or update on public.saved_scopes
  for each row execute function public.log_saved_scope_activity();

-- One line per project and scope that already exists, so the feed is not empty
-- on the day the table appears. Skipped when that line is already there.
insert into public.activity_events (user_id, kind, summary, detail, created_at)
select
  p.user_id,
  'project_created',
  case
    when btrim(coalesce(p.name, '')) = '' then 'Created a project'
    else 'Created project ' || left(btrim(p.name), 120)
  end,
  jsonb_build_object('project_id', p.id, 'name', nullif(left(btrim(coalesce(p.name, '')), 120), '')),
  p.created_at
from public.saved_projects p
where not exists (
  select 1 from public.activity_events e
  where e.kind = 'project_created' and e.detail->>'project_id' = p.id::text
);

insert into public.activity_events (user_id, kind, summary, detail, created_at)
select
  p.user_id,
  'project_updated',
  case
    when btrim(coalesce(p.name, '')) = '' then 'Edited a project'
    else 'Edited project ' || left(btrim(p.name), 120)
  end,
  jsonb_build_object('project_id', p.id, 'name', nullif(left(btrim(coalesce(p.name, '')), 120), '')),
  p.updated_at
from public.saved_projects p
where p.updated_at > p.created_at + interval '2 seconds'
  and not exists (
    select 1 from public.activity_events e
    where e.kind = 'project_updated' and e.detail->>'project_id' = p.id::text
  );

insert into public.activity_events (user_id, kind, summary, detail, created_at)
select
  s.user_id,
  'scope_created',
  left(
    case
      when btrim(coalesce(s.name, '')) = '' then 'Saved a scope'
      else 'Saved scope ' || left(btrim(s.name), 120)
    end
    || case
      when coalesce(cardinality(s.picks), 0) = 0 then ''
      when cardinality(s.picks) = 1 then ' (1 topic)'
      else ' (' || cardinality(s.picks) || ' topics)'
    end,
    240
  ),
  jsonb_build_object(
    'scope_id', s.id,
    'name', nullif(left(btrim(coalesce(s.name, '')), 120), ''),
    'topics', coalesce(cardinality(s.picks), 0)
  ),
  s.created_at
from public.saved_scopes s
where not exists (
  select 1 from public.activity_events e
  where e.kind = 'scope_created' and e.detail->>'scope_id' = s.id::text
);

insert into public.activity_events (user_id, kind, summary, detail, created_at)
select
  s.user_id,
  'scope_updated',
  left(
    case
      when btrim(coalesce(s.name, '')) = '' then 'Updated a scope'
      else 'Updated scope ' || left(btrim(s.name), 120)
    end
    || case
      when coalesce(cardinality(s.picks), 0) = 0 then ''
      when cardinality(s.picks) = 1 then ' (1 topic)'
      else ' (' || cardinality(s.picks) || ' topics)'
    end,
    240
  ),
  jsonb_build_object(
    'scope_id', s.id,
    'name', nullif(left(btrim(coalesce(s.name, '')), 120), ''),
    'topics', coalesce(cardinality(s.picks), 0)
  ),
  s.updated_at
from public.saved_scopes s
where s.updated_at > s.created_at + interval '2 seconds'
  and not exists (
    select 1 from public.activity_events e
    where e.kind = 'scope_updated' and e.detail->>'scope_id' = s.id::text
  );
