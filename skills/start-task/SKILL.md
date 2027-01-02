---
name: start-task
description: Start a task in a project. Use at the beginning of a chat that will build something, or when Asa says "next task", "build X" or "continue X": loads the task and code map in one step, interviews Asa into a spec (and a picked look for new screens), then builds it in a fresh chat.
---

# Start a task

Interview → spec → build → prove → review (B-4, B-5, B-9). One spec = one build chat, shipped as small pull requests. Every step re-reads the whole chat, so use few steps: scripts load, helpers search, you edit in batches.

1. **Load everything in one step.** Run, from the project root:
   `node ~/.claude/mission-hq/scripts/task-context.mjs` (add `--task <n>` if Asa names another, `--roadmap <file>` / `--map <file>` if the project's `CLAUDE.md` puts them elsewhere). It prints the first task under **Next tasks** (with its **Hand-off** note, which is then your starting point), the project's **Waiting on Asa** list, what he **asked for and can't use yet** (oldest first), and the code-map entries for the folders and files the task names. Read the project's own `CLAUDE.md` in the same step (parallel reads). Each project's `CLAUDE.md` names its paths and its test command: you pass them to the scripts as flags.
2. **Find the code with a helper, not by reading.** If the task needs code you have not seen, send one subagent (B-7) with the task and the map lines. It returns only "edit these functions in these files, and what changes", never whole files. Read a file yourself only to edit it. Heavy reading (websites, long logs, big docs) goes the same way, and so does any interview question the code can answer.
   **Before you tell Asa something must be built, or brief another chat:** check the rules, roadmap and code map for what already exists. Name those parts, and say of each whether it works now or what it still waits for (a key, an open pull request).
3. **Waiting on Asa.** Remind him of the list in one line.
4. **Pick the path.**
   - The task links an approved spec, or has a **Hand-off** note: go to step 7.
   - A small, clear change (one obvious fix, a wording change, a value): say in one line what you'll do, then step 7 without a spec.
   - Anything else: interview (step 5).
5. **Interview until you could write the spec.** One question per message, multiple-choice where it can be as buttons he can tap (the `AskUserQuestion` tool, your pick first, each option with a one-line reason), never letters to type back. Never ask what the code, docs or running app can answer: look (step 2). Cover: who uses it and why; the main flows and screens; what each screen shows empty, loading and broken; the data and who may see or change it; edge cases; what is out of scope; how we'll know it works. Aim ambitious unless he says otherwise, and flag anything risky or costly. Stop when another answer wouldn't change the build (often 10-30 questions). When the plan is more than a few lines, keep it on one shared page (a Claude doc, B-4): the open question on top, then what's decided, how it works and what isn't proven. Read the page before changing it, lay a change in meaning as a suggestion, and say in chat only what changed. Then show a 5-10 line outline, with the cost if it is likely over about 1M tokens, and wait for his OK. That OK is the go for all of it (B-5). He already said "build it"? Then ask only what golden rule 1 makes you ask.
6. **Write the spec, and pick the look for a new screen.** On a branch from `origin/main`, write `docs/specs/<task>.md`, about 100-250 lines, the product and not the code:
   - **Why and who.** **Stories** in the order they ship, each small enough for one pull request, each with how to test it.
   - **Screens**, with their empty, loading and error states. **Data and access:** what is stored, who may read or change it.
   - **Out of scope.** **Done means:** numbered lines, each provable by a command or a screenshot.

   For a new screen, first propose 3-4 directions for the main one that work differently (layout, buttons, ways to do the job, borrowed from anywhere: games, tools, other apps), built so he can try them; the same screen in other colours is not a direction (Asa, 2 Jan 2027). The look comes after the way it works is picked: background, text and one accent colour (hex), one or two fonts with their roles, corner radius, density, one signature move, and a line on why it fits. Avoid the current AI defaults (purple gradients, Inter everywhere, cream with a serif and terracotta, black with acid green, rows of identical rounded cards). Put all of them on one artifact page, doing the same job, at the size he'll use (390px wide for a phone screen), and stop until he picks (he may borrow a trait from another). Lock the pick into the project's `DESIGN.md` (colour tokens for light and dark, type roles, spacing, and why) and its theme file. Then commit and push the spec; it reaches `main` with the first story's pull request. His OK on the outline and his pick are the approval: don't ask again.
7. **Build in a fresh chat.** If you interviewed, this chat's job ends here: his go covers the build, so start its session yourself where the app can (one build at a time, B-5: if one is running, say first that this waits, and for which build; the main chat starts it when that one ships), otherwise tell him in one line to open a new chat named `<Project>: <task>` and say "go". The build chat runs on Opus (B-5; if it runs on another model, say so in one line), does `git fetch`, branches from `origin/main` (after a hand-off: continues on the branch the note is on), and reads the spec and only the code its first story needs.
8. No outline (a hand-off or an approved spec) and the job will likely cost over about 1M tokens, which he hasn't seen yet? Say so and wait for his yes (B-5).

**While building:**
- Build the full version the spec describes: every state wired, nothing stubbed or display-only.
- Independent reads and edits go out in ONE step (parallel tool calls), not one per file. Do not run tests while still editing: once, at the end of a story, through `finish-task`.
- **Work for helpers:** one piece per helper, never a list; the brief names the files it may change. Two at once only when their files don't overlap and neither needs the other's result. Until the piece Asa waits for is usable, the one light job beside it (B-5) starts only if the plan's 5-hour limit has room for both (`get_usage` in the desktop app). A chat that leads helpers briefs, checks and merges; it lets them read the code.
- Never change a test to make it pass unless the spec changed, and say so when you do.
- After two failed fixes for the same problem, stop, note what you learned, and restart that step from a better prompt (`/clear` or a fresh chat) instead of patching on.
- Each story ends with `finish-task`; then go straight to the next story without waiting on Asa (B-5). If the project says Asa approves merges, branch the next story from the previous one's branch so you never wait.

When the chat gets too long before the spec is shipped, run `hand-off`.
