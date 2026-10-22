-- Mission HQ, M0: its own schema "hq" inside the shared Supabase project (see docs/decisions/0002-shared-supabase.md).
-- The schema is NOT exposed to the public API: only edge functions (hq-*) read and write it, over a direct
-- database connection, after checking the HQ passcode. anon/authenticated get no access at all.
create schema if not exists hq;
revoke all on schema hq from public, anon, authenticated;

-- small key/value settings: VAPID keys for web push, health stamps (last_push, push_error), later more
create table if not exists hq.config (
  key        text primary key,
  value      text not null,
  updated_at timestamptz not null default now()
);

-- one row per phone/browser that turned on notifications in the app
create table if not exists hq.push_subs (
  endpoint   text primary key check (endpoint like 'https://%'),
  p256dh     text not null,
  auth       text not null,
  label      text,
  created_at timestamptz not null default now(),
  last_ok_at timestamptz
);

-- belt and braces: RLS on with no policies, so even if the schema is ever exposed nothing is readable
alter table hq.config enable row level security;
alter table hq.push_subs enable row level security;
revoke all on all tables in schema hq from public, anon, authenticated;
alter default privileges in schema hq revoke all on tables from public, anon, authenticated;
