// one-at-a-time-test.js — one short thing at a time (src/training/oneAtATime.js): when it is over, what counts as said, the tap, and where each thing lies in
// the recording. Voices made up out of messages; what real ones do: measurements/training-one-at-a-time-2026-12-28.md.
//
//   node tests/training/one-at-a-time-test.js
import { readdirSync, readFileSync } from "node:fs";
import { makeChecker } from "../net-kernel/net-test-lib.js";
import { createOneAtATime, KEEP_S, LEAST_S, REST_S, SOFTER_DB } from "../../src/training/oneAtATime.js";

const { check, done } = makeChecker(), HOP = 0.025, near = (a, b, by = 0.03) => a !== null && Math.abs(a - b) <= by;
/** [["voice" | "breath" (a voice without a pitch) | "rest" | "tap", seconds, dB], …] -> { marks, at: when each was answered, t: [from, to] of every piece of sound, pieces } */
function run(...parts) {
  const rule = createOneAtATime(), at = [], sound = []; let t = 0;
  for (const [kind, s, db = -30] of parts) {
    if (kind === "tap") { rule.next(t); at.push(t); continue; }
    const from = t, on = kind !== "rest"; if (on) sound.push([from, from + s]);
    for (let i = 0; i < Math.round(s / HOP); i++) { t += HOP; if (rule.hear({ t, voice: on, db: on ? db : -70, values: kind === "voice" ? [{ t: t - 0.0125, hz: 120 }] : [] })) at.push(t); }
  }
  return { marks: rule.marks, at, sound, pieces: rule.pieces(), t };
}
const word = ["voice", 0.4], rest = ["rest", 1.6];

{ const r = run(["rest", 0.5], word, rest, word, rest, ["voice", 1.1], rest); check("three words, three answers, each .9 s after its last voice", r.at.length === 3 && r.at.every((t, i) => near(t, r.sound[i][1] + REST_S)), r.at); check("...and their marks are where they were said", r.marks.every((m, i) => near(m.from, r.sound[i][0]) && near(m.to, r.sound[i][1])), r.marks); }
{ const r = run(word, ["rest", 0.6], word, rest); check("a comma's rest inside, and the silence of its consonants: one thing", r.at.length === 1 && near(r.marks[0].from, 0) && near(r.marks[0].to, 1.4), r.marks); }
{ const r = run(["voice", LEAST_S], rest); check("a letter: a tenth of a second with a pitch is enough", r.at.length === 1); }
{ const r = run(["voice", LEAST_S - HOP], rest, word, rest); check("a click is nothing, and no part of what comes after it", r.at.length === 1 && near(r.marks[0].from, r.sound[1][0]), r.marks); }
{ const r = run(["breath", 0.8], rest, ["voice", 0.05], rest); check("a voice without a pitch, a breath: nothing", r.at.length === 0); }
{ const r = run(["breath", 0.2], word, ["breath", 0.2], rest); check("...but around a word it belongs to it", r.at.length === 1 && near(r.marks[0].from, 0) && near(r.marks[0].to, 0.8), r.marks); }
{ const r = run(["rest", 9]); check("nobody speaks: no answer, however long", r.at.length === 0); }
{ const r = run(word, ["rest", REST_S + 0.1], word, rest); check("who begins the next one at once, .1 s after the answer, is heard", r.at.length === 2 && near(r.marks[1].from, r.sound[1][0]), r.marks); }
{
  const talk = [word, rest, ["voice", 0.4, -34], rest], soft = (by) => run(...talk, ["voice", 0.6, -32 - by], rest, word, rest);
  check("a chair, much softer than the words before: no answer", soft(SOFTER_DB + 2).at.length === 3 && soft(SOFTER_DB + 2).marks.length === 3, soft(SOFTER_DB + 2).at); check("...a word said softly gets one", soft(SOFTER_DB - 2).at.length === 4);
  { const r = run(...talk, ["voice", 0.6, -34 - SOFTER_DB], ["rest", 1.2], ["tap"], word, rest); check("...a very soft one tapped on: it was meant, and can be played", r.marks.length === 4 && near(r.marks[2].from, r.sound[2][0]), r.marks); }
  { const L = -30 - SOFTER_DB - 3, soft = ["voice", 0.4, L], r = run(word, rest, word, rest, soft, rest, ["tap"], soft, rest, soft, rest); check("...and who goes on so softly is answered again after one tap", r.at.length === 5 && r.marks.every(Boolean), r.at);
    const far = run(word, rest, word, rest, ["voice", 0.05, L], rest, ["tap"], soft, rest), none = run(word, rest, word, rest, ["tap"], soft, rest); check("...but a tap on a click, or on nothing, does not open the door to every chair", far.at.length === 3 && none.at.length === 3, [far.at, none.at]); }
  check("...and in the first two nobody knows yet how loud this person is", run(word, rest, ["voice", 0.4, -60], rest).at.length === 2);
}
{ const r = run(word, ["tap"], ["voice", 0.2], ["rest", 0.5], word, rest); check("a tap while the voice is still on its way: it belongs to the word before", r.at.length === 2 && near(r.marks[0].to, 0.6) && near(r.marks[1].from, r.sound[2][0]), r.marks); }
{ const r = run(["rest", 1], ["tap"], word, rest); check("a word tapped on without a voice: a mark of nothing, and nothing to play", r.marks.length === 2 && r.marks[0] === null && r.pieces[0] === null && near(r.marks[1].from, 1), r.marks); }
{ const r = run(["rest", 1], word, ["rest", 1.6], word, ["rest", 0.7], ["tap"], word, ["rest", 2]), [a, b, c] = r.pieces; check("the pieces: half a second more on both sides", near(a.from, 1 - KEEP_S) && near(a.to, 1.4 + KEEP_S) && near(b.from, 3 - KEEP_S), r.pieces); check("...never over the middle of a short rest", near(b.to, 3.4 + 0.35) && near(c.from, b.to, 1e-9), r.pieces); check("...without changing the marks", near(r.marks[1].to, 3.4)); }
{ // the note says that no build has it
  const src = new URL("../../src/", import.meta.url), users = readdirSync(src, { recursive: true }).filter((f) => /\.jsx?$/.test(f) && !f.endsWith("oneAtATime.js") && /["'][^"']*oneAtATime(?:\.js)?["']/.test(readFileSync(new URL(f.replaceAll("\\", "/"), src), "utf8")));
  check("no screen uses it yet (when one does: take this line and the one in the module out)", users.length === 0, users);
}
done();
