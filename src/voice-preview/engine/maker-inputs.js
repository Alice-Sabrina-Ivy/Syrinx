// maker-inputs.js — what the voice maker is given about a recording, and the sound out of what it answers.
//
// The voice maker is a small network of the project's own at 24 kHz: it makes the voiced stretches under 11 kHz, everything
// else is the grain engine's (grains.js). It is not asked for a voice out of nothing. It gets a plain vocoder's voice, already
// at the new pitch and with the formants moved: PA = pulses through the outline, QA = noise through the outline. It answers
// with what has to change:  Y = PA (1 + M1) + QA (1 + M2) + A M3.
//
// The twin of the measuring's inputs.py (recording(), triple(), make_inputs()) and of the last step of its net.py: the same
// numbers in the same order. What it does otherwise than the training: scripts/voice-maker/README.md, "The corrections at use". A change here without the same change there gives the network something it has never seen.
// What is done to the finished sound (which way up it is, where it crosses to the grains) is not here: maker.js does it.
//
// CheapTrick is written out here (Morise 2015) and not taken from WORLD's WebAssembly (world.js): the network was trained on a
// CheapTrick of the project's own, with mirrored ends, a window between the samples and no added noise. It also saves a transform there and back.
//
// Pure: no page, no worker; arrays that stay are work space of a fixed size. For a worker (through maker.js) and for Node.
import { createFFT, createRealFFT } from "../../resonance-lab/fft.js";
import { roundHalfEven } from "./frontend.js";

export const MAKER_RATE = 24000;
const SR = MAKER_RATE, NF = 512, HOP = 256, BINS = 256; // a frame every 256 samples, frame f in the middle of sample 256 f
const BIG = 2048, HALF = BIG / 2, D = SR / BIG; // the outline's transform
const LEVEL = 0.05; // rms inside the voice that every recording is brought to
const NEAR = 0.2 * SR; // the start and the end of a voice are told from this far on
const LOW = 36, UNVOICED = 500; // Hz: the lowest pitch three periods of which fit into 2048 samples; the outline's window where there is no voice
const FLOOR = 1e-10; // power: 100 dB under full scale
const EDGES = [0, 500, 1000, 2000, 3000, 4500, 6500, 9000, 12000], BANDS = 8; // Hz: the bands the breath is told in
const MIDDLE = EDGES.slice(1).map((b, k) => (EDGES[k] + b) / 2);
// dB an octave: how much less of a higher voice does not repeat from pulse to pulse, by band (100 people, men and women alike).
// A voice moved up is ordered that much less breath, or it has the breath of the lower voice it was. Down: left as it is.
// The first two are 3 dB more than those people say: moved voices still had 1.4 dB too much breath under 1 kHz beside real people of
// their new pitch, now .6 (measurements/voice-maker-at-use-2026-12-30.md). A network that was itself taught with FALL_TAUGHT may need
// those: its file says which (maker-net.js), scripts/voice-maker/README.md how that is decided.
export const FALL = [-8.3, -9.5, -4.4, -3, -2.1, -1.5, -0.5, -0.3], FALL_TAUGHT = [-5.3, -6.5, -4.4, -3, -2.1, -1.5, -0.5, -0.3];
// With the formants moved down the outline would fall off a cliff where the recording ends, and the network whistles on it, 5 to 11 dB at
// 6 kHz (measurements/voice-maker-poor-microphones-2026-12-30.md): nothing is read from over 11.2 kHz, it goes on level instead.
const LEVEL_FROM = (HALF * 11200) / (SR / 2); // bins of the outline
const UNIT = Math.sqrt(192); // so large is a frame's spectrum for noise of power 1
export const COND = 100, MAPS = 6;

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

// ---- the pulses

