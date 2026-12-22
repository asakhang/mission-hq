---
name: log-decision
description: Log a decision Asa just made. Use whenever he picks an option, says yes to a proposal, or states a preference that should last; he never says "this is a decision", so spot it yourself.
---

# Log a decision

A decision is anything that changes how things work from now on: a choice between options, a yes to your proposal, a "from now on" or a complaint that implies one. Log it the same day (B-3), on `main`, never only in a chat or private memory (B-2).

1. **Check for a clash first.** Read the rule lines near it: if the new decision contradicts or duplicates one, change that line instead of adding a second.
2. **Rule line.** Find the one place that owns this kind of fact: the baseline rules (`docs/how-we-build.md`) for how every project is built, the project's own rules file or `CLAUDE.md` for one project, `docs/decisions/` for a choice with trade-offs. Change that line, or add one. The baseline has 10 rules and stays at 10: a new one means merging or removing one. One line each, with its ID. A rule that changes or is dropped is rewritten or removed in place (its ID is just gone), with a `Replaces:` note in the history entry.
3. **Is it a mistake instead?** If the cause was something Claude did wrong, don't add a rule: add a test, a script or a CI check so it can't happen again, and tell Asa which in one line.
4. **History, only for big or hard-to-undo decisions** (rules that change how every chat works, spending, anything public or irreversible). Add an entry to the history file next to the rules: the date, Asa's exact words in quotes, what you did, and `Replaces:` what it overrides. Leave out secrets and personal data: the repo is public. Small decisions get the rule line and nothing else.
5. **Get it onto `main` today.** If you are on a task branch, make a separate notes-only branch and pull request for it (CI runs nothing for notes), and merge it once it is green unless the project says Asa approves. Never leave it only on a branch.
6. **Tell Asa in one line** what you logged and where, with the link.
