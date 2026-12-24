// Counts what a chat cost from its Claude Code transcript: steps, tokens processed, new tokens, average and largest step (B-5, B-6).
//
// Usage (run from the project's root, or give --folder; the path, if given, comes first):
//   node ~/.claude/mission-hq/scripts/chat-tokens.mjs [<transcript.jsonl>] [--folder <dir>]
// With no path it takes the chat it runs in, else the newest transcript of the folder. It prints numbers only, never the chat's text.
//
// - Step: one answer from the model. A transcript repeats an answer's usage on every line of it, so each message id counts once.
// - Processed: everything read and written. New: written to cache plus output, so without what was only re-read.
//   After a long pause the cache is gone and the whole chat is written to it again; that is paid again, so it counts as new.
// - Step size: what the step carried in, the same number the chat-size hook checks.
// - Only the chat's own steps count. A fork's transcript starts with a copy of its parent's steps (and its folder with copies of
//   the parent's helpers), under the parent's session id. A reopened chat keeps its id and its file, so it counts in full.
// - Helpers (subagents) have their own transcripts next to the chat's. They count too: a lead chat's real work is in them.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { arg } from "./cli.mjs";

// The steps in one transcript's text, split into the chat's own and those copied from the chat it was forked from: message id -> { carried, written, output }.
export function steps(text, sessionId) {
  const own = new Map(), copied = new Map();
  for (const line of text.split("\n")) {
    if (!line.includes('"usage"')) continue;
    let entry;
    try { entry = JSON.parse(line); } catch { continue; } // the last line can be half written while the chat runs
    const u = entry.type === "assistant" && entry.message?.usage;
    if (!u) continue;
    const written = u.cache_creation_input_tokens || 0;
    const carried = (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + written;
    if (carried === 0) continue; // a message the app wrote itself, no model call
    (entry.sessionId === sessionId ? own : copied).set(entry.message.id || entry.uuid, { carried, written, output: u.output_tokens || 0 });
  }
  return { own, copied };
}

// The totals over one or more step maps; an id that is in two of them counts once.
export function totals(maps) {
  const all = [...new Map(maps.flatMap((m) => [...m])).values()];
  const sum = (f) => all.reduce((n, s) => n + f(s), 0);
  return {
    steps: all.length,
    processed: sum((s) => s.carried + s.output),
    fresh: sum((s) => s.written + s.output),
    average: all.length ? sum((s) => s.carried) / all.length : 0,
    largest: all.reduce((n, s) => Math.max(n, s.carried), 0),
  };
}

// Totals as one line of text, in K and M; new tokens to the nearest K, because stories are compared on them.
export function describe(t) {
  const n = (x) => (x >= 999_500 ? `${(x / 1e6).toFixed(1)}M` : x >= 1000 ? `${Math.round(x / 1000)}K` : String(Math.round(x)));
  const k = (x) => (x >= 1000 ? `${Math.round(x / 1000).toLocaleString("en-US")}K` : String(x));
  return `${t.steps} steps, ${n(t.processed)} tokens processed, ${k(t.fresh)} new, ${n(t.average)} average per step, ${n(t.largest)} largest step`;
}

// The transcript to count: the running chat's own (by session id) if it is there, else the newest one of the folder, else null.
export function findTranscript(projects, folder, sessionId) {
  if (!existsSync(projects)) return null;
  // By id first: a chat that moved into a worktree keeps its transcript under the folder it started in.
  const own = sessionId && readdirSync(projects).map((d) => join(projects, d, `${sessionId}.jsonl`)).find((f) => existsSync(f));
  if (own) return own;
  const dir = join(projects, resolve(folder).replace(/[^a-zA-Z0-9]/g, "-")); // how Claude Code names a project's folder
  if (!existsSync(dir)) return null;
  const files = readdirSync(dir).filter((f) => f.endsWith(".jsonl")).map((f) => join(dir, f));
  return files.sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0] ?? null;
}

// The transcripts of the helpers a chat started.
export function helperTranscripts(transcript) {
  const dir = join(transcript.replace(/\.jsonl$/, ""), "subagents");
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { recursive: true }).filter((f) => f.endsWith(".jsonl")).map((f) => join(dir, f));
}

function main() {
  const argv = process.argv.slice(2);
  const given = argv[0] && !argv[0].startsWith("--") ? argv[0] : null;
  const folder = arg(argv, "--folder", null);
  const projects = join(process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude"), "projects");
  const transcript = given ?? findTranscript(projects, folder ?? ".", folder ? null : process.env.CLAUDE_CODE_SESSION_ID);
  if (!transcript || !existsSync(transcript)) {
    console.error(given ? "No transcript at that path." : "No transcript found for this folder; give its path.");
    process.exit(1);
  }
  const id = basename(transcript, ".jsonl"); // Claude Code names a transcript after its session id
  const { own: chat, copied } = steps(readFileSync(transcript, "utf8"), id);
  const helpers = helperTranscripts(transcript).map((f) => steps(readFileSync(f, "utf8"), id).own).filter((m) => m.size);
  console.log(`transcript: ${id}.jsonl`);
  if (copied.size) console.log(`not counted: ${copied.size} steps copied from the chat this one was forked from`);
  if (helpers.length) {
    console.log(`chat: ${describe(totals([chat]))}`);
    console.log(`helpers (${helpers.length}): ${describe(totals(helpers))}`);
  }
  console.log(`total: ${describe(totals([chat, ...helpers]))}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
