// Ships a branch in one command: push, open the pull request, wait for checks once, merge only if every check is green.
//
// Usage (run from the project's root, or give --root):
//   node ~/.claude/mission-hq/scripts/ship.mjs --title "Title" --body-file pr-body.md [--base main] [--no-merge]
// Stops, without merging, when GitHub reports no checks or any check is not green. Exit 0 = opened (and merged unless --no-merge).
import { fileURLToPath } from "node:url";
import { arg, flag, run, lastLines } from "./cli.mjs";

// Whether to merge, from the JSON of `gh pr checks --json name,bucket`: only when there is at least one check and all passed or were skipped.
export function decide(checks) {
  if (!Array.isArray(checks) || checks.length === 0) return { merge: false, reason: "GitHub reports no checks on this pull request (a notes-only change, or CI is not running, e.g. a billing problem). Not merging." };
  const bad = checks.filter((c) => !["pass", "skipping"].includes(c.bucket));
  if (bad.length) return { merge: false, reason: `Not merging: ${bad.map((c) => `${c.name} (${c.bucket})`).join(", ")}.` };
  return { merge: true, reason: `All ${checks.length} checks are green.` };
}

// The pull request number at the end of its URL, or null.
export function prNumber(url) {
  const m = String(url).match(/\/pull\/(\d+)/);
  return m ? Number(m[1]) : null;
}

function stop(msg) {
  console.error(msg);
  process.exit(1);
}

function main() {
  const argv = process.argv.slice(2);
  const cwd = arg(argv, "--root", ".");
  const base = arg(argv, "--base", "main");
  const title = arg(argv, "--title", null);
  const bodyFile = arg(argv, "--body-file", null);
  const gh = (args) => run("gh", args, { cwd });
  if (!title || !bodyFile) stop('Usage: ship.mjs --title "<title>" --body-file <file> [--base main] [--no-merge]');

  const branch = run("git", ["branch", "--show-current"], { cwd }).out.trim();
  if (branch === base || !branch) stop(`On "${branch}", not a task branch. Nothing shipped.`);
  const dirty = run("git", ["status", "--porcelain"], { cwd }).out.trim();
  if (dirty) stop(`Uncommitted changes, commit them first:\n${lastLines(dirty, 10)}`);

  const push = run("git", ["push", "-u", "origin", "HEAD"], { cwd });
  if (push.code !== 0) stop(`Push failed:\n${lastLines(push.out, 10)}`);
  console.log(`pushed ${branch}`);

  // Reuse an open pull request for this branch rather than failing on a second create.
  let url;
  const existing = gh(["pr", "view", "--json", "url,state"]);
  if (existing.code === 0 && JSON.parse(existing.out).state === "OPEN") url = JSON.parse(existing.out).url;
  else {
    const created = gh(["pr", "create", "--base", base, "--title", title, "--body-file", bodyFile]);
    if (created.code !== 0) stop(`Opening the pull request failed:\n${lastLines(created.out, 10)}`);
    url = lastLines(created.out, 1);
  }
  console.log(`pull request: ${url}`);
  const n = prNumber(url);
  if (flag(argv, "--no-merge")) { console.log("stopped after opening (--no-merge)."); return; }
  if (!n) stop(`Could not read a pull request number from "${url}". Not merging.`);

  // GitHub can take a few seconds to register checks on a new pull request, so retry the watch while it says there are none.
  for (let i = 0; i < 4; i++) {
    const w = gh(["pr", "checks", String(n), "--watch", "--interval", "15"]);
    if (!/no checks reported/i.test(w.out)) { console.log(lastLines(w.out, 12)); break; }
    if (i < 3) run("node", ["-e", "setTimeout(()=>{},15000)"]);
  }
  const res = gh(["pr", "checks", String(n), "--json", "name,bucket"]);
  let checks = [];
  try { checks = JSON.parse(res.out || "[]"); } catch { checks = []; }
  const d = decide(checks);
  if (!d.merge) stop(`${d.reason}\n${url}`);
  console.log(d.reason);
  const merged = gh(["pr", "merge", String(n), "--merge"]);
  if (merged.code !== 0) stop(`Merge failed:\n${lastLines(merged.out, 10)}\n${url}`);
  console.log(`merged ${url}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