/** Marks as a line of pitch, asked at every frame's middle, at the frame before the first and at the one after the last (place f + 1). */
function pitchLine(stretches, F) {
  const M = stretches.reduce((s, L) => s + L.length, 0), m = new Float64Array(M), lo = new Int32Array(M), hi = new Int32Array(M);
  let n = 0;
  for (const L of stretches) for (let k = 0, from = n; k < L.length; k++, n++) { m[n] = L[k]; lo[n] = from; hi[n] = from + L.length - 1; }
  /** Where the q-th mark is, q between two marks too. */
  const at = (q) => { const k = Math.min(Math.floor(q), M - 2); return m[k] + (q - k) * (m[k + 1] - m[k]); };
  // on: there is a voice; period: over up to three periods around the moment, in samples; a: the mark before it; q: the moment counted in marks
  const on = new Uint8Array(F + 2), period = new Float64Array(F + 2).fill(SR / UNVOICED), a = new Int32Array(F + 2), q = new Float64Array(F + 2);
  for (let f = 0, k = -1; f < F + 2; f++) {
    const c = (f - 1) * HOP;
    while (k + 1 < M && m[k + 1] <= c) k++;
    if (k < 0 || k >= hi[k]) continue;
    on[f] = 1; a[f] = k; q[f] = k + clamp((c - m[k]) / Math.max(1e-3, m[k + 1] - m[k]), 0, 1);
    const u = Math.min(q[f] + 1.5, hi[k]), v = Math.max(q[f] - 1.5, lo[k]);
    period[f] = (at(u) - at(v)) / Math.max(0.5, u - v);
  }
  return { M, m, lo, hi, at, on, period, a, q };
}
/** Is there an interval of the same voice after mark i? */
const follows = (line, i) => i >= 0 && i < line.M && i < line.hi[i];

/** How much a value jumps from pulse to pulse: its distance from the middle of its two neighbours; -1 where one of the three is missing. */
function jumps(v, has) {
  return Float64Array.from(v, (x, i) => (i > 0 && i + 1 < v.length && has[i - 1] && has[i] && has[i + 1] ? Math.abs(x - 0.5 * (v[i - 1] + v[i + 1])) : -1));
}
/** The mean of the jumps over the five pulses around pulse a. */
function uneven(jump, a) {
  let s = 0, n = 0;
  for (let k = Math.max(0, a - 2); k <= Math.min(jump.length - 1, a + 2); k++) if (jump[k] >= 0) { s += jump[k]; n++; }
  return n ? s / n : 0;
}

/** One pulse a mark (32 samples of a windowed sinc, set down between the samples), as high as the root of its period: as loud at any pitch. y begins HOP samples early. */
function pulseTrain({ M, m, hi }, length) {
  const y = new Float32Array(length);
  for (let i = 0; i < M; i++) {
    const after = i < hi[i], before = i > 0 && i - 1 < hi[i - 1];
    const T = ((after ? m[i + 1] - m[i] : 0) + (before ? m[i] - m[i - 1] : 0)) / Math.max(1, after + before), high = Math.sqrt(clamp(T, 0, SR / LOW));
    const t = m[i] + HOP, k = Math.floor(t), s = Math.sin(Math.PI * (t - k)) / Math.PI;
    for (let j = -15; j <= 16; j++) {
      const e = j - (t - k), p = k + j;
      if (p >= 0 && p < length) y[p] += high * (Math.abs(e) < 1e-9 ? 1 : ((j & 1 ? 1 : -1) * s) / e) * (0.5 + 0.5 * Math.cos((Math.PI * e) / 16.5));
    }
  }
  return y;
}

/** White noise of power 1, the same for the same seed (mulberry32; Box and Muller). */
export function whiteNoise(length, seed) {
  const y = new Float32Array(length);
  let s = seed >>> 0;
  const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
  for (let i = 0; i < length; i += 2) {
    const r = Math.sqrt(-2 * Math.log(1 - rnd())), a = 2 * Math.PI * rnd();
    y[i] = r * Math.cos(a); if (i + 1 < length) y[i + 1] = r * Math.sin(a);
  }
  return y;
}

