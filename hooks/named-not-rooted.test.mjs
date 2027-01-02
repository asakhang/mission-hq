// Run: node --test hooks/named-not-rooted.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { named, acted, turns } from "./named-not-rooted.mjs";

const hook = join(dirname(fileURLToPath(import.meta.url)), "named-not-rooted.mjs");
const user = (text) => JSON.stringify({ type: "user", uuid: text, message: { content: text } });
const call = (name, input) => JSON.stringify({ type: "assistant", timestamp: "2026-12-26T07:40", message: { content: [{ type: "tool_use", name, input }] } });
const say = (text) => JSON.stringify({ type: "assistant", timestamp: "2026-12-26T07:40", message: { content: [{ type: "text", text }] } });
const SPLIT = "**What was split badly so far**\n- One agent got 16 tasks at once.\n\nShould the build run in these two lanes once your emails have gone out?";

test("speaks on a named fault, also when the answer ends with a question about something else (26 Dec)", () => {
  assert.equal(named(SPLIT), "**What was split badly so far**");
  assert.ok(named("**My mistake:** I told you that you had to approve it."));
  assert.ok(named("**Waste so far:** about 40M tokens."));
});

test("stays silent on a plain bug, a denial, a quote, a fault with its fix, and a question about the fix", () => {
  for (const a of ["Nothing has failed.", "One test failed; it's fixed.", "No, I didn't mean it was handed out badly.", "> my mistake\nDone.",
    "**Waste watch:** this chat was much leaner than the first one.", "My mistake: the fix is on the roadmap.",
    "My mistake. OK to add a line to the rules?\n\nStart the build now?", "I should have seen that coming. Should I have Auto-fix turned off? Yes, or leave it on."]) assert.equal(named(a), "", a);
});

test("a change in this turn counts, one before his message doesn't", () => {
  assert.equal(acted([user("a"), call("Edit", {}), say("ok")].join("\n")), true);
  assert.equal(acted([user("a"), call("Bash", { command: "git commit -m x" }), say("ok")].join("\n")), true);
  assert.equal(acted([user("a"), call("Edit", {}), user("b"), call("Bash", { command: "git log" }), say("ok")].join("\n")), false);
});

test("as a hook: blocks once with the sentence, never when it already spoke", () => {
  const file = join(mkdtempSync(join(tmpdir(), "stop-")), "t.jsonl");
  writeFileSync(file, [user("how is it split?"), call("Read", {}), say(SPLIT)].join("\n"));
  const run = (more) => spawnSync(process.execPath, [hook], { encoding: "utf8", input: JSON.stringify({ hook_event_name: "Stop", transcript_path: file, last_assistant_message: SPLIT, ...more }) }).stdout;
  const out = JSON.parse(run({}));
  assert.equal(out.decision, "block");
  assert.match(out.reason, /split badly/);
  assert.equal(run({ stop_hook_active: true }), "");
  assert.equal(turns(`${user("a")}\n${say("one")}\n${say("two")}`, "2026-12-26")[0].answer, "two");
});
