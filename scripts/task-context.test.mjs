// Run: node --test scripts/task-context.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { section, parseTasks, namedPaths, mapEntriesFor, buildReport } from "./task-context.mjs";

const script = join(dirname(fileURLToPath(import.meta.url)), "task-context.mjs");

const ROADMAP = `# Roadmap

## Waiting on Asa
- Approve the thing.
- Pick a colour.

## Next tasks
Intro line, not a task.

- **Build the lock screen.** In \`app/src/Lock.tsx\` and \`hooks/\`. Done = tests pass.
  **Hand-off:** the form is half done.
- **Second task.** Nothing named.

| Milestone | State |
|---|---|
| M0 | built |

## Later
- not a next task
`;

const MAP = `# Map

## Written part

- \`app/\`: the phone app. New screens go in \`app/src/\`.
- \`hooks/\`: Claude Code hooks.
- \`docs/\`: notes.

## Generated part

<!-- code-map:generated:start (run \`node scripts/code-map.mjs\`; do not edit by hand) -->

#### \`app/\`
- \`app/src/Lock.tsx\`: The lock screen.
  - \`Lock()\`: Checks the passcode.
- \`app/src/api.ts\`: Talking to the backend.

#### \`hooks/\`
- \`hooks/chat-size-limit.mjs\`: Stops a long chat.

<!-- code-map:generated:end -->
`;

test("sections and tasks: the list ends at a table, other sections are left out", () => {
  const tasks = parseTasks(section(ROADMAP, "Next tasks"));
  assert.equal(tasks.length, 2);
  assert.match(tasks[0], /Hand-off/);
  assert.equal(section(ROADMAP, "Nope"), null);
});

test("named paths: backticked words and slash paths, not URLs", () => {
  const n = namedPaths("Edit `app/src/Lock.tsx`, then hooks/ and see https://x.dev/a/b. Also `api.ts`.");
  assert.ok(n.includes("app/src/Lock.tsx") && n.includes("hooks/") && n.includes("api.ts"));
  assert.ok(!n.some((p) => p.includes("http")));
});

test("map entries: written lines and generated groups for what the task names only", () => {
  const e = mapEntriesFor("In `app/src/Lock.tsx` only", MAP);
  assert.equal(e.written.length, 1);
  assert.deepEqual(e.generated, ["- `app/src/Lock.tsx`: The lock screen.", "  - `Lock()`: Checks the passcode."]);
  assert.ok(!e.noneNamed);
  assert.ok(mapEntriesFor("Nothing named here", MAP).noneNamed);
});

test("generated lines are capped and the cut is said", () => {
  const e = mapEntriesFor("`app/`", MAP, 2);
  assert.match(e.generated.at(-1), /cut: 1 more/);
});

test("report: task, waiting list, map, and a long report is cut with a note", () => {
  const r = buildReport({ roadmap: ROADMAP, map: MAP });
  assert.match(r, /## Task 1 of 2 \(has a Hand-off note/);
  assert.match(r, /Approve the thing/);
  assert.match(r, /Lock\(\)/);
  assert.match(buildReport({ roadmap: ROADMAP, map: MAP, maxChars: 120 }), /\[cut: \d+ more lines of context\]/);
  assert.match(buildReport({ roadmap: ROADMAP, map: MAP, taskNumber: 9 }), /No task 9/);
  assert.match(buildReport({ roadmap: ROADMAP, map: null }), /map file not found/);
});

test("command line: reads the files under --root, fails clearly without a roadmap", () => {
  const root = mkdtempSync(join(tmpdir(), "task-context-"));
  mkdirSync(join(root, "docs"));
  writeFileSync(join(root, "docs/ROADMAP.md"), ROADMAP);
  writeFileSync(join(root, "docs/CODE-MAP.md"), MAP);
  const ok = spawnSync("node", [script, "--root", root, "--task", "2"], { encoding: "utf8" });
  assert.equal(ok.status, 0);
  assert.match(ok.stdout, /Task 2 of 2/);
  const bad = spawnSync("node", [script, "--root", join(root, "docs", "nowhere")], { encoding: "utf8" });
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /Roadmap not found/);
});
