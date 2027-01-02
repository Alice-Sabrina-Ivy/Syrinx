// grains.js — a recorded voice made higher / lower and brighter / darker out of its own sound, without a vocoder:
// nothing is thrown away and rebuilt, so the breath and the shape of the wave stay the recording's.
//
//   Where there is a pitch: overlap-add of grains, one a glottal pulse and two periods long. Squeezing a grain moves the
//   formants, setting the grains down closer together or wider apart moves the pitch.
//   Everywhere else (consonants, breath, room): a filter that moves the spectral envelope and nothing else. Every burst
//   stays at its own time, once.
//
// Pure: no page, no worker, no state. For a worker (../shaper-worker.js, through maker.js) and for Node. What is heard of it: everything that is not voice, and what lies over 11 kHz.
import { createFFT } from "../../resonance-lab/fft.js";
import { finish } from "./finish.js";

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const hann = (d, half) => 0.5 + 0.5 * Math.cos((Math.PI * d) / half);

/** Voice Shaper's posted track (Hz every 25 ms, 0 = no pitch; frontend.js) as the points pitchMarks() reads. */
export const pointsOf = (track) => Array.from(track, (hz, k) => ({ t: k * 0.025 - 0.015, hz })).filter((p) => p.hz > 0);

// ---- where the pulses are

const HOLE_S = 0.045; // pitch points further apart than this are two stretches ...
const JUMP_OCT = 0.35; // ... and so are points this far apart in pitch
const INSIDE = 0.4; // how alike two neighbouring periods are (-1..1) where the pitch line says there is a voice; less: the loudest place near where the next pulse is due
const OUTSIDE = 0.55; // the same beyond the line's ends, which come late and stop early; less: the voice ends there
const BEYOND_S = 0.08; // and no further than this
const LESS = [0.02, 0, 0.4], SURE = 0.6; // the line an octave off: half / twice its period has to be so much more alike than the period itself, and this alike at least;
const USUAL = 0.04; // so much for every octave away from the middle of the line: where one period is as good as two, the usual pitch decides
const OCTAVE = 1; // and what a jump of an octave from point to point costs on the way
// Voice that the line has missed, found by the wave itself:
const CLEAR = 0.7, CLEAR_HOLE_S = 0.016; // how alike two neighbouring periods are at least, with no longer hole
const ROOM_DB = 8, UNDER_DB = 35, NEAR_DB = 12; // over the recording's stillest moments, and at most this far under its loud ones; as near as this to them always: a recording without a pause has no still moments
const RING_UP = 1.25, RING_DB = 0.6; // not a voice: over the usual pitch by this factor and only dying away, so many dB a ms: the mouth ringing on after a pulse or a click;
const BESIDE_S = 0.05, BESIDE_OCT = 0.5; // nor what is so close to known pulses and so far from their pitch, and from the usual one;
const ALONE_DB = 30; // and what stands further from them has to be the louder the further it is from the usual pitch: at that pitch at most so many dB under the loud voice, an octave off as loud as it. Else it may as well be a machine, a knock, a whisper

/** Butterworth, 2nd order, forwards and backwards: 60 to 1800 Hz, or everything under hi. */
function filtered(x, rate, lo, hi) {
  const y = Float64Array.from(x);
  const pass = (f, high) => {
    const w = Math.tan((Math.PI * Math.min(f, 0.45 * rate)) / rate), n = 1 / (1 + Math.SQRT2 * w + w * w);
    const b0 = high ? n : w * w * n, b1 = high ? -2 * n : 2 * b0, a1 = 2 * (w * w - 1) * n, a2 = (1 - Math.SQRT2 * w + w * w) * n;
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < y.length; i++) { const v = y[i], o = b0 * v + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = o; y[i] = o; }
  };
  for (let k = 0; k < 2; k++) { if (lo) pass(lo, true); pass(hi, false); y.reverse(); }
  return y;
}

/**
 * The pulses of the voice. pts: the pitch line, [{ t (s), hz }], in order, every 5 to 25 ms.
 * -> [[sample, sample, ..], ..]: one list for every stretch of voice, three marks or more in each.
 */
