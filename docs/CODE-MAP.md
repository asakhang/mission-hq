# Mission HQ: code map

Written part (by hand): what each top-level folder owns, who may use it, where new things go. Generated part (by script, from each file's top comment and each exported function's comment): what exists where. Rebuild it with `node scripts/code-map.mjs`; CI runs `node scripts/code-map.mjs --check` and fails on a stale map or a folder missing here (B-8).

## Written part

- `app/`: the phone app (PWA, React + Vite). Talks to the backend only through `app/src/api.ts`. New screens go in `app/src/`, one file per screen; the rooms list is `app/src/projects.ts`.
- `supabase/`: the backend in the shared Supabase project: schema `hq` migrations and edge functions named `hq-*`. May not touch Kamernet Live. The app calls it; it never calls the app. New function: `supabase/functions/hq-<name>/`; new table: a migration in `supabase/migrations/`.
- `workers/`: jobs that run on Asa's PC (one folder each), outside the app and the backend. A worker may talk to the backend; nothing imports from a worker.
- `hooks/`: Claude Code hooks, run by the machine on every computer from the `~/.claude/mission-hq` clone. Own tests next to each hook.
- `scripts/`: small command-line tools for any project, run from the `~/.claude/mission-hq` clone with the project root as the working folder: the code map builder, and the build-chat tools `task-context` (load the task), `finish` (checks at the end) and `ship` (pull request and merge); `patrol` looks at a long build run's logs for loops and waste; `cli.mjs` holds what they share. No dependencies; each has its own test.
- `skills/`: Claude Code skills (`<name>/SKILL.md`), linked into `~/.claude/skills` by `node scripts/install-skills.mjs`. A new skill only once a job has come up three times.
- `docs/`: rules, roadmap, decisions, design, this map. Notes only; nothing imports from here.

## Generated part

<!-- code-map:generated:start (run `node scripts/code-map.mjs`; do not edit by hand) -->

#### `app/`
- `app/eslint.config.js`: (no description)
- `app/playwright.config.ts`: (no description)
- `app/public/sw.js`: Mission HQ service worker (adapted from Kamernet Live's sw.js).
- `app/scripts/icons.mjs`: Renders public/icons/icon.svg to the PNG sizes the manifest needs. Run: npm run icons
- `app/src/App.tsx`: (no description)
  - `App()`: (no description)
- `app/src/Home.tsx`: (no description)
  - `Home()`: (no description)
- `app/src/Lock.tsx`: (no description)
  - `Lock()`: Same pattern as Kamernet Live: the passcode is checked by the server and then kept only in this browser.
- `app/src/api.ts`: Talking to the Mission HQ backend (Supabase edge functions in the shared project).
  - `explain()`: A plain-English message for each kind of failure, shown in the app.
  - `call()`: (no description)
  - `pushStatus()`: (no description)
- `app/src/main.tsx`: (no description)
- `app/src/projects.ts`: The rooms. In M0 these are plain cards; M1 fills them from schema hq, M2 turns them into illustrated scenes.
- `app/src/push.ts`: Phone notifications: register the service worker, subscribe this browser, send a test.
  - `pushSupported()`: (no description)
  - `b64uToBytes()`: base64url (as the server sends the VAPID public key) -> bytes for pushManager.subscribe
  - `registerSW()`: (no description)
  - `currentSubscription()`: (no description)
  - `turnOn()`: asks permission (once), subscribes with the server's key and saves the subscription on the server
  - `turnOff()`: (no description)
  - `sendTest()`: (no description)
- `app/vite.config.ts`: (no description)

#### `hooks/`
- `hooks/chat-size-limit.mjs`: Hook for PostToolUse (B-6): after every tool call, reads the real size of the chat, or of the helper that made the call, and tells it when to stop.
  - `SOFT_TEXT()`: What the soft limit tells the chat (k = its size).
  - `HARD_TEXT()`: What the hard limit tells the chat, and shows Asa.
  - `HELPER_TEXT()`: What the limit tells a helper. It has no hand-off to write: its report is the hand-off.
  - `carryK()`: The size of the chat's last turn in K tokens, from the usage on the last assistant line (reads only the file's tail).
  - `level()`: Which limit the size has reached: 0 none, 1 soft, 2 hard.
  - `helperPath()`: A helper's own transcript: the app keeps it in a folder beside its chat's.
- `hooks/named-not-rooted.mjs`: Hook for Stop (golden rule 2): when an answer names a mistake or waste of ours and the turn did nothing about it, says so once, so it gets rooted.
  - `named()`: The sentence in which an answer names a fault of ours, or "" when there is none or it says what happens about it.
  - `acted()`: True when the turn that just ended changed something, read from the end of the transcript back to Asa's message.
  - `TEXT()`: What the chat is told.
  - `turns()`: Every finished turn in one transcript since `since`: when it ended, its closing answer, and its own lines.

