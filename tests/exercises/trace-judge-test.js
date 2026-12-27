// trace-judge-test.js — source check: PitchTrace judges against the band unless a caller
// turns it off (the guided exercises' glide cards, `judge={false}`), so the Dashboard and
// the Pitch & Resonance tab, which pass no `judge`, keep their colours; and the exercises hand
// it what the Pitch & Resonance tab does (without its clock the graph was blank on phones).
//
//   node tests/exercises/trace-judge-test.js
import { readFileSync } from "node:fs";

let passed = 0, failed = 0;
function check(name, cond, detail = "") {
  if (cond) { passed++; console.log(`  PASS ${name}`); }
  else { failed++; console.log(`  FAIL ${name}${detail ? `  (${detail})` : ""}`); }
}
const src = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

const trace = src("src/components/PitchTrace.jsx");
check("PitchTrace: judge defaults to true", /\bjudge = true\b/.test(trace));
check("PitchTrace: the line and dot colours use the judged target (null when judge is off)",
  /const judged = judgeRef\.current \? target : null;/.test(trace)
  && (trace.match(/lookAt\(data, [\w.]+, judged, axis\)/g) ?? []).length === 2
  && !/lookAt\(data, [\w.]+, target/.test(trace));
check("PitchTrace: the band is drawn from the target itself, judged or not", /const target = targetRef\.current/.test(trace) && !/drawPitchGrid\([^)]*judged/.test(trace));

// every other caller passes no judge prop (the default)
const uses = [
  ["src/components/CombinedDashboard.jsx", src("src/components/CombinedDashboard.jsx")],
  ["src/components/PitchResonanceView.jsx", src("src/components/PitchResonanceView.jsx")],
  ["src/components/LineMeterRows.jsx", src("src/components/LineMeterRows.jsx")],
];
for (const [p, text] of uses) {
  const tags = text.match(/<PitchTrace\b.*?\/>/gs) ?? [];
  check(`${p}: PitchTrace used without a judge prop`, tags.length > 0 && tags.every((t) => !/\bjudge\b/.test(t)), `${tags.length} tag(s)`);
}
const ex = src("src/exercises/ExercisesView.jsx");
check("the exercises pass judge from the card (glide cards: false)", /judge=\{judge\}/.test(ex) && /card\.live\?\.judge !== false/.test(ex));
const handed = (text) => [...(/<PitchTrace\b.*?\/>/s.exec(text)?.[0] ?? "").matchAll(/\b(\w+)=\{/g)].map((m) => m[1]).filter((p) => p !== "judge").sort().join();
check("the exercises hand over what the Pitch & Resonance tab hands over", handed(ex) === handed(uses[1][1]) && handed(ex).includes("traceNow"), `${handed(ex)} | ${handed(uses[1][1])}`);
check("... of the same line", /voiced=\{pipeline\.line\.voiced\}/.test(ex) && /voiced=\{line\.voiced\}/.test(uses[1][1]));
check("the number beside it by the page's one rule", /pitchReadout\(\{ \.\.\.line, direction \}\)/.test(ex) && !/\bpitchStatus\(hz/.test(ex));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
