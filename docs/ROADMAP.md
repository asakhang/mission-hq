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
- **Mission HQ knows every project, POV Playbook included** (Asa, 15 Dec 2026: "eventually I do want Mission HQ to
  ... encompass everything. So if I talk to Mission HQ about any one of my projects, it would know what it's talking
  about and then go from there. And then it'll just work in the POV playbook thing, but under Mission HQ ... one day I
  can be like, how much money did everything make today? ... the idea is that it has access to all of those.").
  Far future. Needs: a list of projects in HQ (folder, repo, where its rules and roadmap are, where its money is read
  from); a chat started in Mission HQ that opens build chats in each project's own folder, so that project's rules
  apply; each project reporting its earnings to HQ. **The app may start work on other projects** (Asa, 15 Dec 2026,
  on the rule "the app never gets a builder agent": "I think that means like POV playbook doesn't, the app doesn't
  build itself ... But not the Mission HQ app. Because in the future, I do want to be able to just open Mission HQ and
  be like, hey, I have an idea for this project ... and then just work from there. And maybe it would be tied to
  Claude, the Claude chats to actually develop things."). So the rule is about an app changing itself; HQ may one day
  take an idea for a project and hand it to a Claude chat that builds it. Replaces: Claude's reading of the same day
  that the app never starts development work at all.
- Supabase access token as a GitHub secret, so CI deploys migrations and functions after merge.
- GitHub Issues + a Project board with one milestone per phase.
