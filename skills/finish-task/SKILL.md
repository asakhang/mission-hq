---
name: finish-task
description: Finish a task. Use when the code for a task is written and it needs tests run, a review pass, a pull request and a roadmap update; not for stopping early (use hand-off for that).
---

# Finish a task

Cheapest check that answers the question, each thing once (B-9). Scripts do the mechanical parts in one step each; the review and the walkthrough are your judgment.

1. **One command for the checks.** Run, from the project root, with the paths and test command from the project's `CLAUDE.md`:
   `node ~/.claude/mission-hq/scripts/finish.mjs --test "<test command>" [--map <file>]`
   It regenerates and checks the code map, runs the tests once (printing only pass/fail and the last lines of a failure), shows `git diff --stat origin/main...`, and lists new files with no top comment. Exit code non-zero = something to fix; fix it, then run it again (this is the only place tests run, never while still editing). Notes-only change: add `--no-test`. Never run the end-to-end suite locally: CI does. Every bug you found gets a test.
2. **Quick review pass on your own diff** (`git diff origin/main...`). Look for exactly these three, and fix what you find:
   - **Duplicate code:** anything that already exists in the code map, the glossary, an installed library or the platform. Use that instead.
   - **Boundary breaks:** one part using another that the code map's written part says it may not; code in the wrong folder.
   - **Stale comments:** comments that no longer match the code, comments saying *what* instead of *why*, an exported function without its one-line description.
   Add a written code-map entry for any new top-level folder. If you changed anything here, run `finish.mjs` once more.
3. **Walkthrough**, only if there is a screen or a flow: use it once like its real user would, on one screen size (every size only when the look changed). Anything that moves is checked while it moves.
4. **Roadmap.** On the same branch: remove the finished task from **Next tasks**, add follow-ups and any bug you found but did not fix as new tasks (a few lines each: what, which files, done means), update **Waiting on Asa**. A decision Asa made along the way goes through `log-decision`.
5. **Ship in one command.** Commit. If `main` moved while you worked, merge it into your branch (never rebase or force-push) and run `finish.mjs` again. Write the pull request text to a file: plain English, what changed, why, how it was tested, and **what was not checked**. Then:
   `node ~/.claude/mission-hq/scripts/ship.mjs --title "<title>" --body-file <file>`
   It pushes, opens the pull request, waits for checks once, and merges only if every check is green (B-5, unless the project says Asa approves merges: then add `--no-merge`). If it stops (no checks reported, or a check failed), it prints why and does not merge: fix it, or tell Asa. Server steps (migrations, deploys), payments and sign-ups wait for his Approve (B-10).

Finish with the link, what to try, and what wasn't checked (B-1). If the chat is past its size limit before you get here, run `hand-off` instead and say what is left.