export function pitchMarks(x, rate, pts) {
  const N = x.length, y = filtered(x, rate, 60, 1800), sums = new Float64Array(N + 1);
  for (let i = 0; i < N; i++) sums[i + 1] = sums[i] + y[i] * y[i];
  const energy = (a, b) => sums[clamp(b, 0, N)] - sums[clamp(a, 0, N)];
  /** How alike the sound is around i and around j, w to either side. */
  const alike = (i, j, w) => {
    const a = i - w, b = j - w, n = 2 * w;
    if (Math.min(a, b) < 0 || Math.max(a, b) + n > N) return -1;
    let s = 0;
    for (let k = 0; k < n; k += 2) s += y[a + k] * y[b + k];
    return (2 * s) / Math.sqrt(energy(a, a + n) * energy(b, b + n) + 1e-12);
  };
  const near = Math.max(1, Math.round(0.0005 * rate));
  const loudest = (a, b) => {
    let most = -1, at = Math.round((a + b) / 2);
    for (let i = Math.max(0, Math.round(a)); i <= Math.min(N - 1, b); i++) { const e = energy(i - near, i + near + 1); if (e > most) { most = e; at = i; } }
    return at;
  };
  /** The period most like the one at i, about T away in direction d (1, -1). */
  const next = (i, T, d, wide) => {
    const w = Math.round(0.6 * T), step = Math.max(1, Math.round(T / 130));
    let r = -2, best = Math.round(T);
    const look = (k) => { const v = alike(i, i + d * k, w); if (v > r) { r = v; best = k; } };
    for (let k = Math.round(T * (1 - wide)); k <= T * (1 + wide); k += step) look(k);
    for (let m = best, k = m - step + 1; k < m + step; k++) look(k);
    return { r, T: best };
  };

  /** The pulses of one stretch of the pitch line, all of them between from and to. */
  const stretch = (run, from, to, outside = OUTSIDE) => {
    const a = Math.round(run[0].t * rate), b = Math.round(run.at(-1).t * rate);
    const period = (i) => {
      let k = 0;
      while (k < run.length - 2 && run[k + 1].t * rate < i) k++;
      const p = run[k], q = run[k + 1] ?? p, w = q.t > p.t ? clamp((i / rate - p.t) / (q.t - p.t), 0, 1) : 0;
      return rate / (p.hz ** (1 - w) * q.hz ** w);
    };
    const T = period((a + b) / 2), first = from + 0.6 * T;
    const top = loudest(Math.min(0.8 * a + 0.2 * b, (a + b - T) / 2), Math.max(0.2 * a + 0.8 * b, (a + b + T) / 2));
    if (top <= first || top >= to) return [];
    /** From the loudest pulse on, one after the other. */
    const walk = (d) => {
      const found = [];
      for (let i = top, T = period(top); ;) {
        const inside = i >= a && i <= b, due = inside ? 0.5 * (T + period(i)) : T, f = next(i, due, d, inside ? 0.2 : 0.12);
        let j = i + d * f.T;
        if (f.r < (inside ? INSIDE : outside)) { if (!inside) break; j = loudest(i + (d - 0.2) * due, i + (d + 0.2) * due); }
        if (j <= first || j >= to) break;
        T = clamp(Math.abs(j - i), 0.75 * due, 1.3 * due); i = j; found.push(i);
        if (!inside && Math.abs(i - (d > 0 ? b : a)) > BEYOND_S * rate) break;
      }
      return found;
    };
    return centred([...walk(-1).reverse(), top, ...walk(1)], from);
  };
  /** Points -> stretches of them without a hole or a jump. */
  const parted = (pts, hole = HOLE_S) => {
    const runs = [];
    for (const p of pts) {
      const last = runs.at(-1)?.at(-1);
      if (last && p.t - last.t <= hole && Math.abs(Math.log2(p.hz / last.hz)) < JUMP_OCT) runs.at(-1).push(p); else runs.push([p]);
    }
    return runs;
  };

  const out = [], runs = parted(righted(pts));
  for (const [n, run] of runs.entries()) {
    const L = stretch(run, out.at(-1)?.at(-1) ?? 0, n + 1 < runs.length ? (runs[n + 1][0].t - 0.002) * rate : N - 1);
    if (L.length > 2) out.push(L);
  }
  const middleOf = (v) => v.sort((p, q) => p - q)[v.length >> 1], step = (L) => middleOf(L.slice(1).map((m, k) => m - L[k])), usual = middleOf(out.flatMap((L) => L.slice(1).map((m, k) => m - L[k]))); // periods, in samples
  /** Whether what was found goes with this voice, or with the known pulses close before and after it: nobody jumps by half an octave within a moment. under: how loud it is against the loud voice, dB. */
  const goes = (L, before, after, under) => {
    const off = (T, own) => Math.abs(Math.log2(T / own)), far = BESIDE_S * rate, left = before && L[0] - before.at(-1) <= far, right = after && after[0] - L.at(-1) <= far;
    if (!left && !right) return under >= ALONE_DB * (off(usual, step(L)) - 1);
    return off(usual, step(L)) < BESIDE_OCT || ((!left || off(step(before.slice(-7)), step(L.slice(0, 7))) < BESIDE_OCT) && (!right || off(step(after.slice(0, 7)), step(L.slice(-7))) < BESIDE_OCT));
  };
  // Weak beginnings and ends, and words the line has missed. A recording without any voice in the line stays without.
  for (const run of out.length ? unheard() : []) {
    const at = run[run.length >> 1].t * rate, k = out.findIndex((L) => L[0] > at), n = k < 0 ? out.length : k;
    const L = stretch(run, out[n - 1]?.at(-1) ?? 0, out[n] ? out[n][0] - (0.6 * rate) / run.at(-1).hz : N - 1, CLEAR);
    if (L.length > 2 && goes(L, out[n - 1], out[n], middleOf(run.map((p) => p.under)))) out.splice(n, 0, L);
  }
  const joined = [];
  for (const L of out) { const last = joined.at(-1); if (last && L[0] - last.at(-1) < 1.6 * (L[1] - L[0])) last.push(...L); else joined.push(L); }
  return joined;

  /**
   * The pitch line may be an octave off, for a word or for a moment: the points with half or twice their pitch where the wave says so.
   * The best path over all points: how alike the sound is after half, one and two of the line's periods, and what a jump costs.
   */
  function righted(pts) {
    const M = [0.5, 1, 2], from = [], middle = pts.map((p) => p.hz).sort((a, b) => a - b)[pts.length >> 1]; let sum = null;
    for (const [i, { t, hz }] of pts.entries()) {
      const like = M.map((m, q) => {
        const T = (m * rate) / hz, c = Math.round(t * rate - T / 2), w = Math.round((0.6 * rate * Math.max(1, m)) / hz);
        let best = -1;
        for (let k = 0.94; k < 1.065; k += 0.02) best = Math.max(best, alike(c, c + Math.round(k * T), w));
        return best - LESS[q] - (q === 1 ? 0 : Math.max(0, SURE - best)) - USUAL * Math.abs(Math.log2(hz / m / middle));
      });
      if (!sum) { sum = like; continue; }
      const before = pts[i - 1], jump = Math.log2(hz / before.hz), cost = OCTAVE * Math.min(1, HOLE_S / Math.max(1e-3, t - before.t)), back = [];
      sum = like.map((v, q) => {
        const way = sum.map((s, p) => s - cost * Math.min(2, Math.abs(jump + p - q)));
        back.push(way.indexOf(Math.max(...way)));
        return v + way[back[q]];
      });
      from.push(back);
    }
    const right = [];
    for (let i = pts.length - 1, q = sum ? sum.indexOf(Math.max(...sum)) : 1; i >= 0; q = from[--i]?.[q]) right.push({ t: pts[i].t, hz: pts[i].hz / M[q] });
    return right.reverse();
  }
  /** Stretches of pitch for the voice the line has missed: outside the marks, where the wave clearly repeats and is louder than the room, within an octave of the usual pitch. */
  function unheard() {
    const D = Math.max(1, Math.round(rate / 8000)), slow = rate / D, z = new Float64Array(Math.floor(N / D)), S = new Float64Array(z.length + 1); // y at about 8 kHz
    for (let i = 0; i < z.length; i++) { z[i] = y[i * D]; S[i + 1] = S[i] + z[i] * z[i]; }
    const hop = Math.round(0.005 * rate), w = 2 * hop, loud = Array.from({ length: Math.max(0, Math.floor((N - 2 * w) / hop)) }, (_, k) => energy(k * hop, k * hop + 2 * w));
    const sorted = loud.slice().sort((a, b) => a - b), rank = (share) => sorted[Math.floor(share * sorted.length)] ?? 0, most20 = rank(0.95), least = clamp(rank(0.05) * 10 ** (ROOM_DB / 10), most20 * 10 ** (-UNDER_DB / 10), most20 * 10 ** (-NEAR_DB / 10));
    const lo = Math.max(4, Math.round(usual / D / 2)), hi = Math.round((2 * usual) / D), found = [];
    for (let k = 0, n = 0; k < loud.length; k++) {
      const c = k * hop + w, r = new Float64Array(hi - lo + 1);
      while (n < out.length && out[n].at(-1) < c) n++;
      if (loud[k] < least || (n < out.length && c > out[n][0])) continue;
      for (let l = lo; l <= hi; l++) {
        const m = Math.round(1.2 * l), a = Math.round(c / D - (m + l) / 2);
        if (a < 0 || a + l + m > z.length) continue;
        let s = 0;
        for (let i = a; i < a + m; i++) s += z[i] * z[i + l];
        r[l - lo] = s / Math.sqrt((S[a + m] - S[a]) * (S[a + l + m] - S[a + l]) + 1e-12);
      }
      const most = Math.max(...r), i = r.findIndex((v, i) => v > 0.93 * most && v >= (r[i - 1] ?? -1) && v >= (r[i + 1] ?? -1)); // the shortest period that is about as good as the best
      if (most >= CLEAR) found.push({ t: c / rate, hz: slow / (i + lo), loud: loud[k], under: 10 * Math.log10(loud[k] / most20) });
    }
    const rings = (run) => run[run.length >> 1].hz * usual > RING_UP * rate && 10 * Math.log10(run[0].loud / run.at(-1).loud) > RING_DB * 1000 * (run.at(-1).t - run[0].t);
    return parted(found, CLEAR_HOLE_S).filter((run) => run.length > 3 && !rings(run));
  }
  /** The marks moved, all of them much alike, to where in the period the sound is loudest: a grain must not cut its own pulse. */
  function centred(L, from) {
    if (L.length < 3) return [];
    const B = 24, last = L.length - 1; // B places in a period
    const T = (k) => { const i = Math.max(0, k - 1), j = Math.min(last, k + 1); return (L[j] - L[i]) / (j - i); };
    const loud = L.map((m, k) => {
      const w = Math.max(1, Math.round(0.2 * T(k)));
      const v = Array.from({ length: B }, (_, q) => { const i = Math.round(m + (q / B - 0.5) * T(k)); return energy(i - w, i + w + 1); });
      const all = v.reduce((s, e) => s + e, 1e-12);
      return v.map((e) => e / all);
    });
    /** The loudest place, over the marks k - by .. k + by, at most `far` places from `at`. */
    const place = (k, by, at, far) => {
      const v = new Float64Array(B);
      let best = at, most = -1;
      for (let j = Math.max(0, k - by); j <= Math.min(last, k + by); j++) for (let q = 0; q < B; q++) v[q] += loud[j][q];
      for (let q = at - far; q <= at + far; q++) if (v[(q + B) % B] > most) { most = v[(q + B) % B]; best = q; }
      return best;
    };
    const whole = place(0, L.length, B / 2, B / 2), at = L.map((_, k) => place(k, 4, whole, 5));
    const off = at.map((_, k) => { const some = at.slice(Math.max(0, k - 6), k + 7); return some.reduce((s, q) => s + q, 0) / some.length / B - 0.5; });
    const moved = [];
    for (let k = 0, before = from; k <= last; k++) { const m = Math.round(L[k] + off[k] * T(k)); if (m > before + 0.4 * T(k) && m < N - 1) { moved.push(m); before = m; } }
    return moved;
  }
}

