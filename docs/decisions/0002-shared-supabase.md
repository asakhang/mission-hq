# 0002: Share the existing Supabase project, in its own schema `hq`

- Status: accepted
- Date: 22 Oct 2026

## Context
HQ needs a database, scheduled jobs (pg_cron) and server functions. The Supabase free plan allows only 2 active
projects. One is The Watcher (a product with users, kept separate). The other, `sldfjyrpopypzbmhvbkq` ("kamernet"),
runs Kamernet Live and stays active thanks to its cron jobs.

## Decision
HQ lives in the existing project `sldfjyrpopypzbmhvbkq`, in a new schema `hq`. Its edge functions are all named
`hq-*`. Kamernet's tables and functions are not touched.

The `hq` schema is not exposed through Supabase's public REST API. HQ's edge functions read and write it over the
direct database connection (`SUPABASE_DB_URL`) after checking the HQ passcode (or, from M1, an agent token).
RLS is on with no policies, and anon/authenticated have no grants, as a second lock.

## Options considered
- **New Supabase project:** cleanest separation, but the free plan has no third active slot, and Pro costs $25/month.
- **Shared project, `public` schema with `hq_` prefixes:** simplest, but mixes with Kamernet's tables and is exposed
  to the REST API by default.
- **Shared project, own schema (chosen):** €0, clear boundary, nothing public.

## Consequences
- Cost €0. Upgrade to Pro only if limits bite (database size, function calls, egress).
- Own passcode (`HQ_PASSCODE`) separate from Kamernet's `ADMIN_PASSCODE`.
- Kamernet's cron jobs keep the project awake, which also keeps HQ awake.
- When Housing is done (after 31 Oct), Kamernet's tables can be archived without affecting `hq`.
