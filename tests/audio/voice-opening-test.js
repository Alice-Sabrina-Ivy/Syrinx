// voice-opening-test.js — when the voice filter opens for the pitch network's line (src/audio/voiceOpening.js).
//
//   node tests/audio/voice-opening-test.js
import { createVoiceOpening, HOPS, WINDOW } from "../../src/audio/voiceOpening.js";

let passed = 0, failed = 0;
function check(name, cond, detail = "") { if (cond) { passed++; console.log(`  PASS  ${name}`); } else { failed++; console.log(`  FAIL  ${name}${detail ? `  (${detail})` : ""}`); } }
/** The detector's decision holds for 80 hops after the last one over .55. */
function detector() { let left = 0; return (p) => { left = p >= 0.55 ? 80 : left - 1; return { p, voice: left > 0 }; }; }
function run(ps) { const o = createVoiceOpening({ threshold: 0.55 }), d = detector(); return ps.map((p) => o.push(p === null ? null : d(p))); }
const quiet = Array(40).fill(0.05), voice = Array(60).fill(0.9);

{ const r = run([...quiet, 0.61, 0.5, ...Array(100).fill(0.1)]); check("one click in a quiet room opens nothing, and nothing during the detector's 2 s after it", r.every((v) => v === false)); }
{ const r = run([...quiet, 0.61, ...Array(WINDOW).fill(0.1), 0.6, ...Array(WINDOW).fill(0.1), 0.7, ...quiet]); check("nor do clicks further apart than the window", r.every((v) => v === false)); }
{ const r = run([...quiet, ...voice]), at = r.indexOf(true); check(`a voice opens it with its ${HOPS}rd hop, 50 ms after the detector`, at === quiet.length + HOPS - 1 && r.slice(at).every((v) => v === true), at); }
{ const r = run([...quiet, ...voice, ...Array(70).fill(0.1), 0.6]); check("once open it stays as long as the detector says voice: creak and soft ends", r.slice(quiet.length + HOPS - 1).every((v) => v === true)); }
{ const r = run([...quiet, ...voice, ...Array(120).fill(0.1), 0.6, ...Array(30).fill(0.1)]); check("after a silence it has to be opened again", r.at(-1) === false && r.at(-31) === false); }
{ const r = run([0.9, 0.1, null, null, 0.6]); check("before the first \"no voice\", and without a detector, nothing is held back", r[0] === true && r[1] === true && r[2] === null && r[4] === true); }

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
