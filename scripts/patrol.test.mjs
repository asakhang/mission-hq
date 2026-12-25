// Run: node --test scripts/patrol.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { look, warnings } from "./patrol.mjs";

const NOW = Date.parse("2026-12-25T20:00:00Z");
const at = (min) => new Date(NOW - min * 60_000).toISOString();
const step = (id, min, input, carried = 1000) => JSON.stringify({ type: "assistant", timestamp: at(min), message: { id, usage: { cache_read_input_tokens: carried, output_tokens: 10 }, content: [{ type: "tool_use", name: "Bash", input }] } });
const result = (min, bad) => JSON.stringify({ type: "user", timestamp: at(min), message: { content: [{ type: "tool_result", is_error: bad }] } });

test("a healthy agent gives no warning, and an answer on two lines counts once", () => {
  const l = look([step("a", 200, { c: 1 }), step("b", 5, { c: 2 }), step("b", 5, { c: 3 }), result(4, false), '{"half'].join("\n"), NOW);
  assert.deepEqual([l.steps, l.tokens, l.recentSteps, l.recentTokens, l.silent], [2, 2020, 1, 1010, 4]);
  assert.deepEqual(warnings(l), []);
});

test("the same call again and again is a loop; different calls are not", () => {
  const same = look(Array.from({ length: 5 }, (_, i) => step(`s${i}`, 5, { c: "npm test" })).join("\n"), NOW);
  assert.match(warnings(same)[0], /same call 5 times/);
  const other = look(Array.from({ length: 5 }, (_, i) => step(`s${i}`, 5, { c: `test ${i}` })).join("\n"), NOW);
  assert.deepEqual(warnings(other), []);
});

test("failing calls, silence and a heavy chat are warned about; a lead that waits for a moving helper is not silent", () => {
  assert.match(warnings(look(Array.from({ length: 8 }, () => result(1, true)).join("\n"), NOW))[0], /8 of its last 20/);
  const l = look(step("a", 60, {}, 400_000), NOW);
  assert.equal(warnings(l).length, 2);
  assert.match(warnings(l, true).join(), /^re-reads 400K/);
});
