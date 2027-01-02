// candidates.mjs — the candidates of measurements/voice-shaper-word-ends-plan-2026-12-30.md, laid over the grain engine's sound as it is. None of them is in the app: measurements/voice-shaper-word-ends-2026-12-30.md.
import { newMarks, reshape } from "../../../src/voice-preview/engine/grains.js"; import { finish } from "../../../src/voice-preview/engine/finish.js";

export const NAMES = {
  C18: { cut: 1800 }, C9: { cut: 900 }, C18a: { cut: 1800, like: 0.35 }, C9a: { cut: 900, like: 0.35 }, // the first round
  D35: { cut: 900, like: 0.35, free: true }, D50: { cut: 900, like: 0.5, free: true }, F35: { cut: 900, like: 0.35, free: true, follow: true }, F50: { cut: 900, like: 0.5, free: true, follow: true }, // the second
  G5: { cut: 900, like: 0.5, stay: 0.35, free: true, third: true }, G6: { cut: 900, like: 0.6, stay: 0.45, free: true, third: true }, // the third
  H5: { cut: 900, like: 0.5, stay: 0.35, free: true, third: true, after: true }, // the fourth: G5's echo, laid over the joined sound instead of under it (over())
  app: { cut: 900, like: 0.5, stay: 0.35, free: true, third: true, after: true, built: true, from: 2 }, // as it was built into the engine and counted, and taken out again (echoes() of grains.js in the commit the note names; over the recordings of this study the two differ by 3e-5 at the most, over made-up ones by 4e-4): asked of the recording itself, the likeness from every 8th sample (at 48 kHz), nothing under 2 semitones
};
const OVER = 4, ONSET_S = 0.06, WIDE = 0.12, NEAR = 0.06; // the third round: 6 dB over the still moments; the next voice's own first pulses, at most so long; the recording repeats at a period that is looked for this far around, and has to be this near
const MOST_S = 0.3, FREE_S = 0.6, RISE = 4, BACK_S = 0.04, STILL = 2, UNDER = 1e-4, FREE_UNDER = 2e-4, RAMP_S = 0.004, SMOOTH_S = 0.02; // .3 s; 6 dB; 40 ms; 3 dB over the still moments; 40 dB under the loud voice, 37 in the second round
const hann = (d, half) => 0.5 + 0.5 * Math.cos((Math.PI * d) / half), clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v)), middle = (v) => v.sort((a, b) => a - b)[v.length >> 1];

/** 60 Hz to hi, Butterworth, second order, forwards and backwards: grains.js filtered(). */
function band(x, rate, hi) {
  const y = Float64Array.from(x);
  const pass = (f, high) => {
    const w = Math.tan((Math.PI * f) / rate), n = 1 / (1 + Math.SQRT2 * w + w * w), b0 = high ? n : w * w * n, b1 = high ? -2 * n : 2 * b0, a1 = 2 * (w * w - 1) * n, a2 = (1 - Math.SQRT2 * w + w * w) * n;
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < y.length; i++) { const v = y[i], o = b0 * v + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = o; y[i] = o; }
  };
  for (let k = 0; k < 2; k++) { pass(60, true); pass(hi, false); y.reverse(); }
  return y;
}
const summed = (z) => { const S = new Float64Array(z.length + 1); for (let i = 0; i < z.length; i++) S[i + 1] = S[i] + z[i] * z[i]; return S; };

