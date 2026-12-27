// softVoice.js — the resonance reading for soft, light voices
// (2026-12-15, measurements/resonance-faint-voice-2026-12-15.md).
//
// vtln (src/resonance-lab/vtln.js) matches the spectrum between 800 and 5000 Hz
// with its mean taken out, but not its slope. A soft voice falls off steeply
// above the first formant; the foot of that formant at 800 Hz then looks like
// a very high first formant, and the reading jumps to an end of the range
// (usually the bright one, sometimes the dark one) on an unchanged resonance.
// And once the voice drops under the room noise, the flat noise is scored as
// if it were formants.
//
// This module scores the same frames with the same model, but
//   - with a straight line in log frequency free for every frame and model
//     component (marginal likelihood), so only the shape on top of the slope counts;
//   - only at points >= MIN_LEVEL_DB above the room noise, with the noise's
//     power taken out (a frame with < NEED of its points left is skipped);
// and bin() blends that reading in: not at all for an ordinary voice that is
// clear of the noise (there vtln's value passes through untouched), fully for
// a steep or a nearly buried one. Where the blend needs it and it has no
// answer, the bin has no value and the line holds.
//
// Steepness: the mean level at 800-1200 Hz minus that at 1200-5000 Hz.
// Noise: per band, the FLOOR_Q quantile of one frame per 50 ms over 20 s.
// Both are medians over the last 100 voiced frames (the frames vtln pools).
//
// Scores are only computed when a bin needs them: a clear voice costs one
// short spectrum per voiced frame, and where this reading stands alone vtln
// skips its own (needsOwn). Clock: the engine's 10 ms grid.

import { createRealFFT } from "../resonance-lab/fft.js";
import { VTLN_CLAMP_EDGE } from "./resonanceCue.js";

const SR = 16000, NFFT = 1024, WIN = 512, BIN_S = 0.15, TRAIL = 100, MIN_FRAMES = 3;
const POINTS = 92;            // vtln's points, 0.02 nat apart from 800 Hz
const FLOOR_Q = 0.1, FLOOR_FRAMES = 400, FLOOR_MIN = 20, FLOOR_EVERY = 5; // grid frames
const FLOOR_BELOW_MEAN_DB = 2; // the 10 % quantile of steady noise sits about this far under its mean
export const MIN_LEVEL_DB = 6;
export const NEED = 0.4;
export const STEEP_DB = Object.freeze([14, 20]); // vtln alone below, the slope-free reading alone above
export const NOISE_DB = Object.freeze([5, 15]);  // the slope-free reading alone below, vtln alone above
/** The slope-free reading on vtln's u scale: a least-squares line through clean medians. */
export const SCALE = Object.freeze({ offset: -0.206, slope: 1.05 });
const DB = 10 / Math.LN10;

const ramp = (x, [lo, hi]) => Math.min(1, Math.max(0, (x - lo) / (hi - lo)));
function median(a) {
  const s = Float64Array.from(a).sort(), h = s.length >> 1;
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
}

// 64 triangular bands evenly spaced in log frequency, 150-6000 Hz (the lab's
// le.js bands); only those between 800 and 5000 Hz are used here.
const BAND_F = Array.from({ length: 64 }, (_, i) => 150 * Math.exp((Math.log(6000 / 150) * i) / 63));
const B0 = BAND_F.findIndex((f) => f >= 800);
const FC = BAND_F.filter((f) => f >= 800 && f <= 5000), NB = FC.length;
// Band c = sum over bins of max(0, 1 - |f - c| / bw) * power, normalised; taken from
// running sums of power and of bin * power, so a band costs a few lookups.
const BANDS = FC.map((c) => {
  const df = SR / NFFT, bw = Math.max(450, 0.25 * c), m = c / df, h = bw / df;
  const lo = Math.max(0, Math.floor(m - h) + 1), mid = Math.floor(m), hi = Math.min(NFFT / 2, Math.ceil(m + h) - 1);
  let s = 0;
  for (let k = lo; k <= hi; k++) s += 1 - Math.abs(k - m) / h;
  return { lo, mid, hi, a1: (1 - m / h) / s, a2: (1 + m / h) / s, b: 1 / (h * s) };
});
const N_LOW = FC.filter((f) => f < 1200).length;

