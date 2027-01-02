// sliders.js — the two sliders of Voice Shaper: how far they go, where a value stands on them, how far a voice is moved for it, where the goal lies. Pure.
// Pitch is set to an exact one, in whole Hz. On the rail equal ways sound equal, as on the app's pitch charts, so the voice's own pitch is exactly in the middle.
// It goes up to double the own pitch, or to 255 Hz where that is more, or a low voice would not come to where most women speak. (The big slider: master.js.)
import { LOW_HZ, PCT_MAX, pitchStats } from "./controls.js";
import { PITCH_TARGETS, resonanceTargetFor } from "../utils/trainingDirection.js";

/** How far pitch goes to either side of "you", in semitones, at the least: 12 = from half to double. This number is the only one to change for more or less (tests/voice-preview/session-test.js runs with 12 and 18). */
export const FAR_ST = 12;
/** Resonance: steps to either side. */
export const STEPS = 10;
/** What the buttons at their ends do: 10 Hz, and one step of the resonance (2 %), so that both thumbs go about as far with a press: a twentieth of the rail (user, 2026-12-30; it was four steps, a fifth). */
export const PITCH_BY = 10, SOUND_BY = 1;

const ROLL_MS = 120, REST_MS = 200, ROLL_PX = 4; // restedOn(): the last moment before a finger is lifted; what it had rested on for so long counts, if that is no further away than so many px

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v)), TOP = PITCH_TARGETS.feminine.high;
/** So far it goes for a voice at hz: FAR_ST, and for a low one as far as 255 Hz. */
export const farOf = (hz) => Math.max(FAR_ST, 12 * Math.log2(TOP / hz));
const wide = (hz) => 2 ** (farOf(hz) / 12);

/** Percent of the formants at step k: as large to the ear down as up, from -21 to +26 (controls.js PCT_MIN, PCT_MAX). */
export const pctOf = (k) => Math.round(100 * ((1 + PCT_MAX / 100) ** (k / STEPS) - 1));

/** The two ends of the pitch slider of a voice at hz (whole). */
export const endsOf = (hz) => ({ low: Math.round(hz / wide(hz)), high: Math.round(hz * wide(hz)) });
const ENDS = 2 ** (-7 / 12); // rough ends of phrases, more than 7 semitones under the middle, do not say how low a voice can be made
/** pts: the sentence's pitch line -> { own: its middle, hz: the same in whole Hz, lowest, highest: what the slider can be set to (its 5th percentile, rough ends left out, stays at 75 Hz or over) } */
export function rangeOf(pts) {
  const all = pts.map((p) => p.hz), { medianHz: own } = pitchStats(all), { p5Hz } = pitchStats(all.filter((x) => x > own * ENDS)), hz = Math.round(own), { low, high } = endsOf(hz);
  return { own, hz, lowest: p5Hz ? clamp(Math.ceil((LOW_HZ * own) / p5Hz - 1e-9), low, hz) : hz, highest: high };
}
/** How far that voice has to be moved to lie at `to` Hz: semitones, with fractions; 0 at its own whole Hz. */
export const stOf = ({ own, hz, to }) => (to === hz ? 0 : 12 * Math.log2(to / own));

/** The scale of a slider: at(value) -> its place, 0 to 1; from(place) -> the value; ticks: places to either side that the browser's own slider knows; page: what Page up does. */
export const pitchScale = (you) => ({ at: (hz) => clamp(0.5 + (6 / farOf(you)) * Math.log2(hz / you), 0, 1), from: (place) => Math.round(you * wide(you) ** (2 * place - 1)), ticks: Math.round(100 * farOf(you)), page: 10 });
export const SOUND_SCALE = { at: (k) => (k + STEPS) / (2 * STEPS), from: (place) => Math.round((2 * place - 1) * STEPS), ticks: STEPS, page: 3 };

/** Judged on whole Hz, as everywhere in the app. */
export const fits = (goal, hz) => Boolean(goal) && hz >= goal.low && hz <= goal.high;
/** What is said beside a green frame of where the thumb stands -> "fits": in it, wherever that is, at "you" too; "past": the sound has been taken out beyond the frame's far end (goal.way: 1 the higher or
 *  brighter one, -1 the other, 0 none), further than where the voice lies by itself (own): never of the voice as it was said, nor of one that lies out there and comes nearer; "": the words only say what the frame is. */
export const standing = (goal, value, own) => (fits(goal, value) ? "fits" : goal && (goal.way > 0 ? value > Math.max(goal.high, own) : goal.way < 0 && value < Math.min(goal.low, own)) ? "past" : "");
const WAY = { feminine: 1, masculine: -1 };
/** What a finger had rested on before it rolled a little as it was lifted, or null: it had not rested there (a short tap, a flick), or it went on for good.
 *  seen: [{ at (ms), value }], the first is where it came down; lifted: ms; at: the scale's; way: how many px the thumb can go */
export function restedOn(seen, lifted, at, way = 340) {
  const k = seen.findLastIndex((s) => lifted - s.at > ROLL_MS), rest = seen[k], next = seen[k + 1];
  return rest && next && next.at - rest.at >= REST_MS && way * Math.abs(at(rest.value) - at(seen.at(-1).value)) <= ROLL_PX ? rest.value : null;
}
const SEEN = 0.02; // so wide is a frame at the least, at an end of the slider
/** The goal's range on the pitch slider of that voice -> { low, high (Hz), way (standing(); "in between": the way to it from this voice), from, to (0 to 1) }, or null: no goal, or none of it can be reached. */
export function goalOn(direction, { hz, lowest, highest }) {
  const goal = PITCH_TARGETS[direction];
  if (!goal || !(hz > 0) || goal.low > highest || goal.high < lowest) return null;
  const { at } = pitchScale(hz);
  return { low: goal.low, high: goal.high, way: WAY[direction] ?? (hz < goal.low ? 1 : hz > goal.high ? -1 : 0), from: Math.min(at(goal.low), 1 - SEEN), to: Math.max(at(goal.high), SEEN) };
}

const DARKER = 0.95; // of a step towards darker the network reads so much, of one towards brighter all of it (60 public voices, measurements/voice-shaper-resonance-goal-2026-12-30.md)
/** The Dashboard's own band of the resonance for "feminine" or "masculine", seen from where a sentence's voice lies by itself -> { low, high }: steps from it, with fractions, also beyond the slider. home: { u, step, scale } (engine/place.js) */
export function soundRange(direction, home) {
  const { low, high } = resonanceTargetFor(direction, home.scale), step = (u) => (u - home.u) / home.step / (u < home.u ? DARKER : 1);
  return { low: step(low), high: step(high) };
}
/**
 * The same for the resonance, for the goals "more feminine" and "more masculine" only: "androgynous or in between" is the gap between the other two, little more than one step, and one sentence does not say
 * well enough where that lies. home: soundRange()'s, or null
 * -> { low, high (steps, with fractions), way, from, to (0 to 1) }, or null: no goal, one without a frame, the sentence says too little, or none of it can be reached.
 */
export function soundGoalOn(direction, home) {
  if (!home || !WAY[direction]) return null;
  const { low, high } = soundRange(direction, home), at = (k) => clamp((k + STEPS) / (2 * STEPS), 0, 1);
  return low > STEPS || high < -STEPS ? null : { low, high, way: WAY[direction], from: Math.min(at(low), 1 - SEEN), to: Math.max(at(high), SEEN) };
}
