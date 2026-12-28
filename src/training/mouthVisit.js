// mouthVisit.js — for a visit about the mouth, in which the pitch is left alone: the two sounds of its ear question, and what may be said about the pitch. Pure.
// **No screen uses it yet**, so no build has it. measurements/training-pitch-line-2026-12-28.md
import { createJudge, LIMITS, middle } from "./judge.js";

/** "Which one is brighter (darker)?": the sentence with its sound changed by so many percent, and with only its pitch changed by so many semitones, to the same side.
 *  A deep voice cannot always go lower: then as it was, and the question is which one was changed. */
export const EAR = Object.freeze({ pct: 10, st: 2 });
/** Semitones: LIMITS.far where only one everyday sentence can be read. */
export const ALONE = 3.5;

/** The same with other limits: for the measurement. */
export function createPitchFact(L = LIMITS, alone = ALONE) {
  const { everyday, pitchOf } = createJudge(L), heard = (take) => Boolean(take) && take.voicedS >= L.leastS, mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
  /**
   * Did the pitch go along? usual: the everyday sentences; everyday(usual).at(-1) is the one to stand there as "Before". The distance is afterTry's: a change of 5
   * semitones is found nine times in ten, one of 3 every second time. So "unsure" says nothing, and that it stayed "about as high as before" cannot be said at all.
   * -> { key, numbers: usualHz, tryHz }: higher | lower | unsure: say nothing about the pitch | louder: or nearer | unread
   */
  return (usual, take) => {
    const before = everyday(usual), all = usual.filter(heard), usualHz = pitchOf(before.at(-1)), tryHz = pitchOf(take), numbers = { ...(usualHz && { usualHz }), ...(tryHz && { tryHz }) };
    if (!heard(take)) return { key: "unread", numbers };
    const db = all.length ? take.levelDb - mean(all.map((u) => u.levelDb)) : 0;
    if (db >= L.loudDb) return { key: "louder", numbers: { db: Math.round(db) } };
    if (!usualHz || !tryHz) return { key: "unread", numbers };
    const by = middle(take) - mean(before.map(middle)), least = before.length > 1 ? L.far : alone;
    if (by * (middle(take) - middle(before.at(-1))) <= 0) return { key: "unsure", numbers }; // two everyday sentences very far apart: it would not be true of the one that stands there
    return { key: by >= least ? "higher" : by <= -least && db > -L.softDb ? "lower" : "unsure", numbers };
  };
}
export const pitchFact = createPitchFact();
