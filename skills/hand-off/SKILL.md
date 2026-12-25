---
name: hand-off
description: Hand a half-done task to a fresh chat. Use when the chat-size hook says the limit is reached, when stopping mid-task, or when Asa says "hand over"; the chat that did the work writes the note.
---

# Hand off

You write this yourself, because you know what happened. Never give it to a helper. The note replaces your whole history, so it must be enough on its own and short enough to read in a minute.

1. **Make the state safe first.** Get the tests for what you changed passing (or say plainly which fail and why), commit, push the branch. Open the pull request as a draft if there is none.
2. **Write the note** under the task in the project's roadmap, headed `Hand-off (date)`, on the task's branch. No more than about 15 lines:
   - **Done:** what exists now and works, with the branch and PR link.
   - **Next:** the concrete next steps in order, with the files and functions to touch.
   - **Surprising:** anything the next chat would otherwise trip over: a wrong assumption, a flaky test, a decision Asa made (log it with `log-decision`), something that works differently than the map says.
   - **Not checked:** what you did not verify.
3. If the task turned out too big, say so and split the rest into smaller tasks in the note. A chat that hits the limit means the task was too big (B-6).
4. **Tell Asa**, starting with these, one short line each, "nothing" where there is nothing: **Can't use yet** (what Asa asked for in this piece and can't use, and why; something parked: until when) · **Finished** (only what he can use now, with the link) · **Waiting on whom** · **Next** · **Not checked**. Next = a new chat named `<Project>: <task>` that starts with `start-task` and reads this note. The main chat (the one that started you) starts it on your report, without asking Asa: his go still holds (B-5). With no main chat, start it yourself where the app can, otherwise give him the one line to open it. Name the branch the note is on: the next chat continues there.

Push the note before ending the turn. A note that only exists in this chat is lost.
