// Links every skill in this repo's skills/ folder into ~/.claude/skills so Claude Code loads it in every project.
// Run once per computer (and again when a skill is added): node ~/.claude/mission-hq/scripts/install-skills.mjs
// A link, not a copy, so `git pull` on the clone updates the skills. Never overwrites a skill that is not already our link.
// Windows uses a directory junction, which needs no admin rights. Option: --target <dir> (default ~/.claude/skills).
import { readdirSync, existsSync, lstatSync, readlinkSync, symlinkSync, mkdirSync, realpathSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";

// Links each skill folder under `skillsDir` into `target`; returns what happened per skill.
export function installSkills(skillsDir, target) {
  mkdirSync(target, { recursive: true });
  const result = [];
  for (const e of readdirSync(skillsDir, { withFileTypes: true })) {
    if (!e.isDirectory() || !existsSync(join(skillsDir, e.name, "SKILL.md"))) continue;
    const from = resolve(skillsDir, e.name), to = join(target, e.name);
    if (existsSync(to) || lstatSync(to, { throwIfNoEntry: false })) {
      let same = false;
      try { same = realpathSync(to) === realpathSync(from); } catch {}
      result.push({ name: e.name, status: same ? "already linked" : "SKIPPED: something else is already at " + to });
      continue;
    }
    symlinkSync(from, to, "junction");
    result.push({ name: e.name, status: "linked" });
  }
  return result;
}

function main() {
  const i = process.argv.indexOf("--target");
  const target = i >= 0 ? process.argv[i + 1] : join(homedir(), ".claude", "skills");
  const skillsDir = join(dirname(fileURLToPath(import.meta.url)), "..", "skills");
  const result = installSkills(skillsDir, target);
  for (const r of result) console.log(`${r.name}: ${r.status}`);
  if (result.some((r) => r.status.startsWith("SKIPPED"))) process.exit(1);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
