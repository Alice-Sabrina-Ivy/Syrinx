// maker-top.js — a recording whose own top is empty, made ready for the voice maker: 16 kHz microphones, Bluetooth, codecs.
//
// The network has learned from recordings that go on up to 12 kHz. Where an outline falls off a cliff it whistles, at multiples of
// 93.75 Hz (one a frame), most of all at 6 kHz. So the end of such a recording is read, and for the network alone what lies under the
// end is laid over it, with phases by chance. Next to nothing of that is heard: maker.js then crosses to the grain engine's sound under the end.
// A recording that is whole goes on untouched, to the last bit.
//
// Measured in measurements/voice-maker-poor-microphones-2026-12-30.md, section 3 b. It MISSED two of its nine limits, both with the
// voice moved up by +6/+10: 24 people's own microphones 6.8 dB (limit 4.5; that line, at 9.3 kHz, the grain engine's sound has too) and
// the worst made-up chain 5.5 dB (as without it). Taken all the same by the project on 2026-12-30: 8.4 to 2.0 dB with nothing moved,
// 8.0 to 2.8 with the formants down.
//
// The twin of top.py beside the measuring's render.py: the same numbers in the same order, the chance too.
import { createFFT } from "../../resonance-lab/fft.js";

const SR = 24000, N = 512, HOP = 128, BINS = N / 2, BIN = SR / N; // Hz a bin: 46.875
export const WHOLE = SR / 2; // endOf() of a recording that nothing is missing of
const UNDER = 40; // dB under the voice's own band: there a recording ends
const FROM = Math.ceil(1000 / BIN), TO = Math.floor(4000 / BIN); // the voice's own band
const COPIED = 40; // bins under the end that are laid over it, again and again
const SEED = 2; // not the breath's (maker.js)

const fft = createFFT(N), hann = Float64Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N)), re = new Float64Array(N), im = new Float64Array(N);
const framesOf = (n) => Math.floor(n / HOP) + 9; // frame k begins at sample HOP k - N

/** Frames k and k + 1 of x as one transform, into re and im: both are real, so they come apart again. */
function pair(x, k) {
  for (let i = 0, a = HOP * k - N, b = a + HOP; i < N; i++, a++, b++) { re[i] = a >= 0 && a < x.length ? x[a] * hann[i] : 0; im[i] = b >= 0 && b < x.length ? x[b] * hann[i] : 0; }
  fft.forward(re, im);
}
/** Four times the power of the first and of the second of the two at bin q. */
const first = (q) => (re[q] + re[(N - q) % N]) ** 2 + (im[q] - im[(N - q) % N]) ** 2, second = (q) => (im[q] + im[(N - q) % N]) ** 2 + (re[(N - q) % N] - re[q]) ** 2;

/**
 * Where a recording at 24 kHz ends, Hz: the highest place at which its loud moments (95 of 100 are softer) lie less than 40 dB
 * under those of 1 to 4 kHz. WHOLE where that reaches 11.3 kHz: nothing is missing then. Never under 4000.
 */
export function endOf(x24) {
  const F = framesOf(x24.length), P = new Float64Array((BINS + 1) * F), loud = new Float64Array(BINS + 1);
  for (let k = 0; k < F; k += 2) {
    pair(x24, k);
    for (let q = FROM - 1; q <= BINS; q++) { P[q * F + k] = 0.25 * first(q); if (k + 1 < F) P[q * F + k + 1] = 0.25 * second(q); }
  }
  for (let q = FROM - 1; q <= BINS; q++) {
    const row = P.subarray(q * F, (q + 1) * F).sort(), at = 0.95 * (F - 1), a = Math.floor(at);
    loud[q] = 10 * Math.log10(row[a] + (row[Math.min(F - 1, a + 1)] - row[a]) * (at - a) + 1e-14);
  }
  const smooth = (q) => (loud[q - 1] + loud[q] + loud[Math.min(BINS, q + 1)]) / 3;
  let own = 0, last = BINS;
  for (let q = FROM; q <= TO; q++) own += smooth(q) / (TO - FROM + 1);
  while (last > FROM && smooth(last) < own - UNDER) last--;
  return last * BIN >= 11300 ? WHOLE : Math.max(4000, last * BIN);
}

/** The i-th number of a row of chance numbers, 0 to 1 (mulberry32, as whiteNoise() has it). */
function chance(i) {
  const s = (SEED + Math.imul(i + 1, 0x6d2b79f5)) >>> 0;
  let t = Math.imul(s ^ (s >>> 15), s | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
}

/** x24 as if it went on over its end: the sizes of the 40 bins under it, again and again, phases by chance. The very same array where nothing is missing. */
export function withTop(x24, end) {
  if (end >= 11500) return x24;
  const F = framesOf(x24.length), e = Math.floor(end / BIN) - 2, over = BINS + 1 - e, y = new Float64Array(x24.length), size = new Float64Array(2 * COPIED);
  for (let k = 0; k < F; k += 2) {
    pair(x24, k);
    for (let i = 0; i < COPIED; i++) { size[i] = 0.5 * Math.sqrt(first(e - 1 - i)); size[COPIED + i] = 0.5 * Math.sqrt(second(e - 1 - i)); }
    for (let q = e; q <= BINS; q++) {
      const i = (q - e) % COPIED, u = 2 * Math.PI * chance(k * over + q - e), v = 2 * Math.PI * chance((k + 1) * over + q - e), j = (N - q) % N;
      const ar = size[i] * Math.cos(u), ai = size[i] * Math.sin(u), br = size[COPIED + i] * Math.cos(v), bi = size[COPIED + i] * Math.sin(v);
      if (q === BINS) { re[q] = ar; im[q] = br; continue; } // at 12 kHz a real sound has a real number
      re[q] = ar - bi; im[q] = ai + br; re[j] = ar + bi; im[j] = br - ai;
    }
    fft.inverse(re, im);
    for (let i = 0, a = HOP * k - N, b = a + HOP; i < N; i++, a++, b++) { const w = hann[i] / (1.5 * N); if (a >= 0 && a < y.length) y[a] += re[i] * w; if (k + 1 < F && b >= 0 && b < y.length) y[b] += im[i] * w; }
  }
  return Float32Array.from(y);
}
