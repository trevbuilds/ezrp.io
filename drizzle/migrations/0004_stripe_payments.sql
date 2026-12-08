-- Credit packs bought through Stripe Checkout. One row per paid session, so a
-- webhook delivered twice can't add credits twice.
-- Re-runnable: applied directly first, so a second run must be a no-op.
create table if not exists public.stripe_payments (
  session_id text primary key,
  user_id uuid not null,
  pack text not null,
  credits integer not null check (credits > 0),
  amount integer not null,
  currency text not null,
  created_at timestamptz not null default now()
);
create index if not exists stripe_payments_user_idx on public.stripe_payments (user_id, created_at desc);
alter table public.stripe_payments enable row level security;
revoke all on public.stripe_payments from anon, authenticated;
grant all on public.stripe_payments to service_role;
