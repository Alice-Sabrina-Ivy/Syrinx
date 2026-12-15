// replay.mjs — faint-voice study: the shipped cue (src/resonance/resonanceCue.js) fed with each
// candidate's bins, from the streams dumped by dump.mjs.
// Candidates: measurements/resonance-faint-voice-prereg-2026-12-15.md.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createResonanceCue } from "../../../src/resonance/resonanceCue.js";
import { createPostClock } from "../../../src/resonance/postClock.js";
import { FC } from "./bands.mjs";
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const asset = (f) => JSON.parse(readFileSync(path.join(repo, "public/resonance-lab", f), "utf8"));
export const REF = asset("reference.json");
const LE = asset("le_ens_h64.json"), SEL = [...FC.keys()].filter((i) => FC[i] >= LE.feat.flo * 0.999 && FC[i] <= LE.feat.fhi * 1.001);
const IN = [...FC.keys()].filter((i) => FC[i] >= 800 && FC[i] <= 5000);
export const LN = (j) => 0.24 - 0.02 * j;
export const toU = (n, v) => (v - REF[n].menMedian) / (REF[n].womenMedian - REF[n].menMedian), fromU = (u) => REF.vtln.menMedian + u * (REF.vtln.womenMedian - REF.vtln.menMedian);
/** le.js's bin score from the mean of its frames' mean-removed band energies. */
function leScore(acc, n) {
  const X = SEL.map((i) => acc[i] / n), mu = X.reduce((a, b) => a + b, 0) / X.length; let s = 0;
  for (const m of LE.members) {
    const z = X.map((x, i) => (x - mu - m.mu[i]) / m.sd[i]), W = m.mlp["0.weight"], b = m.mlp["0.bias"], v = m.mlp["2.weight"][0]; let o = m.mlp["2.bias"][0];
    for (let j = 0; j < b.length; j++) { let q = b[j]; const r = W[j]; for (let i = 0; i < z.length; i++) q += r[i] * z[i]; o += v[j] * Math.tanh(q); }
    s += o;
  }
  return s / LE.members.length;
}
/** The room noise per band: the FLOOR.q quantile of the last FLOOR.windowS of frames, one per 50 ms. */
export const FLOOR = { q: 0.1, windowS: 20, min: 20 };
export function createFloor({ q, windowS, min } = FLOOR) {
  const cap = Math.round(windowS / 0.05), S = IN.map(() => []), fifo = [];
  return {
    add(E) { // sorted insert per band
      if (fifo.length === cap) { const old = fifo.shift(); IN.forEach((_, k) => { const a = S[k]; a.splice(a.indexOf(old[k]), 1); }); }
      const x = IN.map((b) => E[b]); fifo.push(x);
      x.forEach((v, k) => { const a = S[k]; let lo = 0, hi = a.length; while (lo < hi) { const h = (lo + hi) >> 1; if (a[h] < v) lo = h + 1; else hi = h; } a.splice(lo, 0, v); });
    },
    /** mean over 800-5000 Hz of the frame's level above the noise, dB; null until `min` frames */
    /** the frame's level above the noise at vtln's 92 points, dB; null until `min` frames */
    levels(E) { if (fifo.length < min) return null; const x = IN.map((b, k) => 4.343 * (E[b] - S[k][Math.floor(q * S[k].length)])); return AT.map((a) => { const i = Math.min(IN.length - 2, Math.max(0, Math.floor(a) - IN[0])), w = Math.min(1, Math.max(0, a - IN[i])); return x[i] * (1 - w) + x[i + 1] * w; }); },
    snr(E) { if (fifo.length < min) return null; let s = 0; IN.forEach((b, k) => { s += E[b] - S[k][Math.floor(q * S[k].length)]; }); return (4.343 * s) / IN.length; },
  };
}
/** vtln's per-warp scores with a polynomial of the given degree in log frequency taken out of the frame and the model. */
const VT = asset("vtln_warp.json");
export function createTiltScorer(deg) {
  const D = 92, Q = []; // orthonormal polynomials 0..deg
  for (let p = 0; p <= deg; p++) { const v = Float64Array.from({ length: D }, (_, d) => (d / (D - 1) - 0.5) ** p); for (const q of Q) { let s = 0; for (let d = 0; d < D; d++) s += q[d] * v[d]; for (let d = 0; d < D; d++) v[d] -= s * q[d]; } const n = Math.hypot(...v); Q.push(v.map((x) => x / n)); }
  const out = (x) => { for (const q of Q) { let s = 0; for (let d = 0; d < D; d++) s += q[d] * x[d]; for (let d = 0; d < D; d++) x[d] -= s * q[d]; } return x; };
  const K = VT.w.length, M = [], P = [], C = [];
  for (let j = 0; j < 25; j++) for (let k = 0; k < K; k++) { M.push(out(Float64Array.from(VT.mu[k].slice(j, j + D)))); const v = VT.var[k].slice(j, j + D); P.push(Float64Array.from(v, (x) => 1 / x)); C.push(Math.log(VT.w[k]) - 0.5 * v.reduce((a, x) => a + Math.log(2 * Math.PI * x), 0)); }
  const x = new Float64Array(D), order = Int32Array.from({ length: 25 * K }, (_, i) => i % K), lp = new Float64Array(K);
  return (X, r) => {
    x.set(X); out(x);
    for (let j = 0; j < 25; j++) {
      let mx = -Infinity, best = 0, n = 0;
      for (let i = 0; i < K; i++) { const c = j * K + order[j * K + i], m = M[c], p = P[c], lim = 2 * (C[c] - mx + 40); let a = 0, d = 0; while (d < D) { const e = Math.min(D, d + 8); for (; d < e; d++) { const t = x[d] - m[d]; a += p[d] * t * t; } if (a > lim) break; } if (a > lim) continue; const s = C[c] - 0.5 * a; lp[n++] = s; if (s > mx) { mx = s; best = i; } }
      if (best) { const t = order[j * K + best]; order[j * K + best] = order[j * K]; order[j * K] = t; }
      let se = 0; for (let i = 0; i < n; i++) se += Math.exp(lp[i] - mx); r[j] = mx + Math.log(se);
    }
  };
}
/**
 * Round 2's scorer: a polynomial of degree deg in log frequency is free per frame and component
 * (marginal likelihood under the model's variances); from = the band's first point of 92;
 * a point counts when level[d] >= 6 dB over the noise (level null = every point).
 */
