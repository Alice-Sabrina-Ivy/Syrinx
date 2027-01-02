// master.js — the big slider of Voice Shaper, "More masculine" to "More feminine": what a press on its two buttons does to pitch and resonance, and which sound belongs to a place of its thumb. Pure.
// Left is masculine and right is feminine for every goal; in the middle it is exactly the voice as it was said.
//
// THE RULE. A press goes one small step from where pitch and resonance stand now: first both to where that side's target range begins, so that they come in together, then on together to a good place well
// inside. What is there already waits for the other one.
//
// So it does not matter how they came to where they stand. What was set by hand is where the next press starts from; an answer about where the voice lies (engine/place.js) that comes late moves nothing, but
// the next press goes by it. No press takes one of the two back. The way over from the other side leads by the voice as it was said; where that lies in the range itself, both come to where the range begins
// first, and go home from there. Two numbers are remembered: the place of the big thumb, and how far the resonance has gone beyond its whole step. (A press is worth less than a step of it: without that number it
// would stand still while the pitch goes.)
//
// With nothing set by hand it is one line, end - You - end, with ten places to either side, the same to and fro, by presses and dragged. After a small slider the thumb shares the way that is left among the
// places it has left. Where that would be large steps there are more presses than places, and it stays with some; where little is left it goes LEAP places at the most, and the side may be used up before it is at
// its end. Dragged, a place is one press at the most, which may be a little larger.
// (User, 2026-12-31: one of the two went out of its range while the other one was in the middle of its own. Until then what was set by hand kept its distance from the line for good.)
// measurements/voice-shaper-both-targets-2026-12-31.md
import { PCT_MAX } from "./controls.js";
import { PITCH_BY, SOUND_BY, soundRange, STEPS, stOf } from "./sliders.js";
import { PITCH_TARGETS } from "../utils/trainingDirection.js";

/** Places to either side; and so many the thumb goes at the most with a press, once something was set by hand. */
export const FAR = 10, LEAP = 3;
/** What a voice has for it, as it was said: the place of the big thumb; and part: so much of a step the resonance lies beyond k. */
export const START = { m: 0, part: 0 };
/** Where a side ends. The pitch: so much of the way (equal ways sound equal) to the outer end of the app's own ranges, 255 and 85 Hz; from real people: the middle man (106 Hz) comes to the middle woman (196 Hz), and she to
 *  109. The resonance: the middle of its range, or half way to the far edge for who is in it already; and OVER times that, as a finished sound shows a little less than was ordered. HEARD: both together at least so many just
 *  heard steps, as far as the range allows it. */
export const WAY = 0.7, OVER = 1.07, HEARD = 0.5;
/** Nobody knows where the voice lies, or not yet: so much (ln) of the resonance a semitone of the pitch, as in real people, but from 2 to 6 steps, and 2 for who has that side's pitch already: a typical voice stays inside. */
export const LINE = 0.0175, BLIND = [2, 6];
/** After a small slider a press is at most so many just heard steps, or what it is without one, if that is more, but not over LARGEST; and that is the most for a place that the big thumb is dragged on. A whole way under
 *  SMALL of them is told to be a small change. */
export const MOST = 0.6, LARGEST = 0.8, SMALL = 1.1;

const STEP = Math.log(1 + PCT_MAX / 100) / STEPS, JUST_ST = 1.95, JUST_K = (1.73 * Math.LN2) / 12 / STEP; // what people just hear: 1.95 semitones of pitch, 1.73 of size (Gaudrain and Baskent 2018), the latter in steps of the slider
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v)), same = (a, b) => a.to === b.to && a.k === b.k;

// A spot { p, k }: how far pitch and resonance are from the own voice, in just heard steps, counted outwards on the side that is spoken of.
const OWN = { p: 0, k: 0 }, far = (a, b) => Math.hypot(b.p - a.p, b.k - a.k), outer = (a, b) => ({ p: Math.max(a.p, b.p), k: Math.max(a.k, b.k) }), between = (a, b, s) => ({ p: a.p + s * (b.p - a.p), k: a.k + s * (b.k - a.k) });
const spotOf = (v, side) => ({ p: (side * stOf(v)) / JUST_ST, k: (side * (v.k + v.part)) / JUST_K });
/** What sounds at a spot -> { to (whole Hz), k (whole step), part }. The resonance keeps to the whole step that it has passed: rounded, it would often come into the range before the pitch (.05: nearly there is
 *  there). least: there it is already, and it never goes back */
function soundOf(v, side, { p, k }, least = 0) {
  const x = k * JUST_K, step = clamp(side * Math.max(least, Math.floor(x + 0.05)), -STEPS, STEPS) + 0;
  return { to: clamp(Math.round(v.own * 2 ** ((side * p * JUST_ST) / 12)), v.lowest, v.highest), k: step, part: side * x - step };
}

