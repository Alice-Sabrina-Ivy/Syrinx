// judge-test.js — what the page says to made-up people (src/training/judge.js). A voice that did not change, one that is only louder, only softer or nearer to
// the microphone is told nothing but what the two sounds are; a creaky one or one full of holes is "unread". How often it holds for real voices, and why own
// words are left out: measurements/training-first-visit-2026-12-27.md. Their rule is tried here too, switched on.
//
//   node tests/training/judge-test.js
import { makeChecker } from "../net-kernel/net-test-lib.js";
import * as page from "../../src/training/judge.js";
import { KEYS } from "../../src/training/contract.js";
import { ALONE, pitchFact } from "../../src/training/mouthVisit.js";
import { EXAMPLES } from "./made-up.js";
import { wrongFinding } from "./contract-lib.js";

const { check, done } = makeChecker(), { LIMITS } = page;
const { afterTry, compareTry, compareVoices, ownWords, usualVoice } = page.createJudge({ ...LIMITS, voices: 8 }); // the rules, with what was left out
/** a sentence with a melody: hz its middle; seconds of pitch */
function say(hz, { db = -34, creak = 0.03, seconds = 2, at = 0.4 } = {}) {
  const n = Math.round(seconds / 0.0125), pts = Array.from({ length: n }, (_, i) => ({ t: at + i * 0.0125, hz: hz * 2 ** ((3 * Math.sin((2 * Math.PI * i * 3) / n)) / 12) }));
  return { pts, from: at, to: pts.at(-1)?.t ?? at, seconds: seconds + 0.8, voicedS: Math.max(1, seconds * 1.2), levelDb: db, creak, audio: null, ended: "pause", source: null };
}
const up = (hz, st) => hz * 2 ** (st / 12), nothing = { ...say(100, { seconds: 0 }), voicedS: 0, levelDb: -Infinity };
const seen = {}, SOME = ["compareTry unread", "compareVoices unread"], tell = (fn, f, seconds) => { const wrong = wrongFinding(fn, f, seconds), want = Object.keys(EXAMPLES[fn][f.key] ?? {}).sort().join(), has = Object.keys(f.numbers).sort().join(); if (wrong || (want !== has && !SOME.includes(`${fn} ${f.key}`))) check(`${fn} ${f.key} has its numbers`, false, wrong || `${has}, not ${want}`); (seen[fn] ??= new Set()).add(f.key); return f.key; };

