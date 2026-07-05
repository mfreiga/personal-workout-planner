-- Comeback Plan: training log table
-- Run this once in Supabase: SQL Editor → New query → paste → Run

create table if not exists workouts (
  id uuid primary key default gen_random_uuid(),
  logged_at timestamptz not null default now(),
  phase text not null,
  day_key text not null,
  day_name text not null,
  exercises jsonb default '[]'
);

alter table workouts enable row level security;

-- Single-user personal app: the public anon key gets full access.
-- (Anyone who finds the site URL could technically write rows; acceptable
-- for a private personal tracker with no sensitive data.)
create policy "anon full access" on workouts
  for all to anon using (true) with check (true);
