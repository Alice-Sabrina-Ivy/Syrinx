// resonance-cue-test.js — src/resonance/resonanceCue.js: the Dashboard's
// gated spectral-warp readout.
//
//   node tests/resonance/resonance-cue-test.js

import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createResonanceCue, VTLN_CLAMP_EDGE } from "../../src/resonance/resonanceCue.js";
import { createReadout } from "../../src/resonance-lab/readout.js";

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const reference = JSON.parse(readFileSync(path.join(repo, "public/resonance-lab/reference.json"), "utf8"));
const G = reference.vtln.womenMedian - reference.vtln.menMedian;

let passed = 0, failed = 0;
function check(name, cond, detail = "") {
  if (cond) { passed++; console.log(`  PASS ${name}`); }
  else { failed++; console.log(`  FAIL ${name}${detail ? `  (${detail})` : ""}`); }
}

// deterministic pseudo-random bin values around a level
function* values(level, seed = 1) {
  let s = seed;
  for (;;) { s = (s * 16807) % 2147483647; yield level + ((s / 2147483647) - 0.5) * 0.02; }
}

console.log("resonanceCue — ungated equals the lab readout");
{
  // halfLifeS: null = the plain median shown; the shipped cue's uPlain is that readout too
  const cue = createResonanceCue({ reference, gate: false, halfLifeS: null });
  const shipped = createResonanceCue({ reference, gate: false });
  const ro = createReadout({ agg: "median", horizonS: 5, ref: reference.vtln });
  const v = values(0.03);
  let ok = true, okPlain = true;
  for (let i = 0; i < 120; i++) {
    const stamp = i * 0.12;
    const x = i % 7 === 3 ? null : v.next().value;
    cue.onStamped(i * 0.15, stamp, x);
    shipped.onStamped(i * 0.15, stamp, x);
    ro.add(stamp, x);
    const a = cue.snapshot(), b = ro.snapshot(), c = shipped.snapshot();
    if (a.raw !== b.raw || a.n !== b.n || a.fill !== b.fill || a.voicedS !== b.voicedS) ok = false;
    if (c.uPlain !== b.u || c.n !== b.n || c.fill !== b.fill || c.voicedS !== b.voicedS) okPlain = false;
  }
  check("every step: raw / n / fill / voicedS identical", ok);
  check("every step: the shipped cue's uPlain / n / fill / voicedS = the lab readout", okPlain);
  const s = shipped.snapshot();
  check("u in reference units", Math.abs(s.u - (s.raw - reference.vtln.menMedian) / G) < 1e-15);
}

console.log("resonanceCue — startU and clamp");
{
  const cue = createResonanceCue({ reference, gate: false });
  let firstAt = null, fullAt = null;
  const us = [];
  for (let i = 0; i < 300; i++) {
    cue.onStamped(i * 0.15, i * 0.1, 0.02 + 0.03 * Math.sin(i / 7));
    const s = cue.snapshot();
    if (fullAt === null && s.fill >= 1) fullAt = i;
    if (fullAt !== null && s.startU === null) us.push(s.uPlain);
    if (firstAt === null && s.startU !== null) firstAt = { i, startU: s.startU, startProgress: s.startProgress, u: s.uPlain };
  }
  const med = (a) => { const q = [...a].sort((x, y) => x - y), h = q.length >> 1; return q.length % 2 ? q[h] : (q[h - 1] + q[h]) / 2; };
  check("startU null until 12 s of admitted voiced speech after the first fill", firstAt && fullAt !== null && Math.abs((firstAt.i - fullAt) * 0.1 - 12) < 0.15,
    JSON.stringify({ fullAt, firstAt }));
  check("startU = the median of the readouts over that span (not the first readout)",
    firstAt && Math.abs(firstAt.startU - med([...us, firstAt.u])) < 1e-12 && firstAt.startU !== us[0] && firstAt.startProgress === 1);
  check("startU then held for the session", cue.snapshot().startU === firstAt.startU);
}

