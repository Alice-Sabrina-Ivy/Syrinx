// warning-merge.mjs <base rows> <head rows> <out> -- B6 of measurements/live-timing-prereg-2026-12-15.md:
// puts the base tree's 200 ms arm into the "225" columns of the head tree's rows, so that
// scripts/heard-as/pitch-only/cadence/report.mjs compares base ("225") with head ("200").
// Both runs of cadence/replay.mjs share the pitch and ml caches; only the res stage differs by tree.
import { readFileSync, writeFileSync } from "node:fs";
const [a, b, out] = process.argv.slice(2);
const read = (f) => readFileSync(f, "utf8").trim().split("\n").map((l) => JSON.parse(l));
const base = new Map(read(a).map((s) => [s.key, s]));
const rows = read(b).map((s) => {
  const o = base.get(s.key);
  for (const [c, phases] of Object.entries(s.conds)) for (const [p, list] of Object.entries(phases)) {
    const other = o.conds[c][p];
    if (other.length !== list.length) throw new Error(`${s.key} ${c} ${p}: ${other.length} vs ${list.length} updates`);
    list.forEach((r, i) => { const q = other[i]; if (q[0] !== r[0] || q[1] !== r[1] || q[2] !== r[2] || q[3] !== r[3]) throw new Error(`${s.key} ${c} ${p} update ${i} differs`); r[4] = q[6]; r[5] = q[7]; });
  }
  return JSON.stringify(s);
});
writeFileSync(out, rows.join("\n") + "\n");
console.log(`${rows.length} sessions`);