#### `scripts/`
- `scripts/cli.mjs`: Small helpers shared by the build-chat scripts (task-context, finish, ship): read flags, run a command, cut text short.
  - `arg()`: The value after `--name` in argv, or the fallback; a flag with no value after it gives the fallback.
  - `flag()`: True when the bare flag (`--name`) is present.
  - `run()`: Runs a program (no shell) or, with `shell: true`, a command line; returns { code, out } with stdout and stderr together.
  - `lastLines()`: The last n non-empty lines of some text.
  - `cap()`: Text cut to at most `max` characters on a line boundary, with a note saying how much was left out.
- `scripts/code-map.mjs`: Builds and checks the generated half of a project's code map (B-8): reusable in any project, no dependencies.
  - `topFolders()`: Top-level folders worth a map entry: not hidden, not build output, not in `extraIgnore`.
  - `sourceFiles()`: Source files under a folder, tests and type stubs left out (they are not "what exists where").
  - `fileDescription()`: What a file says it is for: the first real line of the comment at the very top (after a shebang or "use strict").
  - `exportedFunctions()`: Exported functions with the comment directly above each (JS and TS only).
  - `generate()`: The generated part, as markdown: per top-level folder, each file with its description and exported functions.
  - `splitMap()`: Splits a map file into the written part and the generated block; null if the markers are missing.
  - `missingFolders()`: Top-level folders with no `folder/` mention in the written part of the map.
- `scripts/finish.mjs`: The end of a task in one command: refresh and check the code map, run the project's tests once, show the diff size, list new files with no top comment.
  - `summarizeTests()`: The pass/fail summary of a test run: summary lines on a pass, the last `n` lines of output on a failure.
  - `filesWithoutTopComment()`: New source files (tests and type stubs left out) whose first lines hold no comment saying what the file is for.
- `scripts/install-skills.mjs`: Links every skill in this repo's skills/ folder into ~/.claude/skills so Claude Code loads it in every project.
  - `installSkills()`: Links each skill folder under `skillsDir` into `target`; returns what happened per skill.
- `scripts/patrol.mjs`: A quick look at a long build run from its logs: is any agent stuck, looping or wasteful? Prints numbers and warnings, changes nothing.
  - `look()`: What one transcript shows, at the time `now` (ms), counting tokens of the last `hours` apart.
  - `warnings()`: The warnings for one agent that is still running; `helperMoving` is true for a lead whose helper wrote something lately.
- `scripts/ship.mjs`: Ships a branch in one command: push, open the pull request, wait for checks once, merge only if every check is green.
  - `decide()`: Whether to merge, from the JSON of `gh pr checks --json name,bucket`: only when there is at least one check and all passed or were skipped.
  - `prNumber()`: The pull request number at the end of its URL, or null.
- `scripts/task-context.mjs`: Prints what the start-task skill needs in one block: the next roadmap task, "Waiting on Asa", what he asked for and can't use yet, and the code-map entries for what the task names.
  - `section()`: The lines of one `## Heading` section of a markdown file (up to the next `## `), or null if there is no such heading.
  - `parseTasks()`: The tasks in a list: each starts at a top-level `- ` or `1. ` line and runs over its indented lines; a table or heading ends the list.
  - `openWishes()`: What Asa asked for and can't use yet, oldest first, lines without a date on top; null when the roadmap has no such section.
  - `wishesText()`: That list as text; a missing section is said, so an absent list never looks like an empty one.
  - `namedPaths()`: The file and folder names a piece of text mentions: backticked words and anything with a slash in it.
  - `writtenEntries()`: The written-part entries of the map, one per `- \`folder/\`: ...` bullet with its continuation lines.
  - `generatedGroups()`: The generated-part groups: one per source file, its line plus the indented exported-function lines under it.
  - `mapEntriesFor()`: Which map entries a task touches: written entries and generated file groups for each named path.
  - `buildReport()`: The whole report as text; `opts` holds the file contents and the task number.

#### `supabase/`
- `supabase/functions/hq-push/index.ts`: Edge function "hq-push": browser notifications from the Mission HQ app to Asa's phone (web push, no extra app).
- `supabase/functions/hq-push/webpush.ts`: Web Push (browser notifications) with plain WebCrypto: VAPID (RFC 8292) + aes128gcm payload encryption (RFC 8291).
  - `b64u()`: (no description)
  - `unb64u()`: (no description)
  - `makeVapid()`: a new VAPID key pair: {publicKey (base64url, for the browser), privateJwk (JSON, stays on the server)}
  - `encrypt()`: encrypt one message for one browser subscription (RFC 8291, single record)
  - `sendWebPush()`: send; returns the HTTP status (201 = delivered to the push service; 404/410 = subscription gone)
- `supabase/migrations/20261022120222_hq_init.sql`: Mission HQ, M0: its own schema "hq" inside the shared Supabase project (see docs/decisions/0002-shared-supabase.md).

#### `workers/`
- `workers/ig-saves/sort.py`: Sort Instagram saved posts into buckets with plain keyword rules (no AI).

<!-- code-map:generated:end -->
