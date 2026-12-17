// Run: node --test hooks/handover-reminder.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const script = join(dirname(fileURLToPath(import.meta.url)), "handover-reminder.mjs");
const dir = mkdtempSync(join(tmpdir(), "handover-test-"));
const MB = 1024 * 1024;

function run(event, transcript, session = "s1") {
  const r = spawnSync("node", [script], {
    input: JSON.stringify({ hook_event_name: event, transcript_path: transcript, session_id: session }),
    env: { ...process.env, HANDOVER_STATE_DIR: dir },
    encoding: "utf8",
  });
  return r.stdout;
}
function transcript(name, bytes) {
  const p = join(dir, name);
  writeFileSync(p, Buffer.alloc(bytes, "a"));
  return p;
}

test("silent small, reminds at 2 MB, silent until 4 MB, then again", () => {
  assert.equal(run("UserPromptSubmit", transcript("t.jsonl", 100 * 1024)), "");
  const first = run("UserPromptSubmit", transcript("t.jsonl", 2 * MB + 10));
  assert.match(first, /DEV-13/);
  assert.match(first, /UserPromptSubmit/);
  assert.equal(run("UserPromptSubmit", transcript("t.jsonl", 3 * MB)), "");
  assert.match(run("UserPromptSubmit", transcript("t.jsonl", 4 * MB + 10)), /DEV-13/);
  assert.equal(run("UserPromptSubmit", transcript("t.jsonl", 5 * MB)), "");
});

test("another chat has its own count", () => {
  assert.match(run("UserPromptSubmit", transcript("u.jsonl", 2 * MB + 1), "s2"), /DEV-13/);
});

test("PreCompact always reminds", () => {
  assert.match(run("PreCompact", transcript("v.jsonl", 10), "s3"), /DEV-13/);
});

test("bad input stays silent", () => {
  assert.equal(run("UserPromptSubmit", join(dir, "missing.jsonl"), "s4"), "");
});