// ---- the sound

const LOUDER = 1.5, SPAN = 0.06; // a borrowed top is made louder by no more than this; its loudness: over so much of a period to either side
const BLEND_ST = 6, BLENDED_ST = 9; // semitones up: from here on a grain may lie between two pulses, and from here on wholly
const TAPS = 24, PHASES = 64;
/** x between its samples (windowed sinc), read a times as fast: what would lie over half the rate then is taken out. */
function reader(x, a) {
  const cut = 0.95 * Math.min(1, 1 / a), h = new Float64Array((PHASES + 1) * TAPS);
  for (let p = 0; p <= PHASES; p++) {
    let sum = 0;
    for (let k = 0; k < TAPS; k++) {
      const d = k - TAPS / 2 + 1 - p / PHASES, v = Math.abs(d) < 1e-9 ? cut : Math.sin(Math.PI * cut * d) / (Math.PI * d);
      sum += h[p * TAPS + k] = v * hann(clamp(d, -TAPS / 2, TAPS / 2), TAPS / 2);
    }
    for (let k = 0; k < TAPS; k++) h[p * TAPS + k] /= sum;
  }
  return (t) => {
    const i = Math.floor(t), p = Math.round((t - i) * PHASES) * TAPS, from = i - TAPS / 2 + 1;
    if (from < 0 || from + TAPS > x.length) return 0;
    let s = 0;
    for (let k = 0; k < TAPS; k++) s += x[from + k] * h[p + k];
    return s;
  };
}

