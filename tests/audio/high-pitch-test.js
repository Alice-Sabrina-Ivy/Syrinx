// high-pitch-test.js — which pitches over 400 Hz stand (audio/highPitch.js; measurements/pitch-high-2-2026-12-23.md). Usage: node tests/audio/high-pitch-test.js
import { createHighPitch, HIGH_RUN } from "../../src/audio/highPitch.js";
import { READINGS_TOP_HZ } from "../../src/audio/pitchPost.js";

let passed = 0, failed = 0;
const check = (name, ok, detail = "") => { ok ? passed++ : failed++; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail !== "" ? `  (${JSON.stringify(detail)})` : ""}`); };

/** hz: one value per 12.5 ms, two a message. heard, voice: per message. -> what stands, 0 = nothing */
function play(rule, hz, heard, voice = () => true) {
  const r = createHighPitch(rule), out = [];
  for (let k = 0; 2 * k < hz.length; k++) {
    const line = [hz[2 * k], hz[2 * k + 1]].map((v, i) => ({ t: 0.0125 * (2 * k + i), hz: v || null, conf: v ? 0.9 : 0.1, regular: v ? true : null })), msg = { line, own: null };
    const o = r.push(msg, heard(k), voice(k)); out.push(...o.line.map((v) => v.hz ?? 0));
    if (o !== msg && line.every((v, i) => v === o.line[i])) check("a message in which nothing changes comes back itself", false);
  }
  return out;
}
const of = (n, f) => Array.from({ length: n }, (_, i) => (typeof f === "function" ? f(i) : f)), high = (a) => a.filter((v) => v > READINGS_TOP_HZ).length;
const only = null, run = { gapS: 0.025, leapSt: 1 };

for (const [name, rule] of [["heard only", only], ["with the line's run", run]]) {
  check(`${name}: heard all the time, everything stands`, high(play(rule, of(80, 520), () => true)) === 80);
  check(`${name}: nobody asks the detector, everything stands`, high(play(rule, of(80, 520), () => null)) === 80);
  check(`${name}: never heard, nothing stands`, high(play(rule, of(80, 520), () => false)) === 0);
  check(`${name}: values up to 400 Hz are never touched`, play(rule, of(80, (i) => 100 + 3.75 * i), () => false).every((v, i) => v === 100 + 3.75 * i));
  check(`${name}: a sound that begins after the last heard voice does not stand`, high(play(rule, [...of(40, 200), ...of(8, 0), ...of(60, 520)], (k) => k < 20)) === 0);
}
const held = of(160, 520), late = (k) => k < 20 || k >= 60; // heard, 1 s not, heard
check("heard only: a hole where the detector hears nothing", high(play(only, held, late)) === 80);
check("the run: the line goes on", high(play(run, held, late)) === 160);
check("...one value missing does not break it", high(play(run, held.map((v, i) => (i === 60 ? 0 : v)), late)) === 159);
check("...two do, until the detector hears a voice again", high(play(run, held.map((v, i) => (i === 60 || i === 61 ? 0 : v)), late)) === 100);
check("...a step over a semitone does", high(play(run, of(160, (i) => (i < 60 ? 520 : 560)), late)) === 100);
check("...a slide does not", high(play(run, of(160, (i) => 410 * 2 ** (i / 200)), late)) === 160);
{ const up = of(160, (i) => 360 * 2 ** (i / 200)); check("...the run may begin under 400 Hz", high(play(run, up, (k) => k < 5)) === high(up)); }
check("...and ends with the detector's decision", high(play(run, held, (k) => k < 20, (k) => k < 50)) === 100);
{ const long = { ...run, heardS: 1 }, tone = [...of(80, 200), ...of(240, 520)];
  check("a phrase, then a steady tone in which the detector hears a voice for two more messages: only those", high(play(long, tone, (k) => k < 42)) === 4 && high(play(run, tone, (k) => k < 42)) === 240);
  check("...heard for 1 s in all, with holes, the line goes on", high(play(long, of(400, 520), (k) => k < 100 && k % 2 === 0)) === 40 * 2 + 400 - 158, high(play(long, of(400, 520), (k) => k < 100 && k % 2 === 0)));
  check("...a break begins the count again", high(play(long, held.map((v, i) => (i === 60 || i === 61 ? 0 : v)), (k) => k < 60)) === 118, high(play(long, held.map((v, i) => (i === 60 || i === 61 ? 0 : v)), (k) => k < 60))); }
{ const r = createHighPitch(run), m = (t) => ({ line: [{ t, hz: 520, conf: 0.9, regular: true }] }); r.push(m(1), true); r.reset(); check("a new start knows nothing of the last run", r.push(m(1.0125), false).line[0].hz === null); }
{ const m = { pitch: 150, detector: "boersma-ac" }; check("a message without a line is left alone", createHighPitch().push(m, false) === m); }
check("the app's rule is one of the two", HIGH_RUN === null || (HIGH_RUN.gapS === run.gapS && HIGH_RUN.leapSt === run.leapSt && HIGH_RUN.heardS === 1), HIGH_RUN);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
