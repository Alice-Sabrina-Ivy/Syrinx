// steps-test.js — which changed voices the first visit offers and which one is copied (src/training/steps.js).
//
//   node tests/training/steps-test.js
import { makeChecker } from "../net-kernel/net-test-lib.js";
import { choices, firstStep, LEAST, mouthOf } from "../../src/training/steps.js";

const { check, done } = makeChecker(), say = (rows) => rows.map((r) => `${r.id} ${r.st}/${r.pct}`).join(", "), at = (goal, hz, o) => say(choices(goal, hz, o)), step = (...a) => { const s = firstStep(...a); return s && `${s.st}/${s.pct}`; };
const GOALS = ["feminine", "masculine", "androgynous", "exploring", null];

check("feminine", at("feminine", 118) === "little 2/8, more 4/12, lot 6/16" && at("feminine", 164.9) === at("feminine", 118));
check("...already high: the resonance first", at("feminine", 165) === "little 0/10, more 0/16, lot 2/16");
check("masculine: from the mouth, the pitch left alone", at("masculine", 200) === "little 0/-10, more -2/-12, lot -3/-16");
check("in between: up from below, down from above, both ways from the middle", at("androgynous", 118) === "higher 3/0, brighter 0/10, both 2/8" && at("androgynous", 176) === "lower -3/0, darker 0/-10, both -2/-8"
  && [145, 160, 175].every((hz) => at("androgynous", hz) === "higher 2/0, brighter 0/10, darker 0/-10"));
check("exploring: a low voice is not taken lower still", at("exploring", 99) === "one 3/8, two 0/-10, three 0/12, four 2/-8" && at("exploring", 100) === at("exploring", 118));
check("exploring, and without a goal", at("exploring", 118) === "one 3/8, two -2/-10, three 0/12, four 2/-8" && at(null, 118) === at("exploring", 118));
check("a voice that cannot go lower: no step smaller than one can hear, no twins", at("masculine", 90, { lowestSt: -1 }) === "little 0/-10, more 0/-12, lot 0/-16" && at("masculine", 90, { lowestSt: -2 }) === "little 0/-10, more -2/-12, lot -2/-16"
  && at("androgynous", 180, { lowestSt: 0 }) === "darker 0/-10, both 0/-8" && at("exploring", 80, { lowestSt: 0 }) === "one 3/8, two 0/-10, three 0/12, four 2/-8");
check("the step to copy: the first one of the way", [[2, 8], [4, 12], [6, 16]].every(([st, pct]) => step("feminine", 118, { st, pct }) === "2/8") && [[0, 10], [0, 16], [2, 16]].every(([st, pct]) => step("feminine", 180, { st, pct }) === "0/10") && [[0, -10], [-2, -12], [-3, -16], [-5, 0]].every(([st, pct]) => step("masculine", 200, { st, pct }) === "0/-10"));
check("...set by hand, and somewhere else: that, in small", step("feminine", 118, { st: 5, pct: 0 }) === "2/0" && step("feminine", 118, { st: 0, pct: 20 }) === "0/10" && step("feminine", 118, { st: -3, pct: -12 }) === "-2/-10" && step("masculine", 118, { st: 4, pct: 12 }) === "2/10" && step("masculine", 118, { st: 0, pct: 8 }) === "0/8" && step("masculine", 118, { st: 2, pct: -8 }) === "2/-8");
check("...the chosen one, in between with the pitch no further than 2", step("androgynous", 118, { st: 3, pct: 0 }) === "2/0" && step("androgynous", 190, { st: -3, pct: 0 }) === "-2/0" && step("androgynous", 118, { st: 0, pct: 10 }) === "0/10" && step("exploring", 118, { st: 3, pct: 8 }) === "3/8" && step(null, 118, { st: -2, pct: -10 }) === "-2/-10");
check("...none of these: nothing to copy", GOALS.every((g) => step(g, 150, null) === null && step(g, 180, null) === null));
check("...set by hand: never less than one can hear", step("exploring", 118, { st: 1, pct: 5 }) === "0/8" && step("exploring", 118, { st: -4, pct: -3 }) === "-4/0" && step("exploring", 118, { st: 1, pct: 2 }) === null);
{
  const all = GOALS.flatMap((g) => [80, 118, 144, 150, 165, 176, 230].flatMap((hz) => [0, -1, -2, -5, -12].flatMap((lowestSt) => { const c = choices(g, hz, { lowestSt }); return [...c, ...c.map((r) => firstStep(g, hz, r))]; })));
  check("everywhere: resonance none or at least 8 %, pitch none or at least 2, never neither", all.length > 500 && all.every((s) => (s.pct === 0 || Math.abs(s.pct) >= LEAST.pct) && (s.st === 0 || Math.abs(s.st) >= LEAST.st) && (s.st || s.pct)), all.length);
}
check("the mouth", mouthOf({ st: 2, pct: 8 }) === "ee" && mouthOf({ st: 0, pct: -10 }) === "oh" && mouthOf({ st: 2, pct: 0 }) === null && mouthOf(null) === null);
done();
