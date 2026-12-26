---
name: root-it
description: Fix a problem and then its cause, so it can't come back. Use when Asa says "root it" or asks why something went wrong, and by yourself whenever you name something that failed, was forgotten or cost too much, also in how Claude works: naming it is not the end.
---

# Root it

Golden rule 2. A list of what went wrong helps nobody: the turn ends with the cause gone, or with one question. For a bug in code, `engineering:debug` finds the faulty line; this skill then asks what let it through.

1. **Say each problem in one line, with proof**: a number, a log line, a commit. No proof is "not sure": look first. Several at once: take the one that cost most or will come back soonest first, and look for a cause they share.
2. **Ask why until you reach something you can change.** Prove each step from logs, transcripts (`~/.claude/projects`), git or the code; a likely story is a guess. "Claude forgot" or "the agent was careless" is never the cause: what let it be forgotten, or stayed silent, is. Stop where a change of yours would have prevented it.
3. **Look whether the fix already exists**: an open pull request (`gh pr list`), the roadmap, a skill, hook or script, also one that is there but skips this case. Finish or widen that instead of building a second one, and find out why it didn't work or was still waiting.
4. **Fix the damage, then the cause, at the strongest level that fits:**
   1. it can't happen: a setting, a hook, a script, a changed design;
   2. it is caught: a test or a check that fails loudly;
   3. it is told at the right moment: a line in the skill, template or brief that was used when it went wrong, replacing one where you can;
   4. a rule, last.

   A line of text is what usually failed already, so say why nothing stronger fits. It happened once, was cheap and won't come back: fix the damage, say so, and build nothing.
5. **Now, not later.** How Claude works needs no asking. His rules' meaning, spending, safety, permissions and app settings do: do all the rest first, then ask one question with your pick. Too big for the task at hand: a task on the roadmap with the cause and the proof, and the main work goes on.
6. **Prove it on the old case.** Run the fix on what really went wrong (the same log, input or brief) and show that it now stops it, and that a normal case still passes. A fix only tried on a made-up case is not proven. Have a helper that didn't make it look at it when other chats will use it.
7. **Change the skill that should have prevented it**, in the same pull request, if step 4 didn't already.

**Tell Asa**, per problem, one line each: what went wrong → the cause (with the proof) → what is different now, and what happened when the old case ran again. Then what is still open, and the one question if there is one.
