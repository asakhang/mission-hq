// A quick look at a long build run from its logs: is any agent stuck, looping or wasteful? Prints numbers and warnings, changes nothing.
//
// Usage: node ~/.claude/mission-hq/scripts/patrol.mjs --session <Claude Code session id> [--hours 2]
// Reads the chat's transcript and those of its subagents in ~/.claude/projects. A warning is a reason to look, not a verdict:
// a lead that waits for its helpers is silent too, and polling a slow check repeats the same call.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { arg } from "./cli.mjs";

const LOOP = 5, LAST_CALLS = 40, LAST_RESULTS = 20, ERRORS = 8, SILENT_MIN = 45, BIG = 330_000;

// What one transcript shows, at the time `now` (ms), counting tokens of the last `hours` apart.
export function look(text, now, hours = 2) {
  const calls = [], results = [], steps = new Map();
  let last = 0;
  for (const line of text.split("\n")) {
    let e;
    try { e = JSON.parse(line); } catch { continue; } // the last line can be half written while the agent runs
    const at = Date.parse(e.timestamp) || 0;
    last = Math.max(last, at);
    const content = Array.isArray(e.message?.content) ? e.message.content : [];
    for (const c of content) {
      if (c.type === "tool_use") calls.push(`${c.name} ${JSON.stringify(c.input)}`);
      if (c.type === "tool_result") results.push(!!c.is_error);
    }
    const u = e.type === "assistant" && e.message?.usage; // repeated on every line of one answer, so counted once per id
    if (u) {
      const carried = (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0);
      steps.set(e.message.id || e.uuid, { at, carried, all: carried + (u.output_tokens || 0) });
    }
  }
  const count = new Map();
  for (const c of calls.slice(-LAST_CALLS)) count.set(c, (count.get(c) || 0) + 1);
  const [call = "", times = 0] = [...count].sort((a, b) => b[1] - a[1])[0] || [];
  const all = [...steps.values()], recent = all.filter((s) => s.at > now - hours * 3_600_000);
  const sum = (list) => list.reduce((n, s) => n + s.all, 0);
  return {
    silent: last ? Math.round((now - last) / 60_000) : null, steps: all.length, tokens: sum(all), recentSteps: recent.length, recentTokens: sum(recent),
    size: all.at(-1)?.carried || 0, repeated: { call: call.slice(0, 120), times }, errors: results.slice(-LAST_RESULTS).filter(Boolean).length,
  };
}

// The warnings for one agent that is still running; `helperMoving` is true for a lead whose helper wrote something lately.
export function warnings(l, helperMoving = false) {
  const w = [];
  if (l.repeated.times >= LOOP) w.push(`the same call ${l.repeated.times} times in its last ${LAST_CALLS}: ${l.repeated.call}`);
  if (l.errors >= ERRORS) w.push(`${l.errors} of its last ${LAST_RESULTS} calls failed`);
  if (l.silent !== null && l.silent >= SILENT_MIN && !helperMoving) w.push(`silent for ${l.silent} minutes`);
  if (l.size >= BIG) w.push(`re-reads ${Math.round(l.size / 1000)}K tokens on every step`);
  return w;
}

function main() {
  const argv = process.argv.slice(2), id = arg(argv, "--session"), hours = Number(arg(argv, "--hours", 2));
  const root = join(homedir(), ".claude", "projects");
  const file = id && readdirSync(root).map((d) => join(root, d, `${id}.jsonl`)).find((f) => existsSync(f));
  if (!file) { console.error("No transcript for that --session."); process.exit(1); }
  const now = Date.now(), dir = join(file.replace(/\.jsonl$/, ""), "subagents");
  const helpers = existsSync(dir) ? readdirSync(dir, { recursive: true }).filter((f) => f.endsWith(".jsonl")).map((f) => {
    const meta = join(dir, f.replace(/\.jsonl$/, ".meta.json"));
    const m = existsSync(meta) ? JSON.parse(readFileSync(meta, "utf8")) : {};
    return { name: m.description || f, done: !!m.finished, ...look(readFileSync(join(dir, f), "utf8"), now, hours) };
  }) : [];
  const moving = helpers.some((h) => !h.done && h.silent !== null && h.silent < SILENT_MIN);
  const m = (n) => `${(n / 1e6).toFixed(1)}M`;
  let warned = 0;
  for (const a of [{ name: "THE LEAD", done: false, ...look(readFileSync(file, "utf8"), now, hours) }, ...helpers]) {
    console.log(`${a.done ? "done   " : "running"} ${a.name}: ${a.steps} steps, ${m(a.tokens)} tokens; last ${hours} h: ${a.recentSteps} steps, ${m(a.recentTokens)}; last sign of life ${a.silent} min ago`);
    if (!a.done) for (const w of warnings(a, a.name === "THE LEAD" && moving)) { warned++; console.log(`  WARNING: ${w}`); }
  }
  console.log(warned ? `${warned} warning(s): look before you act.` : "No warnings.");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
