// judge-test.js — what the page says to made-up people (src/training/judge.js). A voice that did not change, one that is only louder, only softer or nearer to
// the microphone is never told that something came along; a creaky one or one full of holes is "unread". How often it holds for real voices, and why "came" and
// own words are left out: measurements/training-first-visit-2026-12-27.md. Their rules are tried here too, switched on.
//
//   node tests/training/judge-test.js
import { makeChecker } from "../net-kernel/net-test-lib.js";
import * as page from "../../src/training/judge.js";
import { EXAMPLES } from "./made-up.js";
import { wrongFinding } from "./contract-lib.js";

const { check, done } = makeChecker(), { LIMITS } = page;
const { afterTry, compareSentence, compareVoices, ownWords, usualVoice } = page.createJudge({ ...LIMITS, sayCame: LIMITS.sayStayed, voices: 8 }); // the rules, with what was left out
/** a sentence with a melody: hz its middle; seconds of pitch */
function say(hz, { db = -34, creak = 0.03, seconds = 2, at = 0.4 } = {}) {
  const n = Math.round(seconds / 0.0125), pts = Array.from({ length: n }, (_, i) => ({ t: at + i * 0.0125, hz: hz * 2 ** ((3 * Math.sin((2 * Math.PI * i * 3) / n)) / 12) }));
  return { pts, from: at, to: pts.at(-1)?.t ?? at, seconds: seconds + 0.8, voicedS: Math.max(1, seconds * 1.2), levelDb: db, creak, audio: null, ended: "pause", source: null };
}
const up = (hz, st) => hz * 2 ** (st / 12), nothing = { ...say(100, { seconds: 0 }), voicedS: 0, levelDb: -Infinity };
const seen = {}, tell = (fn, f, seconds) => { const wrong = wrongFinding(fn, f, seconds), want = Object.keys(EXAMPLES[fn][f.key] ?? {}).sort().join(), has = Object.keys(f.numbers).sort().join(); if (wrong || want !== has) check(`${fn} ${f.key} has its numbers`, false, wrong || `${has}, not ${want}`); (seen[fn] ??= new Set()).add(f.key); return f.key; };

const W = Math.ceil(LIMITS.sayStayed[1]); // the smallest example about which it says that the pitch came or stayed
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
  const trained = say(180), old = say(105);
  const talk = (from, to) => { const t = say(180, { seconds: 15 }); return { ...t, pts: t.pts.map((p) => (p.t >= from && p.t < to ? { t: p.t, hz: p.hz * (105 / 180) } : p)) }; }, back = ownWords(talk(5, 9), [old], [trained]);
  check("own words: where it went back", tell("ownWords", back, 16) === "back" && back.places.length === 1 && Math.abs(back.places[0].from - 5) < 1.5 && Math.abs(back.places[0].to - 9) < 1.5, JSON.stringify(back.places));
  check("...stayed; all the time in the old one; voices too near to each other to say anything", tell("ownWords", ownWords(talk(0, 0), [old], [trained])) === "stayed" && ownWords(talk(0, 99), [old], [trained]).key === "back" && tell("ownWords", ownWords(talk(5, 9), [say(170)], [b])) === "unread");
}
{ // the judge as the page has it
  const usual = [say(118), say(119)], ask = (st, went, o) => page.compareSentence(usual, { st }, [1, 2, 3].map(() => say(up(118.5, went), o))).key, all = [2, -2, 3, -3, 5, -5, 8];
  check("nobody is told that the pitch came along, whatever they do", all.every((st) => all.concat(0).every((went) => [-46, -34, -30].every((db) => ask(st, went, { db }) !== "came"))));
  check("a perfect copy: nothing is claimed; never \"stayed\", \"other\" or \"beyond\"", all.every((st) => ask(st, st) === "unsure"));
  check("an unchanged voice: \"stayed\" for a large step, else nothing", all.every((st) => ask(st, 0) === (Math.abs(st) >= LIMITS.sayStayed[1] ? "stayed" : "unsure")));
  check("much softer, and lower by that: nothing", all.every((st) => ask(st, -5, { db: -43 }) === "unsure"));
  check("the other way, further, louder, unreadable: said", ask(2, -3) === "other" && ask(2, 7) === "beyond" && ask(2, 2, { db: -26 }) === "louder" && ask(2, 2, { creak: 0.8 }) === "unread");
  check("one usual sentence: neither came nor stayed", [0, 3, 6].every((went) => ["unsure"].includes(page.compareSentence([say(118)], { st: 6 }, [1, 2, 3].map(() => say(up(118, went)))).key)));
  const a = [say(105)], b = [say(200)], t = { ...say(180, { seconds: 15 }) }; check("own words: nothing is said", page.ownWords(t, a, b).key === "unread" && page.ownWords(a[0], a, b).key === "unread");
}
{ // the earlier detector draws a value every 25 ms, the network one every 12.5: the same voice, the same answers
  const coarse = (t) => ({ ...t, pts: t.pts.filter((_, i) => i % 2 === 0) }), { pitchOf, clearest } = page;
  check("half as many values are not half as much voice", [7, 9, 12, 20].every((s) => { const t = say(118, { seconds: s }), [a, b] = [usualVoice(t), usualVoice(coarse(t))]; return a.key === b.key && (a.key === "little" || Math.abs(a.numbers.hz - b.numbers.hz) <= 1); }) && usualVoice(coarse(say(118, { seconds: 9 }))).key === "heard" && usualVoice(coarse(say(118, { seconds: 7 }))).key === "little");
  check("...nor for two voices", compareVoices([coarse(say(118, { seconds: 1 }))], [coarse(say(180, { seconds: 1 }))]).key === "apart" && compareVoices([coarse(say(118, { seconds: 0.7 }))], [say(180)]).key === "unread");
  const creaky = say(80, { creak: 0.7 }), clear = say(118);
  check("the number beside a line: of this take alone, none for what cannot be read", pitchOf(clear) === usualVoice({ ...clear, pts: [...clear.pts, ...clear.pts, ...clear.pts, ...clear.pts, ...clear.pts] }).numbers.hz && Math.abs(12 * Math.log2(pitchOf(clear, 3) / pitchOf(clear)) - 3) < 0.1 && pitchOf(creaky) === null && pitchOf(nothing) === null && pitchOf(undefined) === null);
  check("what the changed voices are made of: the last sentence, unless creak hides it and not the one before", clearest([say(110), clear]) === clear && clearest([clear, creaky]) === clear && clearest([clear, nothing]) === clear && clearest([say(80, { creak: 0.9 }), creaky]) === creaky && clearest([]) === null);
}
check("the judge changes nothing it is given", (() => { const u = [say(118), say(119)], text = JSON.stringify(u); compareSentence(u, { st: 2 }, u); return JSON.stringify(u) === text; })());
console.log(Object.entries(seen).map(([fn, keys]) => `${fn}: ${[...keys].join(", ")}`).join("; "));
done();