/** v: { own, hz, lowest, highest (sliders.js rangeOf), home (engine/place.js) or null }; side: 1 or -1 -> [where both have come into that side's range, where it ends]; without a reading nobody knows the first: straight to the end */
export function goalsOf(v, side) {
  const dir = side > 0 ? "feminine" : "masculine", outwards = ({ low, high }) => (side > 0 ? [low, high] : [-high, -low]), pitch = (hz) => (12 * Math.log2(hz / v.own)) / JUST_ST;
  const [into, edge] = outwards({ low: pitch(PITCH_TARGETS[dir].low), high: pitch(PITCH_TARGETS[dir].high) }), p = clamp(WAY * edge, Math.max(0, into), Math.max(0, side * pitch(side > 0 ? v.highest : v.lowest)));
  if (!v.home) return [{ p: -Infinity, k: -Infinity }, { p, k: (into > 0 ? clamp((LINE / STEP) * JUST_ST * p, ...BLIND) : BLIND[0]) / JUST_K }];
  const [from, to] = outwards(soundRange(dir, v.home)), near = Math.ceil(from), end = Math.max(near, Math.min(Math.floor(to), Math.round(Math.max((OVER * (Math.max(0, from) + to)) / 2, JUST_K * Math.sqrt(Math.max(0, HEARD ** 2 - p ** 2))))));
  return [{ p: Math.min(into, p), k: Math.min(near, STEPS) / JUST_K }, { p, k: Math.min(end, STEPS) / JUST_K }];
}
/** The way from a spot to that side's end, over the place where both have come into the range. */
const wayFrom = (v, side, spot) => { const [near, end] = goalsOf(v, side), turn = outer(spot, near); return [spot, turn, outer(turn, end)]; }, lengthOf = ([a, b, c]) => far(a, b) + far(b, c);
/** The spot after that share of a way */
function after([a, b, c], share) { const one = far(a, b), two = far(b, c), gone = share * (one + two); return gone >= one ? between(b, c, two && (gone - one) / two) : between(a, b, gone / one); }
/** The sound of place m, -FAR to FAR, when nothing was set by hand -> { to, k, part } */
export const soundAt = (v, m, side = m < 0 ? -1 : 1) => soundOf(v, side, after(wayFrom(v, side, OWN), Math.abs(m) / FAR));
const onLine = (v) => same(v, soundAt(v, v.m));

/** Everything that is left on that side from where the voice stands, press by press -> [{ to, k, part, m }]; some of them may sound alike */
function ahead(v, side, dragged = false) {
  if (onLine(v)) return Array.from({ length: FAR - side * v.m }, (_, i) => { const m = v.m + side * (i + 1); return { ...soundAt(v, m), m }; });
  const out = []; let spot = spotOf(v, side), { m } = v;
  /** Along that way, the thumb to place `end`; `half`: on which side of "You" the thumb is meanwhile */
  const go = (way, end, half) => {
    const long = lengthOf(way), places = Math.abs(end - m), share = long / places, usual = lengthOf(wayFrom(v, half, OWN)) / FAR, one = Math.min(LARGEST, dragged ? share : Math.max(usual, Math.min(MOST, share))), n = long ? Math.ceil(long / one - 1e-9) : 0;
    for (let i = 1; i <= n; i++) out.push({ ...soundOf(v, side, after(way, i / n), side * v.k), m: m + side * Math.floor((places * i) / n) });
    spot = way[2]; m = end;
  };
  if (side * m < 0) { const [near] = goalsOf(v, side), turn = outer(spot, { p: Math.min(near.p, 0), k: Math.min(near.k, 0) }); go([spot, turn, outer(turn, OWN)], 0, -side); }
  go(wayFrom(v, side, spot), side * FAR, side);
  return out;
}
/** A press on a slider's button of that side; which: "m" (the big one) | "to" (Pitch, Hz) | "k" (Resonance, steps) -> what changes of the voice; {}: there is no more of that side.
 *  The big one: { to, k, part, m }. Its thumb may stay, but the Hz or the step always changes: what would sound alike is passed. Of places that sound alike it stops at the one nearest to the middle, on the way there
 *  and back, or at the end. Once something was set by hand it goes no more than LEAP places, but to "You" at once when that is what sounds. */
export function pressed(v, side, which = "m") {
  if (which !== "m") { const [by, least, most] = which === "to" ? [PITCH_BY, v.lowest, v.highest] : [SOUND_BY, -STEPS, STEPS], value = clamp(v[which] + side * by, least, most); return value === v[which] ? {} : setTo(v, which, value); }
  const all = ahead(v, side), next = all.find((x) => !same(x, v)); if (!next) return {};
  const x = all.findLast((y) => same(y, next) && side * y.m <= 0) ?? (same(next, all.at(-1)) ? all.at(-1) : next), you = x.m === 0 && x.to === v.hz && x.k === 0;
  return { ...x, m: onLine(v) || you ? x.m : v.m + side * Math.min(LEAP, Math.abs(x.m - v.m)) };
}
/** A slider goes to a value: voice -> what of it changes. The big one, dragged: at most one press for a place, and none whose thumb would be further out. */
export function setTo(v, which, value) {
  if (which !== "m") return which === "k" && value !== v.k ? { k: value, part: 0 } : { [which]: value };
  const side = Math.sign(value - v.m), { to, k, part } = (side ? ahead(v, side, true) : []).slice(0, Math.abs(value - v.m)).findLast((x) => side * (value - x.m) >= 0) ?? v;
  return { to, k, part, m: value };
}
/** A slider was let go: voice -> what changes of it. which: the one that was moved; held: with a finger or the mouse, not by a button or a key. Both small ones back at the own voice: the big one goes there, too.
 *  The big one on "You": all of it is the voice as it was said. (A press that comes by there has only taken its step.) */
export const letGo = (v, which, held) => ((which === "m" ? held && v.m === 0 : v.to === v.hz && v.k === 0) ? { to: v.hz, k: 0, ...START } : {});
/** Is that side's end, from where the two stand, only a small change from the voice as it was said? Then the voice is there already. */
export const little = (v, side) => far(OWN, wayFrom(v, side, spotOf(v, side))[2]) < SMALL;
