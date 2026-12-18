// Run: node --test scripts/finish.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { summarizeTests, filesWithoutTopComment } from "./finish.mjs";

const script = join(dirname(fileURLToPath(import.meta.url)), "finish.mjs");
const git = (root, ...args) => spawnSync("git", args, { cwd: root, encoding: "utf8" });

test("a pass prints the summary lines, a failure prints the last lines only", () => {
  const pass = summarizeTests(0, "lots\nof\noutput\n# tests 5\n# pass 5\n# fail 0\n");
  assert.ok(pass.ok);
  assert.equal(pass.text, "# tests 5\n# pass 5\n# fail 0");
  assert.equal(summarizeTests(0, "ℹ tests 5\nℹ pass 5\nℹ duration_ms 9\n").text, "ℹ tests 5\nℹ pass 5\nℹ duration_ms 9");
  const out = Array.from({ length: 100 }, (_, i) => `line ${i}`).join("\n");
  const fail = summarizeTests(1, out, 40);
  assert.ok(!fail.ok);
  assert.equal(fail.text.split("\n").length, 40);
  assert.match(fail.text, /line 99$/);
  assert.match(summarizeTests(1, "x".repeat(500)).text, /\[line cut\]$/);
});

test("new files without a top comment are found; tests and non-source files are not asked", () => {
  const files = { "a.mjs": "// Does a.\nx()", "b.mjs": "x()", "b.test.mjs": "x()", "c.md": "x" };
  assert.deepEqual(filesWithoutTopComment(Object.keys(files), (f) => files[f]), ["b.mjs"]);
});

// A throwaway repo: `main` with one commit, then a task branch with whatever the test adds.
function repo() {
  const root = mkdtempSync(join(tmpdir(), "finish-test-"));
  git(root, "init", "-q", "-b", "main");
  git(root, "config", "user.email", "t@example.com");
  git(root, "config", "user.name", "t");
  writeFileSync(join(root, "README.md"), "hi\n");
  git(root, "add", "."); git(root, "commit", "-qm", "init");
  git(root, "checkout", "-qb", "task");
  return root;
}
const finish = (root, ...args) => spawnSync("node", [script, "--root", root, "--base", "main", ...args], { encoding: "utf8" });

test("command line: all good exits 0 and shows diff and test summary", () => {
  const root = repo();
  writeFileSync(join(root, "ok.mjs"), "// Fine.\nexport const a = 1;\n");
  git(root, "add", "."); git(root, "commit", "-qm", "add");
  const r = finish(root, "--test", `node -e "console.log('# pass 3')"`);
  assert.equal(r.status, 0, r.stdout);
  assert.match(r.stdout, /tests: PASS/);
  assert.match(r.stdout, /# pass 3/);
  assert.match(r.stdout, /ok\.mjs/);
  assert.match(r.stdout, /RESULT: OK/);
});

test("command line: a failing test and a new file with no comment both fail the run", () => {
  const root = repo();
  writeFileSync(join(root, "bare.mjs"), "export const a = 1;\n");
  const r = finish(root, "--test", `node -e "console.log('boom here'); process.exit(1)"`);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /tests: FAIL/);
  assert.match(r.stdout, /boom here/);
  assert.match(r.stdout, /no top comment: bare\.mjs/);
  assert.match(r.stdout, /RESULT: FAILED \(tests, top comments\)/);
});

test("command line: the code map is regenerated and checked when the project has the script or --map", () => {
  const root = repo();
  mkdirSync(join(root, "docs"));
  const START = "<!-- code-map:generated:start (run `node scripts/code-map.mjs`; do not edit by hand) -->";
  writeFileSync(join(root, "docs/CODE-MAP.md"), `# Map\n\n- \`docs/\`: notes\n\n${START}\n<!-- code-map:generated:end -->\n`);
  const ok = finish(root, "--no-test", "--map", "docs/CODE-MAP.md");
  assert.match(ok.stdout, /code map: OK/);
  mkdirSync(join(root, "extra"));
  writeFileSync(join(root, "extra/x.mjs"), "// X.\n");
  const bad = finish(root, "--no-test", "--map", "docs/CODE-MAP.md");
  assert.equal(bad.status, 1);
  assert.match(bad.stdout, /code map: FAILED[\s\S]*extra\//);
  assert.match(finish(root, "--no-test").stdout, /code map: skipped/);
});
