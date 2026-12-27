// steps.js — how far? Which changed voices the first visit offers, and which one is copied. Pure. The numbers are a teaching choice (docs/training.md), kept
// where a page can say something true: an example is never smaller than what the page or an ear can tell.

/** resonance (%) at least; pitch not at all, or at least so many semitones */
export const LEAST = Object.freeze({ pct: 8, st: 2 });
/** a usual voice from here on is "already high" for a feminine goal */
const HIGH_HZ = 165;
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
  exploring: () => [row("one", 3, 8), row("two", -2, -10), row("three", 0, 12), row("four", 2, -8)],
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

/**
 * The step to copy. chosen: what was picked or set by hand, null: "None of these". Feminine and masculine begin with the first step whatever was chosen; the
 * others copy what they chose, with the pitch no further than 2 in between. null: nothing to copy, the visit goes on to the user's own words.
 * @returns {{ st: number, pct: number } | null}
 */
export function firstStep(goal, usualHz, chosen) {
  if (goal === "feminine") return usualHz < HIGH_HZ ? { st: 2, pct: 8 } : { st: 0, pct: 10 };
  if (goal === "masculine") return { st: 0, pct: -10 };
  if (!chosen) return null;
  const st = pitch(Math.round(chosen.st), goal === "androgynous" ? 2 : Infinity), far = Math.abs(chosen.pct);
  const pct = far < LEAST.pct / 2 ? 0 : Math.sign(chosen.pct) * Math.max(LEAST.pct, far);
  return st === 0 && pct === 0 ? null : { st, pct };
}

/** The mouth screen a step needs: "ee" for brighter, "oh" for darker, null: none, the resonance stays. */
export const mouthOf = (step) => (!step || step.pct === 0 ? null : step.pct > 0 ? "ee" : "oh");