// The shown start (2026-10-26, measurements/resonance-start-reference-2026-10-26.md):
// before startU, the median of the readouts collected so far; startU itself unchanged.
console.log("resonanceCue — shownStartU");
{
  const cue = createResonanceCue({ reference, gate: false });
  const med = (a) => { const q = [...a].sort((x, y) => x - y), h = q.length >> 1; return q.length % 2 ? q[h] : (q[h - 1] + q[h]) / 2; };
  const us = [];
  let beforeFill = true, tracks = true, firstShown = null, fullAt = null, setAt = null, atSet = true, after = true;
  for (let i = 0; i < 300; i++) {
    cue.onStamped(i * 0.15, i * 0.1, 0.02 + 0.03 * Math.sin(i / 7));
    const s = cue.snapshot();
    if (fullAt === null && s.fill >= 1) fullAt = i;
    if (fullAt === null) { if (s.shownStartU !== null) beforeFill = false; continue; }
    if (firstShown === null && s.shownStartU !== null) firstShown = i;
    if (s.startU === null) {
      us.push(s.uPlain);
      if (Math.abs(s.shownStartU - med(us)) > 1e-12) tracks = false;
    } else if (setAt === null) {
      setAt = i;
      atSet = s.shownStartU === s.startU && Math.abs(s.startU - med([...us, s.uPlain])) < 1e-12;
    } else if (s.shownStartU !== s.startU) after = false;
  }
  check("shownStartU null before the readout fills", beforeFill);
  check("shownStartU from the first full readout on (the dot and the first word together)", firstShown === fullAt, `${firstShown} vs ${fullAt}`);
  check("shownStartU = the median of the readouts collected so far while startU is null", tracks && us.length > 50);
  check("shownStartU = startU from the moment startU is set (no jump), and after", setAt !== null && atSet && after);
  check("startU still set after 12 s of admitted voiced speech", setAt !== null && Math.abs((setAt - fullAt) * 0.1 - 12) < 0.15, `${setAt} ${fullAt}`);
}
{
  const hi = createResonanceCue({ reference, gate: false });
  for (let i = 0; i < 20; i++) hi.onStamped(i * 0.15, i * 0.1, 0.24); // 20 bins: the edge rule (edge-rule-test.js)
  check("clamp +1 at the vtln ceiling", hi.snapshot().clamp === 1 && hi.snapshot().raw >= VTLN_CLAMP_EDGE);
  const lo = createResonanceCue({ reference, gate: false });
  for (let i = 0; i < 20; i++) lo.onStamped(i * 0.15, i * 0.1, -0.24);
  check("clamp -1 at the vtln floor", lo.snapshot().clamp === -1);
  const mid = createResonanceCue({ reference, gate: false });
  for (let i = 0; i < 10; i++) mid.onStamped(i * 0.15, i * 0.1, 0.2394);
  check("no clamp just inside", mid.snapshot().clamp === 0);
}

