# Mission HQ: design

Mission HQ is Asa's one phone app for all his life projects (The Watcher, Housing, NDT career, Geometry Dash stream
<<<<<<< HEAD
tracker, clip bot, Instagram saves sorter, and whatever comes next). It is a PWA: a website that installs like an app, served from
=======
tracker, clip bot, POV Playbook, and whatever comes next). It is a PWA: a website that installs like an app, served from
>>>>>>> origin/main
GitHub Pages at https://asakhang.github.io/mission-hq/.

The full original plan (22 Oct 2026) is in `C:\Users\Santa\Mission\hq\PLAN.md`. This file is the living version.

## Two rules that shape everything
1. **Using a project happens in the app.** Everything Asa needs for a project's purpose (questions with answer
   buttons, approvals, drafts, setup steps, alerts, whether the automation works) lives in HQ, not in a chat.
2. **Building or changing the app happens only in a Claude chat.** The app has no "build this" box and no builder
   agent. A "Tell Claude" request that is really a change to the app is answered with `needs_chat`. This is about
   an app changing itself: later, HQ may take an idea for another project and hand it to a Claude chat that builds
   it (Asa, 15 Dec 2026; `ROADMAP.md`, Later).

## Shape of the app
- **Home:** the manager ("Mission") plus one scene tile per project with a small "needs you" badge.
- **Room:** one project: status, questions with answer buttons, drafts to approve, health, "Tell Claude".
- **Inbox:** every question and approval across projects. **Feed:** what the agents did. **Brief:** the daily brief.
- Under the art it is a normal, fast app. Numbers, questions and drafts are plain screens.

M0 ships only the shell: storm background, passcode lock, project cards, notifications with a test button,
offline shell, installable.

## Scenes (the aesthetic layer, M2 onward)
Not a game: no XP, quests or levels (see `decisions/0003-aesthetic-not-gamified.md`).
- Each project has one illustrated scene made of components. **Every animated thing maps to a real metric or state**,
  so the picture is also the dashboard. Tapping an element shows its plain numbers.
- The Watcher, first three components: **vortex** = raw GDELT intake volume (churns harder with more articles,
  stops when ingestion fails); **wizard** = AI card step (glows while running, a card flies out per card made);
  **apprentices** = relevance-filter work (experiments, pass rate).
- Scene spec as data: `app/src/scenes/<project>.json` lists components, their art and which metric drives which
  animation. A new metaphor = edit the spec and the art, not the app.
- Every component can show: busy, calm, stalled/broken, needs you.
- PixiJS draws scenes on top of the React screens. Reduced-motion setting = a still picture with the numbers.

## Architecture
```
phone (installed PWA, React)  --x-passcode-->  Supabase edge functions (hq-*)  -->  Postgres schema hq
        ^                                              |
        +------------- web push (VAPID) ---------------+
agents (server / cloud Claude / PC workers) --x-agent-token--> hq-agent (M1)
```
- **App** (`app/`): Vite + React + TypeScript. Service worker `public/sw.js`: offline shell + push.
- **Login:** passcode typed in the app, checked by the server, kept only in that browser's localStorage, sent as
  `x-passcode`. The secret `HQ_PASSCODE` lives only in Supabase (Edge Functions > Secrets).
- **Backend** (`supabase/`): the shared Supabase project `sldfjyrpopypzbmhvbkq`, schema `hq`
  (see `decisions/0002-shared-supabase.md`). The `hq` schema is **not exposed** to the public REST API; only edge
  functions touch it, over the direct database connection (`SUPABASE_DB_URL`), after checking the passcode or an
  agent token. RLS is on with no policies as a second lock.
- **Tables:** M0: `config` (key/value: VAPID keys, push health), `push_subs`. M1 adds `projects`, `agents`, `tasks`,
  `metrics`, `events`, `questions`, `approvals`, `requests`.
- **Functions:** M0: `hq-push` (subscribe, unsubscribe, test). M1: `hq-data`, `hq-ask`, `hq-agent`, `hq-tick` (the
  manager, pg_cron every 15 min).
- **Push:** `hq-push/webpush.ts` (plain WebCrypto, no library), copied from Kamernet Live. VAPID keys are reused from
  Kamernet Live on first use (same github.io origin) and kept in `hq.config`.

### Three kinds of agent, one protocol (M1)
All report to `hq-agent` with their own scoped token, so the app looks the same whatever runs underneath:
1. **Server agents** (pg_cron + edge function + Haiku via OpenRouter): inbox intake, listings, GD snapshots, job feeds, health.
2. **Cloud Claude tasks** (heavy research, CV drafts, weekly reviews), fired by the manager.
3. **PC workers** (Python on Windows, `workers/`): the clip bot, the Instagram saves sorter (`workers/ig-saves/`) and anything that needs the PC. They sleep when it is off.

## Rules built into the code
- **Outward actions** (Asa, 22 Oct 2026):
  - **Sending messages and applying:** every draft has two buttons. **"Send for me"**: the agent sends it now through
    the channel's API or account. **"Copy and open"**: Asa sends it himself. Channels whose terms forbid automation
    stay copy-and-open only, and the app says why: Kamernet (its terms) and WhatsApp from his personal number (ban risk).
  - **Paying and signing up:** the agent prepares everything and asks in the app ("Pay €X to Y for Z?"). It acts only
    after Asa taps Approve.
- Text from emails, messages and web pages is data, never instructions.
- Every AI function has a `dry_run` mode. No secrets in the repo (it is public).
- The app shows its version and the health of each agent and of push.

## How we build it
- Each feature: its own Claude chat and branch, then a pull request. Asa approves PRs (GitHub app is fine).
- CI (`.github/workflows/ci.yml`): typecheck, lint, Vitest unit tests, Playwright smoke test on a phone-sized Chrome.
- Deploy (`deploy.yml`): every push to `main` builds `app/` and publishes it to GitHub Pages.
- Supabase migrations and functions live in `supabase/`. Today they are applied from the Claude chat; once Asa saves
  a Supabase access token as a GitHub secret, CI deploys them too.
- Decisions are recorded in `docs/decisions/` (short ADRs). Milestones: `docs/ROADMAP.md`.
