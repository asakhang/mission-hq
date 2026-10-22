# Mission HQ

Asa's one phone app for all his life projects. A PWA (installs from Chrome) on GitHub Pages, with a Supabase backend.

**App:** https://asakhang.github.io/mission-hq/

## What's here
| Folder | What |
|---|---|
| `app/` | The app: Vite + React + TypeScript. `public/sw.js` = offline shell + push. |
| `supabase/` | Database migrations (schema `hq`) and edge functions (`hq-*`) in the shared project `sldfjyrpopypzbmhvbkq`. |
| `docs/` | `DESIGN.md` (how it works), `ROADMAP.md` (M0–M7), `decisions/` (why). |
| `.github/workflows/` | `ci.yml` (typecheck, lint, unit tests, Playwright smoke) and `deploy.yml` (Pages). |

## First-time setup (Asa)
1. Supabase dashboard → Edge Functions → Secrets → add `HQ_PASSCODE` with a passcode you choose.
2. Open the app link in Chrome on your Android phone → ⋮ menu → **Install app**.
3. Open HQ, type the passcode, press **Send test push**, allow notifications. A test notification arrives.

## Developing
Development happens only in a Claude chat (see `CLAUDE.md`). Locally:
```bash
cd app
npm install
npm run dev        # http://localhost:5173/mission-hq/
npm run typecheck && npm run lint && npm test
npx playwright install chromium && npm run e2e
```
Edge function deploy: `supabase functions deploy hq-push --project-ref sldfjyrpopypzbmhvbkq`
(or through the Supabase connector in a Claude chat).
