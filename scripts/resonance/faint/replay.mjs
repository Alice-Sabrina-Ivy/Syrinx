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
    snr(E) { if (fifo.length < min) return null; let s = 0; IN.forEach((b, k) => { s += E[b] - S[k][Math.floor(q * S[k].length)]; }); return (4.343 * s) / IN.length; },
  };
}
const median = (a) => { const s = [...a].sort((x, y) => x - y), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
export function load(root, id) {
  const j = JSON.parse(readFileSync(path.join(root, "ev", `${id}.json`), "utf8")), b = readFileSync(path.join(root, "ev", `${id}.f32`));
  j.rows = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); return j;
}
/** Both estimators' bins with the voice's level over the noise: one pass per stream, shared by the candidates. */
export function bins(j, gates = []) {
  const floor = createFloor(), out = [], T = 100, mk = () => ({ ring: [], inBin: 0 }), V = { 0: mk() }; for (const g of gates) V[g] = mk();
  let acc = new Float64Array(64), n = 0, snrs = []; const leTrail = [];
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
    const s = floor.snr(E); snrs.push(s); if (snrs.length > T) snrs.shift();
    const m = E.reduce((a, b) => a + b, 0) / 64; for (let b = 0; b < 64; b++) acc[b] += E[b] - m; n++;
    if (row[0] !== 0 || row[24] !== 0) for (const g in V) if (+g === 0 || s === null || s >= +g) { const v = V[g]; v.ring.push(row.subarray(0, 25)); if (v.ring.length > T) v.ring.shift(); v.inBin++; }
  };
  // a frame belongs to the 150 ms bin its time is in; bins are read when they are stamped, after the frames behind them
  const q = []; let nextBin = 1; const closed = [];
  const close = () => {
    const o = { te: nextBin * 0.15, snr: snrs.length && snrs.every((s) => s !== null) ? median(snrs) : null, v: {} };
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
