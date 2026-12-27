// edge-rule-test.js — src/resonance/resonanceCue.js EDGE_RULE (2026-12-14,
// measurements/resonance-edge-drop-2026-12-14.md): a vtln bin at an end of its
// search range is no value unless the last 5 s of voiced time mostly sit there,
// so an unchanged voice no longer drops to the bottom of the scale.
//
//   node tests/resonance/edge-rule-test.js

import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createResonanceCue, EDGE_RULE, VTLN_CLAMP_EDGE } from "../../src/resonance/resonanceCue.js";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const reference = JSON.parse(readFileSync(path.join(repo, "public/resonance-lab/reference.json"), "utf8"));
let passed = 0, failed = 0;
function check(name, cond, detail = "") {
  if (cond) { passed++; console.log(`  PASS ${name}${detail ? `  (${detail})` : ""}`); }
  else { failed++; console.log(`  FAIL ${name}${detail ? `  (${detail})` : ""}`); }
}
// One bin per 0.15 s of audio, 0.1 s of voiced time apart (running speech).
function run(values, opts = {}) {
  const cue = createResonanceCue({ reference, gate: false, ...opts });
  return values.map((v, i) => { cue.onStamped(i * 0.15, i * 0.1, v); return cue.snapshot(); });
}
const rep = (v, n) => Array(n).fill(v);
// A steady voice around v: ± 0.01, deterministic.
const voice = (v, n) => Array.from({ length: n }, (_, i) => v + 0.01 * Math.sin(i * 1.7));
const same = (a, b, keys) => a.every((s, i) => keys.every((k) => s[k] === b[i][k]));
const READ = ["u", "raw", "uPlain", "clamp", "startU", "shownStartU"];

console.log("constants");
check("EDGE_RULE = 80 % of 5 s voiced, at least 20 bins", EDGE_RULE.windowS === 5 && EDGE_RULE.share === 0.8 && EDGE_RULE.minBins === 20 && Object.isFrozen(EDGE_RULE));

console.log("the report: a burst of end-of-range bins on an unchanged voice");
for (const [end, name] of [[-0.24, "bottom"], [0.24, "top"]]) {
  // 2 s of voiced time at the end of the range, then the voice as before
  const x = [...voice(0.05, 80), ...rep(end, 20), ...voice(0.05, 60)];
  const now = run(x), old = run(x, { edgeRule: null });
  check(`${name}: without the rule the line goes to the end (the bug)`, old.some((s) => s.clamp === Math.sign(end)));
  check(`${name}: with it, never`, now.every((s) => s.clamp === 0));
  const us = now.slice(80).map((s) => s.u), u0 = now[79].u;
  check(`${name}: the line stays where the voice is`, us.every((u) => Math.abs(u - u0) < 0.25), `max ${Math.max(...us.map((u) => Math.abs(u - u0))).toFixed(2)} u`);
}
{
  // every third bin at an end: exactly as if those bins had no value
  const x = voice(0.05, 200).map((v, i) => (i % 3 === 1 ? (i % 2 ? -0.24 : 0.24) : v));
  check("scattered end-of-range bins = bins without a value (u, uPlain, clamp, start)",
    same(run(x), run(x.map((v) => (Math.abs(v) >= VTLN_CLAMP_EDGE ? null : v)), { edgeRule: null }), READ));
}

console.log("a voice that really is beyond the scale");
for (const end of [-0.24, 0.24]) {
  const fromStart = run(rep(end, 40));
  check(`at ${end} from the start: no reading for 19 bins, then the end`, fromStart.slice(0, 19).every((s) => s.u === null) && fromStart.slice(19).every((s) => s.clamp === Math.sign(end)));
  const out = run([...voice(0.02, 100), ...rep(end, 80)]), k = out.findIndex((s) => s.clamp === Math.sign(end));
  check(`moving to ${end}: shown after 4–5.5 s of voiced time`, k >= 139 && k <= 155, `${((k - 99) * 0.1).toFixed(1)} s`);
  const back = run([...rep(end, 80), ...voice(0.02, 60)]);
  check(`coming back from ${end}: ordinary bins count at once`, back.slice(80).findIndex((s) => s.clamp === 0) * 0.1 <= 2);
}
{
  const a = run([...voice(0.02, 100), ...rep(0.24, 80)]), b = run([...voice(0.02, 100), ...rep(-0.24, 80)]);
  check("both ends take the same time", a.findIndex((s) => s.clamp === 1) === b.findIndex((s) => s.clamp === -1));
  check("the two ends are not added together", run(Array.from({ length: 120 }, (_, i) => (i % 2 ? 0.24 : -0.24))).every((s) => s.u === null));
}

console.log("details");
check("values just inside the range are ordinary bins", same(run(rep(0.2394, 60)), run(rep(0.2394, 60), { edgeRule: null }), READ));
check("a voice that never reaches an end reads exactly as without the rule", same(run(voice(0.05, 300)), run(voice(0.05, 300), { edgeRule: null }), READ));
{
  const cue = createResonanceCue({ reference, gate: false });
  for (let i = 0; i < 40; i++) cue.onStamped(i * 0.15, i * 0.1, -0.24);
  cue.noteNarrowband(true); cue.noteNarrowband(false);
  let first = null;
  for (let i = 40; i < 80; i++) { cue.onStamped(i * 0.15, i * 0.1, -0.24); if (first === null && cue.snapshot().u !== null) first = i - 40; }
  check("a phone-quality pause clears the history: 20 bins are needed again", first === 19, `${first}`);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
