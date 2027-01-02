// before.mjs — src/voice-preview/master.js as it was at 1865d195 (2026-12-31), word for word but for this line and the paths of its imports: what both-targets.mjs holds every other rule against. Not used by the app.
export const START = { m: 0, hand: null, aim: null }; // (and this one: what a voice began with in session.js)
// master.js — the big slider of Voice Shaper, "More masculine" to "More feminine": which pitch and which resonance belong to every place of it, how far one press goes, and what
// becomes of what was set by hand on the two small ones. Pure. Left is masculine and right is feminine for every goal; in the middle it is exactly the voice as it was said.
// A press goes one of its ten places, like the buttons of the small ones (user decision 2026-12-30: until then it went to the end).
//
// What was set by hand on a small one keeps its distance from that line wherever the big one goes, over the middle too. So a press always takes both a small step from where they stand, never against
// its own name, and as many back lead to where they were; then the middle and the ends lie beside the line by that distance. (Until the evening of 2026-12-30 the distance shrank or was forgotten:
// one press could go 209 Hz.) Only who lets go of the big thumb on "You" with a finger or the mouse gets the voice as it was said.
//
// At an end pitch has gone WAY of the way from the own pitch to the outer end of the app's own ranges, 255 and 85 Hz (equal ways sound equal), and never under what this voice can do. WAY is from
// real people: the middle man (106 Hz) comes to the middle woman (196 Hz), and she to 109. Resonance is aimed by where this sentence's own voice lies (engine/place.js): the finished sound comes to
// the middle of that side's band, or half way from the own voice to the band's far edge, whichever is further out. So who is there already mostly stays inside; not everybody: where the pitch has no
// way left, HEARD asks for some resonance also close to that edge (counted: past it end 36 % of the women from 235 Hz up and 41 % of the men under 90 Hz, by two steps at the most). Where nobody
// knows where the voice lies, it goes along on the line of real people. measurements/voice-shaper-aimed-end-2026-12-30.md.
import { PCT_MAX } from "../../../src/voice-preview/controls.js";
import { PITCH_BY, SOUND_BY, STEPS, stOf } from "../../../src/voice-preview/sliders.js";
import { PITCH_TARGETS, resonanceTargetFor } from "../../../src/utils/trainingDirection.js";

export const WAY = 0.7;
/** Without a reading: so much (ln) of the resonance a semitone of the pitch's way, and at least so much at an end. */
export const LINE = 0.0175, LEAST = Math.log(1.1);
/** So much of what is ordered the app's own reading shows of a finished sound, down (-1) and up (1). (The sound itself goes all of it; the bands are on the reading's scale.) */
export const REAL = { "-1": 0.88, 1: 0.89 };
/** Pitch and resonance of an end together are at least so many just heard steps (chosen: the most with which 85 % of those who are there already stay inside the band), and a whole way under SMALL of them is told to be a small change. */
export const HEARD = 0.5, SMALL = 1.1;
/** Places to either side; a press goes one of them. */
export const FAR = 10;

const TOP = PITCH_TARGETS.feminine.high, BOTTOM = PITCH_TARGETS.masculine.low, STEP = Math.log(1 + PCT_MAX / 100) / STEPS;
const JUST_ST = 1.95, JUST_K = (1.73 * Math.LN2) / 12 / STEP; // what people just hear: 1.95 semitones of pitch, 1.73 of size (Gaudrain and Baskent 2018), the latter in steps of the slider
const semis = (a, b) => 12 * Math.log2(a / b), clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** The reading that the big slider goes by at place m, as a press or a finger takes it there from voice.m: on the same side the one it began with, so that no thumb moves because an answer has come; from the
 *  middle, or from the other side, the newest. null: nobody knows where the voice lies. */
