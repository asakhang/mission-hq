// Hook for PostToolUse (B-6): after every tool call, reads the real size of the chat, or of the helper that made the call, and tells it when to stop.
// Soft limit: a question, not a stop: a chat whose context still serves the piece it is building finishes that piece (Asa, 26 Dec 2026).
// Hard limit: no new piece after this one. Neither is ever a reason to write less code or test less.
//
// Why these numbers (K = thousand tokens the chat re-reads on every turn):
// - A fresh chat starts at about 90K (tools, rules, a short note). Everything above that is work it carries.
// - Soft 350K: about 260K of real work, which is a lot: a small task never gets here. Every turn re-reads the whole chat,
//   so at 350K a turn re-reads about 4x what a fresh chat's turn does. The 18 Dec 2026 review found build chats that ran on
//   to 600K+ spent over half their tokens after the point they should have stopped.
// - Hard 550K: room to finish a step that was mid-flight at the soft limit, not enough to keep building.
// The real control is a small task with a clear plan (B-5); these limits only catch the task that was too big.
// - A helper gets one limit, 250K. It starts at about 55K, and one piece of work fits: of 110 helpers measured 22-26 Dec 2026, 13 went over.
//   The largest had 16 tasks in one brief and reached 549K, because helpers were not checked at all.
// They can be tuned with the CHAT_SOFT_LIMIT_K, CHAT_HARD_LIMIT_K and CHAT_HELPER_LIMIT_K environment variables.
// Each limit speaks once per chat or helper (a state file in the temp folder), so it never nags and costs no tokens in between.
import { readFileSync, writeFileSync, openSync, readSync, fstatSync, closeSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const SOFT_K = Number(process.env.CHAT_SOFT_LIMIT_K) || 350;
export const HARD_K = Number(process.env.CHAT_HARD_LIMIT_K) || 550;
export const HELPER_K = Number(process.env.CHAT_HELPER_LIMIT_K) || 250;

// What the soft limit tells the chat (k = its size).
export const SOFT_TEXT = (k) =>
  `This chat now carries ${k}k tokens a turn (soft limit ${SOFT_K}k). Does what it carries still serve the piece you are building? Then finish that piece at full quality: ` +
  "never write less code or test less because of this limit. Commit and push as you go, and send heavy reading to a helper. " +
  "If most of it is old or about something else, finish the step you are on and run the hand-off skill. Start no other piece here.";
// What the hard limit tells the chat, and shows Asa.
export const HARD_TEXT = (k) =>
  `HARD LIMIT: this chat carries ${k}k tokens a turn (limit ${HARD_K}k). Commit and push now. If the piece you are building is nearly done, finish it at full quality; ` +
  "otherwise finish the step you are on. Then run the hand-off skill and end your turn. Start nothing new.";

// What the limit tells a helper. It has no hand-off to write: its report is the hand-off.
export const HELPER_TEXT = (k) =>
  `You are a helper that now carries ${k}k tokens a step (limit ${HELPER_K}k): your task was too big for one helper. Finish only the step you are on. ` +
  "If you change files: get the tests for what you changed passing, commit, and push if your brief says to. Then end with your report: what is done, and what is left as a list, " +
  "so the chat that started you gives the rest to a fresh helper, one piece each.";

// The size of the chat's last turn in K tokens, from the usage on the last assistant line (reads only the file's tail).
export function carryK(path) {
  try {
    const fd = openSync(path, "r");
    const size = fstatSync(fd).size, len = Math.min(size, 512 * 1024);
    const buf = Buffer.alloc(len);
    readSync(fd, buf, 0, len, size - len);
    closeSync(fd);
    const lines = buf.toString("utf8").split("\n").reverse();
    for (const l of lines) {
      if (!l.includes('"usage"')) continue;
      try {
        const u = JSON.parse(l).message?.usage;
        if (u) return Math.round(((u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0)) / 1000);
      } catch {}
    }
  } catch {}
  return 0;
}

// Which limit the size has reached: 0 none, 1 soft, 2 hard.
export function level(k) {
  return k >= HARD_K ? 2 : k >= SOFT_K ? 1 : 0;
}

// A helper's own transcript: the app keeps it in a folder beside its chat's.
export function helperPath(chatPath, agentId) {
  return join(String(chatPath).replace(/\.jsonl$/, ""), "subagents", `agent-${agentId}.jsonl`);
}

function main() {
  let input = {};
  try { input = JSON.parse(readFileSync(0, "utf8")); } catch { return; }
  if (input.hook_event_name !== "PostToolUse") return;
  const helper = String(input.agent_id || "").replace(/^agent-/, "").replace(/[^\w-]/g, "");
  const k = carryK(helper ? helperPath(input.transcript_path, helper) : input.transcript_path);
  const now = helper ? Number(k >= HELPER_K) : level(k);
  if (now === 0) return;
  const dir = process.env.CHAT_LIMIT_STATE_DIR || tmpdir();
  const id = String(input.session_id || "unknown").replace(/[^\w-]/g, "") + (helper && `-${helper}`);
  const file = join(dir, `chat-size-limit-${id}.txt`);
  let last = 0;
  try { last = Number(readFileSync(file, "utf8")) || 0; } catch {}
  if (now <= last) return;
  writeFileSync(file, String(now));
  const msg = helper ? HELPER_TEXT(k) : now === 2 ? HARD_TEXT(k) : SOFT_TEXT(k);
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: { hookEventName: "PostToolUse", additionalContext: msg },
    systemMessage: now === 2 ? msg : undefined,
  }));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
