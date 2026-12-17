// Hook for UserPromptSubmit: on every message from Asa, reminds the chat to sort the ask against its outline (DEV-29).
// Kept to about 30 words (about 40 tokens a message) so it costs almost nothing.
// Skipped for build chat briefs and for app events, which are not asks from Asa.
import { readFileSync } from "node:fs";

export const TEXT =
  "Planning chat, sort this ask against the outline in the roadmap (DEV-29): in it, do it; small, Quick fixes; " +
  "new big thing, roadmap and next planning chat; not this project, refuse in one line.";

export function isAsk(prompt) {
  const p = String(prompt || "").trimStart();
  if (!p) return false;
  if (p.startsWith("Background (from the session")) return false;
  if (p.includes("<side-sessions-event>") || p.includes("<task-notification>")) return false;
  return true;
}

function main() {
  let input = {};
  try { input = JSON.parse(readFileSync(0, "utf8")); } catch { return; }
  if (input.hook_event_name !== "UserPromptSubmit" || !isAsk(input.prompt)) return;
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "UserPromptSubmit", additionalContext: TEXT } }));
}

main();
