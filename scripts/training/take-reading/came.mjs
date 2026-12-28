// came.mjs — the rule of measurements/training-came-along-2026-12-27.md: five tries against five usual sayings, each against each. Pure; no words.
import { computeHNR } from "../../../src/dsp/hnr.js";

export const CAME = Object.freeze({ takes: 5, least: 0.05, pairs: 21, louderDb: 6 }); // least: ln of the formant position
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
/** A take's sound (16 kHz) -> [a, b]: how far its harmonics stand over the noise (dB), in all of it and above 1.5 kHz: the middle of its loud frames. null: none */
export function clearnessOf(pcm) {
  const high = above(pcm, 1500), frames = [];
  for (let i = 0; i + FRAME <= pcm.length; i += HOP) { let e = 0; for (let k = i; k < i + FRAME; k++) e += pcm[k] * pcm[k]; frames.push([10 * Math.log10(e / FRAME + 1e-12), i]); }
  if (!frames.length) return null;
  const loud = frames.map(([db]) => db).sort((a, b) => a - b)[Math.floor(0.9 * (frames.length - 1))], use = frames.filter(([db]) => db >= loud - NEAR_DB);
  return [pcm, high].map((x) => middle(use.map(([, i]) => computeHNR(x.subarray(i, i + FRAME), RATE) ?? NOTHING_DB)));
}

/** usual, tries: five each of { value (ln), db, kind: what the check's ruler says }. drop: how much lower the tries may be on it. 1: brighter, -1: darker, 0: nothing can be said */
export function cameAlong(usual, tries, drop = Infinity, C = CAME) {
  if (usual.length !== C.takes || tries.length !== C.takes) return 0;
  const by = (key) => mean(tries.map((t) => t[key])) - mean(usual.map((t) => t[key]));
  if (by("db") >= C.louderDb || by("kind") < -drop) return 0;
  const d = tries.flatMap((t) => usual.map((u) => t.value - u.value)), half = middle(d);
  if (Math.abs(half) < C.least - 1e-9) return 0;
  const side = Math.sign(half); return d.filter((v) => v * side > 0).length >= C.pairs ? side : 0;
}
