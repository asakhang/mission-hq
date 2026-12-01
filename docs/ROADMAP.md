# Mission HQ roadmap

One "session" is roughly one focused Claude chat. Housing keeps priority until move-in on 31 Oct 2026, so HQ work
never risks Kamernet Live.

| Milestone | What you get | Sessions | State |
|---|---|---|---|
| **M0 Foundations** | Repo, docs, CI (typecheck, lint, Vitest, Playwright smoke), PWA shell with manifest, icons, passcode lock, offline shell, push test button, on GitHub Pages and installed on the phone | 1–2 | built 22 Oct 2026; waiting for Asa's 3 steps |
| **M1 HQ core** | `hq` tables, agent protocol (`hq-agent`), manager tick (`hq-tick`, every 15 min), Inbox with answer buttons, Feed, Brief, Tell Claude routed by project. Housing shown read-only | 2–3 | next |
| **M2 Scenes** | Scene engine (PixiJS + scene spec), first scene: The Watcher's vortex / wizard / apprentices bound to real pipeline numbers | 2–3 | |
| **M3 NDT room** | Job agent, application pipeline, Gmail replies, cover-letter drafts as approvals | 2 | |
| **M4 GD stream tracker** | Prototype on a recorded stream (reads % / deaths / pauses), then live on 1 streamer with push alerts, then several | 3–4 | |
| **M5 Watcher room** | Founder KPIs, read-only | 1 | |
| **M6 Clip bot v1** | PC worker on a current PC game, review queue, YouTube upload on tap | 3 | |
| **M7 Wrap-up** | Housing folded in or archived after move-in; PC scheduled tasks moved to the cloud; clip bot v2 for GTA 6 | 2+ | |

## M0 checklist
- [x] Public repo `asakhang/mission-hq`, Pages deployed by GitHub Actions
- [x] App shell: manifest, icons, dark-purple storm look, passcode lock, offline shell, service worker push
- [x] Schema `hq` with `config` and `push_subs`; edge function `hq-push` (subscribe, unsubscribe, test)
- [x] Docs: DESIGN, ROADMAP, decisions 0001–0003, README, CLAUDE.md
- [x] CI green: typecheck, lint, Vitest, Playwright smoke
- [ ] Asa: set `HQ_PASSCODE` in Supabase (Edge Functions > Secrets)
- [ ] Asa: open the app in Chrome on Android, "Install app"
- [ ] Asa: turn on notifications, press "Send test push", it arrives and opens the app
- [ ] Lighthouse confirms installable

## Side project: Instagram saves sorter (`workers/ig-saves/`)
Started 1 Dec 2026. Sorts Asa's 3,500 saved posts into Finance / Productivity / Memes / Anime / Sports / Other / Review collections.
Keyword rules first, then Asa's account labels, then Haiku only for what's left. Asa approves before anything is
filed. Data stays on the PC.
- [x] Collect saves from Instagram (read only)
- [x] Keyword rules + `sort.py`
- [x] Account labels (54 repeat accounts), same-account copying, unfiled rule
- [x] Haiku pass on unclear posts (131)
- [ ] Asa checks the 91 Finance + Productivity posts
- [ ] File posts into collections in slow batches (after Asa approves)
- [ ] Vet a money-tips account's methods (separate worker: `workers/method-check/`)
- [ ] HQ room once M1 exists: Review pile as answer buttons

## Later, not yet scheduled
- Supabase access token as a GitHub secret, so CI deploys migrations and functions after merge.
- GitHub Issues + a Project board with one milestone per phase.