/** The sound with its spectral envelope moved by the factor a, everything at its own time and pitch. unused(from, to): nobody needs these samples. */
function moveEnvelope(x, rate, a, unused) {
  const H = Math.round(0.0075 * rate), n = 2 ** Math.ceil(Math.log2(4 * H)), half = n / 2, fft = createFFT(n), out = new Float64Array(x.length);
  const re = new Float64Array(n), im = new Float64Array(n), env = new Float64Array(n), zero = new Float64Array(n), sums = new Float64Array(half + 2);
  const SMOOTH = Math.max(1, Math.round((150 * n) / rate)), Q = Math.round(0.0018 * rate); // +-150 Hz; and detail finer than 550 Hz is the voice's, not the envelope's
  const MOST = Math.log(100); // 40 dB
  for (let u = 0; u < x.length + H; u += H) {
    if (unused(u - half, u + half)) continue;
    let power = 0;
    re.fill(0); im.fill(0); zero.fill(0);
    for (let i = Math.max(0, u - H); i < Math.min(x.length, u + H); i++) { const v = x[i] * hann(i - u, H); re[(i - u + n) % n] = v; power += v * v; }
    if (power === 0) continue;
    fft.forward(re, im);
    for (let k = 0; k <= half; k++) sums[k + 1] = sums[k] + re[k] * re[k] + im[k] * im[k];
    for (let k = 0; k <= half; k++) {
      const lo = Math.max(0, k - SMOOTH), hi = Math.min(half, k + SMOOTH);
      env[k] = 0.5 * Math.log((sums[hi + 1] - sums[lo]) / (hi - lo + 1) + 1e-9 * power + 1e-30);
      if (k && k < half) env[n - k] = env[k];
    }
    fft.inverse(env, zero);
    for (let k = 0; k < n; k++) { const q = Math.min(k, n - k); env[k] *= q > Q ? 0 : Math.sqrt(hann(q, Q + 1)) / n; zero[k] = 0; }
    fft.forward(env, zero);
    for (let k = 0; k <= half; k++) {
      const f = Math.min(half, k / a), j = Math.floor(f), to = env[j] + (f - j) * ((env[j + 1] ?? env[j]) - env[j]), g = Math.exp(clamp(to - env[k], -MOST, MOST));
      re[k] *= g; im[k] *= g;
      if (k && k < half) { re[n - k] = re[k]; im[n - k] = -im[k]; }
    }
    fft.inverse(re, im);
    for (let i = Math.max(0, u - half); i < Math.min(x.length, u + half); i++) out[i] += re[(i - u + n) % n] / n;
  }
  return out;
}

