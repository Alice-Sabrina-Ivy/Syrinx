// lines.js — how a take's pitch becomes a drawing. Pure (tests/training/lines-test.js). A value outside a chart is not drawn, never at its edge.
import { PITCH_AXIS_RANGE } from "../../utils/constants.js";
import { stepOf } from "../pitchStep.js";

const st = (a, b) => 12 * Math.log2(a / b);
export const median = (list) => { const s = [...list].sort((a, b) => a - b), n = s.length; return !n ? null : n % 2 ? s[n >> 1] : Math.sqrt(s[n / 2 - 1] * s[n / 2]); };
export const middleHz = (pts) => median(pts.map((p) => p.hz));

export const SPECK_S = 0.0625; // less is no line
/** Where a line ends and another begins: a hole, or a jump no voice makes from one moment to the next. least: a speck of fewer values is no line */
export function pieces(pts, { hole = 0.09, jump = 7, least = 2 } = {}) {
  const out = [];
  for (const p of pts) {
    const last = out.at(-1)?.at(-1);
    if (last && p.t - last.t <= hole && Math.abs(st(p.hz, last.hz)) < jump) out.at(-1).push(p); else out.push([p]);
  }
  return out.filter((piece) => piece.length >= least);
}

/** The running middle of a long take (five lines), every `step` s: what is seen of it. Nothing where there was too little voice around. */
export function middleLine(pts, { half = 2, step = 0.25, leastS = 0.25 } = {}) {
  const out = [], least = leastS / stepOf(pts);
  if (!pts.length) return out;
  let a = 0, b = 0;
  for (let t = pts[0].t; t <= pts.at(-1).t + 1e-9; t += step) {
    while (pts[a].t < t - half) a++;
    while (b < pts.length && pts[b].t <= t + half) b++;
    if (b - a >= least) out.push({ t, hz: middleHz(pts.slice(a, b)) });
  }
  return out;
}

/** The ends of a chart that shows these (Hz; a stray one may fall out) and every one of the marks, at least an octave apart, never outside the app's own 50 to 400. */
export function ends(hzs, marks = [], { air = 2, least = 12 } = {}) {
  const s = [...hzs].sort((a, b) => a - b), at = (q) => s[Math.round(q * (s.length - 1))], { low, high } = PITCH_AXIS_RANGE;
  if (!s.length) return { low, high };
  let lo = Math.min(at(0.04), ...marks) * 2 ** (-air / 12), hi = Math.max(at(0.96), ...marks) * 2 ** (air / 12);
  const more = least - st(hi, lo);
  if (more > 0) { lo *= 2 ** (-more / 24); hi *= 2 ** (more / 24); }
  // pushed back inside as a whole, then cut
  if (lo < low) { hi *= low / lo; lo = low; }
  if (hi > high) { lo = Math.max(low, lo * (high / hi)); hi = high; }
  return { low: lo, high: hi };
}

const GRID = [[50, 100, 200, 400], [75, 150, 300], [125, 175, 250], [110, 135, 225]];
/** Round values inside a chart, as many as stand `apart` px from each other. y: Hz -> px */
export function gridOf({ low, high }, y, apart) {
  const out = [];
  for (const some of GRID) for (const hz of some) if (hz >= low * 1.02 && hz <= high / 1.02 && out.every((o) => Math.abs(y(o) - y(hz)) >= apart)) out.push(hz);
  return out.sort((a, b) => a - b);
}

/** Whole seconds below a chart of so many: at most five of them */
export function secondsOf(length) {
  const step = [1, 2, 5, 10, 20, 30].find((s) => length / s < 5) ?? 60;
  return Array.from({ length: Math.floor(length / step) + 1 }, (_, i) => step * i);
}

/** Labels beside a chart, each as near to its place as the others let it: [y] in the order given -> [y] */
export function spread(ys, apart, top, bottom) {
  const order = ys.map((y, i) => [y, i]).sort((a, b) => a[0] - b[0]), out = [];
  let at = -Infinity;
  for (const o of order) { at = Math.max(o[0], at + apart, top); o[0] = at; }
  at = Infinity;
  for (const o of order.reverse()) { at = Math.min(o[0], at - apart, bottom); out[o[1]] = at; }
  return out;
}

const known = new WeakMap();
/** How loud a sound is at a moment of it, 0 to 1, for the waves that show the page speaking: { pcm, rate } -> (s) => level */
export function loudness(sound) {
  if (!known.has(sound)) known.set(sound, levels(sound));
  return known.get(sound);
}
function levels({ pcm, rate }, hop = 0.04) {
  const n = Math.max(1, Math.round(hop * rate)), all = [];
  for (let i = 0; i < pcm.length; i += n) { let s = 0; const end = Math.min(pcm.length, i + n); for (let k = i; k < end; k++) s += pcm[k] * pcm[k]; all.push(Math.sqrt(s / (end - i))); }
  const top = [...all].sort((a, b) => a - b)[Math.floor(0.95 * (all.length - 1))] || 1;
  return (t) => Math.min(1, (all[Math.floor(t / hop)] ?? 0) / top) ** 0.7;
}