export function createFreeScorer(deg, from, step = 2, need = 0.4) {
  const idx = []; for (let d = from; d < 92; d += step) idx.push(d);
  const n = idx.length, K = VT.w.length, C = 25 * K, M = new Float64Array(C * n), P = new Float64Array(C * n), LV = new Float64Array(C * n), LW = VT.w.map(Math.log);
  for (let j = 0; j < 25; j++) for (let k = 0; k < K; k++) idx.forEach((d, i) => { const o = (j * K + k) * n + i, v = VT.var[k][j + d]; M[o] = VT.mu[k][j + d]; P[o] = 1 / v; LV[o] = Math.log(v); });
  const T1 = Float64Array.from(idx, (d) => d / 91 - 0.5), use = new Int32Array(n), lp = new Float64Array(K);
  return (X, level, r) => {
    let u = 0; for (let i = 0; i < n; i++) if (!level || level[idx[i]] >= 6) use[u++] = i;
    if (u < need * n) return false;
    for (let j = 0; j < 25; j++) {
      let mx = -Infinity;
      for (let k = 0; k < K; k++) {
        const o = (j * K + k) * n; let q = 0, l = 0, a0 = 0, a1 = 0, a2 = 0, a3 = 0, a4 = 0, b0 = 0, b1 = 0, b2 = 0;
        for (let h = 0; h < u; h++) {
          const i = use[h], p = P[o + i], e = X[idx[i]] - M[o + i], pe = p * e, t = T1[i]; q += pe * e; l += LV[o + i]; a0 += p; b0 += pe;
          if (deg > 0) { const pt = p * t; a1 += pt; a2 += pt * t; b1 += pe * t; if (deg > 1) { const t2 = t * t; a3 += pt * t2; a4 += p * t2 * t2; b2 += pe * t2; } }
        }
        // minus the part a free polynomial explains, and its volume (Cholesky, step by step)
        let g = q - (b0 * b0) / a0, v = Math.log(a0);
        if (deg > 0) { const s11 = a2 - (a1 * a1) / a0, c1 = b1 - (a1 * b0) / a0; g -= (c1 * c1) / s11; v += Math.log(s11);
          if (deg > 1) { const s12 = a3 - (a1 * a2) / a0, s22 = a4 - (a2 * a2) / a0 - (s12 * s12) / s11, c2 = b2 - (a2 * b0) / a0 - (s12 * c1) / s11; g -= (c2 * c2) / s22; v += Math.log(s22); } }
        const s = LW[k] - 0.5 * (l + g + v); lp[k] = s; if (s > mx) mx = s;
      }
      let se = 0; for (let k = 0; k < K; k++) se += Math.exp(lp[k] - mx); r[j] = mx + Math.log(se);
    }
    return true;
  };
}
export const SCORERS = Object.fromEntries([0, 1, 2].flatMap((g) => [8, 12].flatMap((b) => [0, 1].map((m) => [`M${g}-${b}${m ? "m" : ""}`, [g, b, m]]))).filter(([k]) => k !== "M0-8"));
const FREE = Object.fromEntries(Object.entries(SCORERS).map(([k, [g, b, m]]) => [k, { f: createFreeScorer(g, b === 12 ? 20 : 0), m }]));
// round 3: M1-8m with the noise subtracted (s) and / or points counted from 10 dB (t)
for (const [k, th, sub] of [["M1", 6, 0], ["M1s", 6, 1], ["M1t", 10, 0], ["M1ts", 10, 1]]) {
  const f = createFreeScorer(1, 0), x = new Float64Array(92);
  FREE[k] = { m: 1, f: (X, level, r) => {
    if (!level) return f(X, null, r);
    for (let d = 0; d < 92; d++) x[d] = X[d] + (sub && level[d] >= th ? Math.log(1 - 10 ** (-(level[d] - 2) / 10)) : 0);
    return f(x, level.map((l) => l - th + 6), r);
  } };
}
export const ROUND3 = ["M1", "M1s", "M1t", "M1ts"];
// the 92 points' place between le's bands (both are log-spaced)
const AT = Array.from({ length: 92 }, (_, d) => (Math.log(800 * Math.exp(0.02 * d) / 150) / Math.log(6000 / 150)) * 63);
const LO = [...FC.keys()].filter((i) => FC[i] >= 800 && FC[i] < 1200), HI = [...FC.keys()].filter((i) => FC[i] >= 1200 && FC[i] <= 5000);
/** How steep a frame is: its mean level at 800-1200 Hz minus that at 1200-5000 Hz, dB. */
export const steepness = (E) => 4.343 * (LO.reduce((s, i) => s + E[i], 0) / LO.length - HI.reduce((s, i) => s + E[i], 0) / HI.length);
const median = (a) => { const s = [...a].sort((x, y) => x - y), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
export function load(root, id) {
  const j = JSON.parse(readFileSync(path.join(root, "ev", `${id}.json`), "utf8")), b = readFileSync(path.join(root, "ev", `${id}.f32`));
  j.rows = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); return j;
}
const TILT = { T1: createTiltScorer(1), T2: createTiltScorer(2) };
/** Both estimators' bins with the voice's steepness and its level over the noise: one pass per stream, shared by the candidates. */
export function bins(j, gates = [], tilts = [], scorers = []) {
  const floor = createFloor(), out = [], T = 100, mk = () => ({ ring: [], inBin: 0 }), V = { 0: mk() }; for (const g of [...gates, ...tilts, ...scorers]) V[g] = mk();
  let acc = new Float64Array(64), n = 0, snrs = [], steeps = []; const leTrail = [];
  const peak = (R) => {
    const c = new Float64Array(25); for (const r of R) for (let i = 0; i < 25; i++) c[i] += r[i];
    let k = 0; for (let i = 1; i < 25; i++) if (c[i] > c[k]) k = i;
    if (k > 0 && k < 24) { const a = c[k - 1], b = c[k], d = c[k + 1], den = a - 2 * b + d; return LN(k + Math.min(0.5, Math.max(-0.5, den < 0 ? (0.5 * (a - d)) / den : 0))); }
    return LN(k);
  };
  const ev = (e) => {
    if (e[0] === "s") return; const row = j.rows.subarray(e[2] * j.D, (e[2] + 1) * j.D), E = row.subarray(25, 89), gi = Math.round((e[1] - 0.005) / 0.01);
    if (gi % 5 === 0) floor.add(E);
    if (e[0] !== "f") return;
    const s = floor.snr(E); snrs.push(s); if (snrs.length > T) snrs.shift(); steeps.push(steepness(E)); if (steeps.length > T) steeps.shift();
    const m = E.reduce((a, b) => a + b, 0) / 64; for (let b = 0; b < 64; b++) acc[b] += E[b] - m; n++;
    const lev = scorers.length ? floor.levels(E) : null;
    if (row[0] !== 0 || row[24] !== 0) for (const g of scorers) { const r = new Float32Array(25); if (FREE[g].f(row.subarray(89, 181), FREE[g].m ? lev : null, r)) { const v = V[g]; v.ring.push(r); if (v.ring.length > T) v.ring.shift(); v.inBin++; } }
    if (row[0] !== 0 || row[24] !== 0) for (const g in V) if (!FREE[g]) if (TILT[g] || +g === 0 || s === null || s >= +g) { const v = V[g]; let r = row.subarray(0, 25); if (TILT[g]) { r = new Float32Array(25); TILT[g](row.subarray(89, 181), r); } v.ring.push(r); if (v.ring.length > T) v.ring.shift(); v.inBin++; }
  };
  // a frame belongs to the 150 ms bin its time is in; bins are read when they are stamped, after the frames behind them
  const q = []; let nextBin = 1; const closed = [];
  const close = () => {
    const o = { te: nextBin * 0.15, snr: snrs.length && snrs.every((s) => s !== null) ? median(snrs) : null, steep: steeps.length ? median(steeps) : null, v: {} };
    for (const g in V) { o.v[g] = V[g].inBin >= 3 ? peak(V[g].ring) : null; V[g].inBin = 0; }
    o.le = n >= 3 ? leScore(acc, n) : null; if (n > 0) { leTrail.push([o.le === null ? null : o.le * 1, n]); }
    let w = 0, s = 0, c = 0; for (let i = leTrail.length - 1; i >= 0 && c < T; i--) { const [x, k] = leTrail[i]; c += k; if (x !== null) { w += k; s += x * k; } }
    o.leS = o.le === null ? null : s / w; acc = new Float64Array(64); n = 0; closed.push(o); nextBin++;
  };
  const feed = (evs) => { for (const e of evs) { if (e[0] === "f" || e[0] === "u") { while (e[1] - 1e-9 >= nextBin * 0.15) close(); ev(e); } else if (e[0] === "s") { while (closed.length * 0.15 < e[1] - 0.01) close(); } } };
  for (const [, , A, B] of j.ev) { feed(A); for (const [, b] of B) feed(b); }
  return closed;
}
export const clampEdge = 0.2395;
/** -> posts [ct, u|null, uPlain|null, live, ], from the shipped cue fed with value(bin) */
export function replay(j, B, value, opts = {}) {
  const cue = createResonanceCue({ reference: REF, ...opts }), clock = createPostClock(48000), posts = [], used = [];
  let decided = 0, audio = 0, k = 0;
  const run = (evs) => { for (const e of evs) {
    if (e[0] === "f") cue.noteBand(e[1], j.rows.subarray(e[2] * j.D + 89, (e[2] + 1) * j.D));
    else if (e[0] === "n") { cue.noteNarrowband(!!e[1]); decided = e[2]; }
    else if (e[0] === "s") { const b = B[k++]; if (Math.abs(b.te - e[1]) > 1e-6) throw new Error("bin clock"); const v = value(b); const kept = cue.onStamped(e[1], e[2], v); used.push([e[1], v, kept ? 1 : 0]); }
  } };
  for (const [ct, n, A, C] of j.ev) {
    audio += n; cue.noteChunk(ct, audio / 48000); run(A);
    if (clock.add(n)) { const s = cue.snapshot(); posts.push([ct, decided ? s.u : null, decided ? s.uPlain : null, s.fill >= 1 ? 1 : 0]); }
    for (const [h, evs] of C) { cue.notePitchHint(h); run(evs); }
  }
  return { posts, used };
}
