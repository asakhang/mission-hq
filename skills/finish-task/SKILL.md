---
name: finish-task
description: Finish a story of a spec, or a small change. Use when its code is written and it needs checks run, proof captured, a fresh review, a pull request and a roadmap update; not for stopping early (use hand-off for that).
---

# Finish a task

Cheapest check that answers the question, each thing once (B-9). Scripts do the mechanical parts in one step each; proof is captured by tools; the review is done by a helper that didn't write the code. In a spec build, the builder subagent does steps 1, 2 and 4 and commits; the lead chat does steps 3 and 5 (B-5).

1. **One command for the checks.** Run, from the project root, with the paths and test command from the project's `CLAUDE.md`:
   `node ~/.claude/mission-hq/scripts/finish.mjs --test "<test command>" [--map <file>]`
   It regenerates and checks the code map, runs the tests once (printing only pass/fail and the last lines of a failure), shows `git diff --stat origin/main...`, and lists new files with no top comment. Exit code non-zero = something to fix; fix it, then run it again (this is the only place tests run, never while still editing). Notes-only change: add `--no-test`. Never run the end-to-end suite locally: CI does. Every bug you found gets a test.
2. **Prove it.** For each **done means** line of the spec that this story covers, capture proof with a tool, never typed from memory: the command and its output, or a screenshot. For a screen: start the dev server, open it in a browser you can drive (the desktop app's built-in browser, or Chrome through `claude --chrome`) at 390px wide, plus desktop if the look changed, and screenshot each state the spec names (empty, loading, error, filled); read the console for errors. Anything that moves is checked while it moves. Fix what you see. Save each screenshot as a file outside the repo (if the browser tool can't, take it with the project's Playwright): one that exists only in a builder's chat is lost. "Tests pass" with no output is not proof.
3. **Fresh review.** Send one read-only reviewer subagent that did not write the code, with the spec's path and `git diff origin/main...`. Ask it to report only:
   - what the spec asks for that is missing, stubbed or wrong;
   - any test changed or deleted, and whether the spec justifies it;
   - **duplicate code:** anything that already exists in the code map, the glossary, an installed library or the platform;
   - **boundary breaks:** one part using another that the code map's written part says it may not; code in the wrong folder;
   - **stale comments:** comments that don't match the code, comments saying *what* instead of *why*, an exported function without its one-line description;
   - if sign-in, data access rules, payments, sending or secrets changed: a security pass (who can read or change each row, keys only on the server, nothing destructive or outward without Approve). A rule that stops something risky (sending, paying, applying) must be enforced in code with a test, not only written in a prompt or a doc.

   Correctness, not taste: don't act on style notes. Fix what it finds (in a spec build the builder does), add a written code-map entry for any new top-level folder, and run `finish.mjs` once more if you changed anything.
4. **Roadmap and lessons.** On the same branch: add follow-ups and any bug you found but did not fix as new tasks (a few lines each: what, which files, done means), and update **Waiting on Asa**. A mistake that happened twice becomes a test, a lint rule, a hook or a skill line, not a new rule. A decision Asa made along the way goes through `log-decision`.
5. **Ship in one command.** **Last story of the spec, only now that the review is done** (the reviewer needs the spec): remove the task from **Next tasks**, move lasting facts from the spec into the rules or `docs/decisions/`, and delete the spec file. Commit. If `main` moved while you worked, merge it into your branch (never rebase or force-push) and run `finish.mjs` again. Run `node ~/.claude/mission-hq/scripts/chat-tokens.mjs` and put its `total` line in the pull request; it counts the chat and its helpers so far, so a story's cost is the difference with the previous story's line. Write the pull request text to a file: plain English, what changed, why, the proof (command outputs, and what each screenshot showed), and **what was not checked**. Then:
   `node ~/.claude/mission-hq/scripts/ship.mjs --title "<title>" --body-file <file>`
   It pushes, opens the pull request, waits for checks once, and merges only if every check is green (B-5, unless the project says Asa approves merges: then add `--no-merge`). If it stops (no checks reported, or a check failed), it prints why and does not merge: fix it, or tell Asa. Server steps (migrations, deploys), payments and sign-ups wait for his Approve (B-10).

After a story: one line to Asa (the pull request link and what it proved; send him the screenshots from their saved files where the app can), then on to the next story. After the last story: the live link for his one walkthrough, what to try, and what wasn't checked (B-1, B-9). If the chat is past its size limit before you get here, run `hand-off` instead and say what is left.