export const aimOf = (voice, m) => (voice.m * m > 0 ? voice.aim : voice.home) ?? null;
/** Steps of the resonance from the own voice to where that end's finished sound should lie. */
function aimed({ u, step, scale }, side) {
  const { low, high } = resonanceTargetFor(side > 0 ? "feminine" : "masculine", scale), [middle, far] = side > 0 ? [1, high] : [0, -low], own = side * u; // (0 is the typical man, 1 the typical woman; both ways counted outwards)
  return (Math.max(middle, (own + far) / 2) - own) / step / REAL[side];
}
/** v: { own, lowest (sliders.js rangeOf), home, aim, m }; side 1 or -1 -> how far that end lies: { st, k }, semitones and steps of the resonance, with fractions */
export function endOf(v, side) {
  const { own, lowest } = v, home = aimOf(v, side), st = side > 0 ? Math.max(0, WAY * semis(TOP, own)) : Math.min(0, Math.max(WAY * semis(BOTTOM, own), semis(Math.min(lowest, own), own)));
  const k = home ? Math.max(0, aimed(home, side), JUST_K * Math.sqrt(Math.max(0, HEARD ** 2 - (st / JUST_ST) ** 2))) : Math.max(LINE * Math.abs(st), LEAST) / STEP;
  return { st, k: side * Math.min(STEPS, k) };
}
const lineAt = (v, m) => { const p = Math.abs(m) / FAR, e = endOf(v, m < 0 ? -1 : 1); return { st: p * e.st, k: p * e.k }; };

/** The sound of place m, -FAR to FAR -> { to (whole Hz), k (whole step) }. hand: null, or { st, k }: how far beside the line the small sliders were set. */
export function soundAt(v, m, hand = null) {
  const line = lineAt(v, m), st = line.st + (hand?.st ?? 0), k = line.k + (hand?.k ?? 0);
  return { to: clamp(Math.round(v.own * 2 ** (st / 12)), v.lowest, v.highest), k: clamp(Math.round(k), -STEPS, STEPS) };
}
/** voice as it stands: { ..v, to, k, m, hand } -> what of it was set by hand; null: nothing, it is on the line. One that has not been moved since keeps the distance that it had, to the digit. */
export function handOf(voice) {
  const { m, to, k, hand } = voice, line = lineAt(voice, m), on = soundAt(voice, m), was = soundAt(voice, m, hand);
  const st = on.to === to ? 0 : hand && was.to === to ? hand.st : stOf(voice) - line.st, by = on.k === k ? 0 : hand && was.k === k ? hand.k : k - line.k;
  return st || by ? { st, k: by } : null;
}
/**
 * Where a press on the button of a side (1 or -1) leads to: one place on, from wherever it stands. Where the way is short some places sound alike (whole Hz, whole steps): of those there is one to stop at,
 * the same on the way there and back, the one nearest to the middle, or the end. So every press changes the Hz or the step. When nothing on that side does, it stays: there is no more of it. (With
 * something set by hand that may be before the end: both small ones stand at their own. Then the thumb does not run on.)
 */
export function nextOf(voice, side) {
  const at = (m) => soundAt(voice, m, voice.hand), same = (a, b) => a.to === b.to && a.k === b.k;
  for (let m = voice.m + side; Math.abs(m) <= FAR; m += side) {
    const out = Math.sign(m), stop = m === 0 || Math.abs(m) === FAR || !(same(at(m), at(m - out)) || (!voice.hand && same(at(m), at(out * FAR))));
    if (stop && !same(at(m), voice)) return m;
  }
  return voice.m;
}
/** The same for each of the three sliders, "m" (the big one) | "to" (Hz) | "k" (steps): the value that a press on its button of that side leads to; the one that is there when there is no more. */
export const stepOf = (voice, which, side) => (which === "m" ? nextOf(voice, side) : which === "to" ? clamp(voice.to + side * PITCH_BY, voice.lowest, voice.highest) : clamp(voice.k + side * SOUND_BY, -STEPS, STEPS));
/** One of the three goes to a value: voice -> what of it changes. */
export const setTo = (voice, which, value) => (which === "m" ? { m: value, ...soundAt(voice, value, voice.hand), aim: aimOf(voice, value) } : { [which]: value, hand: handOf({ ...voice, [which]: value }) });
/** A slider was let go: voice -> what changes of it. which: the one that was moved; held: with a finger or the mouse, not by a button or a key. Both small ones back at the own voice: the big one goes
 *  there, too. The big one on "You": all of it is the voice as it was said. (A press that comes by there has only taken its step.) */
export function letGo(voice, which, held) {
  const { hz, to, k, m, hand } = voice, back = which === "m" ? held && m === 0 : to === hz && k === 0;
  return hand && back ? { to: hz, k: 0, m: 0, hand: null } : {};
}
/** All of that side is a small change: the voice is there already. */
export const little = (voice, side) => { const { st, k } = endOf(voice, side); return Math.hypot(st / JUST_ST, k / JUST_K) < SMALL; };
