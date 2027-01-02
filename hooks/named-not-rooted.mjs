// Hook for Stop (golden rule 2): when an answer names a mistake or waste of ours and the turn did nothing about it, says so once, so it gets rooted.
// It only sees words, so it is narrow on purpose: it looks for Claude admitting a fault, not for every "failed" or "bug".
// It stays silent when the turn changed something, or when the answer says where the fix is or asks about it. One nudge per answer, never a loop.
//
// Try it without switching it on: node hooks/named-not-rooted.mjs --try <since, 2026-12-26T12:00> prints, for this PC's chats since then, each answer
// it would have spoken on. Count the wrong ones: more than 3 in 10 means it stays off.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// Ways an answer admits that Claude or the way of working went wrong.
const FAULT = [
  /\b(my|our) (own )?(mistake|fault|error)s?\b/i,
  /\b(a|the|one|another) mistake (I|we)( \w+)? made\b/i,
  /\bmistake in how (I|we)\b/i,
  /\bI (should|could) have\b/i,
  /\bI (forgot|overlooked|got (it|that|this) wrong|missed (it|that|this|the)|didn.t follow|didn.t re-?check)\b/i,
  /\bwhat I got wrong\b/i,
  /\b(was|were|is|got|went) (\w+ )?badly\b/i,
  /\b(was|were) (split|planned|briefed|led|handed out) (badly|wrong)/i,
  /\bwaste so far\b|\bwaste:|\bwasted (effort|tokens|time|\d|about|one|two|half|an? )|\bexact waste\b/i,
];
// Signs in the answer itself that the cause is dealt with: fixed, written down, or put to Asa.
const HANDLED = /\broadmap\b|\broot(ed|ing)? (it|cause)\b|\b(real|permanent) fix\b|\bfixed now\b|\b(is|it.s|now|as) (now )?a rule\b|\brule (now|I saved)\b|\b(saved|logged|written) (it )?(as|down)\b|\bso it (can.t|won.t|doesn.t) (happen|come back)/i;
// A question about the fix, anywhere in the answer. A question about something else doesn't count.
const ASKS = /\b(rules?|fix(es)?|check|line|skill|limit|test|[A-Z]{3,}-\d+)\b[^?\n]{0,160}\?|\b(ok|want me|should I|shall I)\b[^?\n]{0,60}\b(add|write|turn(ed)?|switch(ed)?|change)\b[^?\n]{0,60}\?/i;
// "It wasn't handed out badly" admits nothing.
const DENIES = /\b(isn.t|wasn.t|weren.t|aren.t|not|didn.t mean)\b[^.\n]{0,40}\b(badly|wrong|mistake)/i;
// Calls that change something: files, commits, pull requests, or the skill for this.
const ACTS = (name, input) => /^(Edit|Write|NotebookEdit)$/.test(name) || (name === "Skill" && /root-it|log-decision/.test(input)) ||
  (/^(Bash|PowerShell)$/.test(name) && /git commit|git push|gh (pr|issue) (create|edit|merge)|sed -i|ship\.mjs/.test(input));

// The sentence in which an answer names a fault of ours, or "" when there is none or it says what happens about it.
export function named(answer) {
  const text = answer.replace(/```[\s\S]*?```/g, "").replace(/^>.*$/gm, "");
  if (HANDLED.test(text) || ASKS.test(text.trim())) return "";
  return text.split(/\n+|(?<=[.!?])\s+/).find((s) => !DENIES.test(s) && FAULT.some((r) => r.test(s)))?.trim().slice(0, 200) || "";
}

// True when the turn that just ended changed something, read from the end of the transcript back to Asa's message.
export function acted(transcript) {
  for (const line of transcript.split("\n").reverse()) {
    let e;
    try { e = JSON.parse(line); } catch { continue; }
    const c = e.message?.content;
    if (e.type === "user" && !e.isMeta && (typeof c === "string" || (Array.isArray(c) && !c.some((b) => b.type === "tool_result")))) return false;
    if (e.type === "assistant" && Array.isArray(c) && c.some((b) => b.type === "tool_use" && ACTS(b.name, JSON.stringify(b.input)))) return true;
  }
  return false;
}

// What the chat is told.
export const TEXT = (s) =>
  `Your answer names something that went wrong: "${s}" Nothing in this turn fixed its cause, asked Asa about it or put it on the roadmap (golden rule 2). ` +
  "If it is about how Claude or the build works: run the skill root-it on it now. If it is already dealt with or not ours to fix, say so in one short line and stop.";

// Every finished turn in one transcript since `since`: when it ended, its closing answer, and its own lines.
export function turns(text, since) {
  const all = [];
  let cur = null;
  for (const line of text.split("\n")) {
    let e;
    try { e = JSON.parse(line); } catch { continue; }
    const c = e.message?.content;
    if (e.isSidechain || e.isMeta) continue;
    if (e.type === "user" && (typeof c === "string" || (Array.isArray(c) && !c.some((b) => b.type === "tool_result")))) all.push(cur = { id: e.uuid, at: "", answer: "", lines: [] });
    if (!cur) continue;
    cur.lines.push(line);
    if (e.type === "assistant" && Array.isArray(c)) for (const b of c) if (b.type === "text") { cur.answer = b.text; cur.at = e.timestamp; }
  }
  return all.filter((t) => t.answer && t.at >= since);
}

// Replays the check over past answers (a forked chat repeats its parent's turns: those count once).
function replay(since) {
  const root = join(homedir(), ".claude", "projects"), seen = new Set();
  let spoke = 0;
  for (const d of readdirSync(root)) for (const f of readdirSync(join(root, d))) {
    const file = join(root, d, f);
    if (!f.endsWith(".jsonl") || statSync(file).mtimeMs < Date.parse(since)) continue;
    for (const t of turns(readFileSync(file, "utf8"), since)) {
      if (seen.has(t.id)) continue;
      seen.add(t.id);
      const s = named(t.answer);
      if (s && !acted(t.lines.join("\n"))) { spoke++; console.log(`${t.at.slice(0, 16)} ${f.slice(0, 8)}: ${s}`); }
    }
  }
  console.log(`Would have spoken ${spoke} times in ${seen.size} answers.`);
}

function main() {
  const i = process.argv.indexOf("--try");
  if (i > 0) return replay(process.argv[i + 1] || "");
  let input = {};
  try { input = JSON.parse(readFileSync(0, "utf8")); } catch { return; }
  if (input.hook_event_name !== "Stop" || input.stop_hook_active) return;
  const sentence = named(String(input.last_assistant_message || ""));
  if (!sentence) return;
  let transcript = "";
  try { transcript = readFileSync(input.transcript_path, "utf8"); } catch { return; }
  if (acted(transcript)) return;
  process.stdout.write(JSON.stringify({ decision: "block", reason: TEXT(sentence) }));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
