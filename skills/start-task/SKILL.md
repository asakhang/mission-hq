---
name: start-task
description: Start a task in a project. Use at the beginning of a chat that will build something, or when Asa says "next task", "let's do X" or "continue X": reads the roadmap task and the code map, then confirms scope before any code.
---

# Start a task

One task = one chat = one branch = one small pull request (B-5). Do these in order, and stop reading as soon as you can answer the questions in step 3.

1. **Find the task.** Asa names it, or take the first one under **Next tasks** in the project's roadmap (its `CLAUDE.md` says where; in Mission HQ `docs/ROADMAP.md`). If it has a **Hand-off** note, that note is your starting point: read it first.
2. **Read only what it needs.** The task's own lines; the project's `CLAUDE.md` rules that touch it; the code map's written part, plus the generated entries for the folders the task touches (its `CLAUDE.md` says where; in Mission HQ `docs/CODE-MAP.md`). Not the whole repo, not the history, not the changelog. Heavy reading (websites, many files, long logs) goes to a subagent that returns a short answer (B-7).
3. **Waiting on Asa.** Remind him of the project's list in one line.
4. **Confirm scope in a few lines to Asa**, no more:
   - what you will build and what you will leave out;
   - which files and folders, and what already exists that you will reuse (name file and function from the map);
   - what "done" means (the tests, and the one walkthrough if there is a screen);
   - whether it fits one small pull request. If not, say how you would split it, build only the first part, and put the rest on the roadmap.
   A doubt, or something the rules don't cover, is a question to Asa (numbered, your pick first). Never a guess.
5. **Set up.** Name the chat `<Project>: <task>`. Branch from the latest `main` (`git fetch`, then branch from `origin/main`). Plan only if the task has real design choices.
6. Say if the job will likely cost over about 1M tokens, and wait for his yes before starting (B-5).

Build only what the rules or the task say. When the work is done, run `finish-task`; when the chat gets too long first, run `hand-off`.
