// The end of a task in one command: refresh and check the code map, run the project's tests once, show the diff size, list new files with no top comment.
//
// Usage (run from the project's root, or give --root):
//   node ~/.claude/mission-hq/scripts/finish.mjs --test "npm test" [--map docs/CODE-MAP.md] [--base origin/main] [--no-test] [--no-map]
// Exits non-zero when the map check, the tests or the top-comment check fail.
import { existsSync, readFileSync } from "node:fs";
import { join, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { arg, flag, run, lastLines } from "./cli.mjs";
import { fileDescription } from "./code-map.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const SOURCE = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".py"]);
const SUMMARY = /^([#ℹ]\s*(tests|pass|fail|skipped|duration)\b|\s*(Tests?|Test Files|Test Suites)\b.*\d|=+ .*(passed|failed).* =+|\d+ (passing|failing|passed|failed))/i;

// The pass/fail summary of a test run: summary lines on a pass, the last `n` lines of output on a failure.
export function summarizeTests(code, output, n = 40) {
  if (code !== 0) return { ok: false, text: lastLines(output, n).split("\n").map((l) => (l.length > 240 ? l.slice(0, 240) + " [line cut]" : l)).join("\n") };
  const lines = output.split(/\r?\n/).filter((l) => SUMMARY.test(l)).slice(-8).map((l) => l.trim());
  return { ok: true, text: lines.join("\n") };
}

// New source files (tests and type stubs left out) whose first lines hold no comment saying what the file is for.
export function filesWithoutTopComment(files, read) {
  return files.filter((f) => SOURCE.has(extname(f)) && !/\.(test|spec)\.|\.d\.ts$/.test(f) && !fileDescription(read(f) ?? "x"));
}

// New files on this branch: added since `base`, plus staged or untracked ones not yet committed.
function newFiles(root, base) {
  const names = new Set();
  const committed = run("git", ["diff", "--name-only", "--diff-filter=A", `${base}...`], { cwd: root });
  if (committed.code === 0) committed.out.split("\n").map((s) => s.trim()).filter(Boolean).forEach((f) => names.add(f));
  const status = run("git", ["status", "--porcelain", "--untracked-files=all"], { cwd: root });
  for (const l of status.out.split("\n")) if (/^(A |AM|\?\?)/.test(l)) names.add(l.slice(3).trim());
  return [...names];
}

function main() {
  const argv = process.argv.slice(2);
  const root = arg(argv, "--root", ".");
  const base = arg(argv, "--base", "origin/main");
  const mapArg = arg(argv, "--map", null);
  const testCmd = arg(argv, "--test", null);
  const failed = [];

  // 1. Code map: the project's own script if it has one, else the one next to this file when --map is given.
  const own = join(root, "scripts/code-map.mjs");
  const mapScript = existsSync(own) ? own : mapArg ? join(HERE, "code-map.mjs") : null;
  if (flag(argv, "--no-map") || !mapScript) console.log("code map: skipped (no scripts/code-map.mjs and no --map)");
  else {
    const mapFlags = ["--root", root, ...(mapArg ? ["--map", mapArg] : [])];
    const gen = run("node", [mapScript, ...mapFlags]);
    const chk = run("node", [mapScript, ...mapFlags, "--check"]);
    console.log(`code map: ${chk.code === 0 ? "OK, regenerated" : "FAILED"}\n  ${lastLines(chk.code === 0 ? gen.out : chk.out, 4).replace(/\n/g, "\n  ")}`);
    if (chk.code !== 0) failed.push("code map");
  }

  // 2. Tests, once.
  if (flag(argv, "--no-test")) console.log("tests: skipped (--no-test)");
  else if (!testCmd) console.log("tests: skipped (no --test \"<command>\" given; the project's CLAUDE.md names it)");
  else {
    const t0 = Date.now();
    const r = run(testCmd, [], { cwd: root, shell: true });
    const s = summarizeTests(r.code, r.out);
    console.log(`tests: ${s.ok ? "PASS" : "FAIL"} (${testCmd}, ${Math.round((Date.now() - t0) / 1000)}s)\n  ${s.text.replace(/\n/g, "\n  ")}`);
    if (!s.ok) failed.push("tests");
  }

  // 3. What changed.
  const stat = run("git", ["diff", "--stat", `${base}...`], { cwd: root });
  const dirty = run("git", ["status", "--porcelain"], { cwd: root }).out.trim();
  console.log(`diff vs ${base}:\n  ${(stat.code === 0 ? stat.out.trimEnd().replace(/^ +/gm, "") || "(no committed changes)" : `could not diff: ${lastLines(stat.out, 2)}`).replace(/\n/g, "\n  ")}`);
  if (dirty) console.log(`  note: ${dirty.split("\n").length} uncommitted change(s) not in the diff above`);

  // 4. New files with no top comment (B-8).
  const bad = filesWithoutTopComment(newFiles(root, base), (f) => (existsSync(join(root, f)) ? readFileSync(join(root, f), "utf8") : null));
  console.log(bad.length ? `new files with no top comment: ${bad.join(", ")}` : "new files with no top comment: none");
  if (bad.length) failed.push("top comments");

  console.log(failed.length ? `RESULT: FAILED (${failed.join(", ")})` : "RESULT: OK");
  process.exit(failed.length ? 1 : 0);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
