// eval.mjs — edge-drop study: target, guards and selection exactly as
// pre-registered (measurements/resonance-edge-drop-prereg-2026-12-14.md).
//   node scripts/resonance/edge/eval.mjs --root=<study dir> --split=dev|conf [--md]
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { CANDIDATES, parts } from "./candidates.mjs";
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("=");
const root = path.resolve(arg("root", "build/resonance-edge")), split = arg("split", "dev");
const BAR = split === "dev" ? { T: 0.5, each: 0.8 } : { T: 0.6, each: 0.9 };
const med = (a) => { const s = [...a].sort((x, y) => x - y), h = s.length >> 1; return !s.length ? NaN : s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
const q = (a, p) => { const s = [...a].sort((x, y) => x - y), i = p * (s.length - 1), f = Math.floor(i); return s[f] + (s[Math.min(s.length - 1, f + 1)] - s[f]) * (i - f); };
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const sd = (a) => { const m = mean(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / (a.length - 1)); };
const R = {}; // cand -> rows
for (const f of readdirSync(path.join(root, "posts")).filter((f) => new RegExp(`^(sc|mn|mns|ls)-${split}-`).test(f)))
  for (const l of readFileSync(path.join(root, "posts", f), "utf8").split("\n")) {
    if (!l) continue;
    const r = JSON.parse(l), v = r.posts.filter((p) => p[1] !== null && p[4] >= 1);
    const m = med(v.map((p) => p[1]));
    (R[r.cand] ??= []).push({ ...r, v, m, mPlain: med(v.map((p) => p[2])), n: r.posts.length });
  }
function measure(rows) {
  const sel = (set, sex, cond) => rows.filter((r) => r.set === set && r.sex === sex && (!cond || r.cond === cond));
  const pool = (S, fn) => 100 * S.reduce((a, r) => a + r.v.filter((p) => fn(p, r)).length, 0) / Math.max(1, S.reduce((a, r) => a + r.v.length, 0));
  const edge = (S) => pool(S, (p) => p[3] !== 0), exc = (S) => pool(S, (p, r) => Math.abs(p[1] - r.m) >= 0.8);
  const o = { edge: {}, exc: {}, cov: {}, L: {}, step: {}, sd: {}, t50: {}, leak: {}, auc: NaN };
  for (const s of "FM") {
    const mns = sel("mns", s);
    o.edge[`sc${s}`] = edge(sel("sc", s)); o.exc[`sc${s}`] = exc(sel("sc", s));
    o.edge[`mns${s}`] = edge(mns.filter((r) => r.cond !== "pink_15+dfn3")); o.edge[`mn${s}`] = edge(sel("mn", s));
    o.edge[`dfn3${s}`] = edge(mns.filter((r) => r.cond === "pink_15+dfn3"));
    for (const set of ["sc", "mn"]) o.cov[set + s] = 100 * sel(set, s).reduce((a, r) => a + r.v.length, 0) / sel(set, s).reduce((a, r) => a + r.n, 0);
    const L = sel("ls", s, "L");
    o.cov[`ls${s}`] = 100 * L.reduce((a, r) => a + r.v.length, 0) / L.reduce((a, r) => a + r.n, 0);
    o.L[s] = Object.fromEntries(L.map((r) => [r.speaker, r.m]));
    o.sd[s] = med(L.map((r) => sd(r.v.map((p) => p[1]))));
    const N = Object.fromEntries(sel("ls", s, "N").map((r) => [r.speaker, r]));
    for (const c of ["U05", "D05", "U10", "D10"]) o.step[c + s] = Object.fromEntries(sel("ls", s, c).map((r) => [r.speaker, r.m - N[r.speaker].m]));
    o.leak[s] = med(["P4u", "P4d"].flatMap((c) => sel("ls", s, c).map((r) => Math.abs(r.mPlain - N[r.speaker].mPlain))));
    for (const dir of ["up", "down"]) {
      const t = [];
      for (const r of [...sel("ls", s, "SU"), ...sel("ls", s, "SD")]) {
        const at = (r.cond === "SU") === (dir === "up") ? 18 : 36;
        const u = (a, b) => r.posts.filter((p) => p[1] !== null && p[0] > a && p[0] <= b);
        const A = med(u(at - 6, at).map((p) => p[1])), B = med(u(at + 12, at + 18).map((p) => p[1]));
        if (!(Math.sign(B - A) === (dir === "up" ? 1 : -1) && Math.abs(B - A) >= 0.3)) { t.push(Infinity); continue; }
        const hit = u(at, at + 18).find((p) => (p[1] - (A + B) / 2) * Math.sign(B - A) >= 0);
        t.push(hit ? hit[0] - at : Infinity);
      }
      o.t50[dir + s] = med(t);
    }
  }
  const W = sel("ls", "F", "L").flatMap((r) => r.v.map((p) => p[1])).sort((a, b) => a - b), Mn = sel("ls", "M", "L").flatMap((r) => r.v.map((p) => p[1])).sort((a, b) => a - b);
  let k = 0, j = 0, s = 0;
  for (const w of W) { while (k < Mn.length && Mn[k] < w) k++; while (j < Mn.length && Mn[j] <= w) j++; s += (k + j) / 2; }
  o.auc = s / (W.length * Mn.length);
  return o;
}
const S0 = measure(R.S0), rows = [];
for (const name of Object.keys(CANDIDATES).filter((n) => R[n])) {
  if (R[name].length !== R.S0.length) throw new Error(`${name}: ${R[name].length} streams, S0 ${R.S0.length}`);
  const o = measure(R[name]), fails = [];
  const ratio = [o.edge.scF / S0.edge.scF, o.edge.scM / S0.edge.scM, o.exc.scF / S0.exc.scF, o.exc.scM / S0.exc.scM, o.edge.mnsF / S0.edge.mnsF, o.edge.mnsM / S0.edge.mnsM];
  const T = mean(ratio);
  if (T > BAR.T || ratio.some((x) => x > BAR.each)) fails.push("target");
  if (o.auc < S0.auc - 0.01) fails.push("G2");
  const g = {};
  for (const s of "FM") {
    const d = Object.keys(S0.L[s]).map((k) => o.L[s][k] - S0.L[s][k]);
    g[`G1${s}`] = [mean(d), q(d.map(Math.abs), 0.9)];
    if (Math.abs(mean(d)) > 0.1 || g[`G1${s}`][1] > 0.25) fails.push(`G1-${s}`);
    let flips = 0; const rr = [];
    for (const c of ["U05", "D05", "U10", "D10"]) {
      const a = o.step[c + s], b = S0.step[c + s], sg = c[0] === "U" ? 1 : -1;
      rr.push(mean(Object.values(a)) / mean(Object.values(b)));
      for (const k of Object.keys(b)) if (b[k] * sg > 0 && !(a[k] * sg > 0)) flips++;
    }
    g[`G3${s}`] = [Math.min(...rr), Math.max(...rr), flips];
    if (Math.min(...rr) < 0.85 || Math.max(...rr) > 1.2 || flips > 1) fails.push(`G3-${s}`);
    g[`G4${s}`] = o.sd[s] / S0.sd[s];
    if (g[`G4${s}`] > 1.05) fails.push(`G4-${s}`);
    for (const dir of ["up", "down"]) if (o.t50[dir + s] > S0.t50[dir + s] + 0.3 + 1e-9) fails.push(`G5-${dir}${s}`);
    if (o.leak[s] > S0.leak[s] + 0.05) fails.push(`G6-${s}`);
    for (const set of ["ls", "sc", "mn"]) if (o.cov[set + s] < S0.cov[set + s] - 3) fails.push(`G7-${set}${s}`);
  }
  rows.push({ name, T, ratio, o, g, fails: [...new Set(fails)] });
}
const f2 = (x) => (Number.isFinite(x) ? x.toFixed(2) : String(x)), f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : "–");
console.log("| cand | T | SC edge % h / l | SC exc % h / l | MNS edge % w / m | G1 shift w / m (q90) | G2 AUC | G3 response w / m (flips) | G4 SD × w / m | G5 T50 s ↑w ↑m ↓w ↓m | G6 leak w / m | G7 cover. LS w / m, SC h / l, MN w / m | fails |");
console.log("|---|---|---|---|---|---|---|---|---|---|---|---|---|");
for (const { name, T, o, g, fails } of rows)
  console.log(`| ${name} | ${f2(T)} | ${f1(o.edge.scF)} / ${f1(o.edge.scM)} | ${f1(o.exc.scF)} / ${f1(o.exc.scM)} | ${f1(o.edge.mnsF)} / ${f1(o.edge.mnsM)} | ${f2(g.G1F[0])} / ${f2(g.G1M[0])} (${f2(g.G1F[1])} / ${f2(g.G1M[1])}) | ${o.auc.toFixed(3)} | ${f2(g.G3F[0])}–${f2(g.G3F[1])} / ${f2(g.G3M[0])}–${f2(g.G3M[1])} (${g.G3F[2]} / ${g.G3M[2]}) | ${f2(g.G4F)} / ${f2(g.G4M)} | ${f1(o.t50.upF)} ${f1(o.t50.upM)} ${f1(o.t50.downF)} ${f1(o.t50.downM)} | ${f2(o.leak.F)} / ${f2(o.leak.M)} | ${["lsF", "lsM", "scF", "scM", "mnF", "mnM"].map((k) => f1(o.cov[k])).join(" ")} | ${name === "S0" ? "—" : fails.join(", ") || "none"} |`);
if (rows.some((r) => Number.isFinite(r.o.edge.dfn3F) && r.o.edge.dfn3F + r.o.edge.dfn3M > 0)) for (const r of rows) console.log(`${r.name}: DeepFilterNet 3 edge % women ${f1(r.o.edge.dfn3F)}, men ${f1(r.o.edge.dfn3M)}`);
const ok = rows.filter((r) => r.name !== "S0" && !r.fails.length).sort((a, b) => a.T - b.T);
if (!ok.length) console.log("\nno candidate passes");
else {
  const pick = ok.filter((r) => r.T <= ok[0].T + 0.05).sort((a, b) => parts(a.name) - parts(b.name) || a.T - b.T)[0];
  console.log(`\npasses: ${ok.map((r) => `${r.name} (${f2(r.T)})`).join(", ")}\npick: ${pick.name}`);
}
