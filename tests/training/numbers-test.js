// numbers-test.js — the numbers beside the charts: each is the middle of the very sound that stands there, "before" is the same one on every screen, and
// what cannot be compared has none. The real screens and the real judge (training-render-lib.js), with made-up takes.
//
//   node tests/training/numbers-test.js
import { clearest, middle } from "../../src/training/judge.js";
import { made, screen, take, wordsIn } from "./training-render-lib.js";
import { makeChecker } from "../net-kernel/net-test-lib.js";

const { check, done } = makeChecker(); globalThis.trainingSize = { w: 420, h: 240, rem: 16 };
const hz = (t, up = 0) => Math.round(2 ** ((middle(t) + up) / 12)), marks = (h) => [...h.matchAll(/aria-label="([^"]*)"/g)].map((m) => m[1]).find((l) => / \d+/.test(l)) ?? "", numbers = (h) => (marks(h).match(/\d+/g) ?? []).map(Number);
const same = { st: 0, pct: 0 }, usual = [take(112), take(118)], base = usual[1]; // two sentences of one person, .9 semitones apart
const talk = take(114, 20), own = take(121, 20);

for (const [goal, step] of [["feminine", { st: 2, pct: 8 }], ["masculine", { st: 0, pct: -10 }]]) {
  const kept = { talk, usual, step, made: made(base, [same, step]) }, copy = { ...base, pts: base.pts.map((p) => ({ ...p, hz: p.hz * 2 ** (step.st / 12) })) };
  const which = wordsIn(screen("first", goal, "which", kept)).text, came = screen("first", goal, "came", { ...kept, tries: [[copy, copy, copy]] }), after = screen("first", goal, "own", { ...kept, own });
  check(`${goal}: "As you said it" has the number of the sentence it plays`, which.includes(`As you said it ${hz(base)} Hz`), which.slice(0, 200));
  const want = step.st ? [hz(base), hz(base, step.st), hz(base, step.st)] : [hz(base), hz(base)];
  check("...a perfect copy has the number of what it copies", numbers(came).join() === want.join(), marks(came)); check("...and \"before\" stays what it was", numbers(after).join() === want.slice(0, step.st ? 2 : 1).join(), marks(after));
}
{
  const step = { st: 2, pct: 8 }, kept = { talk, usual, step, made: made(base, [same, step]) }, loud = { ...take(150), levelDb: base.levelDb + 8 }, creaky = { ...take(80), creak: 0.8 };
  check("three louder tries: no numbers to compare", numbers(screen("first", "feminine", "came", { ...kept, tries: [[loud, loud, loud]] })).length === 0); check("...nor what cannot be read", numbers(screen("first", "feminine", "came", { ...kept, tries: [[creaky, creaky, creaky]] })).length === 0);
  const hidden = [usual[0], creaky]; check("a creaky last sentence: the one before it is changed, and has the number", clearest(hidden) === usual[0] && wordsIn(screen("first", "feminine", "which", { ...kept, usual: hidden, made: made(usual[0], [same]) })).text.includes(`As you said it ${hz(usual[0])} Hz`));
  const all = [creaky, creaky], none = wordsIn(screen("first", "feminine", "which", { ...kept, usual: all, made: made(creaky, [same]) })).text; check("both creaky: no number", none.includes("As you said it") && !/As you said it \d/.test(none), none.slice(0, 160));
  check("...and none in one's own words", numbers(screen("first", "feminine", "own", { ...kept, usual: all, own, made: made(creaky, [same, step]) })).length === 0);
}
for (const part of ["which", "mouth", "tries"]) { // the changed voice asked for, and it did not come
  const step = { st: 2, pct: 8 }, h = wordsIn(screen("first", "feminine", part, { talk, usual, step, made: { ...made(base, []), over: [same, step, { st: 0, pct: 8 }, { st: 4, pct: 12 }, { st: 6, pct: 16 }], problem: "browser" } })).text;
  check(`${part}: no changed voice, and the page says so`, h.includes("can’t change your voice"), h.slice(0, 160));
}
done();
