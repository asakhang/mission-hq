---
name: finish-task
description: Finish a story of a spec, or a small change. Use when its code is written and it needs checks run, proof captured, a fresh review, a pull request and a roadmap update; not for stopping early (use hand-off for that).
---

# Finish a task

Cheapest check that answers the question, each thing once (B-9). Scripts do the mechanical parts in one step each; proof is captured by tools; the review is done by a helper that didn't write the code.

1. **One command for the checks.** Run, from the project root, with the paths and test command from the project's `CLAUDE.md`:
   `node ~/.claude/mission-hq/scripts/finish.mjs --test "<test command>" [--map <file>]`
   It regenerates and checks the code map, runs the tests once (printing only pass/fail and the last lines of a failure), shows `git diff --stat origin/main...`, and lists new files with no top comment. Exit code non-zero = something to fix; fix it, then run it again (this is the only place tests run, never while still editing). Notes-only change: add `--no-test`. Never run the end-to-end suite locally: CI does. Every bug you found gets a test.
2. **Prove it.** For each **done means** line of the spec that this story covers, capture proof with a tool, never typed from memory: the command and its output, or a screenshot. For a screen: start the dev server, open it in a browser you can drive (the desktop app's built-in browser, or Chrome through `claude --chrome`) at 390px wide, plus desktop if the look changed, and screenshot each state the spec names (empty, loading, error, filled); read the console for errors. Anything that moves is checked while it moves. Fix what you see. "Tests pass" with no output is not proof.
   **Then use it as a new user**, for anything a person uses: on a copy of the data and off Asa's screen, do real errands with it, then misuse it (press everything, type nonsense, go back and forth, resize, reload halfway). Fix what is unclear, slow, ugly or in the way, also when no spec line covers it. Say in the pull request what you tried, what annoyed and what you changed.
3. **Fresh review.** Send one read-only reviewer subagent that did not write the code, with the spec's path and `git diff origin/main...`. Ask it to report only:
   - what the spec asks for that is missing, stubbed or wrong;
   - any test changed or deleted, and whether the spec justifies it;
   - **duplicate code:** anything that already exists in the code map, the glossary, an installed library or the platform;
   - **boundary breaks:** one part using another that the code map's written part says it may not; code in the wrong folder;
   - **stale comments:** comments that don't match the code, comments saying *what* instead of *why*, an exported function without its one-line description;
   - if sign-in, data access rules, payments, sending or secrets changed: a security pass (who can read or change each row, keys only on the server, nothing destructive or outward without Approve).

   Correctness, not taste: don't act on style notes. Fix what it finds, add a written code-map entry for any new top-level folder, and run `finish.mjs` once more if you changed anything.
4. **Roadmap and lessons.** First golden rule 2: what did this piece teach, where else is it true (search for it: other cards, skills, briefs, projects), and what changes for it now? Make the small change here, say in the report what you changed, or "nothing learned". On the same branch: add follow-ups and any bug you found but did not fix as new tasks (a few lines each: what, which files, done means), and update **Waiting on Asa** and **Asked for, not usable yet**: a line leaves that list only when Asa can use the thing. Built but waiting for a key, a switch or a deploy: it stays, saying so. A mistake that happened twice becomes a test, a lint rule, a hook or a skill line, not a new rule. A decision Asa made along the way goes through `log-decision`. **Last story of the spec:** remove the task from **Next tasks**, move lasting facts from the spec into the rules or `docs/decisions/`, and delete the spec file.
5. **Ship in one command.** Commit. If `main` moved while you worked, merge it into your branch (never rebase or force-push) and run `finish.mjs` again. Write the pull request text to a file: plain English, what changed, why, the proof (command outputs, and what each screenshot showed), and **what was not checked**. Then:
   `node ~/.claude/mission-hq/scripts/ship.mjs --title "<title>" --body-file <file>`
   It pushes, opens the pull request, waits for checks once, and merges only if every check is green (B-5, unless the project says Asa approves merges: then add `--no-merge`). If it stops (no checks reported, or a check failed), it prints why and does not merge: fix it, or tell Asa. Server steps (migrations, deploys), payments and sign-ups wait for his Approve (B-10).

**Report shape.** The last message of a chat that finishes a piece starts with these, one short line each, "nothing" where there is nothing: **Can't use yet** (what Asa asked for in this piece and can't use, and why; something parked: until when) · **Finished** (only what he can use now, with the link) · **Waiting on whom** · **Next** · **Not checked**. Merged or written down is not finished.

After a story: one line to Asa (the pull request link and what it proved; send him the screenshots where the app can), then on to the next story. After the last story, the next build that waits may start (the main chat starts it, B-5): the report shape, then the live link for his one walkthrough and what to try (B-1, B-9). If the chat is past its size limit before you get here, run `hand-off` instead and say what is left.