console.log("resonanceCue — gating by the utterance gate");
// Drive the gate with pitch hints (25 ms apart) and decide once per chunk.
function drive(cue, { t0, dur, voiced, pitchOf }, binsEvery = 0.15, stampStart = 0) {
  let stamp = stampStart;
  const verdicts = [];
  let nextBin = t0;
  for (let t = t0; t < t0 + dur - 1e-9; t += 0.025) {
    const v = voiced(t);
    cue.notePitchHint({ voiced: v, pitch: v ? pitchOf(t) : null, contextTime: t });
    verdicts.push(cue.noteChunk(t));
    if (v) stamp += 0.025;
    if (t >= nextBin) { cue.onStamped(t, stamp, 0.05); nextBin += binsEvery; }
  }
  return { stamp, verdicts };
}
{
  // Running speech: syllables of 200 ms voiced / 80 ms unvoiced, pitch moving.
  const cue = createResonanceCue({ reference });
  const speech = (t) => (t % 0.28) < 0.2;
  const r1 = drive(cue, { t0: 0, dur: 6, voiced: speech, pitchOf: (t) => 150 * Math.pow(2, Math.sin(t * 7) / 6) });
  const s1 = cue.snapshot();
  check("running speech: most bins admitted", s1.binsAdmitted > 0.8 * (s1.binsAdmitted + s1.binsDropped),
    `${s1.binsAdmitted} admitted, ${s1.binsDropped} dropped`);
  check("running speech: verdicts include score", r1.verdicts.includes("score"));
  // A held note: 3 s fully voiced at a fixed pitch.
  const before = s1.binsAdmitted;
  const r2 = drive(cue, { t0: 6, dur: 3, voiced: () => true, pitchOf: () => 220 }, 0.15, r1.stamp);
  const s2 = cue.snapshot();
  const firstSus = r2.verdicts.indexOf("sustained");
  check("held note: gate says sustained", firstSus >= 0 && firstSus * 0.025 < 1.6, `first at ${(firstSus * 0.025).toFixed(2)} s`);
  check("held note: at most ~1.2 s of bins admitted before the gate fires", s2.binsAdmitted - before <= 8,
    `${s2.binsAdmitted - before} admitted during the hold`);
  check("held note: its voiced time does not age the readout (voiced clock advanced <= 1.2 s)", s2.voicedS - s1.voicedS <= 1.25,
    `${(s2.voicedS - s1.voicedS).toFixed(2)} s`);
  // silence after the hold: tail bins (stamped late) stay dropped
  const atEnd = s2.binsAdmitted;
  drive(cue, { t0: 9, dur: 1, voiced: () => false, pitchOf: () => 0 }, 0.15, r2.stamp);
  check("tail of a held note never enters (latched until a new utterance)", cue.snapshot().binsAdmitted === atEnd);
  // a new utterance re-admits
  drive(cue, { t0: 10, dur: 3, voiced: speech, pitchOf: (t) => 140 * Math.pow(2, Math.sin(t * 9) / 5) }, 0.15, r2.stamp);
  check("new running speech is admitted again", cue.snapshot().binsAdmitted > atEnd + 5);
  check("warming at each onset drops bins", cue.snapshot().binsDropped > s2.binsDropped);
}

console.log("resonanceCue — back after a long pause (idle -> speech)");
{
  const cue = createResonanceCue({ reference, gate: false });
  // 8 s of one voice (bins every 0.15 s, 0.1 s voiced each)
  let te = 0, st = 0;
  for (; te < 8; te += 0.15) { st += 0.1; cue.onStamped(te, st, 0.06); }
  const a = cue.snapshot();
  check("continuous speech: sinceResumeS grows with admitted voiced time", a.sinceResumeS > 4 && a.resumes === 0, JSON.stringify(a));
  // 9 s of silence: no bins, then speech -> no reset (gap < IDLE_RESET_S)
  te += 9;
  cue.onStamped(te, st += 0.1, -0.06);
  check("a 9 s pause does not count as a resume", cue.snapshot().resumes === 0);
  // 12 s of silence, then a different voice
  te += 12;
  cue.onStamped(te, st += 0.1, -0.06);
  const b = cue.snapshot();
  check("after >= 10 s without an admitted bin: sinceResumeS restarts", b.resumes === 1 && b.sinceResumeS <= 0.1 + 1e-9, JSON.stringify(b));
  check("the readout itself is not reset (still holds the earlier voice)", b.u > 0.5);
  for (let i = 0; i < 25; i++) { te += 0.15; cue.onStamped(te, st += 0.1, -0.06); }
  check("~2 s of new speech later sinceResumeS >= 2 (the strip goes live again)", cue.snapshot().sinceResumeS >= 2);
}

