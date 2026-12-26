# Mission HQ roadmap

One "session" is roughly one focused Claude chat. Housing keeps priority until move-in on 31 Oct 2026, so HQ work
never risks Kamernet Live.

## Waiting on Asa
- **Two choices in [pull request 30](https://github.com/asakhang/mission-hq/pull/30)** (since 24 Dec; it was missing from this list): when Claude asks before a big build starts (B-5), and lower size limits for chats, 250K and 330K (B-6; his PC already runs with these, through its settings). It clashes with `main` and has to be brought up to date after his answer.
- **Create HQ's dev database** (decision 22 Dec): a free project named `mission-hq-dev` in Supabase's `mission-hq-dev` organization; you set its database password. The free slot came from pausing The Watcher's old database. Claude's Supabase connector only sees The Watcher's organization, so give the chat the project's URL and publishable key (not secret), or re-authorize the connector to include the new organization; it then wires it into `app/.env.local` and runs the migrations there. M1's build (not its interview) waits on this.
- Switch off connectors and plugins no chat used since 15 Dec (Lovable, Google Calendar, BigQuery, computer control, the engineering plugin, the council, finecomb and code-review-harness skills): roughly 15-20k tokens saved on every turn (estimate). Lovable and n8n are only for The Watcher.
- Switch off bots that comment on pull requests (Setup, step 6).
- The first real test of the new system is M1's first spec (decision 22 Dec, first under Next tasks), assessed from The Watcher's session (Asa's plan, 18 Dec).

## Next tasks
A task is a few lines; a big one becomes a spec that ships as several small pull requests (B-4, B-5). The rules cut to 10 (B-1 to B-10) and the build loop (22 Dec) are in `docs/how-we-build-history.md`.

- **Our own skills, starting with `root-it`** (Asa, 26 Dec; golden rule 2). Done = (1) `root-it` is a skill in `skills/`, installed on his PC, and it works on the real case below; (2) something run by the machine notices a problem that was named and not rooted, so it doesn't lean on Claude remembering; (3) a short list, from counts and not from memory, of the jobs that come back most, the skills already there that fit, and which own skills to make, without asking him (26 Dec: "just build it"); (4) those are made, in this order: `root-it`, the step in `start-task` that names fitting skills, `token-check`, `whats-running`, `lead-build`. Each is tried on a real past case with and without it, by a fresh helper, before it goes live; one that doesn't do better is not merged; one not used for 30 days is removed. A must-do gets a hook, because a skill doesn't start by itself.
  - **Hand-off (26 Dec, 09:35), from the chat that began building them.** It stopped at 65% of the 5-hour limit, because sending goes first, and at its own size limit. Nothing is usable yet.
  - **Done:** `root-it` is written, and `finish-task`, `log-decision` and golden rule 2 point to it ([draft 48](https://github.com/asakhang/mission-hq/pull/48), branch `claude/skill-root-it`); its trial with the skill is in. The check at the end of a turn is built and tested, **not switched on**: on unseen answers 2 to 3 of the 4 times it spoke were wrong ([draft 47](https://github.com/asakhang/mission-hq/pull/47)).
  - **Next, in this order, one helper at a time, stopping at 70% of the 5-hour limit:**
    1. `root-it`: trial B, the same brief without the skill (everything is in `root-it-trial/README.md` in the notes folder of side session `local_89827c4a`). Then a fresh reader who isn't told which is which scores A and B on `case1-score.md` and reviews the diff of draft 48. Better: merge, pull `~/.claude/mission-hq`, run `scripts/install-skills.mjs`, see it in a new chat's list. Not better: close it.
    2. Pull request 34, propose only: bring it up to date with `main` and keep what is still new: "Claude does the noticing", "look first at the skill, instruction or brief behind it", and in B-5 that a chat started by another ends every turn with what changed or failed and why. Drop "a root fix is its own task unless tiny": it clashes with what he said on 26 Dec. It goes in the one question at the end.
    3. The step in `start-task` that names fitting skills, out of ALL there are (Asa, 26 Dec: "im talking about ALL skills not just mine").
    4. `token-check`: room before a big job, an agent that grows too big, the cost after. Joins `get_usage`, `patrol.mjs`, the size limits, `explain-usage` and `chat-tokens.mjs` from pull request 30.
    5. `whats-running`: what really works now, on what, and what is stuck; it must catch a full lead that asks for a successor while the chat that should start it is archived. Then `lead-build`: splitting, briefs, limits, restarts, who starts the next lead.
    6. The one question at the end: pull request 34, the seven skills that review code, about fifty never used.
    7. From 2 Jan 2027: judge the end-of-turn check on new answers with its `--try`; at most 3 in 10 wrong, or close it.
  - **Surprising:** the first trial made more than was asked, worth taking over after a check (`A/change.diff` in that folder): `task-context.mjs` lists open pull requests, because 30 lay ready for a day and stood on no list; `hand-off` says what to do when the app refuses to start the next chat; nothing later is built until the round he waits for is usable. It also counted 133M tokens for the Job Search run, not 67M. The old branch `claude/root-it` is from 25 Dec and merged: leave it.
  - **Not checked:** whether `root-it` beats no skill; the end-of-turn check as a live hook; the trial's own counts.
  - **Counted (26 Dec, last 14 days, `habits.mjs` in the notes folder of side session `local_7b7f31e6`; rough, by words):** 382 messages of his: rules and how we work 21%, go on or build 19%, something went wrong 16%, look and screens 12%, tokens and limits 10%, review and test 10%, research 8%, letters 6%, explain 5%, status 5%. Skills used 111 times: 99 our own. Of about 57 others only 7 were ever used by Claude, 12 times in all.
  - **Already there:** own: `start-task`, `finish-task`, `hand-off`, `log-decision`, `grilling`. From others, to use instead of making our own: `skill-creator` (makes and tests skills), `engineering:debug` (bugs), `engineering:incident-response` (its look back after a failure is the nearest thing to `root-it`: read it first), `explain-usage`, `/code-review` and `/security-review`, `frontend-design`, `deep-research`, `consolidate-memory`, `schedule`. Seven different ones review code: pick one, and propose switching the rest off.

- **M1 HQ core: first spec (the new loop's first test).** `start-task` interviews Asa into `docs/specs/m1-hq-core.md` from the M1 row below (`hq` tables, `hq-agent` protocol, `hq-tick` manager, Inbox with answer buttons, Feed, Brief, Tell Claude routed by project), cutting it to a first spec if it is too big, and draws 3-4 looks for the Inbox screen for Asa to pick. The build needs HQ's dev database (Waiting on Asa). Done = the spec ships as small pull requests with proof and review, plus a short note here on what the loop cost and what to change in it.
  - **Hand-off (22 Dec, from the research chat).** **Done:** build loop merged (PR #26, research in `docs/research/`); The Watcher's old database paused, which freed a free Supabase slot (PR #27); this task was offered as a session card ("Mission HQ: M1 HQ core, first spec"). **Next:** (1) the interview can start now; (2) Asa creates the `mission-hq-dev` project (Waiting on Asa) before the build; (3) wire it into `app/.env.local` and run `supabase/migrations/` against it, never the shared project. **Surprising:** the Supabase connector sees only The Watcher's organization (not `mission-hq-dev`, not HQ's shared project) and has full write access to what it sees, so suggest making it read-only. `Documents\mission-hq` is an old, separate clone on a side branch with another chat's uncommitted files (`AGENTS.md`, `workers/`) that loads outdated rules: work from an up-to-date clone. The raw research notes (340 sources) are uncommitted in `Documents\mission-hq\research_notes\`. Supabase caps a login at 2 active free projects across all its organizations. **Not checked:** that `mission-hq-dev` was created (Claude filled in the form: Europe, row-level security on new tables; Asa sets the password and clicks Create).

- **Prepare pov-playbook for the B-rules.** In `pov-playbook`: change every DEV-n citation in its `CLAUDE.md`, rules and roadmap to the B-number it became (table in the history file), leave old history entries alone, decide what happens to its own skills or checks that overlap the new skills. Done = no live line cites a DEV number, its CI is green, the chat sizes and skills are mentioned only if the project needs them.
- **Prepare Job Search for the B-rules.** Same, in `Job Search`: its `CLAUDE.md`, `docs/rules/`, roadmap, `tools/affected.ts` and `tools/pr-check.ts` comments, and its skills `decide`, `done` and `next`, which overlap `log-decision`, `finish-task` and `start-task`.
- **Rebuild The Watcher with the new loop** (Asa, 22 Dec: "im gonna redo the watcher with you this time anyways. remove that for now, preserve what you can"). **How (Asa, 25 Dec: "rewrite and port"):** a rewrite that ports the working parts, starting with one real story from GDELT to a finished card; the decision and the reuse list are in `thewatcherco` (`docs/decisions/0009-rewrite-and-port.md`, `docs/notes/reuse-2026-12-25.md`). Its old database (`asakhang's Project`) is paused, not deleted: all data kept; nobody was paying (5 free accounts, no subscriptions). Its code stays in `asakhang/thewatcherco`: 12 of its 14 functions and 84 of its 96 migrations (the 12 earliest migrations are only in the database backup, downloaded 22 Dec to Asa's PC and still in Downloads; `fetch-og-image` is in the repo's git history; `delete-account` is not in the backup, only in the paused project, so it is written new; the paused project can be resumed until 26 Jan 2028). Start with `start-task` (interview, spec) in The Watcher's own folder, so its chats load its `CLAUDE.md`; its old prompts, feeds and category lists are worth carrying over from the backup. Also clear the full copies `thewatcherco-ci`, `-freespace`, `-n8n-export` and `-off-n8n1` once nothing open uses them. Replaces: "Prepare The Watcher for the B-rules".
- **Describe the app's files for the code map.** Add the one-line top comment to the app's files and a one-line description to its exported functions (18 spots show "(no description)" in `docs/CODE-MAP.md`), then run `node scripts/code-map.mjs`.
- **Code map: check which part may use which (B-8).** Not built: a CI check that fails when one part imports from a part the map says it may not. Needs Asa's yes first; the written part of the map has to say who may use whom in a form the script can read.
- **Notes-only pull requests and `ship.mjs`.** CI skips notes-only changes (B-9), so GitHub reports no checks and `scripts/ship.mjs` stops without merging (as asked). Needs Asa's decision: merge those by hand, or add an explicit flag that merges a notes-only pull request without checks. Done = the decision logged and the skill says what to do.
- **Keep the Job Search finish line going** (Asa, 25 Dec: "it better not stop running until all rounds are done"). One lead chat per round builds the rest of Job Search; its run file, `docs/specs/finish-line.md` in `job-search`, says where it is. Done = every round merged or truly blocked, and Asa has his steps and the page that shows how each agent was used.
  - **Hand-off (25 Dec, 20:40), from the chat that started the leads ("Finish line relay").** It hit the hard limit: rules, planning, the start of the run and the patrol were too much for one chat.
  - **Done:** lead 1 (`local_a61f98ca`) handed over; lead 2 (`local_8ae2b464`, round 1, sending) runs and has merged the sender (job-search pull request 113). `scripts/patrol.mjs` and the scheduled task `job-search-patrol` (every two hours) look for loops and waste. Lead 1's last two helpers (Gmail, forms 1) finish under lead 1, which tells lead 2.
  - **Next:** (1) when lead 2 reports that round 1 is **merged** or that its chat is full, start lead 3 (round 2, forms) in the Job Search folder, own worktree, with the run file as its brief and Asa's words from its first lines; then rounds 3 to 5 the same way. A lead that only waits for helpers is not finished. (2) Send Asa his steps for the first emails (app password, test email, switch) as soon as the box is merged. (3) After the last round: the page from the agents log.
  - **Surprising:** a lead can't start the next one, because the app wants Asa's own words in that chat, so the chat that holds them does it. A lead is not woken by another lead's helpers. The PC had 0.9 GB free: two builders are the most. A lead that reads code itself fills up within an hour.
  - **Not checked:** whether the patrol moves to a newer lead by itself; whether lead 2 is woken by lead 1's message.
  - **Split from here:** the mapping discussion (under Asked for) is a chat of its own, with about ten logged misses in hand.

## Asked for, not usable yet
One line per thing Asa asked for, with the day he asked; it leaves when he can use it (B-4).
- 2026-10-22: HQ installed on the phone with a test push. State: built, waiting for Asa's steps in the M0 checklist (the day is when it was built).
- 2026-12-01: Instagram saves sorted into collections. State: half done, see the side project below.
- 2026-12-22: HQ core (Inbox, Feed, Brief, Tell Claude). State: not started; its build waits for the dev database (Waiting on Asa).
- 2026-12-22: The Watcher rebuilt with the new loop. State: decided how (rewrite and port, 25 Dec); the interview for its first slice is next.
- 2026-12-25: Notes with a countdown: a note that is only true for a while ("the free minutes are used up") says when to look again, and something speaks up on that day [Asa: "notes with a countdown should be treated as such. new discussion topic for the future"]. State: to discuss first. Claude's start: a `check again: 2027-01-01` mark on the line, and a small script at the start of a chat that lists the ones past their date. First cases: B-9's "while the free ones are used up" and the switched-off triggers in `thewatcherco`'s `ci.yml`.
- 2026-12-25: The big board notices a big change and starts a discussion about it [Asa: "the future mega board should have a system that notices big changes and starts a discussion. is that too much?"]. State: to discuss first. Claude's start: no bot that judges, but a short fixed list of what counts as big (a rewrite, a decision record replaced, hard to undo, costs money, touches more than one project), checked at the moment a decision is logged. Belongs with the board in `job-search` (pull requests 114 and 115, `docs/specs/stop-reasons.md`).
- 2026-12-25: Plans every chat can see [Asa: "why do plans only seem to exist in chats. have we not set up a central decision files or board or whatever"]. State: half done. The files exist, but on 25 Dec 14 open pull requests in four projects held notes, rules or plans that `main`, and so every other chat, could not see, the board itself among them. Cause: B-3 lets a decision travel with the build, so it waits as long as the build does. Waits for Asa's yes on changing that.

## Milestones
| Milestone | What you get | Sessions | State |
|---|---|---|---|
| **M0 Foundations** | Repo, docs, CI (typecheck, lint, Vitest, Playwright smoke), PWA shell with manifest, icons, passcode lock, offline shell, push test button, on GitHub Pages and installed on the phone | 1–2 | built 22 Oct 2026; waiting for Asa's 3 steps |
| **M1 HQ core** | `hq` tables, agent protocol (`hq-agent`), manager tick (`hq-tick`, every 15 min), Inbox with answer buttons, Feed, Brief, Tell Claude routed by project. Housing shown read-only | 2–3 | next |
| **M2 Scenes** | Scene engine (PixiJS + scene spec), first scene: The Watcher's vortex / wizard / apprentices bound to real pipeline numbers | 2–3 | |
| **M3 NDT room** | The existing Job Search project (`asakhang/job-search`) becomes HQ's job room; until then it keeps its own repo and chats (Asa, 22 Dec 2026). Job agent, application pipeline, Gmail replies, cover-letter drafts as approvals | 2 | |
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
- 2026-12-26: Skills of our own that keep improving, starting with one for "root it", and Claude saying which skills fit a job. State: nothing usable yet; `root-it` is written and half tested, the check at the end of a turn is built but off (first under Next tasks).
- 2026-12-25: Finding context the way a slime mould finds food [Asa: "the idea we want for our context retrieval system one day is that it acts like that one fungi thats super finder that railways in japan used to find the optimal paths ... we should explore other forms of data storage and connectiosn, include the craziest 500 years in the future discoveries that could happen, just so we can get the full scale of whats theoretically possible"]. State: to explore first, after the first Job Search emails have gone out; nothing built. **The idea:** links between pieces of information that get stronger when an agent used them to finish a task and fade when nobody does (*Physarum*, the Tokyo rail experiment, 2010). **Explore, in three layers:** what works now (search by words, by meaning, graphs of links), what labs are trying, and what physics allows at all, each marked proven, early or guess. **Claude's start:** measure before building: note for each task which files an agent opened, which it really used and how many steps it took to find them; then see whether learned links beat plain search and the code map. Watch out: old habits hide new files, so some searching must stay random. **To discuss with him first (his word, 25 Dec, evening: mapping "is not going to always be add a new line or rephrase. sometimes its structural and foundational. gotta approach from different angles based on the problem"):** (1) which kind of miss needs which fix: a missing line, a wrong name, a wrong place, or a map with the wrong structure; the Job Search build run logs its misses, so there are real cases; (2) search by meaning (RAG), knowledge graphs, both together, and what quantum search could really add; (3) how old paths don't hide new information: links fade with time, new items get a head start, a small share of searches goes off the known path, a link is judged by whether the task succeeded and not by how often it was used, and a change in a file weakens the links to it.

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