const said = (hz, st, went, o) => { const before = say(hz); return compareTry(before, { st }, say(up(hz, went), o), [say(up(hz, -0.2)), before]); };
for (const hz of [85, 118, 160, 210, 260]) { // deep to light, the same answers
  const ask = (...a) => tell("compareTry", said(hz, ...a));
  check(`${hz} Hz: how far the last try lies from the sentence before, up and down`, [2, -2, 3, 5].every((st) => [2, -2, -1.5, 4].every((went) => { const { key, numbers: n } = said(hz, st, went); return ["moved", "beyond"].includes(key) && n.st === went && n.wantSt === st && Math.abs(n.usualHz - hz) <= 1 && Math.abs(n.tryHz - up(hz, went)) <= 1 && Math.abs(n.exampleHz - up(hz, st)) <= 1; })) && ask(2, 2) === "moved");
  check(`${hz} Hz: an unchanged voice, and less than a semitone and a half: close together`, [0, 0.4, -0.4, 0.6, 1.2].every((went) => ask(2, went) === "same" && ask(-2, went) === "same"));
  check(`${hz} Hz: louder is louder, whatever else came`, ask(2, 2, { db: -27 }) === "louder" && ask(2, 0, { db: -28 }) === "louder" && ask(0, 0, { db: -20 }) === "louder" && ask(2, 0, { db: -28.5 }) === "same");
  check(`${hz} Hz: creak and holes cannot be read`, tell("compareTry", said(hz, 2, 2, { creak: 0.8 })) === "unread" && said(hz, 2, -3, { creak: 1 }).key === "unread");
  check(`${hz} Hz: the pitch was to be left alone: nothing is said about it`, ask(0, 0) === "nopitch" && ask(0, 4) === "nopitch" && said(hz, 0, 0, { creak: 0.9 }).key === "nopitch");
}
check("three semitones and more past the example, up or down; never for the other way", said(118, 2, 5.2).key === "beyond" && said(118, -2, -5.2).key === "beyond" && said(118, 2, 4.8).key === "moved" && said(118, 2, -6).key === "moved");
check("nobody is told that a pitch came along, or that it did not", KEYS.compareTry.every((k) => !["came", "stayed", "other"].includes(k)));
check("nothing heard, or a creaky sentence before", compareTry(say(118), { st: 2 }, nothing).key === "unread" && compareTry(say(60, { creak: 0.9 }), { st: 2 }, say(118)).numbers.tryHz === 118);
const usual = [say(118), say(119)];
{
  const example = { st: 2 }, one = (take, e = example, u = usual) => tell("afterTry", afterTry(u, e, take));
  check("one hint after a try, or none", one(say(up(118, 2))) === "fine" && one(say(118)) === "fine" && one(say(up(118, 2), { db: -26 })) === "louder" && one(nothing) === "unheard" && one(say(60, { creak: 0.9 })) === "unread" && one(say(up(118, 5.6))) === "far");
  check("the pitch was to be left alone", one(say(up(118, 4)), { st: 0 }) === "far" && one(say(up(118, -4)), { st: 0 }) === "far" && one(say(up(118, 1.5)), { st: 0 }) === "fine");
  check("...but a much softer try falls by itself: no hint, whatever comes up", one(say(up(118, -4), { db: -40.5 }), { st: 0 }) === "fine" && one(say(up(118, -4), { db: -39.5 }), { st: 0 }) === "far" && one(say(up(118, 4), { db: -42 }), { st: 0 }) === "far" && one(say(up(118, -5.6), { db: -42 }), { st: -2 }) === "far");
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
  const a = [say(105)], b = [say(200)], t = { ...say(180, { seconds: 15 }) }; check("own words: nothing is said", page.ownWords(t, a, b).key === "unread" && page.ownWords(a[0], a, b).key === "unread");
  const f = page.compareVoices([say(80, { creak: 0.95 })], b); check("one of two voices cannot be read: the number of the other", f.key === "unread" && f.numbers.bHz === 200 && !("aHz" in f.numbers) && page.compareVoices(b, [nothing]).numbers.aHz === 200);
  const some = say(118); for (const p of some.pts.slice(0, 40)) Object.assign(p, { hz: 60, out: true }); check("a value that does not count goes into no number", Math.abs(page.pitchOf(some) - 118) <= 6 && page.pitchOf({ ...some, pts: some.pts.map((p) => ({ ...p, out: true })) }) === null);
}
{ // the earlier detector draws a value every 25 ms, the network one every 12.5: the same voice, the same answers
  const coarse = (t) => ({ ...t, pts: t.pts.filter((_, i) => i % 2 === 0) }), { pitchOf, clearest } = page;
  check("half as many values are not half as much voice", [7, 9, 12, 20].every((s) => { const t = say(118, { seconds: s }), [a, b] = [usualVoice(t), usualVoice(coarse(t))]; return a.key === b.key && (a.key === "little" || Math.abs(a.numbers.hz - b.numbers.hz) <= 1); }) && usualVoice(coarse(say(118, { seconds: 9 }))).key === "heard" && usualVoice(coarse(say(118, { seconds: 7 }))).key === "little");
  check("...nor for two voices", compareVoices([coarse(say(118, { seconds: 1 }))], [coarse(say(180, { seconds: 1 }))]).key === "apart" && compareVoices([coarse(say(118, { seconds: 0.7 }))], [say(180)]).key === "unread");
  const creaky = say(80, { creak: 0.7 }), clear = say(118);
  check("the number beside a line: of this take alone, none for what cannot be read", pitchOf(clear) === usualVoice({ ...clear, pts: [...clear.pts, ...clear.pts, ...clear.pts, ...clear.pts, ...clear.pts] }).numbers.hz && Math.abs(12 * Math.log2(pitchOf(clear, 3) / pitchOf(clear)) - 3) < 0.1 && pitchOf(creaky) === null && pitchOf(nothing) === null && pitchOf(undefined) === null);
  check("what the changed voices are made of: the last sentence, unless creak hides it and not the one before", clearest([say(110), clear]) === clear && clearest([clear, creaky]) === clear && clearest([clear, nothing]) === clear && clearest([say(80, { creak: 0.9 }), creaky]) === creaky && clearest([]) === null);
}
{ // a visit about the mouth: the pitch was to be left alone
  const { everyday, onceMore } = page, { far, twice } = LIMITS, alone = ALONE, f = (usual, take) => pitchFact(usual, take).key, two = (hz) => [say(up(hz, -0.2)), say(up(hz, 0.2))];
  check("higher or lower from three semitones on, for every voice; under it nothing, and never that it stayed", [85, 118, 160, 210, 260].every((hz) => f(two(hz), say(up(hz, far + 0.1))) === "higher" && f(two(hz), say(up(hz, -far - 0.1))) === "lower" && [0, 1, 2, far - 0.1].every((st) => f(two(hz), say(up(hz, st))) === "unsure" && f(two(hz), say(up(hz, -st))) === "unsure")));
  check("against the middle of both everyday sentences, not the last one", f([say(118), say(up(118, 3))], say(up(118, 4))) === "unsure" && f([say(118), say(up(118, 3))], say(up(118, 4.7))) === "higher" && f([say(up(118, 3)), say(118)], say(up(118, 4))) === "unsure");
  check("never against what the two sounds on the screen say", f([say(118), say(up(118, 8))], say(up(118, 7.5))) === "unsure" && f([say(up(118, 8)), say(118)], say(up(118, 7.5))) === "higher");
  check("louder, or nearer, before anything else; much softer: a voice falls by itself, but does not rise", f(two(118), say(up(118, 4), { db: -27 })) === "louder" && f(two(118), say(up(118, -4), { db: -41 })) === "unsure" && f(two(118), say(up(118, 4), { db: -41 })) === "higher");
  check("what cannot be read", f(two(118), say(118, { creak: 0.8 })) === "unread" && f(two(118), nothing) === "unread" && f([say(118, { creak: 0.8 }), nothing], say(118)) === "unread" && f([], say(118)) === "unread" && f(two(118), null) === "unread" && f([say(118, { creak: 0.8 }), nothing], say(118, { db: -20 })) === "louder");
  const one = [say(60, { creak: 0.9 }), say(118)]; check("only one everyday sentence can be read: from further on", f(one, say(up(118, alone - 0.1))) === "unsure" && f(one, say(up(118, alone + 0.1))) === "higher" && f(one, say(up(118, -alone - 0.1))) === "lower");
  const { usualHz, tryHz } = pitchFact(two(118), say(up(118, 4))).numbers; check("the numbers of the two sounds that stand there", usualHz === page.pitchOf(two(118)[1]) && tryHz === page.pitchOf(say(up(118, 4))) && !("usualHz" in pitchFact([], say(118)).numbers));
  const [a, b] = two(118), other = say(up(118, twice + 0.3)), near = say(up(118, twice - 0.5));
  check("once more: two that lie far apart, once, and not where one cannot be read", onceMore([a, other]) && onceMore([other, a]) && !onceMore([a, b]) && !onceMore([a, near]) && !onceMore([a, other, b]) && !onceMore([a]) && !onceMore([]) && !onceMore([say(60, { creak: 0.9 }), other]) && !onceMore([nothing, other]));
  check("...then the two that lie together count, in the order they were said", [[a, other, b], [other, a, b], [a, b, other]].every((l) => { const e = everyday(l); return e.length === 2 && e[0] === a && e[1] === b && f(l, say(up(118, 3.1))) === "higher"; }) && everyday([a, other]).length === 2 && everyday([a, nothing]).length === 1);
}
check("the judge changes nothing it is given", (() => { const u = [say(118), say(119)], text = JSON.stringify(u); compareTry(u[0], { st: 2 }, u[1], u); return JSON.stringify(u) === text; })());
console.log(Object.entries(seen).map(([fn, keys]) => `${fn}: ${[...keys].join(", ")}`).join("; "));
done();
