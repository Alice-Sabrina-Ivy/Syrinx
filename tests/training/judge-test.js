// judge-test.js — what the page says to made-up people (src/training/judge.js). A sentence that states a finding must hold for them: a perfect copy is told
// so; a voice that did not change, one that is only louder, one nearer to the microphone are not; a creaky one or one full of holes is "unread". How often it
// holds for real voices: measurements/training-first-visit-2026-12-27.md.
//
//   node tests/training/judge-test.js
import { makeChecker } from "../net-kernel/net-test-lib.js";
import { afterTry, compareSentence, compareVoices, LIMITS, ownWords, usualVoice } from "../../src/training/judge.js";
import { EXAMPLES } from "../../src/training/standIn.js";
import { wrongFinding } from "./contract-lib.js";

const { check, done } = makeChecker();
/** a sentence with a melody: hz its middle; seconds of pitch */
function say(hz, { db = -34, creak = 0.03, seconds = 2, at = 0.4 } = {}) {
  const n = Math.round(seconds / 0.0125), pts = Array.from({ length: n }, (_, i) => ({ t: at + i * 0.0125, hz: hz * 2 ** ((3 * Math.sin((2 * Math.PI * i * 3) / n)) / 12) }));
  return { pts, from: at, to: pts.at(-1)?.t ?? at, seconds: seconds + 0.8, voicedS: Math.max(1, seconds * 1.2), levelDb: db, creak, audio: null, ended: "pause", source: null };
}
const up = (hz, st) => hz * 2 ** (st / 12), nothing = { ...say(100, { seconds: 0 }), voicedS: 0, levelDb: -Infinity };
const seen = {}, tell = (fn, f, seconds) => { const wrong = wrongFinding(fn, f, seconds), want = Object.keys(EXAMPLES[fn][f.key] ?? {}).sort().join(), has = Object.keys(f.numbers).sort().join(); if (wrong || want !== has) check(`${fn} ${f.key} has its numbers`, false, wrong || `${has}, not ${want}`); (seen[fn] ??= new Set()).add(f.key); return f.key; };

