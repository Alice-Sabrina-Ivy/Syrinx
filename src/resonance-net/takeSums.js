// takeSums.js — one resonance reading for a whole take: what the network said from its first voiced moment to its last, each moment weighed by how much
// it told, nothing fading. Pure. Same constants as the live reading (readout.js), which shows the voice of now and is of no use for "this sentence
// against that one". measurements/training-take-reading-2026-12-27.md
// And the rule that says whether the sound came along: five tries against five usual sayings, measurements/training-came-along-2026-12-27.md. Its numbers
// were fixed before one confirming run; another number needs another run. Breath the other way round, poorDb and semitones came afterwards: they only keep it silent.
import { computeHNR } from "../dsp/hnr.js";
import { STEP_S } from "./readout.js";

/** keepS: so far back a take can still be asked for; lagS: the network says a moment's value a little after it. */
export const TAKE_SUMS = Object.freeze({ keepS: 90, lagS: 0.06 });

/** constants: readout.js readoutOf(head) */
export function createTakeSums({ gain, c, ranges }, { keepS, lagS } = TAKE_SUMS) {
  const size = Math.ceil(keepS / STEP_S), at = new Float64Array(size).fill(-Infinity), X = new Float64Array(size), W = new Float64Array(size), B = new Float64Array(size); let n = 0;
  const within = (x, k) => Math.min(ranges[k][1], Math.max(ranges[k][0], x));
  return {
    /** One moment ending at t (s, audio clock) with the network's three answers. Every one, whoever speaks: a take is the user's turn. */
    step(t, [v, la, lb]) { const i = n++ % size; at[i] = t; X[i] = gain * within(v, 0); W[i] = Math.exp(within(la, 1)); B[i] = Math.exp(within(lb, 2)); },
    /** from, to: the take's first and last voiced moment (s, audio clock). value: ln, as the live reading's; error: its stated one; told: 1 / ln^2. null: nothing heard, or gone. */
    between(from, to) {
      let K = 0, A = 0, b = 0, steps = 0;
      for (let i = 0; i < Math.min(n, size); i++) if (at[i] > from + 1e-9 && at[i] <= to + lagS + 1e-9) { K += W[i]; A += W[i] * X[i]; b += W[i] * B[i]; steps++; }
      return K > 0 ? { value: A / K, error: Math.sqrt(c[0] / K + (c[1] * b) / K), told: K, seconds: steps * STEP_S } : null;
    },
    /** another audio clock */
    clear() { at.fill(-Infinity); n = 0; },
  };
}

/** takes: on each side; least: ln of the formant position; pairs: of the 25. Nothing is said when the tries are louderDb louder, more than breathDb breathier or clearer,
 *  more than `semitones` higher or lower, or when all ten together lie under poorDb: a light, breathy voice, or a room so loud that breath cannot be heard in it */
export const CAME = Object.freeze({ takes: 5, least: 0.05, pairs: 21, louderDb: 6, breathDb: 3.5, poorDb: -4.5, semitones: 4 });
const RATE = 16000, FRAME = 1120, HOP = 400, NEAR_DB = 12, NOTHING_DB = -10;
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
const middle = (list) => { const s = Float64Array.from(list).sort(), k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };

/** what lies above hz: two second-order filters, together a Butterworth of the fourth order */
function above(x, hz) {
  let y = Float64Array.from(x);
  for (const q of [0.5411961, 1.3065630]) {
    const w = (2 * Math.PI * hz) / RATE, a = Math.sin(w) / (2 * q), c = Math.cos(w), g = 1 + a, b0 = (1 + c) / 2 / g, b1 = -(1 + c) / g, a1 = (-2 * c) / g, a2 = (1 - a) / g, z = new Float64Array(y.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < y.length; i++) { const v = b0 * y[i] + b1 * x1 + b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = y[i]; y2 = y1; y1 = v; z[i] = v; }
    y = z;
  }
  return y;
}
/** A take's sound at 16 kHz, nothing folded into it (resonance-lab/sinc-resampler.js, not every third sample) -> how far its harmonics stand over the noise above
 *  1.5 kHz, dB: the middle of its loud frames. Breath covers the harmonics there first. null: too short. pick: "all", the same of the whole sound (measuring only) */
export function clearnessOf(pcm, pick = "high") {
  const frames = [];
  for (let i = 0; i + FRAME <= pcm.length; i += HOP) { let e = 0; for (let k = i; k < i + FRAME; k++) e += pcm[k] * pcm[k]; frames.push([10 * Math.log10(e / FRAME + 1e-12), i]); }
  if (!frames.length) return null;
  const x = pick === "all" ? pcm : above(pcm, 1500), loud = frames.map(([db]) => db).sort((a, b) => a - b)[Math.floor(0.9 * (frames.length - 1))];
  return middle(frames.filter(([db]) => db >= loud - NEAR_DB).map(([, i]) => computeHNR(x.subarray(i, i + FRAME), RATE) ?? NOTHING_DB));
}

/** usual, tries: five takes each, { value: between().value, levelDb, clear: clearnessOf(), pitch: training/judge.js middle(), semitones }, in the order they were said, never the
 *  best ones. 1: the sound came along to the brighter side, -1: to the darker, 0: cannot be told, which is not "it did not", and the page does not know why: a light voice
 *  sounds breathy to `clear`, too. Ask once for each five and five. */
export function cameAlong(usual, tries, C = CAME) {
  if (usual.length !== C.takes || tries.length !== C.takes || ![...usual, ...tries].every((t) => [t?.value, t?.levelDb, t?.clear, t?.pitch].every(Number.isFinite))) return 0;
  const both = [tries, usual], by = (key, of = mean) => { const [a, b] = both.map((takes) => of(takes.map((t) => t[key]))); return a - b; };
  if (by("levelDb") >= C.louderDb || Math.abs(by("clear")) > C.breathDb || Math.abs(by("pitch", middle)) > C.semitones || mean(both.flat().map((t) => t.clear)) < C.poorDb) return 0;
  const d = tries.flatMap((t) => usual.map((u) => t.value - u.value)), half = middle(d);
  if (Math.abs(half) < C.least - 1e-9) return 0;
  const side = Math.sign(half); return d.filter((v) => v * side > 0).length >= C.pairs ? side : 0;
}
