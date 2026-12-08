-- Generation allowance and credits (paywall-ready, not enforced yet).
create table if not exists public.usage_daily (
  subject text not null,
  day date not null default ((now() at time zone 'utc')::date),
  used integer not null default 0 check (used >= 0),
  primary key (subject, day)
);
create table if not exists public.credit_balances (
  user_id uuid primary key references auth.users (id) on delete cascade,
  balance integer not null default 0,
  plan text not null default 'free',
  updated_at timestamptz not null default now()
);
create table if not exists public.credit_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null,
  cost integer not null,
  charged integer not null,
  balance_after integer,
  created_at timestamptz not null default now()
);
create index if not exists credit_ledger_user_created_idx on public.credit_ledger (user_id, created_at desc);

alter table public.usage_daily enable row level security;
alter table public.credit_balances enable row level security;
alter table public.credit_ledger enable row level security;

revoke all on public.usage_daily from anon, authenticated;
revoke all on public.credit_balances from anon, authenticated;
revoke all on public.credit_ledger from anon, authenticated;
grant select on public.credit_balances to authenticated;
grant select on public.credit_ledger to authenticated;
grant all on public.usage_daily, public.credit_balances, public.credit_ledger to service_role;

drop policy if exists "Users read their own balance" on public.credit_balances;
create policy "Users read their own balance" on public.credit_balances
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users read their own ledger" on public.credit_ledger;
create policy "Users read their own ledger" on public.credit_ledger
  for select to authenticated using ((select auth.uid()) = user_id);

create or replace function public.spend_generation(
  p_subject text,
  p_user uuid,
  p_cost integer,
  p_kind text,
  p_daily_limit integer,
  p_enforce_balance boolean
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_day date := (now() at time zone 'utc')::date;
  v_used integer;
  v_balance integer;
  v_charged integer := 0;
begin
  insert into public.usage_daily (subject, day, used) values (p_subject, v_day, 0)
    on conflict (subject, day) do nothing;
  select used into v_used from public.usage_daily
    where subject = p_subject and day = v_day for update;
  if v_used + p_cost > p_daily_limit then
    return jsonb_build_object('ok', false, 'reason', 'daily_limit', 'used', v_used, 'limit', p_daily_limit);
  end if;

  if p_user is not null then
    insert into public.credit_balances (user_id) values (p_user) on conflict (user_id) do nothing;
    select balance into v_balance from public.credit_balances where user_id = p_user for update;
    if p_enforce_balance then
      if v_balance < p_cost then
        return jsonb_build_object('ok', false, 'reason', 'no_credits', 'balance', v_balance);
      end if;
      v_charged := p_cost;
      update public.credit_balances set balance = balance - p_cost, updated_at = now()
        where user_id = p_user returning balance into v_balance;
    end if;
    insert into public.credit_ledger (user_id, kind, cost, charged, balance_after)
      values (p_user, p_kind, p_cost, v_charged, v_balance);
  end if;

  update public.usage_daily set used = used + p_cost where subject = p_subject and day = v_day;
  return jsonb_build_object('ok', true, 'used', v_used + p_cost, 'limit', p_daily_limit, 'balance', v_balance);
end;
$$;

revoke all on function public.spend_generation(text, uuid, integer, text, integer, boolean) from public, anon, authenticated;
grant execute on function public.spend_generation(text, uuid, integer, text, integer, boolean) to service_role;
