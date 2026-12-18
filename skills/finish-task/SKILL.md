---
name: finish-task
description: Finish a task. Use when the code for a task is written and it needs tests run, a review pass, a pull request and a roadmap update; not for stopping early (use hand-off for that).
---

# Finish a task

Cheapest check that answers the question, each thing once (B-9).

1. **Tests for what changed, once.** Run only the tests for the files you touched, using the project's own command (its `CLAUDE.md`). Read the summary and the failures, not the whole output. Fix, re-run only what failed. Never run the end-to-end suite locally: CI does. Every bug you found gets a test. A notes-only change runs nothing.
2. **Quick review pass on your own diff** (`git diff origin/main...`). Look for exactly these three, and fix what you find:
   - **Duplicate code:** anything that already exists in the code map, the glossary, an installed library or the platform. Use that instead.
   - **Boundary breaks:** one part using another that the code map's written part says it may not; code in the wrong folder.
   - **Stale comments:** comments that no longer match the code, comments saying *what* instead of *why*, a new file without its one-line top comment, an exported function without its one-line description.
3. **Code map.** If the project has `scripts/code-map.mjs`, run it so the generated part is current; add a written entry for any new top-level folder.
4. **Walkthrough**, only if there is a screen or a flow: use it once like its real user would, on one screen size (every size only when the look changed). Anything that moves is checked while it moves.
5. **Pull request.** If `main` moved while you worked, merge it into your branch (never rebase or force-push) and re-run the tests for what changed. Push the branch. One small PR, plain-English description: what changed, why, how it was tested, and **what was not checked**. Mark it ready. Wait for CI with one background watch, not repeated looks. Green and walked through: merge it (B-5), unless the project says Asa approves merges. Server steps (migrations, deploys), payments and sign-ups wait for his Approve (B-10).
6. **Roadmap.** On the same branch: remove the finished task from **Next tasks**, add any follow-ups you found as new tasks, and any bug you found but did not fix, on `main` the same day (a notes-only pull request if the branch is already merged) (a few lines each: what, which files, done means), update **Waiting on Asa**. A decision Asa made along the way goes through `log-decision`.

Finish with the link, what to try, and what wasn't checked (B-1). If the chat is past its size limit before you get here, run `hand-off` instead and say what is left.
