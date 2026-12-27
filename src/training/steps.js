// steps.js — how far? Which changed voices the first visit offers, and which one is copied. Pure. The numbers are a teaching choice (docs/training.md), kept
// where a page can say something true: an example is never smaller than what the page or an ear can tell.

/** resonance (%) at least; pitch not at all, or at least so many semitones */
export const LEAST = Object.freeze({ pct: 8, st: 2 });
/** a usual voice from here on is "already high" for a feminine goal */
const HIGH_HZ = 165;
/** a usual voice under it is not taken lower still by an example that nobody asked for */
const LOW_HZ = 100;
/** in between: under the first the way is up, over the second it is down */
const BETWEEN_HZ = Object.freeze([145, 175]);

const row = (id, st, pct) => ({ id, st, pct });
const OFFERED = {
  feminine: (hz) => (hz < HIGH_HZ ? [row("little", 2, 8), row("more", 4, 12), row("lot", 6, 16)] : [row("little", 0, 10), row("more", 0, 16), row("lot", 2, 16)]),
  masculine: () => [row("little", 0, -10), row("more", -2, -12), row("lot", -3, -16)],
  androgynous: (hz) => (hz < BETWEEN_HZ[0] ? [row("higher", 3, 0), row("brighter", 0, 10), row("both", 2, 8)]
    : hz > BETWEEN_HZ[1] ? [row("lower", -3, 0), row("darker", 0, -10), row("both", -2, -8)]
      : [row("higher", 2, 0), row("brighter", 0, 10), row("darker", 0, -10)]),
  // no names, and no order from less to more
  exploring: (hz) => [row("one", 3, 8), row("two", hz < LOW_HZ ? 0 : -2, -10), row("three", 0, 12), row("four", 2, -8)],
};

const pitch = (st, most) => { const v = Math.sign(st) * Math.min(Math.abs(st), most); return Math.abs(v) < LEAST.st ? 0 : v; };

/**
 * The rows of "Which one would you like to sound like?", without "As you said it". goal: a training direction, or null (as exploring); usualHz: the usual
 * voice; lowestSt: how far down Voice Shaper can take this recording (0 or less). A row that would become another's twin falls away.
 * @returns {{ id: string, st: number, pct: number }[]}
 */
export function choices(goal, usualHz, { lowestSt = -12 } = {}) {
  const rows = (OFFERED[goal] ?? OFFERED.exploring)(usualHz).map((r) => ({ ...r, st: r.st < 0 ? pitch(r.st, -lowestSt) : r.st }));
  return rows.filter((r, i) => (r.st !== 0 || r.pct !== 0) && rows.findIndex((q) => q.st === r.st && q.pct === r.pct) === i);
}

const FIRST = { feminine: (hz) => (hz < HIGH_HZ ? { st: 2, pct: 8 } : { st: 0, pct: 10 }), masculine: () => ({ st: 0, pct: -10 }) };
/**
 * The step to copy. chosen: what was picked or set by hand; null: "None of these", nothing is copied and the visit goes on to the user's own words. Feminine and
 * masculine begin with the first step of the way there. What was set by hand and lies elsewhere, and what the others chose, is copied itself, the pitch no
 * further than 2 where there is a goal.
 * @returns {{ st: number, pct: number } | null}
 */
export function firstStep(goal, usualHz, chosen) {
  if (!chosen) return null;
  const first = FIRST[goal]?.(usualHz), wish = Math.round(chosen.st), far = Math.abs(chosen.pct), same = far < LEAST.pct / 2;
  // darker comes before lower, also for somebody who asked for lower alone: the mouth does the one, how low a voice goes depends on the body
  if (goal === "masculine" && wish <= 0 && (same ? wish < 0 : chosen.pct < 0)) return first;
  if (goal === "feminine" && wish >= 0 && !same && chosen.pct > 0 && (wish > 0 || first.st === 0)) return first;
  const st = pitch(wish, FIRST[goal] || goal === "androgynous" ? 2 : Infinity), pct = same ? 0 : Math.sign(chosen.pct) * Math.max(LEAST.pct, first ? Math.min(far, 10) : far);
  return st === 0 && pct === 0 ? null : { st, pct };
}

/** The mouth screen a step needs: "ee" for brighter, "oh" for darker, null: none, the resonance stays. */
export const mouthOf = (step) => (!step || step.pct === 0 ? null : step.pct > 0 ? "ee" : "oh");