function createBandLevels() {
  const hann = Float64Array.from({ length: WIN }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * (i + 0.5)) / WIN)), H = NFFT / 2;
  const fft = createRealFFT(NFFT), x = new Float64Array(NFFT), re = new Float64Array(H + 1), im = new Float64Array(H + 1);
  const S = new Float64Array(H + 2), K = new Float64Array(H + 2); // sums over bins < k
  return (ring, center) => {
    ring.readClamped(x, center - WIN / 2, WIN);
    for (let i = 0; i < WIN; i++) x[i] *= hann[i];
    x.fill(0, WIN);
    fft.forward(x, re, im);
    const top = BANDS[NB - 1].hi;
    for (let k = BANDS[0].lo, s = 0, q = 0; k <= top; k++) { const p = re[k] * re[k] + im[k] * im[k] + 1e-12; s += p; q += k * p; S[k + 1] = s; K[k + 1] = q; }
    S[BANDS[0].lo] = 0; K[BANDS[0].lo] = 0;
    const E = new Float64Array(NB);
    for (let b = 0; b < NB; b++) {
      const { lo, mid, hi, a1, a2, b: g } = BANDS[b];
      E[b] = DB * Math.log(a1 * (S[mid + 1] - S[lo]) + g * (K[mid + 1] - K[lo]) + a2 * (S[hi + 1] - S[mid + 1]) - g * (K[hi + 1] - K[mid + 1]) + 1e-12);
    }
    return E;
  };
}

function createNoiseFloor() {
  const sorted = Array.from({ length: NB }, () => []), fifo = [];
  const at = (a, v) => { let lo = 0, hi = a.length; while (lo < hi) { const h = (lo + hi) >> 1; if (a[h] < v) lo = h + 1; else hi = h; } return lo; };
  return {
    add(E) {
      if (fifo.length === FLOOR_FRAMES) { const old = fifo.shift(); for (let b = 0; b < NB; b++) sorted[b].splice(at(sorted[b], old[b]), 1); }
      fifo.push(E);
      for (let b = 0; b < NB; b++) sorted[b].splice(at(sorted[b], E[b]), 0, E[b]);
    },
    /** the bands' levels above the noise, dB; null for the first second */
    over(E) { return fifo.length < FLOOR_MIN ? null : E.map((v, b) => v - sorted[b][Math.floor(FLOOR_Q * fifo.length)]); },
  };
}

/**
 * vtln's model with a free slope, on every second of its points. A line taken
 * out of a frame or a component beforehand changes nothing (the line is free),
 * so both come with their least-squares line removed. Components are visited
 * best-first and left once they are sure to end PRUNE nats below the best one
 * (what a line leaves over can only grow with more points; the error is
 * < e^-PRUNE per component), as vtln.js does.
 */
