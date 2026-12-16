# How we build: history

Asa's words, dates and where each DEV rule came from. Same IDs as [`how-we-build.md`](how-we-build.md).

## Why this file exists (15 Dec 2026)
The rules grew inside POV Playbook (`docs/rules/work.md`, WORK-1 to WORK-19) and were true only there. [Asa, 15 Dec: "this POV playbook is just one project. Out of many that I want to do. I think we need to develop and re-overhaul the whole token and context handling thing. With like baseline rules that are always going to be true for no matter what the project ... that will be part of Mission HQ and then Mission HQ gets read every time for projects ... it's gonna be like the Bible of how to develop."] Claude's picks, his yes ("yes write it"): kept in this public repo (no secrets or personal data in it); Claude merges when green unless a project says Asa approves (Mission HQ keeps its own way); set up first on his main PC, with the steps for any other computer.

## Where each rule came from
- **DEV-1, DEV-3** POV WORK-8 and the way Asa reads (phone, plain words).
- **DEV-2** POV WORK-10, 15 Dec ("Is it in the builder chat or here in the main chat, the planning chat?"; to "the main chat": "Yeah").
- **DEV-4, DEV-5, DEV-6, DEV-7** POV's "rules are law", WORK-5 (13 Dec: logged on `main` the same day), WORK-15, WORK-17, WORK-12.
- **DEV-8** POV WORK-1, WORK-16. **15 Dec: one planning chat per big thing, with an outline.** [Asa: "one planning chat can do multiple builder agents, like open and close multiple builder agents, as long as it's building components for like the same kind of thing"; "Maybe we can even show the outline beforehand of what this planning chat is going to cover and where it ends."] Replaces Claude's draft "the planning chat hands over after each merged piece".
- **15 Dec, later: four changes** [Asa: "yes write them"]. **DEV-9:** the planning chat edits notes only; small bugs wait on a Quick fixes list [Asa: "maybe we can just like keep a note of that, and then at the end it's just like the quick fixes. Unless they need to be changed immediately"]. Replaces: "Tiny fixes stay in the planning chat." **DEV-10:** the brief names the existing code to reuse, as pointers; a build chat starts empty and knows only its brief, and code the planning chat reads is paid for again on every later message [Asa: "the idea is that the planning reads a lot of it, and then now it already has the knowledge, so it knows whats needed for which builder agent"]. **DEV-18:** the walkthrough covers what was built and the parts it touched [Asa: "just for the stuff that was actually implemented yes?"]. **DEV-25:** a glossary and a code map in every project, checked before writing, from POV WORK-4 [Asa: "variables that already exist under a certain name. or pieces of a code that could be used again so it doesnt get rewritten and just starts to grow shite code"]. Replaces: "Only touch the parts a change needs. Reuse before writing. Files small, split by meaning."
- **DEV-9, DEV-10, DEV-14** POV WORK-10, WORK-18 points 2, 7, 10, 11 (15 Dec: one seat-payments builder ran four days in one chat, about 1,300 messages, some 600,000 tokens a click by the end; its brief lacked how to reach Polar's sandbox, that a person types the test card, and the robot's map).
- **DEV-11, DEV-12, DEV-13** 15 Dec, from POV's team plan: build chats nested under an old planning chat kept waking it after a handover; a go and a hold sent by two chats arrived out of order and a pull request merged before Asa was there. [Asa: "It should not be under you because you keep Burning tokens. It needs to be under new planning chat."] Also POV WORK-19 (13 Dec).
- **DEV-15** POV WORK-18 points 1 and 5.
- **DEV-16** POV WORK-18 point 4. [Asa, 15 Dec: "do what takes less tokens first, and then if there's an issue or you need to check how something looks, then use a screenshot."]
- **DEV-17, DEV-18, DEV-21** POV WORK-2, WORK-6, WORK-18 point 8.
- **DEV-19** 15 Dec. [Asa: "if we start working on that now instead of waiting for the robot, would that mess anything up?"] Only the merge waits for checks.
- **DEV-20** 15 Dec: Cloudflare's "preview deployed" comments woke a POV build chat, and through it the planning chat, about six times for nothing.
- **DEV-22** POV WORK-3, WORK-14; Mission HQ's own `CLAUDE.md` (Asa approves the merge there).
- **DEV-17, 15 Dec, later: notes run nothing** [Asa, on Mission HQ #4, a notes-only pull request whose app and server checks ran twice: "But obviously, if there's nothing to check, then why the fuck would you check anything? Like, see, this is common sense stuff that we're missing here"]. POV already skipped them (its `ci.yml`); now every project does, and a notes change doesn't redeploy the site either. Replaces: nothing; DEV-17 said nothing about notes.
- **DEV-23** 15 Dec: a changelog line written early clashed with `main` (POV #150), and a notes fix pushed onto a green pull request (POV #147) re-ran every check.
- **DEV-24** 11 to 15 Dec, POV: nothing deployed by itself, and a merge left `main`'s server check red until Asa tapped Approve.
- **DEV-25** POV WORK-4, WORK-7.
- **DEV-26** POV PRIV rules and the safety rules every chat follows.
- **DEV-27** POV WORK-18 points 1 and 5; 15 Dec review: POV's `CLAUDE.md` (about 9 KB, read on every message) repeated half of its work rules.