let last = {}; // what several candidates for the same order have in common
/** x reshaped as today (g may be given), and behind every end of voice the low part moved too -> { pcm, s: seconds behind ends that were moved, ends: what stopped it where } */
export function repaired(x, rate, marks, st, pct, { cut, like = 0, free = false, follow = false, stay = like, third = false, built = false, from: smallest = 0 }, g = reshape(x, rate, marks, st, pct)) {
  const N = x.length, out = Float64Array.from(g), p = 2 ** (st / 12), ramp = Math.max(1, Math.round(RAMP_S * rate)), ends = []; let moved = 0;
  if (st === 0 || Math.abs(st) < smallest || !marks.length) return { pcm: Float32Array.from(g), echo: new Float64Array(N), s: 0, ends };
  // what stands there with its resonance moved, inside the voice too; as loud as in g, where both are the same sound
  if (last.x !== x || last.st !== st || last.pct !== pct) last = { x, st, pct, rest: reshape(x, rate, [], st, pct), z: {}, own: last.x === x ? last.own : {} };
  const { rest } = last; let a = 0, b = 0, n = 0;
  for (let i = 0; i < N; i++) { while (n < marks.length && marks[n].at(-1) + ramp < i) n++; if (n === marks.length || i < marks[n][0] - ramp) { a += g[i] * rest[i]; b += rest[i] * rest[i]; } }
  const same = b > 0 ? a / b : 1, z = last.z[cut] ??= band(rest.map((v) => v * same), rate, cut), S = summed(z);
  const own = like ? (last.own[cut] ??= band(x, rate, cut)) : null, O = like ? summed(own) : null, Q = built ? O : S, mean = (i, j) => (Q[clamp(Math.round(j), 0, N)] - Q[clamp(Math.round(i), 0, N)]) / Math.max(1, j - i), some = built ? Math.max(1, Math.floor(rate / 6000)) : 2;
  const all = []; for (let i = 0; i + rate / 50 < N; i += rate / 100) all.push(mean(i, i + rate / 50)); all.sort((u, v) => u - v);
  const still = all[Math.floor(0.05 * all.length)] ?? 0, under = Math.max(third ? OVER * still : 0, (free ? FREE_UNDER : UNDER) * (all[Math.floor(0.95 * all.length)] ?? 0)), least = Math.max(STILL * still, under);
  /** The recording around c: how alike it is after a lag from..to samples, and which lag that is. */
  const repeats = (c, w, from, to) => {
    let r = -1, lag = 0;
    for (let l = Math.round(from); l <= to; l++) { const i = Math.round(c - (w + l) / 2); if (i < 0 || i + l + w > N) continue; let s = 0; for (let j = i; j < i + w; j += some) s += own[j] * own[j + l]; const v = (some * s) / Math.sqrt((O[i + w] - O[i]) * (O[i + l + w] - O[i + l]) + 1e-20); if (v > r) { r = v; lag = l; } }
    return { r, lag };
  };
  const sets = newMarks(marks, st);
  for (const [k, L] of marks.entries()) {
    const E = L.at(-1), T = middle(L.slice(-6).map((m, i, v) => (i ? m - v[i - 1] : 0)).slice(1)), next = marks[k + 1]?.[0] ?? N - 1, half = T / 2;
    // how far it goes
    let to = Math.min(E + (free ? FREE_S : MOST_S) * rate, next, N - 1), why = to === next ? "next voice" : "time"; const hop = Math.max(1, Math.round(rate / 500)), seen = [];
    if (!free) for (let t = E; t < to; t += hop) {
      const e = mean(t - half, t + half); seen.push(e); if (seen.length > BACK_S * rate / hop) seen.shift();
      if (e > RISE * Math.min(...seen)) { to = t - half; why = "louder"; break; }
      if (e < least && t > E + half) { to = t; why = "soft"; break; }
    }
    if (third && to === next) { // not into the next voice's own first pulses: back to the softest moment before them, where it rises by 6 dB from there
      let soft = Infinity, at = to; for (let t = to - half; t > Math.max(E, to - ONSET_S * rate); t -= hop) { const e = mean(t - half, t + half); if (e < soft) { soft = e; at = t; } }
      if (mean(to - T, to) > RISE * soft) { to = at; why = "next voice's onset"; }
    }
    ends.push({ E, T, to: to - E, why });
    if (to - E < half) continue;
    // the pulses go on at the last period, or at the one that is found on the way; on: where the recording repeats at it
    const on = [], tail = [E]; let was = T;
    for (let m = E; m < to + 2 * T;) {
      if (like && m < to) {
        const { r, lag } = follow ? repeats(m + was / 2, Math.round(1.5 * was), Math.max(0.9 * was, 0.8 * T), Math.min(1.1 * was, 1.25 * T)) : repeats(m + half, Math.round(1.5 * T), (1 - (third ? WIDE : NEAR)) * T, (1 + (third ? WIDE : NEAR)) * T), here = r >= (on.at(-1) ? stay : like) && Math.abs(lag - T) <= (follow ? T : NEAR * T + 1) && (!free || mean(m, m + was) >= under);
        on.push(here); if (follow && here) was = 0.5 * (was + lag);
      }
      m += was; tail.push(m);
    }
    ends.at(-1).on = on; ends.at(-1).tail = tail.slice(0, on.length + 1);
    const placeOf = (t) => { let q = 0; while (q + 2 < tail.length && tail[q + 1] <= t) q++; return q + (t - tail[q]) / (tail[q + 1] - tail[q]); };
    const weight = (t) => { // 0 to 1: on from inside the voice, off over half a period before `to`
      let w = Math.min(1, Math.max(0, (to - t) / half));
      if (like) { const at = (q) => (on[Math.max(0, q)] || (!third && on[q - 1]) ? 1 : 0), q = Math.max(-0.5, placeOf(t) - 0.5), f = Math.floor(q); w *= at(f) + (q - f) * (at(f + 1) - at(f)); }
      return Math.sin((Math.PI / 2) * w) ** 2;
    };
    // the grains
    const from = Math.max(0, Math.floor(E - 2 * ramp)), until = Math.ceil(to), y = new Float64Array(until - from + 1), sum = new Float64Array(y.length), u0 = sets[k].at(-1);
    const lay = (u, m, T) => {
      const before = Math.min(1, p) * T;
      for (let i = Math.max(from, Math.ceil(u - before)); i <= Math.min(until, u + T); i++) { const w = hann(i - u, i < u ? before : T), at = clamp(m + i - u, 0, N - 1.001), j = Math.floor(at); y[i - from] += w * (z[j] + (at - j) * (z[j + 1] - z[j])); sum[i - from] += w; }
    };
    for (let j = sets[k].length - 1; j >= 0 && sets[k][j] + 2 * T > from; j--) { const u = sets[k][j], q = Math.round((u - E) / T); lay(u, L[Math.max(0, L.length - 1 + q)], T); }
    for (let u = u0, q = 0; ;) { // from the last one that was set down on
      const P = tail[q + 1] - tail[q]; u += P / p; if (u - Math.min(1, p) * P >= until) break;
      while (q + 2 < tail.length && tail[q + 1] <= u) q++;
      const near = u - tail[q] < tail[q + 1] - u ? q : q + 1; lay(u, tail[near], tail[q + 1] - tail[q]);
    }
    for (let i = 0; i < y.length; i++) y[i] /= Math.max(0.3, sum[i]);
    const Y = summed(y), wide = Math.round(Math.max(SMOOTH_S * rate, (1.5 * T) / p) / 2);
    for (let i = from; i <= until; i++) {
      const lo = Math.max(from, i - wide), hi = Math.min(until + 1, i + wide + 1), loud = Math.sqrt((S[hi] - S[lo] + 1e-20) / (Y[hi - from] - Y[lo - from] + 1e-20)), w = weight(i), inside = i <= E ? Math.sin((Math.PI / 2) * Math.min(1, (E - i + 1) / ramp)) ** 2 : 0, begun = free && i < E ? Math.sin((Math.PI / 2) * clamp(1 - (E - i) / (ramp / 2), 0, 1)) ** 2 : 1; // the second round: only in the last 2 ms of the voice, or a very short one gets another level in join()
      if (third) { const v = begun * Math.sqrt(w); out[i] += (1 - inside) * (v * Math.min(2, loud) * y[i - from] - (1 - Math.sqrt(1 - v * v)) * z[i]); } // the two are strangers to each other: their powers add up to one
      else out[i] += (1 - inside) * begun * w * (Math.min(2, loud) * y[i - from] - z[i]);
      if (i > E) moved += w / rate;
    }
  }
  return { pcm: Float32Array.from(out), echo: out.map((v, i) => v - g[i]), s: moved, ends };
}

const FADE_S = 0.008; // maker.js: the network's sound comes and goes over so long
/** The fourth round. now: today's joined sound; g: the grain engine's in it; echo: what repaired() changed in g -> the sound with that change laid over it, the less the more of the network is heard. */
export function over(now, g, echo, rate, marks) {
  let a = 0, b = 0, n = 0; const N = now.length, y = new Float64Array(N);
  for (let i = 0; i < N; i++) { while (n < marks.length && marks[n].at(-1) < i) n++; if (n === marks.length || i < marks[n][0]) { a += now[i] * g[i]; b += g[i] * g[i]; } }
  const c = b > 0 ? a / b : 1; n = 0; // under 1 where the join has turned the whole sound down for its peaks
  for (let i = 0; i < N; i++) {
    while (n < marks.length && Math.floor(marks[n].at(-1)) < i) n++;
    const L = marks[n], w = L && i >= Math.ceil(L[0]) ? Math.sin((Math.PI / 2) * Math.min(1, (i - L[0]) / (FADE_S * rate), (L.at(-1) - i) / (FADE_S * rate))) ** 2 : 0;
    y[i] = now[i] / c + (1 - w) * echo[i];
  }
  return finish(y, y);
}
