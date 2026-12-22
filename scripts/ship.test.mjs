// Run: node --test scripts/ship.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { decide, prNumber } from "./ship.mjs";

const script = join(dirname(fileURLToPath(import.meta.url)), "ship.mjs");

test("merge only when there is at least one check and all are green", () => {
  assert.equal(decide([]).merge, false);
  assert.match(decide([]).reason, /no checks/);
  assert.equal(decide(undefined).merge, false);
  assert.equal(decide([{ name: "app", bucket: "pass" }, { name: "tools", bucket: "skipping" }]).merge, true);
  const d = decide([{ name: "app", bucket: "pass" }, { name: "tools", bucket: "fail" }, { name: "fns", bucket: "pending" }]);
  assert.equal(d.merge, false);
  assert.match(d.reason, /tools \(fail\), fns \(pending\)/);
});

test("the pull request number comes from its URL", () => {
  assert.equal(prNumber("https://github.com/asakhang/mission-hq/pull/25"), 25);
  assert.equal(prNumber("nonsense"), null);
});

test("command line: needs a title and a body file; refuses to ship from the base branch", () => {
  const usage = spawnSync("node", [script], { encoding: "utf8" });
  assert.equal(usage.status, 1);
  assert.match(usage.stderr, /Usage/);

  const root = mkdtempSync(join(tmpdir(), "ship-test-"));
  const git = (...a) => spawnSync("git", a, { cwd: root });
  git("init", "-q", "-b", "main");
  git("-c", "user.email=t@example.com", "-c", "user.name=t", "commit", "-q", "--allow-empty", "-m", "init");
  const r = spawnSync("node", [script, "--root", root, "--title", "T", "--body-file", "body.md"], { encoding: "utf8" });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /not a task branch/);
});
