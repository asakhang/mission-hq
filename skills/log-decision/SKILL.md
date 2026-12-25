---
name: log-decision
description: Log a decision Asa just made. Use whenever he picks an option, says yes to a proposal, or states a preference that should last; he never says "this is a decision", so spot it yourself.
---

# Log a decision

A decision is anything that changes how things work from now on: a choice between options, a yes to your proposal, a "from now on" or a complaint that implies one. Log it the same day (B-3), in the repo, never only in a chat or private memory (B-2).

1. **Check for a clash first.** Read the rule lines near it: if the new decision contradicts or duplicates one, change that line instead of adding a second.
2. **Rule line.** Find the one place that owns this kind of fact: the baseline rules (`docs/how-we-build.md`) for how every project is built, the project's own rules file or `CLAUDE.md` for one project, `docs/decisions/` for a choice with trade-offs. Change that line, or add one. The baseline has 10 rules and stays at 10: a new one means merging or removing one. One line each, with its ID. A rule that changes or is dropped is rewritten or removed in place (its ID is just gone), with a `Replaces:` note in the history entry.
   **Something he wants built** is not finished by writing it down: also add a line under **Asked for, not usable yet** in the project's roadmap, `- 2026-12-25: what he can't do yet. State: not started, half done, or built but waiting for ...`, dated the day he asked. Already there: change its state, keep its date.
3. **Is it a mistake instead?** If the cause was something Claude did wrong, don't add a rule: add a test, a script or a CI check so it can't happen again, and tell Asa which in one line.
4. **History, only for big or hard-to-undo decisions** (rules that change how every chat works, spending, anything public or irreversible). Add an entry to the history file next to the rules: the date, Asa's exact words in quotes, what you did, and `Replaces:` what it overrides. Leave out secrets and personal data: the repo is public. Small decisions get the rule line and nothing else.
5. **Let it travel with the build (B-3).** Building now, in the repo that owns the line: commit it on your branch and push; it lands with your next pull request. Another chat is building: send it the exact line and file, and it commits it the same way. Nothing being built in that repo (a baseline rule decided during another project's build, say): a small notes-only pull request, merged unless the project says Asa approves. Logged is not built: carry on with the build in the same turn.
6. **Tell Asa in one line** what you logged and where, with the link.
