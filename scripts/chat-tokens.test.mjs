// Run: node --test scripts/chat-tokens.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, findTranscript, helperTranscripts, steps, totals } from "./chat-tokens.mjs";

const script = join(dirname(fileURLToPath(import.meta.url)), "chat-tokens.mjs");

// One assistant line of chat `session`: r = read from cache, w = written to cache, o = output.
const line = (id, r, w, o, session = "s1") => JSON.stringify({ type: "assistant", sessionId: session, message: { id, content: "SECRET TEXT", usage: { input_tokens: 0, cache_read_input_tokens: r, cache_creation_input_tokens: w, output_tokens: o } } });

// A Claude config folder with one project folder for `folder`, holding the given transcripts (oldest first).
function config(folder, files) {
  const root = mkdtempSync(join(tmpdir(), "chat-tokens-test-"));
  const dir = join(root, "projects", resolve(folder).replace(/[^a-zA-Z0-9]/g, "-"));
  mkdirSync(dir, { recursive: true });
  Object.entries(files).forEach(([name, text], i) => {
    writeFileSync(join(dir, name), text);
    utimesSync(join(dir, name), 1000 + i, 1000 + i);
  });
  return { root, dir, projects: join(root, "projects") };
}
function run(args, env) {
  const clean = { ...process.env, ...env };
  if (!env.CLAUDE_CODE_SESSION_ID) delete clean.CLAUDE_CODE_SESSION_ID;
  return spawnSync("node", [script, ...args], { encoding: "utf8", env: clean });
}

test("each message id counts once, with its last usage", () => {
  const t = totals([steps([line("a", 0, 90_000, 5), line("a", 0, 90_000, 1000), line("b", 90_000, 10_000, 1000)].join("\n"), "s1").own]);
  assert.deepEqual(t, { steps: 2, processed: 192_000, fresh: 102_000, average: 95_000, largest: 100_000 });
});

test("user lines, half-written lines and the app's own zero-token messages are not steps", () => {
  const text = [line("a", 100, 0, 1), line("app", 0, 0, 0), '{"type":"user","message":{"usage":{"input_tokens":9}}}', line("b", 1, 1, 1).slice(0, -5)].join("\n");
  assert.deepEqual([...steps(text, "s1").own.keys()], ["a"]);
});

test("no steps gives zeros, not NaN", () => {
  assert.equal(describe(totals([steps("", "s1").own])), "0 steps, 0 tokens processed, 0 new, 0 average per step, 0 largest step");
});

test("an id in both the chat and a helper counts once in the total", () => {
  assert.equal(totals([steps(line("a", 10, 0, 1), "s1").own, steps([line("a", 10, 0, 1), line("b", 20, 0, 1)].join("\n"), "s1").own]).steps, 2);
});

test("a fork counts its own steps, not the ones copied from its parent, for the chat and its helpers", () => {
  const c = config(".", { "fork.jsonl": [line("a", 0, 90_000, 1000, "parent"), line("b", 90_000, 5_000, 1000, "fork")].join("\n"), "idle.jsonl": line("a", 0, 90_000, 1000, "parent") });
  mkdirSync(join(c.dir, "fork", "subagents"), { recursive: true });
  writeFileSync(join(c.dir, "fork", "subagents", "agent-1.jsonl"), line("h", 0, 40_000, 1000, "parent"));
  const fork = run([join(c.dir, "fork.jsonl")], { CLAUDE_CONFIG_DIR: c.root });
  assert.match(fork.stdout, /^transcript: fork\.jsonl\nnot counted: 1 steps copied .*\ntotal: 1 steps, 96K tokens processed, 6K new, /);
  assert.match(run([join(c.dir, "idle.jsonl")], { CLAUDE_CONFIG_DIR: c.root }).stdout, /\ntotal: 0 steps, 0 tokens processed, 0 new, /);
});

test("numbers are written in K and M, new tokens always to the nearest K", () => {
  assert.match(describe({ steps: 3, processed: 27_540_000, fresh: 1_104_400, average: 210_400, largest: 999 }), /^3 steps, 27\.5M tokens processed, 1,104K new, 210K average per step, 999 largest step$/);
});

test("finds the running chat's own transcript first, else the folder's newest, else nothing", () => {
  const c = config("some/app.x", { "old.jsonl": "", "new.jsonl": "", "notes.txt": "" });
  assert.equal(findTranscript(c.projects, "some/app.x", null), join(c.dir, "new.jsonl"));
  assert.equal(findTranscript(c.projects, "elsewhere", "old"), join(c.dir, "old.jsonl"));
  assert.equal(findTranscript(c.projects, "some/app.x", "gone"), join(c.dir, "new.jsonl"));
  assert.equal(findTranscript(c.projects, "elsewhere", null), null);
  assert.equal(findTranscript(join(c.root, "nope"), ".", "old"), null);
});

test("prints numbers for the chat, its helpers and the total, and never the chat's text", () => {
  const c = config(".", { "s1.jsonl": line("a", 0, 90_000, 1000) });
  assert.deepEqual(helperTranscripts(join(c.dir, "s1.jsonl")), []);
  const alone = run([], { CLAUDE_CONFIG_DIR: c.root });
  assert.match(alone.stdout, /^transcript: s1\.jsonl\ntotal: 1 steps, 91K tokens processed, 91K new, 90K average per step, 90K largest step\n$/);
  mkdirSync(join(c.dir, "s1", "subagents"), { recursive: true });
  writeFileSync(join(c.dir, "s1", "subagents", "agent-1.jsonl"), line("b", 40_000, 10_000, 1000));
  const both = run([join(c.dir, "s1.jsonl")], { CLAUDE_CONFIG_DIR: c.root });
  assert.match(both.stdout, /\nchat: 1 steps, 91K .*\nhelpers \(1\): 1 steps, 51K .*\ntotal: 2 steps, 142K tokens processed, 102K new, 70K average per step, 90K largest step\n$/);
  assert.doesNotMatch(alone.stdout + both.stdout, /SECRET/);
});

test("a missing transcript stops with an error", () => {
  const c = config("some/app", {});
  assert.equal(run([join(c.dir, "none.jsonl")], { CLAUDE_CONFIG_DIR: c.root }).status, 1);
  assert.match(run(["--folder", "elsewhere"], { CLAUDE_CONFIG_DIR: c.root }).stderr, /give its path/);
});
