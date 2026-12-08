-- Rolling allowance: a 7-day window and an hourly burst cap, per visitor or account.
-- Re-runnable: applied directly first, so a second run must be a no-op.
create table if not exists public.usage_events (
  id bigint generated always as identity primary key,
  subject text not null,
  kind text not null,
  cost integer not null check (cost >= 0),
  at timestamptz not null default now()
);
create index if not exists usage_events_subject_at_idx on public.usage_events (subject, at desc);
alter table public.usage_events enable row level security;
revoke all on public.usage_events from anon, authenticated;
grant all on public.usage_events to service_role;

create or replace function public.spend_generation_v2(
  p_subject text,
  p_user uuid,
  p_cost integer,
  p_kind text,
  p_week_limit integer,
  p_hour_limit integer,
  p_kind_week_limit integer,
  p_paid_hour_limit integer,
  p_enforce_balance boolean
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan text := 'free';
  v_balance integer;
  v_charged integer := 0;
  v_week integer;
  v_hour integer;
  v_kind integer;
  v_resets timestamptz;
begin
  -- One spender at a time per subject, so parallel calls can't overshoot.
  perform pg_advisory_xact_lock(hashtext(p_subject));

  if p_user is not null then
    insert into public.credit_balances (user_id) values (p_user) on conflict (user_id) do nothing;
    select plan, balance into v_plan, v_balance from public.credit_balances where user_id = p_user for update;
  end if;

  if v_plan = 'free' then
    if p_kind_week_limit is not null then
      select count(*) into v_kind from public.usage_events
        where subject = p_subject and kind = p_kind and at > now() - interval '7 days';
      if v_kind >= p_kind_week_limit then
        select min(at) + interval '7 days' into v_resets from public.usage_events
          where subject = p_subject and kind = p_kind and at > now() - interval '7 days';
        return jsonb_build_object('ok', false, 'reason', 'kind_limit', 'resets_at', v_resets);
      end if;
    end if;
    select coalesce(sum(cost), 0) into v_week from public.usage_events
      where subject = p_subject and at > now() - interval '7 days';
    if v_week + p_cost > p_week_limit then
      select min(at) + interval '7 days' into v_resets from public.usage_events
        where subject = p_subject and at > now() - interval '7 days';
      return jsonb_build_object('ok', false, 'reason', 'week_limit', 'resets_at', v_resets);
    end if;
  end if;

  -- Burst cap, after the weekly ones so running out of the week says so.
  select coalesce(sum(cost), 0) into v_hour from public.usage_events
    where subject = p_subject and at > now() - interval '1 hour';
  if v_hour + p_cost > (case when v_plan = 'free' then p_hour_limit else p_paid_hour_limit end) then
    select min(at) + interval '1 hour' into v_resets from public.usage_events
      where subject = p_subject and at > now() - interval '1 hour';
    return jsonb_build_object('ok', false, 'reason', 'hour_limit', 'resets_at', v_resets);
  end if;

  -- Paid plans draw down their balance, once the paywall is switched on.
  if v_plan <> 'free' and p_enforce_balance then
    if v_balance < p_cost then
      return jsonb_build_object('ok', false, 'reason', 'no_credits');
    end if;
    v_charged := p_cost;
    update public.credit_balances set balance = balance - p_cost, updated_at = now()
      where user_id = p_user returning balance into v_balance;
  end if;

  if p_user is not null then
    insert into public.credit_ledger (user_id, kind, cost, charged, balance_after)
      values (p_user, p_kind, p_cost, v_charged, v_balance);
  end if;
  insert into public.usage_events (subject, kind, cost) values (p_subject, p_kind, p_cost);
  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.spend_generation_v2(text, uuid, integer, text, integer, integer, integer, integer, boolean) from public, anon, authenticated;
grant execute on function public.spend_generation_v2(text, uuid, integer, text, integer, integer, integer, integer, boolean) to service_role;
