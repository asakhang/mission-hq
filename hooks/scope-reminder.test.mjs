// Run: node --test hooks/scope-reminder.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const script = join(dirname(fileURLToPath(import.meta.url)), "scope-reminder.mjs");
const dir = mkdtempSync(join(tmpdir(), "scope-test-"));
const run = (prompt, transcript, event = "UserPromptSubmit") =>
  spawnSync("node", [script], { input: JSON.stringify({ hook_event_name: event, prompt, transcript_path: transcript }), encoding: "utf8" }).stdout;

test("reminds on an ask, with the chat's real size, in about 50 words", () => {
  const t = join(dir, "t.jsonl");
  writeFileSync(t, JSON.stringify({ type: "user" }) + "\n" +
    JSON.stringify({ type: "assistant", message: { usage: { input_tokens: 5, cache_read_input_tokens: 240000, cache_creation_input_tokens: 9995 } } }) + "\n");
  const ctx = JSON.parse(run("can you help with my VAT form?", t)).hookSpecificOutput.additionalContext;
  assert.match(ctx, /DEV-29/);
  assert.match(ctx, /You carry 250k tokens a message/);
  assert.ok(ctx.split(/\s+/).length <= 55);
});

test("still reminds, without a size, when the transcript can't be read", () => {
  const ctx = JSON.parse(run("next stage", join(dir, "missing.jsonl"))).hookSpecificOutput.additionalContext;
  assert.match(ctx, /DEV-29/);
  assert.doesNotMatch(ctx, /You carry/);
});

test("silent for a build chat brief, an app event, an empty prompt and other events", () => {
  assert.equal(run("Background (from the session that started this one): build stage 2"), "");
  assert.equal(run("<side-sessions-event>a session finished</side-sessions-event>"), "");
  assert.equal(run(""), "");
  assert.equal(run("hello", undefined, "PreCompact"), "");
});