/** rms of a recording inside its voice; without any voice, of the whole. */
function levelOf(x, stretches) {
  let e = 0, n = 0;
  if (!stretches.length) { for (const v of x) e += v * v; return Math.sqrt(e / Math.max(1, x.length)); }
  const place = (m) => clamp(roundHalfEven(m), 0, x.length);
  for (const L of stretches) for (let k = 1; k < L.length; k++) { const a = place(L[k - 1]), b = place(L[k]); n += b - a; for (let i = a; i < b; i++) e += x[i] * x[i]; }
  return Math.sqrt(e / Math.max(1, n));
}

// ---- work space, one for all calls
const bigFFT = createRealFFT(BIG), midFFT = createRealFFT(1024), smallFFT = createRealFFT(NF), pairFFT = createFFT(NF);
const line_ = new Float64Array(BIG), re = new Float64Array(HALF + 1), im = new Float64Array(HALF + 1), sums = new Float64Array(BIG + 4), dc = new Float64Array(HALF + 1);
const ceps = new Float64Array(HALF + 1), logA = new Float64Array(HALF + 1), warped = new Float64Array(HALF + 1), fold = new Float64Array(NF);
const zr = new Float64Array(NF), zi = new Float64Array(NF), phase = new Float64Array(NF / 2 + 1), spare = new Float64Array(NF / 2 + 1);
const cut = Array.from({ length: 3 }, () => ({ buf: new Float64Array(1024), re: new Float64Array(513), im: new Float64Array(513) }));
const hann = Float64Array.from({ length: NF }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / NF));
const breath = new Float64Array(BANDS), told = new Float64Array(BANDS), less = new Float64Array(BANDS);
const BAND_FROM = EDGES.map((hz) => Math.ceil((hz * 1024) / SR)); // first bin of every band (1024 samples)
/** 80 triangles over the outline's power, even on the mel scale from 0 to 12 kHz, each with sum 1: [{ from, w }]. */
const MEL = (() => {
  const top = 2595 * Math.log10(1 + 12000 / 700), e = Array.from({ length: 82 }, (_, k) => 700 * (10 ** ((k * top) / 81 / 2595) - 1));
  return Array.from({ length: 80 }, (_, k) => {
    const from = Math.ceil(e[k] / D), w = [];
    for (let i = from; i <= HALF && i * D < e[k + 2]; i++) w.push(Math.max(0, Math.min((i * D - e[k]) / (e[k + 1] - e[k]), (e[k + 2] - i * D) / (e[k + 2] - e[k + 1]))));
    const sum = w.reduce((s, v) => s + v, 0);
    return { from, w: Float64Array.from(w, (v) => v / sum) };
  });
})();

// ---- the outline

/** An even row of numbers v[0 .. 1024] transformed (its transform is as real and even as it is): the result in re. */
function even(v) {
  line_[0] = v[0]; line_[HALF] = v[HALF];
  for (let k = 1; k < HALF; k++) line_[k] = line_[BIG - k] = v[k];
  bigFFT.forward(line_, re, im);
}
/** CheapTrick's lifter: takes the pitch's own ripple out and puts back what the smoothing took. z = pi x pitch x quefrency. */
const lifter = (z) => { if (z <= 1e-6) return 1; const s = Math.sin(z); return (s / z) * (1 + 0.6 * s * s); };

