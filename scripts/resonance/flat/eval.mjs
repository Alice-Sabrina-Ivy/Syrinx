// eval.mjs — flat-speech study: theta from the dev holds, then bars 1-6 of
// measurements/resonance-flat-speech-prereg-2026-12-15.md for every candidate.
//   node scripts/resonance/flat/eval.mjs --root=<study dir> --split=dev
//   node scripts/resonance/flat/eval.mjs --root=<study dir> --split=conf --cands=S0,<pick> --theta='{"S2":3.1}'
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { createSpectralMovement } from "../../../src/resonance/spectralMovement.js";
import { candidate, load, replay, PITCH_ONLY } from "./replay.mjs";
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("=");
const root = path.resolve(arg("root", "build/resonance-flat")), split = arg("split", "dev");
const list = (n) => JSON.parse(readFileSync(path.join(root, `${n}-${split}.json`), "utf8")).filter((r) => existsSync(path.join(root, "ev", `${r.id}.f32`)));
const q = (a, p) => { const s = [...a].sort((x, y) => x - y); if (!s.length) return NaN; const i = (s.length - 1) * p, l = Math.floor(i); return s[l] + (s[Math.min(l + 1, s.length - 1)] - s[l]) * (i - l); };
const f = (v, d = 2) => (Number.isFinite(v) ? v.toFixed(d) : "—");
const flat = list("flat"), holds = list("holds"), J = new Map(), get = (id) => J.get(id) ?? (J.set(id, load(root, id)), J.get(id));
console.log(`split ${split}: flat streams ${flat.length}, hold streams ${holds.length}`);

