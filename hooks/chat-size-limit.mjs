// Hook for PostToolUse (B-6): after every tool call, reads the chat's real size and tells it when to stop.
// Soft limit: finish the current step, get tests passing, commit, run the hand-off skill.
// Hard limit: a backstop above it, for a chat that ignored the soft one.
//
// Why these numbers (K = thousand tokens the chat re-reads on every step; measured 24 Dec 2026 on one project's build):
// - The app summarises a chat by itself, and the hand-off must be finished before that, or the note is written from a summary.
//   In that build it came four times at 358K to 374K (once a minute after the old soft limit of 350K) and once at 220K, reason
//   unknown; these limits do not catch such an early one. The app's own figure is 92% of a 400K window (368K). It is not fixed
//   (585K to 837K in early December), so check it again when the app changes.
// - Soft 250K: about 110K of room to finish the step, test, commit and write the note. A fresh chat starts at about 90K
//   (tools, rules, a short note), so that is still about 160K of real work.
// - Hard 330K: the last point where a commit and a hand-off still fit.
// - Lower is also cheaper: 98% of all tokens processed were chats re-reading themselves, about 210K on an average step.
// The real control is a small story in a fresh builder (B-5); these limits only catch the task that was too big.
// Both can be tuned with the CHAT_SOFT_LIMIT_K and CHAT_HARD_LIMIT_K environment variables.
// Each limit speaks once per chat (a state file in the temp folder), so it never nags and costs no tokens in between.
import { readFileSync, writeFileSync, openSync, readSync, fstatSync, closeSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const SOFT_K = Number(process.env.CHAT_SOFT_LIMIT_K) || 250;
export const HARD_K = Number(process.env.CHAT_HARD_LIMIT_K) || 330;

// What the soft limit tells the chat (k = its size).
export const SOFT_TEXT = (k) =>
  `This chat now carries ${k}k tokens a turn (soft limit ${SOFT_K}k). Finish the step you are on, get the tests for what you changed passing, ` +
  "commit and push, then run the hand-off skill. Do not start a new step. The next chat picks up from your note.";
// What the hard limit tells the chat, and shows Asa.
export const HARD_TEXT = (k) =>
  `HARD LIMIT: this chat carries ${k}k tokens a turn (limit ${HARD_K}k). Stop now. Commit and push what you have, run the hand-off skill, ` +
  "and end your turn. Say in the note that the task was too big, so the next one is split smaller.";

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

function main() {
  let input = {};
  try { input = JSON.parse(readFileSync(0, "utf8")); } catch { return; }
  if (input.hook_event_name !== "PostToolUse" || input.agent_id) return; // a helper's tool calls are not the chat's size
  const k = carryK(input.transcript_path);
  const now = level(k);
  if (now === 0) return;
  const dir = process.env.CHAT_LIMIT_STATE_DIR || tmpdir();
  const id = String(input.session_id || "unknown").replace(/[^\w-]/g, "");
  const file = join(dir, `chat-size-limit-${id}.txt`);
  let last = 0;
  try { last = Number(readFileSync(file, "utf8")) || 0; } catch {}
  if (now <= last) return;
  writeFileSync(file, String(now));
  const msg = now === 2 ? HARD_TEXT(k) : SOFT_TEXT(k);
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: { hookEventName: "PostToolUse", additionalContext: msg },
    systemMessage: now === 2 ? msg : undefined,
  }));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
