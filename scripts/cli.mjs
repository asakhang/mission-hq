// Small helpers shared by the build-chat scripts (task-context, finish, chat-tokens, ship): read flags, run a command, cut text short.
import { spawnSync } from "node:child_process";

// The value after `--name` in argv, or the fallback; a flag with no value after it gives the fallback.
export function arg(argv, name, fallback) {
  const i = argv.indexOf(name);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : fallback;
}

// True when the bare flag (`--name`) is present.
export function flag(argv, name) {
  return argv.includes(name);
}

// Runs a program (no shell) or, with `shell: true`, a command line; returns { code, out } with stdout and stderr together.
export function run(cmd, args, { cwd, shell = false } = {}) {
  const r = shell
    ? spawnSync(cmd, { cwd, shell: true, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })
    : spawnSync(cmd, args, { cwd, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (r.error) return { code: 127, out: String(r.error.message) };
  return { code: r.status ?? 1, out: `${r.stdout || ""}${r.stderr || ""}` };
}

// The last n non-empty lines of some text.
export function lastLines(text, n) {
  return text.split(/\r?\n/).filter((l) => l.trim()).slice(-n).join("\n");
}

// Text cut to at most `max` characters on a line boundary, with a note saying how much was left out.
export function cap(text, max, what = "text") {
  if (text.length <= max) return text;
  const cut = text.slice(0, max).replace(/\n[^\n]*$/, "");
  const left = text.slice(cut.length).split("\n").filter((l) => l.trim()).length;
  return `${cut}\n[cut: ${left} more lines of ${what}]`;
}