/** Movement at every chunk whose whole last second lies in a hold (or, for flat speech, anywhere voiced). */
function measure(j, kind, spans) {
  const m = createSpectralMovement({ kind, thresholdDb: 0 }), vals = []; let audio = 0;
  const run = (evs) => { for (const e of evs) if (e[0] === "b") m.frame(e[1], j.bands.subarray(e[2] * j.D, (e[2] + 1) * j.D)); };
  for (const [ct, n, A, B] of j.ev) { audio += n; m.now(audio / 48000); if (spans.some(([a, b]) => ct - 1 >= a && ct <= b)) { const v = m.value(1); if (v !== null) vals.push(v); } run(A); for (const [, evs] of B) run(evs); }
  return vals;
}
let theta = JSON.parse(arg("theta", "null"));
if (!theta) {
  theta = {};
  for (const kind of "SD") {
    const V = { F: [], M: [] };
    for (const r of holds.filter((x) => x.cond === "clean")) V[r.sex].push(...measure(get(r.id), kind, r.holds));
    for (const p of [2, 5]) theta[`${kind}${p}`] = Math.ceil(Math.max(q(V.F, 1 - p / 100), q(V.M, 1 - p / 100)) * 10) / 10;
    console.log(`${kind} in holds, dB: women median ${f(q(V.F, .5))} q95 ${f(q(V.F, .95))} q98 ${f(q(V.F, .98))} | men ${f(q(V.M, .5))} ${f(q(V.M, .95))} ${f(q(V.M, .98))}`);
    for (const cond of ["mono", "nat"]) { const w = flat.filter((r) => r.cond === cond).flatMap((r) => measure(get(r.id), kind, [[0, 1e9]])); console.log(`${kind} in ${cond} speech: q02 ${f(q(w, .02))} q10 ${f(q(w, .1))} median ${f(q(w, .5))}`); }
  }
}
console.log("theta", JSON.stringify(theta));
const names = arg("cands", "S0,P10,P07,P05,L2,S2,S5,D2,D5").split(","), T = {};
const uAt = (P, t) => { let v = null; for (const p of P) { if (p[0] > t) break; v = p[1]; } return v; };
for (const n of names) {
  const opt = candidate(n, theta), R = (T[n] = {});
  for (const r of flat) {
    const o = replay(get(r.id), opt), K = (R[`${r.cond} ${r.sex}`] ??= { ign: [], med: {}, jumps: 0, min: 0, stretch: [] });
    K.ign.push(o.voiced.reduce((a, v) => a + v[1], 0) / o.voiced.length);
    let s = 0, best = 0; for (const v of o.voiced) { s = v[1] ? s + 1 : 0; best = Math.max(best, s); } K.stretch.push(best * 0.025);
    const us = o.posts.filter((p) => p[1] !== null); K.med[r.speaker] = q(us.map((p) => p[1]), .5); K.min += us.length / 300;
    for (let i = 5, hold = -1; i < us.length; i++) if (i > hold && Math.abs(us[i][1] - us[i - 5][1]) >= 0.8) { K.jumps++; hold = i + 5; }
  }
  for (const r of holds) {
    const o = replay(get(r.id), opt), K = (R[`hold ${r.cond} ${r.sex}`] ??= { n: 0, ign: 0, d: [] });
    for (const [a, b] of r.holds) {
      for (const x of o.bins) if (x[1] !== null && x[0] >= a + 1 && x[0] <= b) { K.n++; K.ign += 1 - x[2]; }
      const u0 = uAt(o.posts, a), u1 = uAt(o.posts, b + 0.3); if (u0 !== null && u1 !== null) K.d.push(Math.abs(u1 - u0));
    }
  }
}
const S = T.S0, pass = {};
console.log("\nflat speech: share of voiced time ignored, % (mean) | longest ignored stretch, voiced s (median)");
for (const n of names) console.log(n.padEnd(4), ["nat F", "nat M", "q F", "q M", "mono F", "mono M"].map((k) => { const K = T[n][k]; return `${k} ${f(100 * K.ign.reduce((a, b) => a + b, 0) / K.ign.length, 1)} | ${f(q(K.stretch, .5), 1)}`.padEnd(20); }).join(" "));
console.log("\nholds: share of bins > 1 s in that are ignored, % ; |change of the line over a hold| q50 / q90, u");
for (const n of names) console.log(n.padEnd(4), ["hold clean F", "hold clean M", "hold n15 F", "hold n15 M"].map((k) => { const K = T[n][k]; return `${k} ${f(100 * K.ign / K.n, 1)} ; ${f(q(K.d, .5))} / ${f(q(K.d, .9))} (n ${K.d.length})`.padEnd(46); }).join(" "));
console.log("\nreadings: nat |median - S0's| q50 / q90, jumps >= 0.8 u ; flat |median - natural S0 median| q50");
for (const n of names) {
  const mean = (k, t = T[n]) => 100 * t[k].ign.reduce((a, b) => a + b, 0) / t[k].ign.length, P = [[], [], [], [], [], []], line = [];
  for (const s of "FM") {
    const d = Object.keys(S[`nat ${s}`].med).map((k) => Math.abs(T[n][`nat ${s}`].med[k] - S[`nat ${s}`].med[k])).filter(Number.isFinite);
    const e = (t, c) => q(Object.keys(S[`nat ${s}`].med).map((k) => Math.abs(t[`${c} ${s}`].med[k] - S[`nat ${s}`].med[k])).filter(Number.isFinite), .5);
    line.push(`${s}: nat ${f(q(d, .5))} / ${f(q(d, .9))}, jumps ${T[n][`nat ${s}`].jumps} ; q ${f(e(T[n], "q"))} mono ${f(e(T[n], "mono"))} (jumps ${T[n][`q ${s}`].jumps} ${T[n][`mono ${s}`].jumps})`);
    for (const c of ["q", "mono"]) { P[0].push(mean(`${c} ${s}`) <= Math.min(10, mean(`${c} ${s}`, S) / 2)); P[5].push(e(T[n], c) <= e(S, c) + 0.05); }
    const h = (t, c) => 100 * t[`hold ${c} ${s}`].ign / t[`hold ${c} ${s}`].n;
    P[1].push(h(T[n], "clean") >= h(S, "clean") - 3); P[3].push(h(T[n], "n15") >= h(S, "n15") - 10);
    P[2].push(q(T[n][`hold clean ${s}`].d, .9) <= q(S[`hold clean ${s}`].d, .9) + 0.05);
    P[4].push(q(d, .5) <= 0.05 && q(d, .9) <= 0.10 && T[n][`nat ${s}`].jumps <= S[`nat ${s}`].jumps * 1.1 + 1);
  }
  console.log(n.padEnd(4), line.join("  ")); pass[n] = [P.map((x) => (x.every(Boolean) ? "ok" : "MISS")), Math.max(...["q F", "q M", "mono F", "mono M"].map((k) => mean(k)))];
}
console.log("\nbars 1-6"); for (const n of names) console.log(n.padEnd(4), pass[n][0].map((x, i) => `${i + 1}:${x}`).join(" "), ` worst flat ignored ${f(pass[n][1], 4)}%`);
