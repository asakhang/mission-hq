# Mission HQ roadmap

One "session" is roughly one focused Claude chat. Housing keeps priority until move-in on 31 Oct 2026, so HQ work
never risks Kamernet Live.

## Rules and token use: hand-over (17 Dec, evening)
From the planning chat that reviewed token use and how well 41 chats since 15 Dec kept the DEV rules.
The next planning chat starts only when Asa says so: he has more questions for the old one first.

**Waiting on Asa**
- When Asa and a chat are going back and forth on an issue, the chat's history is needed. The side chat suggested: stay while discussing; once settled, log the decision and hand over. Not decided.

- DEV-28 patch, Claude's pick yes: any job likely to cost over 1M tokens states the cost and model first and waits for Asa's yes. (The old planning chat started four Opus review helpers, about 8M tokens, without saying so; Asa stopped them: "wtf stop".)
- The full-text review of the 41 chats: run later on Sonnet with two helpers (about 3M tokens), or drop it? Stopped before any findings.
- Go for the DEV-14 helpers and build generations build chat (below)?
- Connectors and plugins no chat used since 15 Dec (Lovable, Google Calendar, BigQuery, computer control, the engineering plugin, the council, finecomb and code-review-harness skills): Asa switches them off in Settings, roughly 15-20k tokens saved on every turn (estimate). Lovable and n8n are only for The Watcher.

**Promised, not built**
- DEV-13 build generations (Asa, 17 Dec): a build chat that grows large pushes, writes a note and hands over to a fresh build chat, even in the middle of one long job. Needs a reminder that fires during a long turn, not only when a message arrives (the POV library build chat ran 5 hours to 632k).
- DEV-14 helpers and build generations, one Sonnet build chat: (1) build chats send heavy reading (website research, many files, long test or log output, big docs) to a subagent with a short brief; (2) briefs name those helper jobs up front; (3) a reminder that fires during a long build turn and hands over to a fresh build chat when that is cheaper (about 90k fresh); (4) try it on one real build, then switch it on. Waits for Asa's go.

**Done today:** DEV-18 (one size for functions; all sizes only when the look changes, POV's rules too), DEV-19 (every chat waits with a background watch, no sleep loops), Mission HQ: Claude merges (#11, pov-playbook#167). DEV-29 and the outline in the roadmap (#12). The size comparison in the reminder and DEV-13 handing over on it (#13, the side chat merges it when green).

**What the review found** (numbers from the chat logs):
- 48 hours to 17 Dec: about 407M tokens re-read, 1.7M written; weekly limit at 76%.
- In the 9 biggest chats, 56% of tokens (196M of 352M) came after the point where they should have ended. Worst: POV library step 2 build 95%, Job Search stage 3 build 90%, Mission HQ planning 79%, Job Search planning 1 63%.
- Followed well: Opus plans and Sonnet builds; planning chats changed no code; Asa typed only in planning chats; build chats end with a Brief check.
- Not followed: hand-overs late; stages too big (one brief = 5 pull requests or 5 hours); planning chats took on new big things and personal admin (Temper, VAT); build chats researched websites themselves (DEV-14); tests re-run dozens of times.
- Every chat starts at about 85k tokens from connectors and tools before anything is said.

**Quick fixes**
- The Watcher's build chats were started from the Mission HQ folder, in extra full copies (`thewatcherco-ci`, `-freespace`, `-n8n-export`, `-off-n8n1`), so they never loaded The Watcher's own `CLAUDE.md`. Start them in The Watcher's folder, in worktrees, and clear the copies once nothing open uses them.
- This roadmap has no Waiting on Asa or Promised, not built lists at the top (DEV-6).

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