/** (q) => where the q-th pulse of a stretch is, q between two marks too. */
const placeOn = (L) => (q) => { const k = clamp(Math.floor(q), 0, L.length - 2); return L[k] + (q - k) * (L[k + 1] - L[k]); };
/** Where reshape() sets the pulses down, st semitones up: a list (samples, with fractions) for every stretch of marks. */
export function newMarks(marks, st) {
  const p = 2 ** (st / 12);
  return marks.map((L) => { const at = placeOn(L), set = []; for (let q = 0; q <= L.length - 1 + 1e-9; q += 1 / p) set.push(at(q)); return set; });
}

/**
 * The recording st semitones higher and with its formants pct percent higher. marks: pitchMarks(x, rate, ..).
 * -> Float32Array as long and as loud as x (finish.js); nothing asked for, or only a new pitch where there is no voice: x itself, sample for sample.
 */
export function reshape(x, rate, marks, st, pct) {
  if (pct === 0 && (st === 0 || !marks.length)) return Float32Array.from(x);
  const N = x.length, p = 2 ** (st / 12), a = 1 + pct / 100, ramp = Math.max(1, Math.round(0.004 * rate)); // ramp: from the rest into the voice and back
  const inside = (from, to) => marks.some((L) => from > L[0] + ramp && to < L.at(-1) - ramp);
  const out = pct === 0 ? Float64Array.from(x) : moveEnvelope(x, rate, a, inside);
  const under = p > 1 ? filtered(x, rate, 0, 4000) : null, over = under && under.map((v, i) => x[i] - v); // apart only where a grain may be made of more than one pulse
  const whole = reader(x, a), deep = under && reader(under, a), high = under && reader(over, a);
  // A grain used for the second time in a row would make its breath a tone: over 4 kHz it then takes the sound of the pulse before, made as loud as its own from moment to moment.
  // (Not simply that sound: at the end of a word the pulse before is loud where this one has nothing, and that would be heard as a tick.)
  const sharp = under && filtered(filtered(over, rate, 5500, 12000), rate, 5500, 12000), sums = under && new Float64Array(N + 1); // compared from 5.5 to 12 kHz, steeply cut: over[] still has some of the formants under 4 kHz, and many microphones hiss over 16; they would decide
  if (under) for (let i = 0; i < N; i++) sums[i + 1] = sums[i] + sharp[i] * sharp[i];
  const borrowed = (m, own, T) => {
    const w = Math.max(1, Math.round(SPAN * T)), e = (i) => sums[clamp(i + w + 1, 0, N)] - sums[clamp(i - w, 0, N)] + 1e-12;
    return (d) => { const i = Math.round(d); return Math.min(LOUDER, Math.sqrt(e(own + i) / e(m + i))) * high(m + d); };
  };
  /**
   * The pulses that a grain is made of under 4 kHz, with their shares; null: pulse k alone. Far up every pulse is used twice, and such pairs are heard as the old pitch:
   * there it is what lies between two pulses. A plain blend would halve their breath; with a share of their neighbours taken off (c) the shares and their squares are 1 together.
   * It still costs breath, so not before BLEND_ST.
   */
  const made = (q, last) => {
    if (st <= BLEND_ST) return null;
    const j = clamp(Math.floor(q), 0, last - 1), f = q - j, near = Math.round(f), g = near + Math.min(1, (st - BLEND_ST) / (BLENDED_ST - BLEND_ST)) * (f - near), c = (Math.sqrt(1 + 8 * g * (1 - g)) - 1) / 4;
    return c < 0.001 ? null : [[Math.max(0, j - 1), -c], [j, 1 - g + c], [j + 1, g + c], [Math.min(last, j + 2), -c]];
  };
  // A grain reaches one period to either side, in the recording and as it is set down; going down, less far to the left: what stands
  // there is the end of the period before, and in the wider gap it would be heard as the old pitch. gain: the voice as loud beside the rest as it was.
  const wide = Math.min(1, 1 / a), left = wide * Math.min(1, p), gain = (a / Math.sqrt(p)) * Math.max(1, wide * p);
  for (const L of marks) {
    const last = L.length - 1, from = L[0], y = new Float64Array(L[last] - from + 1), sum = new Float64Array(y.length), at = placeOn(L);
    for (let q = 0, was = -1; q <= last + 1e-9; q += 1 / p) { // as in newMarks()
      const u = at(q), k = Math.min(last, Math.round(q)); // the grain of pulse k, set down at u
      const before = left * (k ? L[k] - L[k - 1] : L[1] - L[0]), after = wide * (k < last ? L[k + 1] - L[k] : L[k] - L[k - 1]);
      const top = p > 1 && k === was && k > 0 ? borrowed(L[k - 1], L[k], L[k] - L[k - 1]) : null, mix = made(q, last);
      for (let i = Math.max(from, Math.ceil(u - before)); i <= Math.min(L[last], u + after); i++) {
        const w = hann(i - u, i < u ? before : after), d = (i - u) * a;
        let s = 0;
        if (!top && !mix) s = whole(L[k] + d);
        else { for (const [j, share] of mix ?? [[k, 1]]) s += share * deep(L[j] + d); s += top ? top(d) : high(L[k] + d); }
        y[i - from] += w * s; sum[i - from] += w;
      }
      was = k;
    }
    for (let i = 0; i < y.length; i++) {
      const g = Math.sin((Math.PI / 2) * Math.min(1, (i + 1) / ramp, (y.length - i) / ramp)) ** 2;
      out[from + i] = (1 - g) * out[from + i] + (g * gain * y[i]) / Math.max(0.3, sum[i]);
    }
  }
  return finish(out, x);
}
