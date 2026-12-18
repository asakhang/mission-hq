// Builds and checks the generated half of a project's code map (B-8): reusable in any project, no dependencies.
//
// Usage (run from the project's root):
//   node scripts/code-map.mjs            rewrite the generated part of docs/CODE-MAP.md
//   node scripts/code-map.mjs --check    CI: fail if a top-level folder has no entry in the map, or the generated part is stale
// Options: --root <dir> (default .), --map <file> (default docs/CODE-MAP.md), --ignore a,b (more folders to skip)
//
// The map file has two parts. The written part is by hand: an entry per top-level folder, written as `folder/`
// (what it owns, which parts may use it, where new things go). The generated part sits between the two marker
// comments below and is rebuilt from each source file's first comment and each exported function's comment.
// Another project uses this from its CI by checking out Mission HQ next to it:
//   - uses: actions/checkout@v4
//     with: { repository: asakhang/mission-hq, path: .mission-hq }
//   - run: node .mission-hq/scripts/code-map.mjs --check
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname, relative, extname } from "node:path";
import { fileURLToPath } from "node:url";

export const START = "<!-- code-map:generated:start (run `node scripts/code-map.mjs`; do not edit by hand) -->";
export const END = "<!-- code-map:generated:end -->";
const ALWAYS_SKIP = new Set(["node_modules", "dist", "build", "coverage", "out", "target", "__pycache__", "playwright-report", "test-results"]);
const SOURCE = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".py", ".sql"]);
const JS_LIKE = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"]);
const NOT_A_DESCRIPTION = /^\s*(@ts-|eslint|prettier|<reference|deno-lint|istanbul|c8 |#!|"use |'use |Run:)/i;
const NO_DESCRIPTION = "(no description)";

// Top-level folders worth a map entry: not hidden, not build output, not in `extraIgnore`.
export function topFolders(root, extraIgnore = []) {
  const skip = new Set([...ALWAYS_SKIP, ...extraIgnore]);
  return readdirSync(root, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith(".") && !skip.has(d.name))
    .map((d) => d.name)
    .sort();
}

// Source files under a folder, tests and type stubs left out (they are not "what exists where").
export function sourceFiles(dir, root, extraIgnore = []) {
  const skip = new Set([...ALWAYS_SKIP, ...extraIgnore]);
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name.startsWith(".") || skip.has(e.name) || /^(tests?|__tests__)$/.test(e.name)) continue;
      out.push(...sourceFiles(full, root, extraIgnore));
    } else if (SOURCE.has(extname(e.name)) && !/\.(test|spec)\.|\.d\.ts$/.test(e.name)) {
      out.push(relative(root, full).split("\\").join("/"));
    }
  }
  return out.sort();
}

