// Run: node --test hooks/scope-reminder.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const script = join(dirname(fileURLToPath(import.meta.url)), "scope-reminder.mjs");
const run = (prompt, event = "UserPromptSubmit") =>
  spawnSync("node", [script], { input: JSON.stringify({ hook_event_name: event, prompt }), encoding: "utf8" }).stdout;

test("reminds on an ask from Asa, in about 30 words", () => {
  const out = JSON.parse(run("can you help with my VAT form?"));
  const text = out.hookSpecificOutput.additionalContext;
  assert.match(text, /DEV-29/);
  assert.ok(text.split(/\s+/).length <= 35);
});

test("silent for a build chat brief, an app event, an empty prompt and other events", () => {
  assert.equal(run("Background (from the session that started this one): build stage 2"), "");
  assert.equal(run("<side-sessions-event>a session finished</side-sessions-event>"), "");
  assert.equal(run(""), "");
  assert.equal(run("hello", "PreCompact"), "");
});