function createSlopeFreeScorer(model) {
  const N = POINTS / 2, K = model.w.length, J = model.mu[0].length - POINTS + 1, B = 8, NBL = Math.ceil(N / B), PRUNE = 16;
  const T = Float64Array.from({ length: N }, (_, i) => (2 * i) / (POINTS - 1) - 0.5), LW = model.w.map(Math.log);
  const G = new Float64Array(J * K * N * 3);       // mean, 1 / variance, ln variance
  const tab = new Float64Array(J * K * NBL * 4);   // per block of 8 points: sums of ln var, p, p t, p t^2
  const tm = T.reduce((u, t) => u + t, 0) / N, tt = T.reduce((u, t) => u + (t - tm) ** 2, 0);
  function flatten(v) { // its least-squares line out
    let m = 0, g = 0;
    for (let i = 0; i < N; i++) m += v[i];
    m /= N;
    for (let i = 0; i < N; i++) g += (T[i] - tm) * v[i];
    g /= tt;
    for (let i = 0; i < N; i++) v[i] -= m + g * (T[i] - tm);
    return v;
  }
  for (let j = 0; j < J; j++) for (let k = 0; k < K; k++) {
    const mu = flatten(Float64Array.from({ length: N }, (_, i) => model.mu[k][j + 2 * i]));
    for (let i = 0; i < N; i++) {
      const c = j * K + k, v = model.var[k][j + 2 * i], p = 1 / v, t = (c * NBL + (i >> 3)) * 4;
      G[(c * N + i) * 3] = mu[i]; G[(c * N + i) * 3 + 1] = p; G[(c * N + i) * 3 + 2] = Math.log(v);
      tab[t] += Math.log(v); tab[t + 1] += p; tab[t + 2] += p * T[i]; tab[t + 3] += p * T[i] * T[i];
    }
  }
  const lp = new Float64Array(K), order = Int32Array.from({ length: J * K }, (_, i) => i % K);
  const cut = new Int32Array(NBL + 1), whole = new Uint8Array(NBL), q0 = new Float64Array(NBL), q1 = new Float64Array(NBL), q2 = new Float64Array(NBL);
  return {
    J,
    flatten,
    /** x: the N points (flattened); use / n: the ones that count, in order. -> log-likelihood per warp */
    score({ x, use, n }) {
      const r = new Float64Array(J);
      for (let b = 0, h = 0; b < NBL; b++) { cut[b] = h; while (h < n && use[h] < (b + 1) * B) h++; whole[b] = h - cut[b] === Math.min(B, N - b * B) ? 1 : 0; }
      cut[NBL] = n;
      for (let j = 0; j < J; j++) {
        let mx = -Infinity, best = 0, m = 0;
        for (let v = 0; v < K; v++) {
          const k = order[j * K + v], c = j * K + k, o = c * N * 3;
          let l = 0, a0 = 0, a1 = 0, a2 = 0;
          for (let b = 0; b < NBL; b++) {
            let p0 = 0, p1 = 0, p2 = 0;
            if (whole[b]) { const t = (c * NBL + b) * 4; l += tab[t]; p0 = tab[t + 1]; p1 = tab[t + 2]; p2 = tab[t + 3]; } else {
              for (let h = cut[b]; h < cut[b + 1]; h++) { const i = use[h], p = G[o + 3 * i + 1], pt = p * T[i]; l += G[o + 3 * i + 2]; p0 += p; p1 += pt; p2 += pt * T[i]; }
            }
            a0 += p0; a1 += p1; a2 += p2;
            q0[b] = a0; q1[b] = a1; q2[b] = a2;
          }
          const s11 = a2 - (a1 * a1) / a0, top = LW[k] - 0.5 * (l + Math.log(a0 * s11)), lim = 2 * (top - mx + PRUNE);
          let q = 0, b0 = 0, b1 = 0, g = 0;
          for (let b = 0; b < NBL; b++) {
            if (whole[b]) {
              for (let i = b * B, e1 = Math.min(N, i + B); i < e1; i++) { const e = x[i] - G[o + 3 * i], pe = G[o + 3 * i + 1] * e; q += pe * e; b0 += pe; b1 += pe * T[i]; }
            } else for (let h = cut[b]; h < cut[b + 1]; h++) { const i = use[h], e = x[i] - G[o + 3 * i], pe = G[o + 3 * i + 1] * e; q += pe * e; b0 += pe; b1 += pe * T[i]; }
            if (q <= lim && b < NBL - 1) continue;
            const p0 = q0[b], p1 = q1[b], z = q2[b] - (p1 * p1) / p0, w = b1 - (p1 * b0) / p0;
            if (!(z > 1e-9)) continue; // too few points for a line yet
            g = q - (b0 * b0) / p0 - (w * w) / z;
            if (g > lim) break;
          }
          if (g > lim) continue;
          const s = top - 0.5 * g;
          lp[m++] = s;
          if (s > mx) { mx = s; best = v; }
        }
        if (best) { const t = order[j * K + best]; order[j * K + best] = order[j * K]; order[j * K] = t; }
        let se = 0;
        for (let i = 0; i < m; i++) se += Math.exp(lp[i] - mx);
        r[j] = mx + Math.log(se);
      }
      return r;
    },
  };
}

