// Hook for UserPromptSubmit: on every message from Asa, reminds the planning chat to sort the ask (DEV-29)
// and to weigh staying against starting fresh, with the chat's real size read from its transcript.
// A script check: no AI call; the judgment is made by the chat itself while it answers. About 45 words.
// Skipped for build chat briefs and for app events, which are not asks from Asa.
import { readFileSync, openSync, readSync, fstatSync, closeSync } from "node:fs";

export const FRESH_K = 90; // a new chat's start (tools, rules) plus a short note

export function text(carryK) {
  const size = carryK ? `You carry ${carryK}k tokens a message; fresh with a note, about ${FRESH_K}k. ` : "";
  return "Planning chat, sort this ask against the roadmap outline (DEV-29): in it, do it; small, Quick fixes; " +
    "new big thing, next planning chat; off-project, refuse in one line. " +
    size + "New topic, or not needing this history? Fresh chat at its first message.";
}

export function isAsk(prompt) {
  const p = String(prompt || "").trimStart();
  if (!p) return false;
  if (p.startsWith("Background (from the session")) return false;
  if (p.includes("<side-sessions-event>") || p.includes("<task-notification>")) return false;
  return true;
}

// The size of the chat's last turn, from the usage on the last assistant line (reads only the file's tail).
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

function main() {
  let input = {};
  try { input = JSON.parse(readFileSync(0, "utf8")); } catch { return; }
  if (input.hook_event_name !== "UserPromptSubmit" || !isAsk(input.prompt)) return;
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "UserPromptSubmit", additionalContext: text(carryK(input.transcript_path)) } }));
}

main();
