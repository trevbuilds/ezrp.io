-- Token and model metadata for Claude spend rows (subject "$:…").
-- Admin recalculates USD from tokens × configured rates when meta is present;
-- older rows keep the milli-dollar cost only.
alter table public.usage_events
  add column if not exists meta jsonb;