/** CheapTrick around place c of x up to its lifter: the smooth outline as a cepstrum of ln power, in re. f: the pitch there. */
function smoothed(x, c, f) {
  // a window of three periods, as much energy at any pitch, and nothing left at 0 Hz
  const F0 = Math.max(LOW, f), h = (1.5 * SR) / F0, half = Math.floor(h), turn = 2 * Math.cos(Math.PI / h);
  let sw = 0, se = 0, sx = 0;
  for (let i = half, w1 = Math.cos((Math.PI * (half + 1)) / h), w0 = Math.cos((Math.PI * half) / h); i >= 0; i--) {
    const w = 0.5 + 0.5 * w0, n = i ? 2 : 1;
    line_[half + i] = line_[half - i] = w; sw += n * w; se += n * w * w; sx += w * (i ? x[c + i] + x[c - i] : x[c]);
    const next = turn * w0 - w1; w1 = w0; w0 = next;
  }
  for (let i = -half, mean = sx / sw; i <= half; i++) line_[half + i] *= x[c + i] - mean;
  line_.fill(0, 2 * half + 1);
  bigFFT.forward(line_, re, im);
  for (let k = 0; k <= HALF; k++) re[k] = (re[k] * re[k] + im[k] * im[k]) / se; // the power, from here on
  // what the window took away under the pitch comes back from over it
  const low = Math.min(HALF, Math.ceil(F0 / D));
  for (let k = 0; k <= Math.min(HALF, low + 1); k++) dc[k] = re[k];
  for (let k = 0; k < low; k++) { const i = Math.min(HALF - 1, F0 / D - k), a = Math.floor(i), u = i - a; re[k] += dc[a] * (1 - u) + dc[a + 1] * u; }
  // smoothed over two thirds of the pitch, the ends mirrored: differences of running sums, both ends between two bins
  const third = F0 / 3 / D, add = Math.min(BIG / 4, Math.ceil(third) + 1);
  let s = 0, n = 0;
  sums[0] = 0;
  for (let k = add; k > 0; k--) sums[++n] = s += re[k];
  for (let k = 0; k <= HALF; k++) sums[++n] = s += re[k];
  for (let k = HALF - 1; k >= HALF - 1 - add; k--) sums[++n] = s += re[k];
  const from = add + 0.5 - third, to = from + 2 * third, a = Math.max(0, Math.floor(from)), b = Math.floor(to), u = from - a, v = to - b;
  for (let k = 0; k <= HALF; k++) {
    const e = Math.min(b + k, n - 1), hiSum = sums[e] + (sums[e + 1] - sums[e]) * (b + k + v - e), loSum = sums[a + k] + (sums[a + k + 1] - sums[a + k]) * u;
    logA[k] = Math.log(Math.max(0, (hiSum - loSum) / (2 * third)) + FLOOR);
  }
  even(logA);
}
/**
 * The lifter on what smoothed() gave: the outline as a cepstrum of ln size, in ceps. finer: the new pitch over the formants'
 * factor, or 0. Where that is higher than f the outline becomes as coarse as a voice of that pitch and size has it.
 */
function lifted(cepstrum, f, finer) {
  const F0 = Math.max(LOW, f), up = finer > 1.001 * f;
  for (let k = 0; k <= HALF; k++) {
    // calculated in the training's order: for a period of whole tens of samples one k lies exactly on the edge
    const q = (Math.PI * k) / SR;
    let l;
    if (!up) l = lifter(F0 * q); else if (f * q >= 0.9 * Math.PI) l = 0; else if (F0 === f) l = lifter(finer * q); else l = (lifter(F0 * q) * lifter(finer * q)) / Math.max(0.02, lifter(f * q));
    ceps[k] = (0.5 / BIG) * cepstrum[k] * l; // .5: size, not power
  }
}

// ---- the breath

