-- "Request more usage": people ask, the owner approves a credit grant.
-- Re-runnable: applied directly first, so a second run must be a no-op.
create table if not exists public.usage_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  email text,
  reason text not null check (char_length(reason) between 3 and 1000),
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  credits integer check (credits is null or credits between 1 and 1000),
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create index if not exists usage_requests_status_idx on public.usage_requests (status, created_at desc);
create index if not exists usage_requests_user_idx on public.usage_requests (user_id, created_at desc);
alter table public.usage_requests enable row level security;
revoke all on public.usage_requests from anon, authenticated;
grant all on public.usage_requests to service_role;

-- Spend granted credits once the weekly free allowance is used up.
create or replace function public.use_bonus_credits(p_user uuid, p_cost integer, p_kind text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_balance integer;
begin
  update public.credit_balances
     set balance = balance - p_cost, updated_at = now()
   where user_id = p_user and balance >= p_cost
  returning balance into v_balance;
  if v_balance is null then
    return -1;
  end if;
  insert into public.credit_ledger (user_id, kind, cost, charged, balance_after)
  values (p_user, p_kind, p_cost, p_cost, v_balance);
  return v_balance;
end;
$$;
revoke all on function public.use_bonus_credits(uuid, integer, text) from public, anon, authenticated;
grant execute on function public.use_bonus_credits(uuid, integer, text) to service_role;

-- Add granted credits to an account.
create or replace function public.grant_credits(p_user uuid, p_credits integer)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_balance integer;
begin
  insert into public.credit_balances (user_id) values (p_user) on conflict (user_id) do nothing;
  update public.credit_balances
     set balance = balance + p_credits, updated_at = now()
   where user_id = p_user
  returning balance into v_balance;
  insert into public.credit_ledger (user_id, kind, cost, charged, balance_after)
  values (p_user, 'grant', 0, -p_credits, v_balance);
  return v_balance;
end;
$$;
revoke all on function public.grant_credits(uuid, integer) from public, anon, authenticated;
grant execute on function public.grant_credits(uuid, integer) to service_role;
