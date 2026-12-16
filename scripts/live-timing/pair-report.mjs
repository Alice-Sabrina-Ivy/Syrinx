// pair-report.mjs <pair-replay json ...> -- the table of part A (measurements/live-timing-prereg-2026-12-15.md)
import { readFileSync } from "node:fs";
const R = {};
for (const f of process.argv.slice(2)) for (const [k, g] of Object.entries(JSON.parse(readFileSync(f, "utf8")))) {
  const a = R[k] ??= { frames: 0, timeouts: 0, held: 0, reuseBase: 0, maxWait: 0, diffFirst: 0, ageB: [], ageH: [], base: {}, head: {} };
  for (const c of ["frames", "timeouts", "held", "reuseBase", "diffFirst"]) a[c] += g[c];
  a.maxWait = Math.max(a.maxWait, g.maxWait); a.ageB.push(g.ageB); a.ageH.push(g.ageH);
  for (const s of ["base", "head"]) for (const [c, v] of Object.entries(g[s])) a[s][c] = (a[s][c] ?? 0) + v;
}
const w = (l, p) => l.reduce((s, x) => s + x[p] * x.n, 0) / l.reduce((s, x) => s + x.n, 0);
const p = (a, b) => (100 * a / b).toFixed(2);
console.log("schedule | sex | age of pitch p50 / p95 ms, now -> new | within 5 % now -> new | same, at one fixed time | blank | painted where unvoiced | recorded again from a used post | painted frames new/now | ran into the wait % | longest wait | differs from pitch-first");
for (const [k, g] of Object.entries(R).sort()) {
  const [n, sex] = k.split("|"), b = g.base, h = g.head;
  console.log([n.padEnd(22), sex, `${w(g.ageB, "p50").toFixed(1)}/${w(g.ageB, "p95").toFixed(1)} -> ${w(g.ageH, "p50").toFixed(1)}/${w(g.ageH, "p95").toFixed(1)}`,
    `${p(b.ok, b.v)} -> ${p(h.ok, h.v)}`, `${p(b.ok0, b.v0)} -> ${p(h.ok0, h.v0)}`, `${p(b.blank, b.v)} -> ${p(h.blank, h.v)}`, `${p(b.uvp, b.uv)} -> ${p(h.uvp, h.uv)}`, `${b.phantom} -> ${h.phantom}`, (h.paint / b.paint).toFixed(4), p(g.timeouts, g.frames), g.maxWait.toFixed(1), g.diffFirst].join(" | "));
}