const W = Math.ceil(LIMITS.small[1]); // the smallest example about which it says that the pitch came or stayed
for (const hz of [85, 118, 160, 210, 260]) { // deep to light, the same answers
  const usual = [say(up(hz, -0.2)), say(up(hz, 0.2))], ask = (st, ...tries) => tell("compareSentence", compareSentence(usual, { st }, tries)), three = (st, o) => [say(up(hz, st - 0.3), o), say(up(hz, st), o), say(up(hz, st + 0.3), o)];
  check(`${hz} Hz: a perfect copy came along, up and down`, [W, W + 1, W + 3, -W, -W - 1].every((st) => ask(st, ...three(st)) === "came"));
  check(`${hz} Hz: an unchanged voice stayed`, ask(W, ...three(0)) === "stayed" && ask(-W, ...three(0)) === "stayed");
  check(`${hz} Hz: a small example: neither is claimed`, W <= 2 || [[2, 2], [2, 0], [-2, -2], [-2, 0]].every(([st, went]) => ask(st, ...three(went)) === "unsure"));
  check(`${hz} Hz: louder is louder, whatever else came`, ask(W, ...three(W, { db: -27 })) === "louder" && ask(W, ...three(0, { db: -28 })) === "louder");
  check(`${hz} Hz: nearer to the microphone is no change`, ask(W, ...three(0, { db: -28.5 })) === "stayed");
  check(`${hz} Hz: creak and holes cannot be read`, ask(W, ...three(W, { creak: 0.8 })) === "unread" && ask(W, ...three(-3, { creak: 1 })) === "unread");
  check(`${hz} Hz: the pitch was to be left alone: nothing is said about it`, ask(0, ...three(0)) === "nopitch" && ask(0, ...three(4)) === "nopitch");
}
const usual = [say(118), say(119)], ask = (st, tries, u = usual) => compareSentence(u, { st }, tries);
const little = LIMITS.came[1] + 0.2; check("a little louder and a little higher: that much a louder voice is higher by itself", ask(W, [1, 2, 3].map(() => say(up(118.5, little)))).key === "came" && ask(W, [1, 2, 3].map(() => say(up(118.5, little), { db: -29 }))).key === "unsure");
check("the other way, and too far", ask(2, [say(up(118, -3)), say(up(118, -3))]).key === "other" && tell("compareSentence", ask(-2, [say(up(118, 3)), say(up(118, 3))])) === "other" && tell("compareSentence", ask(2, [say(up(118, 7)), say(up(118, 7))])) === "beyond");
check("between the two: unsure", tell("compareSentence", ask(W, [1, 2, 3].map(() => say(up(118.5, (LIMITS.stayed[1] + LIMITS.came[1]) / 2))))) === "unsure");
{ // some of the tries fall out
  const good = say(up(118.5, W)), loud = say(up(118.5, 5), { db: -20 }), bad = say(60, { creak: 0.9 });
  check("one loud or one creaky try of three does not spoil the others", ask(W, [good, loud, good]).key === "came" && ask(W, [bad, good, good]).key === "came" && ask(W, [good, good, nothing]).key === "came");
  check("two of them do", ask(W, [good, loud, loud]).key === "louder" && ask(W, [bad, bad, good]).key === "unread" && ask(W, [good, loud, bad]).key === "unread");
  check("nothing heard, no usual sentence, only a creaky one", ask(W, [nothing, nothing]).key === "unread" && ask(W, [good], []).key === "unread" && ask(W, [good, good], [bad]).key === "unread");
  const n = ask(W, [good, good, good]).numbers; check("the numbers are whole Hz and half semitones", Math.abs(n.usualHz - 118) <= 1 && Math.abs(n.exampleHz - up(118.5, W)) <= 1 && n.st === W && n.wantSt === W, JSON.stringify(n));
}
{
  const example = { st: 2 }, one = (take, e = example, u = usual) => tell("afterTry", afterTry(u, e, take));
  check("one hint after a try, or none", one(say(up(118, 2))) === "fine" && one(say(118)) === "fine" && one(say(up(118, 2), { db: -26 })) === "louder" && one(nothing) === "unheard" && one(say(60, { creak: 0.9 })) === "unread" && one(say(up(118, 5.6))) === "far");
  check("the pitch was to be left alone", one(say(up(118, 4)), { st: 0 }) === "far" && one(say(up(118, -4)), { st: 0 }) === "far" && one(say(up(118, 1.5)), { st: 0 }) === "fine");
  check("downward: too far is lower, not higher", one(say(up(118, -5.6)), { st: -2 }) === "far" && one(say(up(118, 3)), { st: -2 }) === "fine");
}
check("the voice today", tell("usualVoice", usualVoice(say(118, { seconds: 14 }))) === "heard" && Math.abs(usualVoice(say(118, { seconds: 14 })).numbers.hz - 118) <= 1 && tell("usualVoice", usualVoice(say(118, { seconds: 0.5 }))) === "little" && usualVoice(nothing).key === "little" && usualVoice(say(118, { seconds: 14, creak: 0.95 })).key === "little");
{
  const a = say(105, { creak: 0.55 }), b = say(180), f = compareVoices([a], [b]); check("two voices, the deep one creaky: apart, and how far", tell("compareVoices", f) === "apart" && f.numbers.st === 9.5 && f.numbers.aHz === 105, JSON.stringify(f.numbers));
  check("close ones, and one that cannot be read", tell("compareVoices", compareVoices([say(118)], [say(122)])) === "close" && tell("compareVoices", compareVoices([say(118, { seconds: 0.5 })], [b])) === "unread" && compareVoices(a, b).key === "apart");
  const talk = (from, to) => { const t = say(180, { seconds: 15 }); return { ...t, pts: t.pts.map((p) => (p.t >= from && p.t < to ? { t: p.t, hz: p.hz * (105 / 180) } : p)) }; }, back = ownWords(talk(5, 9), [a], [b]);
  check("own words: where it went back", tell("ownWords", back, 16) === "back" && back.places.length === 1 && Math.abs(back.places[0].from - 5) < 1.5 && Math.abs(back.places[0].to - 9) < 1.5, JSON.stringify(back.places));
  check("...stayed; all the time in the old one; voices too near to each other to say anything", tell("ownWords", ownWords(talk(0, 0), [a], [b])) === "stayed" && ownWords(talk(0, 99), [a], [b]).key === "back" && tell("ownWords", ownWords(talk(5, 9), [say(170)], [b])) === "unread");
}
check("the judge changes nothing it is given", (() => { const u = [say(118), say(119)], text = JSON.stringify(u); compareSentence(u, { st: 2 }, u); return JSON.stringify(u) === text; })());
console.log(Object.entries(seen).map(([fn, keys]) => `${fn}: ${[...keys].join(", ")}`).join("; "));
done();
