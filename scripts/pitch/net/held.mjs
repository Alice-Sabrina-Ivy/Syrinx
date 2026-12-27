// held.mjs — 120 runs of the held-note suite (scripts/notch-adversarial) as streams for the pitch-network bench.
//   node scripts/pitch/net/held.mjs --out=<dir>   -> <dir>/<n>.f32 (48 kHz), <n>.truth (float32, Hz per 10 ms, 0 = none, NaN = undecided), held.json
import { mkdirSync, writeFileSync } from "node:fs";
import os from "node:os";
import { heldScenarios } from "../../notch-adversarial/scenarios.mjs";
os.setPriority(19);
const out = process.argv.find((a) => a.startsWith("--out="))?.slice(6), SR = 48000, LONGEST = 34;
if (!out) { console.error("--out=<dir>"); process.exit(2); }
mkdirSync(out, { recursive: true });
const all = heldScenarios().filter((s) => s.dur <= LONGEST), fam = {};
for (const s of all) (fam[s.family] ??= []).push(s);
const names = Object.keys(fam), pick = [];
for (let round = 0; pick.length < 120; round++) for (const f of names) {          // every family in turn, evenly spread over its grid
  const step = Math.max(1, Math.floor(fam[f].length / Math.ceil(120 / names.length))), i = round * step + (round % step);
  if (i < fam[f].length && pick.length < 120) pick.push(fam[f][i]);
}
const rows = pick.map((s, n) => {
  const { x, truthAt } = s.build(SR), T = Float32Array.from({ length: Math.floor(s.dur * 100) }, (_, i) => truthAt(i / 100) || 0), c = T.slice();
  for (let i = 1; i < T.length; i++) if ((T[i] > 0) !== (T[i - 1] > 0)) for (let k = Math.max(0, i - 4); k < Math.min(T.length, i + 5); k++) c[k] = NaN;   // 40 ms at every on and off: the ramps
  writeFileSync(`${out}/${n}.f32`, new Uint8Array(Float32Array.from(x).buffer)); writeFileSync(`${out}/${n}.truth`, new Uint8Array(c.buffer));
  return { n, file: String(n), name: s.name, family: s.family, f0: s.promoF[0][0], seconds: s.dur, holds: s.holds };
});
writeFileSync(`${out}/held.json`, JSON.stringify(rows));
console.log(rows.length, "runs", (rows.reduce((a, r) => a + r.seconds, 0) / 60).toFixed(1), "min; families", names.map((f) => `${f} ${rows.filter((r) => r.family === f).length}`).join(", "));