/** The sound around place t (between the samples too), one period w to either side, as a spectrum whose phase counts from t. */
function piece(x, t, w, top, { buf, re, im }) {
  const r = roundHalfEven(t), e = t - r, from = Math.ceil(e - w), to = Math.floor(e + w), turn = 2 * Math.cos(Math.PI / w);
  buf.fill(0);
  for (let n = from, w1 = Math.cos((Math.PI * (from - 1 - e)) / w), w0 = Math.cos((Math.PI * (from - e)) / w); n <= to; n++) {
    buf[n & 1023] = x[PAD + clamp(r + n, -513, top)] * (0.5 + 0.5 * w0);
    const next = turn * w0 - w1; w1 = w0; w0 = next;
  }
  midFFT.forward(buf, re, im);
  if (e === 0) return;
  const c = Math.cos((2 * Math.PI * e) / 1024), s = Math.sin((2 * Math.PI * e) / 1024);
  for (let k = 0, a = 1, b = 0; k < 512; k++) {
    const v = re[k] * a - im[k] * b; im[k] = re[k] * b + im[k] * a; re[k] = v;
    const next = a * c - b * s; b = a * s + b * c; a = next;
  }
}
/**
 * How much of the sound at place c is not there one period earlier and later, dB (0 = nothing repeats), in 8 bands: into breath.
 * The mean of the periods before and after is taken away: what changes evenly (pitch, loudness, vowel) is no breath.
 */
function breathAt(x, c, f, { m, lo, hi, at, a, q }, top) {
  const k = a[f], own = Math.max(1e-3, m[k + 1] - m[k]), w = clamp(own, 16, 510), before = q[f] - 1 >= lo[k], after = q[f] + 1 <= hi[k];
  const t0 = before ? at(q[f] - 1) : after ? at(q[f] + 1) : c - own, t1 = after ? at(q[f] + 1) : t0, [X, U, V] = cut;
  piece(x, c, w, top, X); piece(x, t0, w, top, U);
  if (t1 !== t0) piece(x, t1, w, top, V);
  const { re: ur, im: ui } = U, { re: vr, im: vi } = t1 !== t0 ? V : U, { re: xr, im: xi } = X, by = before && after ? 1.5 : 2;
  for (let b = 0; b < BANDS; b++) {
    let off = 0, own2 = 0, others = 0;
    for (let i = BAND_FROM[b]; i < BAND_FROM[b + 1]; i++) {
      const p = xr[i] - 0.5 * (ur[i] + vr[i]), r = xi[i] - 0.5 * (ui[i] + vi[i]);
      off += p * p + r * r; own2 += xr[i] * xr[i] + xi[i] * xi[i]; others += ur[i] * ur[i] + ui[i] * ui[i] + vr[i] * vr[i] + vi[i] * vi[i];
    }
    breath[b] = 10 * Math.log10(clamp(off / (by * (0.5 * own2 + 0.25 * others) + 1e-9), 1e-3, 1));
  }
}
/** v, 8 numbers at the middles of the bands, read at hz: straight lines, flat beyond the ends. */
function spread(v, hz) {
  let k = 0;
  while (k < BANDS - 2 && hz >= MIDDLE[k + 1]) k++;
  return v[k] + (v[k + 1] - v[k]) * clamp((hz - MIDDLE[k]) / (MIDDLE[k + 1] - MIDDLE[k]), 0, 1);
}

const PAD = HALF; // the recording's mirrored ends, samples on either side
/** The recording at one level, filled up to whole frames, its ends mirrored. */
function madeReady(x24, T, gain) {
  const x = new Float32Array(T + 2 * PAD), g = Math.fround(gain); // rounded as the training rounds it: then x is the same to the last bit
  for (let i = 0; i < x24.length; i++) x[PAD + i] = x24[i] * g;
  for (let i = 1; i <= PAD; i++) { x[PAD - i] = x[PAD + (i < T ? i : 2 * (T - 1) - i)]; x[PAD + T - 1 + i] = x[PAD + Math.abs(T - 1 - i)]; }
  return x;
}

/**
 * What of it depends on the recording alone, whatever is asked for: about half of the work. Whoever makes several sounds of one
 * recording keeps it (8 KB a frame, .8 MB a second) and hands it to makerInputs() as `known`.
 */
