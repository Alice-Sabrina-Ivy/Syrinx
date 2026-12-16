// The learned readout's plain parts (test branch resonance-desktop): own-voice gate, certainty-weighted average, anchor, features.
import { createOwnVoice, OWN_VOICE } from "../../src/resonance-net/ownVoice.js";
import { createWeightedReadout, createAnchor, STEP_S } from "../../src/resonance-net/readout.js";
import { createFeatures, BINS } from "../../src/resonance-net/features.js";
let bad = 0; const ok = (c, m) => { console.log(`${c ? "PASS" : "FAIL"}  ${m}`); if (!c) bad++; };
{ // speech at -26 dB, then the computer at -44 dB (a voice too), then speech again
  const g = createOwnVoice(); let t = 0; const run = (s, db, voiced) => { let n = 0, k = 0; for (; k < s / STEP_S; k++) { t += STEP_S; if (k % 2 === 0) g.hint({ voiced, contextTime: t - 0.09 }); if (g.step(t, db + 4 * Math.sin(k), STEP_S)) n++; } return n / k; };
  ok(run(2, -60, false) === 0, "a quiet room does not count");
  ok(run(6, -26, true) > 0.95, "the user's voice counts");
  ok(run(10, -44, true) < 0.05, "a voice 18 dB quieter does not count");
  ok(run(4, -27, true) > 0.95, "the user's voice counts again at once");
  ok(run(5, -34, true) > 0.9, "speaking 8 dB softer still counts");
  ok(run(OWN_VOICE.relearnS + 5, -46, true) > 0.05, `a voice that stays quiet counts after ${OWN_VOICE.relearnS} s`);
}
{ const r = createWeightedReadout(0.5); for (let i = 0; i < 100; i++) r.add(0.1, 0.5); const v = r.value(); for (let i = 0; i < 2000; i++) r.add(-0.05, -10); ok(Math.abs(v - 0.1) < 1e-9 && Math.abs(r.value() - 0.1) < 0.004, "silence does not move the line"); for (let i = 0; i < 50; i++) r.add(0.2, 0.5); ok(r.value() > 0.17, "new speech does"); }
{ const a = createAnchor(); ok(a.offset() === 0, "no correction before the shipped line has a value"); a.note(null, 0.4, 0.04); ok(a.offset() === 0, "none from a missing value"); for (let i = 0; i < 500; i++) a.note(-0.3, 0.35, 0.04); ok(a.offset() < -0.25 && a.offset() > -0.325, `20 s of speech: most of the way to halfway between the two lines (${a.offset().toFixed(2)})`); }
{ let n = 0, lvl = 0; const f = createFeatures((v, p) => { n++; lvl = p; if (v.length !== 2 * BINS || !v.every(Number.isFinite)) bad++; }); f(Float32Array.from({ length: 16000 }, (_, i) => 0.1 * Math.sin(i * 0.3))); ok(n === 100 && Math.abs(lvl - 0.005) < 2e-4, "one column per 10 ms, level right"); }
process.exit(bad ? 1 : 0);
