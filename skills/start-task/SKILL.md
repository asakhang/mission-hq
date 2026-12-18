---
name: start-task
description: Start a task in a project. Use at the beginning of a chat that will build something, or when Asa says "next task", "let's do X" or "continue X": loads the roadmap task and the code map in one step, then confirms scope before any code.
---

# Start a task

One task = one chat = one branch = one small pull request (B-5). Every step re-reads the whole chat, so use few steps: scripts load, helpers search, you edit in batches.

1. **Load everything in one step.** Run, from the project root:
   `node ~/.claude/mission-hq/scripts/task-context.mjs` (add `--task <n>` if Asa names another, `--roadmap <file>` / `--map <file>` if the project's `CLAUDE.md` puts them elsewhere). It prints the first task under **Next tasks** (with its **Hand-off** note, which is then your starting point), the project's **Waiting on Asa** list, and the code-map entries for the folders and files the task names. Read the project's own `CLAUDE.md` in the same step (parallel reads). Each project's `CLAUDE.md` names its paths and its test command: you pass them to the scripts as flags.
2. **Find the code with a helper, not by reading.** If the task needs code you have not seen, send one subagent (B-7) with the task and the map lines. It returns only "edit these functions in these files, and what changes", never whole files. Read a file yourself only to edit it. Heavy reading (websites, long logs, big docs) goes the same way.
3. **Waiting on Asa.** Remind him of the list in one line.
4. **Confirm scope in a few lines to Asa**, no more:
   - what you will build and what you will leave out;
   - which files and folders, and what already exists that you will reuse (name file and function from the map);
   - what "done" means (the tests, and the one walkthrough if there is a screen);
   - whether it fits one small pull request. If not, say how you would split it, build only the first part, and put the rest on the roadmap.
   A doubt, or something the rules don't cover, is a question to Asa (numbered, your pick first). Never a guess.
5. **Set up.** Name the chat `<Project>: <task>`. `git fetch`, then branch from `origin/main`. Plan only if the task has real design choices.
6. Say if the job will likely cost over about 1M tokens, and wait for his yes before starting (B-5).

**While building:** independent reads and edits go out in ONE step (parallel tool calls), not one per file. Do not run tests while still editing: once, at the end, through `finish-task`.

When the work is done, run `finish-task`; when the chat gets too long first, run `hand-off`.