export function readRecording(x24, stretches) {
  const T = Math.max(4, Math.ceil(x24.length / HOP)) * HOP, F = T / HOP + 1, gain = LEVEL / Math.max(1e-5, levelOf(x24, stretches)), x = madeReady(x24, T, gain), old = pitchLine(stretches, F);
  const outlines = new Float64Array((HALF + 1) * F), breaths = new Float64Array(BANDS * F), strength = new Float64Array(old.M), has = new Uint8Array(old.M);
  for (let f = 0; f < F; f++) {
    smoothed(x, PAD + f * HOP, SR / old.period[f + 1]); outlines.set(re, (HALF + 1) * f);
    if (old.on[f + 1]) { breathAt(x, f * HOP, f + 1, old, T + 512); breaths.set(breath, BANDS * f); }
  }
  // how strong the pulses are
  for (let i = 0; i < old.M; i++) {
    const half = 0.5 * clamp(follows(old, i) ? old.m[i + 1] - old.m[i] : i ? old.m[i] - old.m[i - 1] : 0, 1, 700), from = old.m[i] - half, to = Math.min(T - 1, old.m[i] + half);
    if (from <= 0 || old.m[i] + half >= T) continue;
    const a = Math.floor(from), b = Math.floor(to), pow = (k) => x[PAD + k] * x[PAD + k];
    let e = pow(b) * (to - b) - pow(a) * (from - a);
    for (let k = a; k < b; k++) e += pow(k);
    strength[i] = 10 * Math.log10(Math.max(1e-10, e / (2 * half))); has[i] = follows(old, i) ? 1 : 0;
  }
  return { T, F, gain, old, outlines, breaths, dims: jumps(strength, has) };
}

/**
 * Everything the voice maker is given about one whole recording.
 *   x24        the recording at 24 kHz: createSincResampler(48000, 24000, { halfTaps: 128, cutoffHz: 11700 }), whole up to 11.5 kHz, gone at 12
 *   stretches  its pulses, [[sample, ..], ..] at 24 kHz, fractions allowed: pitchMarks() of grains.js, halved for 48 kHz
 *   moved      where they go (reshape()'s places); the same list = the pitch stays
 *   opts       st, pct: the step in semitones and the formants in percent. seed: of the breath's noise; noise: a Float32Array to take
 *              instead, 256 F + 256 samples or more. tell: say the step to the network, only for one that was taught to be told;
 *              fall: how much less breath a higher voice is ordered, dB an octave, 8 bands. Both are the network's own (createMakerNet()).
 *              known: readRecording() of the same x24 and stretches, if it was kept
 * -> { frames: F, cond [100][F], maps [6][256][F], pa and qa [re, im][256][F], a [256][F], gain }, F = ceil(samples / 256) + 1, all Float32Array
 */