/** model: vtln_warp.json; reference: reference.json (needs .vtln {menMedian, womenMedian}) */
export function createSoftVoice({ model, reference }) {
  const ref = reference.vtln, gap = ref.womenMedian - ref.menMedian;
  const lnTop = 0.01 * model.cfg.kmax, lnStep = -0.01 * model.cfg.st;
  const levels = createBandLevels(), floor = createNoiseFloor(), scorer = createSlopeFreeScorer(model), N = POINTS / 2;
  // where vtln's points sit between the bands
  const at = Array.from({ length: N }, (_, i) => {
    const a = (Math.log((800 * Math.exp(0.04 * i)) / 150) / Math.log(6000 / 150)) * 63 - B0, b = Math.min(NB - 2, Math.max(0, Math.floor(a)));
    return [b, Math.min(1, Math.max(0, a - b))];
  });
  const steeps = [], overs = []; // the last TRAIL voiced frames; overs null while the noise is unknown
  const pool = [];               // the last TRAIL counted frames { x, use, n, r: scores once needed }
  let inBin = 0, nextBin = 1, current = null;
  const closed = [];             // { te, weight, u } per 150 ms bin, until bin() takes it
  const state = { weight: 1, steepDb: null, overNoiseDb: null };

  function reading() {
    const c = new Float64Array(scorer.J);
    for (const f of pool) { f.r ??= scorer.score(f); for (let j = 0; j < c.length; j++) c[j] += f.r[j]; }
    let k = 0;
    for (let j = 1; j < c.length; j++) if (c[j] > c[k]) k = j;
    if (k === 0 || k === c.length - 1) return null; // an end of the range: no match inside it
    const den = c[k - 1] - 2 * c[k] + c[k + 1], off = den < 0 ? (0.5 * (c[k - 1] - c[k + 1])) / den : 0;
    const v = lnTop + (k + Math.min(0.5, Math.max(-0.5, off))) * lnStep;
    return SCALE.offset + (SCALE.slope * (v - ref.menMedian)) / gap;
  }
  function close() {
    state.steepDb = steeps.length ? median(steeps) : null;
    state.overNoiseDb = overs.length && overs.every((v) => v !== null) ? median(overs) : null;
    const w = Math.min(state.steepDb === null ? 1 : 1 - ramp(state.steepDb, STEEP_DB), state.overNoiseDb === null ? 1 : ramp(state.overNoiseDb, NOISE_DB));
    state.weight = w;
    closed.push({ te: nextBin * BIN_S, weight: w, u: w < 1 && inBin >= MIN_FRAMES ? reading() : null });
    inBin = 0;
    nextBin++;
  }
  const inside = (u) => Math.max(-0.239, Math.min(0.239, ref.menMedian + u * gap)); // never at vtln's ends: the edge rule judges only vtln's own

  return {
    /** Every 10 ms grid frame, before vtln sees it (lab-engine onGridFrame). */
    grid(j, f0, ring) {
      const t = 0.005 + 0.01 * j, c = Math.round(t * SR), voiced = f0 > 0;
      while (t - 1e-9 >= nextBin * BIN_S) close();
      current = null;
      if (c < WIN / 2 || !(voiced || j % FLOOR_EVERY === 0)) return;
      const E = levels(ring, c);
      if (j % FLOOR_EVERY === 0) floor.add(E);
      if (!voiced) return;
      const over = floor.over(E);
      let low = 0, high = 0, sum = 0;
      for (let b = 0; b < NB; b++) { if (b < N_LOW) low += E[b]; else high += E[b]; if (over) sum += over[b]; }
      steeps.push(low / N_LOW - high / (NB - N_LOW));
      overs.push(over ? sum / NB : null);
      if (steeps.length > TRAIL) { steeps.shift(); overs.shift(); }
      current = { over };
    },
    /** The same frame's envelope at vtln's points (vtln onBand). */
    band(tSec, X) {
      if (!current) return;
      const { over } = current, x = new Float64Array(N), use = new Uint8Array(N);
      let n = 0;
      for (let i = 0; i < N; i++) {
        x[i] = X[2 * i];
        if (!over) { use[n++] = i; continue; }
        const [b, w] = at[i], l = over[b] * (1 - w) + over[b + 1] * w;
        if (l < MIN_LEVEL_DB) continue;
        x[i] += Math.log(1 - 10 ** (-(l - FLOOR_BELOW_MEAN_DB) / 10));
        use[n++] = i;
      }
      current = null;
      if (n < NEED * N) return;
      pool.push({ x: scorer.flatten(x), use, n, r: null });
      if (pool.length > TRAIL) pool.shift();
      inBin++;
    },
    /** Whether the bin vtln is closing needs vtln's own value (vtln opts.needed). */
    needsOwn(te) { for (const b of closed) if (Math.abs(b.te - te) < 0.01) return b.weight > 0; return true; },
    /** vtln's value (ln alpha or null) of the bin ending at te -> the value to count. */
    bin(te, value) {
      while (closed.length && closed[0].te < te - 0.01) closed.shift();
      while (!closed.length && nextBin * BIN_S <= te + 0.01) close();
      const b = closed.length && Math.abs(closed[0].te - te) < 0.01 ? closed.shift() : null;
      if (!b || b.weight >= 1) return value;
      if (b.u === null) return null;
      const own = value === null || Math.abs(value) >= VTLN_CLAMP_EDGE || b.weight <= 0 ? null : (value - ref.menMedian) / gap;
      return inside(own === null ? b.u : b.weight * own + (1 - b.weight) * b.u);
    },
    state,
  };
}
