// Run: node --test scripts/code-map.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { fileDescription, exportedFunctions, missingFolders, START, END } from "./code-map.mjs";

const script = join(dirname(fileURLToPath(import.meta.url)), "code-map.mjs");
const cli = (root, ...args) => spawnSync("node", [script, "--root", root, ...args], { encoding: "utf8" });

function project() {
  const root = mkdtempSync(join(tmpdir(), "code-map-test-"));
  mkdirSync(join(root, "app/src"), { recursive: true });
  mkdirSync(join(root, "app/node_modules/x"), { recursive: true });
  mkdirSync(join(root, "docs"));
  mkdirSync(join(root, ".github"));
  writeFileSync(join(root, "app/src/api.ts"), "// Talking to the backend.\n// More detail.\nimport x from 'y';\n// Sends one message.\nexport async function send(a: string) {}\nexport const noDoc = () => 1;\n");
  writeFileSync(join(root, "app/src/api.test.ts"), "// a test\nexport function t() {}\n");
  writeFileSync(join(root, "app/node_modules/x/i.js"), "// not ours\n");
  writeFileSync(join(root, "docs/CODE-MAP.md"), `# Map\n\n- \`app/\`: the app\n- \`docs/\`: notes\n\n${START}\n${END}\n`);
  return root;
}

test("file description: first real comment line, skipping shebang and directives", () => {
  assert.equal(fileDescription("#!/usr/bin/env node\n// eslint-disable\n// Does the thing.\nx()"), "Does the thing.");
  assert.equal(fileDescription("/**\n * Block style.\n */\nx()"), "Block style.");
  assert.equal(fileDescription('"""Sort posts (python).\n\nMore."""\n'), "Sort posts (python).");
  assert.equal(fileDescription("import a from 'a';\n// late comment"), null);
});

test("exported functions get the comment directly above them", () => {
  const f = exportedFunctions("// Adds.\nexport function add() {}\n\nexport const mul = (a, b) => a * b;\n/** Subtracts. */\nexport async function sub() {}");
  assert.deepEqual(f, [{ name: "add", description: "Adds." }, { name: "mul", description: null }, { name: "sub", description: "Subtracts." }]);
});

test("generate fills the map from comments, leaving out tests, node_modules and hidden folders", () => {
  const root = project();
  assert.equal(cli(root).status, 0);
  const map = readFileSync(join(root, "docs/CODE-MAP.md"), "utf8");
  assert.match(map, /`app\/src\/api.ts`: Talking to the backend\./);
  assert.match(map, /`send\(\)`: Sends one message\./);
  assert.match(map, /`noDoc\(\)`: \(no description\)/);
  assert.doesNotMatch(map, /api\.test|node_modules|\.github/);
  assert.match(map, /- `app\/`: the app/); // the written part is untouched
});

test("check passes after generating, fails when the map is stale", () => {
  const root = project();
  cli(root);
  assert.equal(cli(root, "--check").status, 0);
  writeFileSync(join(root, "app/src/api.ts"), "// Changed purpose.\n");
  const r = cli(root, "--check");
  assert.equal(r.status, 1);
  assert.match(r.stderr, /out of date/);
});

test("check fails when a top-level folder has no entry in the written part", () => {
  const root = project();
  mkdirSync(join(root, "workers"));
  writeFileSync(join(root, "workers/w.py"), "# A worker.\n");
  cli(root);
  const r = cli(root, "--check");
  assert.equal(r.status, 1);
  assert.match(r.stderr, /workers\//);
  // a mention only in the generated part does not count
  assert.deepEqual(missingFolders(`x\n${START}\n\`workers/\`\n${END}\n`, ["workers"]), ["workers"]);
});

test("check fails when the map is missing; running without a map creates one", () => {
  const root = mkdtempSync(join(tmpdir(), "code-map-test-"));
  assert.equal(cli(root, "--check").status, 1);
  assert.equal(cli(root).status, 0);
  assert.match(readFileSync(join(root, "docs/CODE-MAP.md"), "utf8"), /Generated part/);
});
