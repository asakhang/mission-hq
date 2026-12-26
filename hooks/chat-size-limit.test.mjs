// Run: node --test hooks/chat-size-limit.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

// A PC can set limits of its own; the tests check the ones in the file.
for (const name of ["CHAT_SOFT_LIMIT_K", "CHAT_HARD_LIMIT_K", "CHAT_HELPER_LIMIT_K"]) delete process.env[name];
const { carryK, level } = await import("./chat-size-limit.mjs");

const script = join(dirname(fileURLToPath(import.meta.url)), "chat-size-limit.mjs");
const dir = mkdtempSync(join(tmpdir(), "size-limit-test-"));

// A transcript whose last assistant line used `k` thousand tokens (a few lines around it are noise).
function transcript(name, k) {
  const usage = (n) => JSON.stringify({ type: "assistant", message: { usage: { input_tokens: 10, cache_read_input_tokens: n - 10, cache_creation_input_tokens: 0 } } });
  const p = join(dir, name);
  writeFileSync(p, [usage(50_000), '{"type":"user"}', usage(k * 1000), '{"type":"tool_result"}'].join("\n") + "\n");
  return p;
}
function run(path, session = "s1", extra = {}) {
  const r = spawnSync("node", [script], {
    input: JSON.stringify({ hook_event_name: "PostToolUse", transcript_path: path, session_id: session, ...extra }),
    env: { ...process.env, CHAT_LIMIT_STATE_DIR: dir },
    encoding: "utf8",
  });
  return r.stdout;
}

test("reads the last turn's size from the transcript", () => {
  assert.equal(carryK(transcript("a.jsonl", 123)), 123);
  assert.equal(carryK(join(dir, "missing.jsonl")), 0);
});

test("levels: none below 350k, soft from 350k, hard from 550k", () => {
  assert.deepEqual([100, 349, 350, 549, 550, 700].map(level), [0, 0, 1, 1, 2, 2]);
});

test("silent below the soft limit", () => {
  assert.equal(run(transcript("b.jsonl", 300), "s-small"), "");
});

test("soft limit lets a chat finish its piece at full quality, names the hand-off, and speaks once", () => {
  const first = run(transcript("c.jsonl", 360), "s-soft");
  assert.match(first, /PostToolUse/);
  assert.match(first, /hand-off skill/);
  assert.match(first, /finish that piece at full quality/);
  assert.match(first, /never write less code or test less/);
  assert.equal(run(transcript("c.jsonl", 380), "s-soft"), "");
});

test("hard limit speaks after the soft one, once, and shows the user a message", () => {
  run(transcript("d.jsonl", 360), "s-hard");
  const hard = run(transcript("d.jsonl", 560), "s-hard");
  assert.match(hard, /HARD LIMIT/);
  assert.match(hard, /systemMessage/);
  assert.equal(run(transcript("d.jsonl", 400), "s-hard"), "");
});

test("a chat that jumps straight past both limits gets only the hard message", () => {
  assert.match(run(transcript("e.jsonl", 700), "s-jump"), /HARD LIMIT/);
});

test("another chat has its own count", () => {
  assert.match(run(transcript("f.jsonl", 360), "s-other"), /hand-off skill/);
});

test("a helper is measured by its own transcript, not its chat's, and is told once to report what is left", () => {
  mkdirSync(join(dir, "lead", "subagents"), { recursive: true });
  const lead = transcript("lead.jsonl", 100);
  transcript(join("lead", "subagents", "agent-big.jsonl"), 260);
  transcript(join("lead", "subagents", "agent-small.jsonl"), 240);
  const said = run(lead, "s-lead", { agent_id: "big" });
  assert.match(said, /what is left as a list/);
  assert.doesNotMatch(said, /hand-off skill/);
  assert.equal(run(lead, "s-lead", { agent_id: "big" }), "");
  assert.equal(run(lead, "s-lead", { agent_id: "small" }), "");
  // The helper's message doesn't use up the chat's own.
  assert.match(run(transcript("lead.jsonl", 360), "s-lead"), /hand-off skill/);
});

test("a helper without a transcript of its own, and other events, stay silent", () => {
  assert.equal(run(transcript("g.jsonl", 700), "s-agent", { agent_id: "x" }), "");
  assert.equal(run(transcript("g.jsonl", 700), "s-event", { hook_event_name: "UserPromptSubmit" }), "");
});

test("bad input stays silent", () => {
  assert.equal(run(join(dir, "missing.jsonl"), "s-bad"), "");
});
