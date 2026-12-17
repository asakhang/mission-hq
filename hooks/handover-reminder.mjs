// Hook for UserPromptSubmit and PreCompact: nudges a long chat to think about handing over (DEV-13).
// Sizes (transcript file): first reminder at 2 MB, then at 4 MB, 8 MB (each time it doubles).
// Why: the models run with a 1M-token window, so this is about cost and focus, not running out;
// 2 MB of transcript is roughly a few hundred thousand tokens. Doubling keeps it from nagging.
// PreCompact always reminds once (backstop). The wording points to DEV-13 so it never drifts from the rule.
import { readFileSync, writeFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const MB = 1024 * 1024;
const FIRST = 2 * MB;

export const TEXT = [
  "This chat has grown long.",
  "If you are a planning chat: ask yourself whether now is a good moment to hand over (DEV-13).",
  "If not, pick the earliest point that makes sense (a build chat has reported, a decision is logged) and hand over there for sure.",
  "Common sense, not a hard cut.",
  "A build chat: finish your stage and report (DEV-11).",
].join(" ");

// Which size step the transcript is at: 0 below 2 MB, 1 from 2 MB, 2 from 4 MB, 3 from 8 MB...
export function level(bytes) {
  return bytes < FIRST ? 0 : Math.floor(Math.log2(bytes / FIRST)) + 1;
}

function main() {
  let input = {};
  try { input = JSON.parse(readFileSync(0, "utf8")); } catch { return; }
  const event = input.hook_event_name;
  if (event === "PreCompact") {
    process.stdout.write(JSON.stringify({ systemMessage: TEXT }));
    return;
  }
  let bytes = 0;
  try { bytes = statSync(input.transcript_path).size; } catch { return; }
  const now = level(bytes);
  if (now === 0) return;
  const dir = process.env.HANDOVER_STATE_DIR || tmpdir();
  const id = String(input.session_id || "unknown").replace(/[^\w-]/g, "");
  const file = join(dir, `handover-reminder-${id}.txt`);
  let last = 0;
  try { last = Number(readFileSync(file, "utf8")) || 0; } catch {}
  if (now <= last) return;
  writeFileSync(file, String(now));
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "UserPromptSubmit", additionalContext: TEXT } }));
}

main();