// The text of a comment on one line (`// x`, `# x`, `-- x`, `/* x */`, `* x`), or null if the line is not a comment.
function commentText(line) {
  const t = line.trim();
  let m = t.match(/^(?:\/\/+|#(?!!)|--)\s?(.*)$/) || t.match(/^\/\*+\s?(.*?)(?:\*\/)?$/) || t.match(/^\*\s?(.*?)(?:\*\/)?$/);
  return m ? m[1].trim() : null;
}

// What a file says it is for: the first real line of the comment at the very top (after a shebang or "use strict").
export function fileDescription(src) {
  const lines = src.replace(/^\uFEFF/, "").split(/\r?\n/);
  let i = 0;
  while (i < lines.length && (!lines[i].trim() || /^(#!|\/\/\/ <reference|"use |'use )/.test(lines[i].trim()))) i++;
  const first = (lines[i] || "").trim();
  if (first.startsWith('"""')) return first.replace(/^"""\s*/, "").replace(/\s*"""$/, "") || (lines[i + 1] || "").trim() || null;
  for (; i < lines.length; i++) {
    const c = commentText(lines[i]);
    if (c === null) return null;
    if (c && !NOT_A_DESCRIPTION.test(c)) return c;
  }
  return null;
}

// Exported functions with the comment directly above each (JS and TS only).
export function exportedFunctions(src) {
  const lines = src.split(/\r?\n/);
  const out = [];
  const decl = /^export\s+(?:default\s+)?(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)|^export\s+const\s+([A-Za-z_$][\w$]*)\s*(?::[^=]+)?=\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*(?::[^=]+)?=>/;
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(decl);
    if (!m) continue;
    let j = i - 1;
    const block = [];
    while (j >= 0) {
      const c = commentText(lines[j]);
      if (c === null) break;
      block.unshift(c);
      j--;
    }
    const text = block.filter((c) => c && c !== "/" && !NOT_A_DESCRIPTION.test(c));
    out.push({ name: m[1] || m[2], description: text[0] || null });
  }
  return out;
}

// The generated part, as markdown: per top-level folder, each file with its description and exported functions.
export function generate(root, extraIgnore = []) {
  const lines = [];
  let missing = 0;
  for (const folder of topFolders(root, extraIgnore)) {
    const files = sourceFiles(join(root, folder), root, extraIgnore);
    if (!files.length) continue;
    lines.push(`#### \`${folder}/\``);
    for (const f of files) {
      const src = readFileSync(join(root, f), "utf8");
      const d = fileDescription(src);
      if (!d) missing++;
      lines.push(`- \`${f}\`: ${d || NO_DESCRIPTION}`);
      if (JS_LIKE.has(extname(f))) {
        for (const fn of exportedFunctions(src)) {
          if (!fn.description) missing++;
          lines.push(`  - \`${fn.name}()\`: ${fn.description || NO_DESCRIPTION}`);
        }
      }
    }
    lines.push("");
  }
  return { text: lines.join("\n").trimEnd(), missing };
}

// Splits a map file into the written part and the generated block; null if the markers are missing.
export function splitMap(map) {
  const a = map.indexOf(START.slice(0, 30)), b = map.indexOf(END);
  if (a < 0 || b < a) return null;
  const startEnd = map.indexOf("-->", a) + 3;
  return { before: map.slice(0, startEnd), generated: map.slice(startEnd, b), after: map.slice(b) };
}

// Top-level folders with no `folder/` mention in the written part of the map.
export function missingFolders(map, folders) {
  const parts = splitMap(map);
  const written = parts ? parts.before + parts.after : map;
  return folders.filter((f) => !written.includes("`" + f + "/`"));
}

function arg(name, fallback) {
  const i = process.argv.indexOf(name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

function main() {
  const root = arg("--root", ".");
  const mapPath = join(root, arg("--map", "docs/CODE-MAP.md"));
  const ignore = arg("--ignore", "").split(",").filter(Boolean);
  const check = process.argv.includes("--check");
  const { text, missing } = generate(root, ignore);
  const block = `\n\n${text}\n\n`;

  if (!existsSync(mapPath)) {
    if (check) { console.error(`Code map missing: ${mapPath}. Run: node scripts/code-map.mjs`); process.exit(1); }
    mkdirSync(dirname(mapPath), { recursive: true });
    writeFileSync(mapPath, `# Code map\n\n## Written part\nOne entry per top-level folder, as \`folder/\`: what it owns, which parts may use it, where new things go.\n\n## Generated part\n${START}${block}${END}\n`);
    console.log(`Created ${mapPath}. Add an entry per top-level folder to the written part.`);
    return;
  }
  const map = readFileSync(mapPath, "utf8").replace(/\r\n/g, "\n");
  const parts = splitMap(map);
  if (!parts) { console.error(`${mapPath} has no generated-part markers (${START}).`); process.exit(1); }

  if (check) {
    const problems = [];
    const gone = missingFolders(map, topFolders(root, ignore));
    if (gone.length) problems.push(`Folders missing from the written part of the code map: ${gone.map((f) => f + "/").join(", ")}. Add an entry for each, written as \`folder/\`.`);
    if (parts.generated !== block) problems.push("The generated part of the code map is out of date. Run: node scripts/code-map.mjs");
    if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
    console.log(`Code map OK (${missing} spots without a description).`);
    return;
  }
  writeFileSync(mapPath, parts.before + block + parts.after);
  console.log(`Updated ${mapPath}. ${missing} spots have no description yet.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