console.log("resonanceCue — a silence sends empty bins (2026-12-15)");
{
  // vtln posts a bin every 0.15 s in silence too: empty, with no new voiced time.
  const run = (evidence, silent) => {
    const cue = createResonanceCue({ reference, gate: false, ...(evidence === undefined ? {} : { evidence }) });
    const { menMedian: m, womenMedian: w } = reference.vtln;
    let te = 0, st = 0;
    const say = (n, u) => { for (let i = 0; i < n; i++) cue.onStamped(te += 0.15, st += 0.15, m + u * (w - m)); };
    const hush = (n) => { for (let i = 0; i < n; i++) cue.onStamped(te += 0.15, st, null); };
    say(45, 0.2);
    const before = cue.snapshot();
    hush(silent);
    const pause = cue.snapshot();
    say(1, 0.8);
    const back = cue.snapshot();
    say(13, 0.8);
    const later = cue.snapshot();
    say(90, 0.8);
    return { before, pause, back, later, end: cue.snapshot() };
  };
  const plain = run(undefined, 0), short = run(undefined, 60), long = run(undefined, 100), old = run(null, 100);
  check("a pause leaves the start where it was", long.end.startU === plain.end.startU && short.end.startU === plain.end.startU, `${plain.end.startU} ${long.end.startU}`);
  check("... (every bin counted: the pause pulled it to the voice before it)", Math.abs(old.end.startU - plain.end.startU) > 0.3, String(old.end.startU));
  check("... and the readout, its fill and the start's progress", ["u", "uPlain", "fill", "voicedS", "startProgress"].every((k) => long.pause[k] === long.before[k]));
  check("a 15 s pause: the clock reads 0 before the voice is back, and from there on", long.pause.sinceResumeS === 0 && long.back.sinceResumeS <= 0.15 + 1e-9 && long.back.resumes === 1);
  check("... live again after 2 s of new voice", long.back.sinceResumeS < 2 && long.later.sinceResumeS >= 2);
  check("a 9 s pause: no reset", short.pause.sinceResumeS > 2 && short.back.resumes === 0);
  check("a bin whose value the edge rule drops is not evidence", (() => {
    const cue = createResonanceCue({ reference, gate: false });
    let te = 0, st = 0;
    for (let i = 0; i < 45; i++) cue.onStamped(te += 0.15, st += 0.15, 0.02);
    for (let i = 0; i < 70; i++) cue.onStamped(te += 0.15, st, i % 10 ? null : 0.24);
    return cue.snapshot().sinceResumeS === 0;
  })());
}

console.log("resonanceCue — phone-quality audio (noteNarrowband)");
{
  const cue = createResonanceCue({ reference, gate: false });
  let te = 0, st = 0;
  const run = (secs, v) => { for (const end = te + secs; te < end; te += 0.15) { st += 0.1; cue.onStamped(te, st, v); } };
  run(30, 0.06); // ~20 s voiced: readout full, start found
  const a = cue.snapshot();
  check("before: a full readout and a start", a.fill === 1 && a.u !== null && a.startU !== null, JSON.stringify(a));
  cue.noteNarrowband(true);
  const b = cue.snapshot();
  check("notice on: the readout is cleared (no position to show)", b.u === null && b.n === 0 && b.fill === 0, JSON.stringify(b));
  const dropped0 = b.binsDropped;
  run(10, -0.2); // phone-link audio reads darker
  const c = cue.snapshot();
  check("while on: every bin is dropped, the readout stays empty", c.u === null && c.binsDropped - dropped0 > 60 && c.binsAdmitted === a.binsAdmitted,
    JSON.stringify(c));
  check("while on: the start found before is kept", c.startU === a.startU);
  cue.noteNarrowband(true);
  check("repeated 'on' does not clear again or change anything", cue.snapshot().u === null && cue.snapshot().binsDropped === c.binsDropped);
  cue.noteNarrowband(false);
  run(1, 0.06);
  const d = cue.snapshot();
  check("notice off: refills from wideband bins only (warming → settling)", d.u !== null && Math.abs(d.raw - 0.06) < 0.02 && d.fill < 1,
    JSON.stringify(d));
  run(8, 0.06);
  check("refilled: full again, reading the wideband voice", cue.snapshot().fill === 1 && Math.abs(cue.snapshot().raw - 0.06) < 0.02);
  // A start still being collected when the notice comes on starts over.
  const e = createResonanceCue({ reference, gate: false });
  for (let t = 0, s = 0; t < 12; t += 0.15) { s += 0.1; e.onStamped(t, s, 0.06); }
  check("start collection under way", e.snapshot().startU === null && e.snapshot().startProgress > 0);
  e.noteNarrowband(true);
  check("notice on mid-collection: start progress restarts", e.snapshot().startProgress === 0 && e.snapshot().startU === null);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
