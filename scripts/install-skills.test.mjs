// Run: node --test scripts/install-skills.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { installSkills } from "./install-skills.mjs";

const repoSkills = join(dirname(fileURLToPath(import.meta.url)), "..", "skills");

test("links each skill, is safe to run twice, and never overwrites something else", () => {
  const skills = mkdtempSync(join(tmpdir(), "skills-src-"));
  for (const n of ["a", "b"]) { mkdirSync(join(skills, n)); writeFileSync(join(skills, n, "SKILL.md"), "x"); }
  mkdirSync(join(skills, "not-a-skill"));
  const target = join(mkdtempSync(join(tmpdir(), "skills-dst-")), "skills");
  assert.deepEqual(installSkills(skills, target).map((r) => r.status), ["linked", "linked"]);
  assert.equal(readFileSync(join(target, "a", "SKILL.md"), "utf8"), "x");
  assert.deepEqual(installSkills(skills, target).map((r) => r.status), ["already linked", "already linked"]);
  const other = join(mkdtempSync(join(tmpdir(), "skills-dst-")), "skills");
  mkdirSync(join(other, "a"), { recursive: true });
  assert.match(installSkills(skills, other)[0].status, /^SKIPPED/);
  assert.ok(existsSync(join(other, "b")));
});

test("every skill in the repo has a name matching its folder and a one-line description", () => {
  for (const n of ["start-task", "finish-task", "hand-off", "log-decision"]) {
    const md = readFileSync(join(repoSkills, n, "SKILL.md"), "utf8");
    assert.match(md, new RegExp(`^---\\nname: ${n}\\ndescription: .{40,300}\\n---\\n`));
  }
});
