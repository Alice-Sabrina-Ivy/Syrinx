// ls.mjs — edge-drop study: the LibriSpeech list from faster-prep.py /
// faster-streams.mjs outputs, plus the spliced switch streams.
//   node scripts/resonance/edge/ls.mjs --root=<study dir>     -> <root>/ls.json
// Variants: L (150 s, unchanged), N, U05 / D05 (±6 %), U10 / D10 (±12 %),
// P4u / P4d (±4 st, formants kept), SU = N-U10-N, SD = N-D10-N (18 s segments,
// 10 ms crossfades, as faster.mjs).
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
const root = path.resolve((process.argv.find((a) => a.startsWith("--root=")) ?? "=build/resonance-edge").split("=").slice(1).join("="));
const SR = 48000, X = Math.round(0.005 * SR);
const rd = (p) => { const b = readFileSync(p); return new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4).slice(); };
function splice(a, b) {
  const n = Math.min(a.length, b.length), y = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const up = Math.min(1, Math.max(0, (i - (18 * SR - X)) / (2 * X))), dn = Math.min(1, Math.max(0, (i - (36 * SR - X)) / (2 * X)));
    const w = up - dn;
    y[i] = a[i] * (1 - w) + b[i] * w;
  }
  return y;
}
const rows = [];
for (const split of ["dev", "conf"]) {
  const f = path.join(root, "ls", `readers-${split}.json`);
  if (!existsSync(f)) continue;
  for (const r of JSON.parse(readFileSync(f, "utf8")).readers) {
    const add = (cond, file) => rows.push({ id: `ls${r.id}~${cond}`, speaker: r.id, set: "ls", split, sex: r.sex.toUpperCase(), cond, file });
    for (const v of ["L", "N", "U05", "D05", "U10", "D10", "P4u", "P4d"]) add(v, r.variants[v]);
    for (const [c, v] of [["SU", "U10"], ["SD", "D10"]]) {
      const p = path.join(root, "ls", "v", `${r.id}__${c}.f32`);
      if (!existsSync(p)) { const y = splice(rd(r.variants.N), rd(r.variants[v])); writeFileSync(p, Buffer.from(y.buffer)); }
      add(c, p);
    }
  }
}
writeFileSync(path.join(root, "ls.json"), JSON.stringify(rows, null, 0));
console.log(rows.length, "streams");
