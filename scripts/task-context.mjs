// Prints what the start-task skill needs in one block: the next roadmap task, "Waiting on Asa", what he asked for and can't use yet, and the code-map entries for what the task names.
//
// Usage (run from the project's root, or give --root):
//   node ~/.claude/mission-hq/scripts/task-context.mjs [--roadmap docs/ROADMAP.md] [--map docs/CODE-MAP.md] [--task 1] [--max-chars 7500]
// Only what Asa asked for and can't use yet, oldest first (for the start of a day or a turn): add --open. Read the roadmap from git instead of this folder: --ref origin/main
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { arg, cap, flag, run } from "./cli.mjs";
import { splitMap } from "./code-map.mjs";

const WISHES = "Asked for, not usable yet";

// The lines of one `## Heading` section of a markdown file (up to the next `## `), or null if there is no such heading.
export function section(md, title) {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const start = lines.findIndex((l) => new RegExp(`^##\\s+${title}\\b`, "i").test(l));
  if (start < 0) return null;
  let end = lines.findIndex((l, i) => i > start && /^##\s/.test(l));
  if (end < 0) end = lines.length;
  return lines.slice(start + 1, end);
}

// The tasks in a list: each starts at a top-level `- ` or `1. ` line and runs over its indented lines; a table or heading ends the list.
export function parseTasks(sectionLines) {
  const tasks = [];
  let cur = null;
  for (const l of sectionLines) {
    if (/^([-*]|\d+\.)\s/.test(l)) { cur = [l]; tasks.push(cur); }
    else if (cur && (/^\s+\S/.test(l) || !l.trim())) cur.push(l);
    else if (l.trim()) cur = null;
  }
  return tasks.map((t) => t.join("\n").trim());
}

// What Asa asked for and can't use yet, oldest first, lines without a date on top; null when the roadmap has no such section.
export function openWishes(roadmap) {
  const lines = section(roadmap, WISHES);
  if (!lines) return null;
  const date = (t) => t.match(/^(?:[-*]|\d+\.)\s+\**(\d{4}-\d{2}-\d{2})\b/)?.[1] ?? "";
  return parseTasks(lines).sort((a, b) => date(a).localeCompare(date(b)));
}

// That list as text; a missing section is said, so an absent list never looks like an empty one.
export function wishesText(roadmap) {
  const wishes = openWishes(roadmap);
  if (!wishes) return `## ${WISHES}\nThis roadmap has no "## ${WISHES}" section: add it (B-4).`;
  return `## ${WISHES} (${wishes.length}, oldest first)\n${wishes.join("\n") || "(nothing open)"}`;
}

// The file and folder names a piece of text mentions: backticked words and anything with a slash in it.
export function namedPaths(text) {
  const found = new Set();
  for (const m of text.matchAll(/`([^`\s]+)`/g)) found.add(m[1]);
  for (const m of text.matchAll(/(?:^|[\s(])([\w.@-]+\/[\w./@-]*)/g)) found.add(m[1]);
  return [...found]
    .map((p) => p.replace(/^\.\//, "").replace(/[.,;:)]+$/, ""))
    .filter((p) => p && !/^https?:|:\/\//.test(p));
}

// The written-part entries of the map, one per `- \`folder/\`: ...` bullet with its continuation lines.
export function writtenEntries(mapText) {
  const parts = splitMap(mapText);
  const written = (parts ? parts.before : mapText).split("\n");
  const out = [];
  for (let i = 0; i < written.length; i++) {
    const m = written[i].match(/^- `([^`]+)`/);
    if (!m) continue;
    const lines = [written[i]];
    while (i + 1 < written.length && /^\s+\S/.test(written[i + 1])) lines.push(written[++i]);
    out.push({ path: m[1], text: lines.join("\n") });
  }
  return out;
}

// The generated-part groups: one per source file, its line plus the indented exported-function lines under it.
export function generatedGroups(mapText) {
  const parts = splitMap(mapText);
  if (!parts) return [];
  const groups = [];
  for (const l of parts.generated.split("\n")) {
    const m = l.match(/^- `([^`]+)`/);
    if (m) groups.push({ path: m[1], lines: [l] });
    else if (/^\s+- /.test(l) && groups.length) groups.at(-1).lines.push(l);
  }
  return groups;
}

// Which map entries a task touches: written entries and generated file groups for each named path.
export function mapEntriesFor(taskText, mapText, maxGenerated = 40) {
  const names = namedPaths(taskText);
  const entries = writtenEntries(mapText);
  const groups = generatedGroups(mapText);
  const written = entries.filter((e) => names.some((n) => {
    const nn = n.endsWith("/") ? n : n + "/";
    return nn.startsWith(e.path) || e.path.startsWith(nn);
  }));
  const hit = groups.filter((g) => names.some((n) => g.path === n || g.path.startsWith(n.replace(/\/?$/, "/")) || (!n.includes("/") && g.path.endsWith("/" + n))));
  const lines = hit.flatMap((g) => g.lines);
  const shown = lines.slice(0, maxGenerated);
  if (lines.length > shown.length) shown.push(`[cut: ${lines.length - shown.length} more lines; name a deeper folder or file in the task to see them]`);
  return { written, generated: shown, names, noneNamed: !written.length && !hit.length };
}

// The whole report as text; `opts` holds the file contents and the task number.
export function buildReport({ roadmap, map, taskNumber = 1, maxChars = 7500 }) {
  const out = [];
  const next = section(roadmap, "Next tasks");
  const tasks = next ? parseTasks(next) : [];
  const task = tasks[taskNumber - 1];
  if (!task) out.push(`## Task\nNo task ${taskNumber} under "Next tasks" (${tasks.length} found).`);
  else {
    const handoff = /hand-?off/i.test(task) ? " (has a Hand-off note: start there)" : "";
    out.push(`## Task ${taskNumber} of ${tasks.length}${handoff}\n${cap(task, 2500, "the task")}`);
  }
  const waiting = section(roadmap, "Waiting on Asa");
  const wl = waiting ? waiting.filter((l) => l.trim()).join("\n") : "";
  out.push(`## Waiting on Asa\n${wl ? cap(wl, 1000, "the list") : "(nothing listed)"}`);
  out.push(cap(wishesText(roadmap), 1500, "the list (see all: --open)"));
  if (map === null) out.push("## Code map\n(map file not found)");
  else if (task) {
    const e = mapEntriesFor(task, map);
    if (e.noneNamed) out.push(`## Code map\nThe task names no folder or file the map knows. Written part, all entries:\n${cap(writtenEntries(map).map((x) => x.text).join("\n"), 1800, "the written part")}`);
    else out.push(`## Code map (what the task names)\n${[...e.written.map((x) => x.text), ...e.generated].join("\n")}`);
  }
  return cap(out.join("\n\n"), maxChars, "context");
}

function main() {
  const argv = process.argv.slice(2);
  const root = arg(argv, "--root", ".");
  const roadmapFile = arg(argv, "--roadmap", "docs/ROADMAP.md");
  const roadmapPath = join(root, roadmapFile);
  const mapPath = join(root, arg(argv, "--map", "docs/CODE-MAP.md"));
  const ref = arg(argv, "--ref", null);
  if (flag(argv, "--ref") && !ref) { console.error("--ref needs a branch or commit, like: --ref origin/main"); process.exit(1); }
  const fromGit = ref && run("git", ["show", `${ref}:./${roadmapFile.replace(/\\/g, "/")}`], { cwd: root });
  if (fromGit && fromGit.code) { console.error(`Can't read ${roadmapFile} at ${ref} (git wants the exact capitals): ${fromGit.out.trim()}`); process.exit(1); }
  if (!ref && !existsSync(roadmapPath)) { console.error(`Roadmap not found: ${roadmapPath}. Pass --roadmap <file> (the project's CLAUDE.md says where it is).`); process.exit(1); }
  const roadmap = fromGit ? fromGit.out : readFileSync(roadmapPath, "utf8");
  if (flag(argv, "--open")) return console.log(wishesText(roadmap));
  const map = existsSync(mapPath) ? readFileSync(mapPath, "utf8").replace(/\r\n/g, "\n") : null;
  console.log(buildReport({
    roadmap,
    map,
    taskNumber: Number(arg(argv, "--task", "1")) || 1,
    maxChars: Number(arg(argv, "--max-chars", "7500")) || 7500,
  }));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
