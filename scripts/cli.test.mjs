// Run: node --test scripts/cli.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { arg, flag, run, lastLines, cap } from "./cli.mjs";

test("flags: value after the name, fallback when missing or when another flag follows", () => {
  const argv = ["--map", "m.md", "--no-test", "--test", "--x"];
  assert.equal(arg(argv, "--map", "d"), "m.md");
  assert.equal(arg(argv, "--root", "."), ".");
  assert.equal(arg(argv, "--test", null), null);
  assert.ok(flag(argv, "--no-test") && !flag(argv, "--nope"));
});

test("run: output and exit code of a program and of a shell command", () => {
  const ok = run("node", ["-e", "console.log('hi')"]);
  assert.deepEqual([ok.code, ok.out.trim()], [0, "hi"]);
  assert.equal(run("node -e \"process.exit(3)\"", [], { shell: true }).code, 3);
  assert.equal(run("no-such-program-xyz", []).code, 127);
});

test("lastLines and cap", () => {
  assert.equal(lastLines("a\n\nb\nc\n", 2), "b\nc");
  assert.equal(cap("short", 100), "short");
  const c = cap("one\ntwo\nthree\nfour", 9, "stuff");
  assert.match(c, /^one\ntwo\n\[cut: 2 more lines of stuff\]$/);
});