export function makerInputs(x24, stretches, moved, { st = 0, pct = 0, seed = 1, noise = null, tell = false, fall = FALL, known = readRecording(x24, stretches) } = {}) {
  const { T, F, gain, old, outlines, breaths, dims } = known, factor = 1 + pct / 100, now = pitchLine(moved, F);
  const pulses = pulseTrain(now, T + NF), hiss = noise ?? whiteNoise(T + NF, seed);
  if (hiss.length < T + NF) throw new Error(`noise: ${hiss.length} samples, ${T + NF} needed`);
  const cond = new Float32Array(COND * F), maps = new Float32Array(MAPS * BINS * F), pa = new Float32Array(2 * BINS * F), qa = new Float32Array(2 * BINS * F), A = new Float32Array(BINS * F), level = new Float64Array(F);

  // how uneven the pulses are in time, as they will be; in strength (dims) as they were
  const gaps = Float64Array.from({ length: now.M }, (_, i) => (follows(now, i) ? now.m[i + 1] - now.m[i] : 0)), shakes = jumps(gaps, gaps.map((_, i) => follows(now, i)));

  for (let f = 0; f < F; f++) {
    const c = f * HOP, on = old.on[f + 1], non = now.on[f + 1], pitch = SR / old.period[f + 1], period = now.period[f + 1], up = on && non ? Math.max(0, Math.log2(old.period[f + 1] / period)) : 0;
    // the outline: its size, and the phase with the smallest delay that goes with it
    lifted(outlines.subarray((HALF + 1) * f, (HALF + 1) * (f + 1)), pitch, on && non ? SR / period / factor : 0);
    even(ceps);
    for (let k = 0; k <= HALF; k++) logA[k] = re[k];
    let cep = ceps, by = 1;
    if (pct !== 0) {
      for (let k = 0; k <= HALF; k++) { const i = Math.min(LEVEL_FROM, k / factor), a = Math.min(HALF - 1, Math.floor(i)); warped[k] = logA[a] + (logA[a + 1] - logA[a]) * (i - a); }
      logA.set(warped); even(logA); cep = re; by = 1 / BIG;
    }
    for (let k = 0; k < NF; k++) fold[k] = 2 * by * (cep[k] + cep[k + NF]); // of the phase's transform only every fourth bin is needed: folded to a fourth
    fold[0] = by * (cep[0] + 2 * cep[NF] + cep[HALF]);
    smallFFT.forward(fold, spare, phase);
    // the breath, moved with the formants, and less of it for a higher voice
    breath.set(breaths.subarray(BANDS * f, BANDS * (f + 1)));
    for (let b = 0; b < BANDS; b++) less[b] = up * fall[b];
    for (let b = 0; b < BANDS; b++) told[b] = Math.max(-30, (pct ? spread(breath, MIDDLE[b] / factor) : breath[b]) + less[b]);
    // pulses and noise as spectra, both with one transform
    for (let i = 0; i < NF; i++) { zr[i] = pulses[c + i] * hann[i]; zi[i] = hiss[c + i] * hann[i]; }
    pairFFT.forward(zr, zi);
    for (let k = 0; k < BINS; k++) {
      const hz = (k * SR) / NF, db = Math.max(-30, spread(breath, hz / factor) + spread(less, hz)), size = Math.exp(logA[4 * k]), at = k * F + f, G = BINS * F, j = (NF - k) % NF;
      const share = 10 ** (db / 10), pr = 0.5 * (zr[k] + zr[j]), pi = 0.5 * (zi[k] - zi[j]), qr = 0.5 * (zi[k] + zi[j]), qi = 0.5 * (zr[j] - zr[k]);
      const p = size * Math.sqrt(1 - 0.98 * share), q = size * Math.sqrt(share), co = Math.cos(phase[k]) * p, si = Math.sin(phase[k]) * p;
      const a = pr * co - pi * si, b = pr * si + pi * co, d = qr * q, e = qi * q, pressP = 3 * (a * a + b * b + 1e-8) ** -0.35, pressQ = 3 * (d * d + e * e + 1e-8) ** -0.35;
      A[at] = size; pa[at] = a; pa[at + G] = b; qa[at] = d; qa[at + G] = e;
      maps[at] = a * pressP; maps[at + G] = b * pressP; maps[at + 2 * G] = d * pressQ; maps[at + 3 * G] = e * pressQ;
      maps[at + 4 * G] = (logA[4 * k] + 5) / 2; maps[at + 5 * G] = db / 10 + 1;
    }
    // the 100 numbers: 80 of the outline, 8 of the breath, 12 of the pitch line
    let sum = 0;
    for (let k = 0; k <= HALF; k++) sum += re[k] = Math.exp(2 * logA[k]);
    level[f] = 10 * Math.log10(sum / (HALF + 1));
    for (let b = 0; b < 80; b++) { const { from, w } = MEL[b]; let s = 0; for (let i = 0; i < w.length; i++) s += w[i] * re[from + i]; cond[b * F + f] = (0.5 * Math.log(s) + 5) / 2; }
    for (let b = 0; b < BANDS; b++) cond[(80 + b) * F + f] = told[b] / 10 + 1;
    const say = (i, v) => { cond[(88 + i) * F + f] = v; };
    say(2, (level[f] + 30) / 15);
    if (on) say(6, Math.min(3, uneven(dims, old.a[f + 1]) / 1.5));
    if (non) {
      const k = now.a[f + 1], start = now.m[now.lo[k]], end = now.m[now.hi[k]];
      const was = now.on[f] && c - HOP >= start ? now.period[f] : period, will = now.on[f + 2] && c + HOP <= end ? now.period[f + 2] : period;
      say(0, Math.log2(SR / period / 150)); say(1, 1); say(3, clamp(12 * Math.log2(was / will), -6, 6) / 2); say(5, Math.min(3, (30 * uneven(shakes, k)) / period));
      say(7, clamp((c - start) / NEAR, 0, 1)); say(8, clamp((end - c) / NEAR, 0, 1));
    }
    if (tell) { say(9, st / 12); say(10, Math.log(factor) / 0.2); }
  }
  for (let f = 0; f < F; f++) cond[92 * F + f] = clamp(level[Math.min(F - 1, f + 1)] - level[Math.max(0, f - 1)], -40, 40) / 15;
  return { frames: F, cond, maps, pa, qa, a: A, gain };
}

