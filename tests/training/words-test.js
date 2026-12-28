// words-test.js — how much there is to read on every screen of the Training tab, counted on the real components for every goal: 60 words on the first one at
// most, 40 where a sound is asked for (its sentence and its buttons included), and that every screen stands without a browser.
//
//   node tests/training/words-test.js [--print]
import { makeChecker } from "../net-kernel/net-test-lib.js";
import { KEYS } from "../../src/training/contract.js";
import { example } from "./made-up.js";
import { choices, firstStep, mouthOf } from "../../src/training/steps.js";
import { LINES } from "../../src/training/phrases.js";
import { changeWords, FINDINGS, sayFinding, SENTENCE, SHELL, wordsOf } from "../../src/training/text.js";
import { TRAINING_DIRECTIONS } from "../../src/utils/trainingDirection.js";
import { made, screen, take, wordsIn } from "./training-render-lib.js";

const { check, done } = makeChecker(), GOALS = TRAINING_DIRECTIONS.map((d) => d.id), count = (s) => s.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length;
const SAME = { st: 0, pct: 0 }, one = take(118), talk = take(118, 20), seen = {}, all = [];
const put = (name, goal, h, most) => { const { text, n } = wordsIn(h); (seen[name] ??= []).push(n); all.push([`${name} ${goal}`, text]); if (most && n > most) seen[name].over = `${goal}: ${n}, ${text}`; };
/** a screen with a line by chance: counted as if it were the longest */
const LONGEST = Math.max(...LINES.map((l) => count(l.words))), reads = (name, goal, h) => { const { text, n } = wordsIn(h), line = LINES.find((l) => text.includes(l.words)); if (!line) throw new Error(`${name}: no line on it: ${text}`); const all40 = n - count(line.words) + LONGEST; (seen[name] ??= []).push(all40); all.push([`${name} ${goal}`, text]); if (all40 > 40) seen[name].over = `${goal}: ${all40}, ${text}`; };

for (const goal of [...GOALS, null]) for (const hz of [118, 160, 200]) {
  const rows = choices(goal, hz), pick = rows[1], step = firstStep(goal, hz, pick), steps = [SAME, ...rows.map(({ st, pct }) => ({ st, pct })), step, { st: 0, pct: step.pct }], usual = [one, one];
  const kept = { talk, usual, made: made(one, steps), chosen: pick, chosenName: wordsOf("which", goal).rows[pick.id], step }, tried = { ...kept, tries: [[one, one, one]], feel: ["easy"] };
  put("start", goal, screen(null, goal, "start", {}, { listening: false }), 60);
  reads("talk", goal, screen("first", goal, "talk")); put("talk, after", goal, screen("first", goal, "talk", { talk }));
  for (const n of [0, 1]) put("sentence", goal, screen("first", goal, "sentence", { talk, usual: usual.slice(0, n) }), 40);
  put("sentence, once more", goal, screen("first", goal, "sentence", { talk, usual, apart: "asks" }), 40); put("sentence, back", goal, screen("first", goal, "sentence", { talk, usual }));
  put("which", goal, screen("first", goal, "which", { talk, usual, made: made(one, steps) })); put("which, too short", goal, screen("first", goal, "which", { talk, usual, made: made(one, [], { problem: "voice" }) }));
  put("which, no browser", goal, screen("first", goal, "which", { talk, usual, made: made(one, [], { problem: "browser" }) }));
  if (mouthOf(step)) put("mouth", goal, screen("first", goal, "mouth", kept));
  for (const n of [0, 1, 2]) for (const short of [false, true]) put("tries", goal, screen("first", goal, "tries", { ...kept, short, tries: [Array(n).fill(one)] }), 40);
  put("feel", goal, screen("first", goal, "feel", tried)); put("came", goal, screen("first", goal, "came", tried)); put("came, answered", goal, screen("first", goal, "came", { ...tried, came: "not" }));
  reads("own", goal, screen("first", goal, "own", tried)); reads("own, nothing to copy", goal, screen("first", goal, "own", { talk, usual, step: null })); put("own, after", goal, screen("first", goal, "own", { ...tried, own: talk }));
  for (const throat of ["easy", "tired", "hurts", undefined]) put("end", goal, screen("first", goal, "end", { ...tried, throat }));
  for (const a of [undefined, [one]]) put("voices", goal, screen("second", goal, "voices", { a }), 40);
  put("apart", goal, screen("second", goal, "apart", { a: [one], b: [take(178)] })); reads("own, second voice", goal, screen("second", goal, "own", { a: [one], b: [take(178)] }));
  put("own, second voice, after", goal, screen("second", goal, "own", { a: [one], b: [take(178)], own: talk })); put("rest", goal, screen("first", goal, "talk", {}, { held: "rest" }).replace(/^.*(?=<dialog)/s, "")); put("leave", goal, screen("first", goal, "talk", {}, { held: "leave" }).replace(/^.*(?=<dialog)/s, "")); put("microphone off", goal, screen("first", goal, "talk", {}, { listening: false }));
  // what a try can have under its sentence later on, with the bar of one's own turn
  const bar = [SHELL.tries(3, 3), SENTENCE, SHELL.yourTurn, SHELL.easily, SHELL.done].join(" "), t = wordsOf("tries", goal);
  for (const line of [SHELL.part, SHELL.notYet, SHELL.yourTurnNow, SHELL.notWhole]) (seen["a sentence, not heard"] ??= []).push(count(`${bar} ${line}`)); // (the longer of the two bars)
  (seen["a line, not heard"] ??= []).push(LONGEST + count([SHELL.once(1, 5), SHELL.notYet, wordsOf("talk", goal).caption, SHELL.yourTurn, SHELL.byItself, SHELL.nextLine].join(" ")));
  (seen["no sound comes out"] ??= []).push(count([SHELL.tries(1, 3), SENTENCE, t.first(changeWords(step)), SHELL.silent, SHELL.listen, SHELL.without, SHELL.playNow].join(" ")));
  for (const line of [t.first(changeWords(step)), ...Object.values(t.second), t.third, wordsOf("sentence", goal).lost, ...KEYS.afterTry.map((k) => sayFinding("afterTry", example("afterTry", k), goal)), FINDINGS.afterTry.far({ st: 1, wantSt: 0 }), t.all]) (seen["tries, later"] ??= []).push(count(`${bar} ${line}`));
}
for (const [name, most] of [["start", 60], ["talk", 40], ["sentence", 40], ["sentence, once more", 40], ["tries", 40], ["tries, later", 40], ["a sentence, not heard", 40], ["a line, not heard", 40], ["no sound comes out", 50], ["own", 40], ["own, nothing to copy", 40], ["voices", 40], ["own, second voice", 40]]) check(`${name}: at most ${most} words`, Math.max(...seen[name]) <= most, seen[name].over ?? Math.max(...seen[name]));
const longest = Object.entries(seen).map(([name, n]) => [name, Math.max(...n)]); check("no screen has more than 80", longest.every(([, n]) => n <= 80), longest.filter(([, n]) => n > 80).join(" "));
check("nothing on a screen is left open", all.every(([, text]) => !/undefined|NaN|null|\[object|=>/.test(text)), all.find(([, text]) => /undefined|NaN|null|\[object|=>/.test(text))?.join(": "));
console.log(`\nwords, at most: ${longest.map(([name, n]) => `${name} ${n}`).join(", ")}`);
if (process.argv.includes("--print")) for (const [name, text] of new Map(all)) console.log(`\n${name}\n  ${text}`);
done();