/**
 * The sound at 24 kHz, n samples, as loud as the recording was, as far as the network has gone. inputs: what makerInputs() gave.
 * -> { y, add(out, upTo), there(upTo) }. out: the network's answer, [M1 re, im, M2 re, im, M3 re, im][256][F], whose frames before upTo are final; all zeros =
 * the plain vocoder. there(): so many samples of y are final then; add() puts them into y and says how many. However it is cut, y is the same to the last bit.
 */
export function soundAsMade({ frames: F, pa, qa, a: A, gain }, n) {
  const y = new Float32Array(n), G = BINS * F;
  let out = null, next = 0;
  /** So many frames can be added: two at a time (below), the last one alone. */
  const whole = (upTo) => (upTo >= F ? F : upTo & ~1);
  /** Frame f times s (1 or i) added to the transform's input: the sound is real, so two frames go through one transform. */
  const put = (f, second) => {
    for (let k = 0; k < BINS; k++) {
      const at = k * F + f, a = 1 + out[at], b = out[at + G], c = 1 + out[at + 2 * G], d = out[at + 3 * G], u = A[at] * UNIT, pr = pa[at], pi = pa[at + G], qr = qa[at], qi = qa[at + G];
      const r = pr * a - pi * b + qr * c - qi * d + u * out[at + 4 * G], i = k ? pr * b + pi * a + qr * d + qi * c + u * out[at + 5 * G] : 0, j = NF - k;
      if (second) { zr[k] -= i; zi[k] += r; if (k) { zr[j] += i; zi[j] += r; } } else { zr[k] += r; zi[k] += i; if (k) { zr[j] += r; zi[j] -= i; } }
    }
  };
  const there = (upTo) => { const f = whole(upTo); return f >= F ? n : Math.min(n, Math.max(0, f - 1) * HOP); };
  return {
    y, there,
    add(answer, upTo = F) {
      out = answer;
      for (; next < whole(upTo); next += 2) {
        const f = next;
        zr.fill(0); zi.fill(0);
        put(f, false); if (f + 1 < F) put(f + 1, true);
        pairFFT.inverse(zr, zi);
        for (const [v, g] of [[zr, f], [zi, f + 1]]) {
          if (g >= F) continue;
          const from = (g - 1) * HOP;
          for (let i = Math.max(0, -from); i < NF && from + i < Math.min(n, (F - 1) * HOP); i++) { const w = hann[i], o = hann[(i + HOP) % NF]; y[from + i] += (v[i] * w) / (NF * gain * (w * w + o * o)); }
        }
      }
      return there(upTo);
    },
  };
}
/** All of it at once. */
export function soundFrom(out, inputs, n) { const s = soundAsMade(inputs, n); s.add(out); return s.y; }
