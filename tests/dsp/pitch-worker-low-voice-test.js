// pitch-worker-low-voice-test.js — deep voices through the REAL pitch worker (src/dsp/pitch-worker.js) with a fake
// voice-detector model. Under 110 Hz a pitch the harmonic guard refuses is asked again (boersma-ac.js lowHarmonics), and
// the answer counts only while the voice detector hears a voice: a hum has partials too.
// measurements/pitch-low-guard-2026-12-16.md
//
//   node tests/dsp/pitch-worker-low-voice-test.js
import { PITCH_DISPLAY_RANGE } from "../../src/utils/constants.js";
import { BOERSMA_DEFAULTS } from "../../src/dsp/boersma-ac.js";

const posts = [];
globalThis.self = { postMessage: (m) => posts.push(m) };
const W = await import("../../src/dsp/pitch-worker.js");

let passed = 0, failed = 0;
function check(name, cond, detail = "") {
  if (cond) { passed++; console.log(`  ✓ ${name}${detail ? `  (${detail})` : ""}`); }
  else { failed++; console.log(`  ✗ ${name}${detail ? `  (${detail})` : ""}`); }
}
const SR = 48000, CHUNK = 1200, turn = () => new Promise((r) => setImmediate(r));

// harmonics at -6 dB per octave over a noise floor; partials: how many
function sound(f0, seconds, { partials = 40, noise = 0.02 } = {}) {
  let s = 7; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296 - 0.5;
  const n = Math.min(partials, Math.floor(7000 / f0)), x = new Float32Array(seconds * SR);
  for (let i = 0; i < x.length; i++) {
    let v = 0;
    for (let k = 1; k <= n; k++) v += Math.sin(2 * Math.PI * k * f0 * i / SR) / k;
    x[i] = 0.15 * v + noise * rnd();
  }
  return x;
}
// hears: null = no detector; else the probability the fake model gives every frame, or a function of the frame's number
async function run(x, hears) {
  posts.length = 0;
  let frame = 0;
  const p = typeof hears === "function" ? hears : () => hears;
  W.setVadModelLoaderForTests(hears === null ? null : async () => ({
    cmvn: { mean: new Float64Array(80), istd: new Float64Array(80).fill(1) },
    runner: { run: async (frames) => Float32Array.from(frames, () => p(frame++)), reset() {} },
  }));
  self.onmessage({ data: { type: "init", inputSampleRate: SR, ...(hears === null ? {} : { vad: { modelBase: "test:" } }) } });
  await turn(); await turn();
  const port = {};
  self.onmessage({ data: { type: "audioPort", port } });
  for (let k = 0; (k + 1) * CHUNK <= x.length; k++) {
    port.onmessage({ data: { buffer: x.slice(k * CHUNK, (k + 1) * CHUNK).buffer, contextTime: (k + 1) * CHUNK / SR } });
    await turn();
  }
  for (let i = 0; i < 10; i++) await turn();
  W.setVadModelLoaderForTests(null);
  return posts.filter((m) => m.type === "pitch").slice(12); // after the warm-up of detector and voice decision
}
const at = (ps, f) => ps.filter((m) => m.pitch !== null && Math.abs(m.pitch / f - 1) < 0.02).length / ps.length;
const pc = (v) => `${(100 * v).toFixed(0)} %`;
const invariant = (ps) => ps.every((m) => (m.pitch !== null) === (m.confidence >= 0.5) && m.voiced === (m.pitch !== null));

console.log("deep voices, real pitch worker");
check("the detector's floor is the charts'", BOERSMA_DEFAULTS.minPitchHz === PITCH_DISPLAY_RANGE.low, `${BOERSMA_DEFAULTS.minPitchHz} / ${PITCH_DISPLAY_RANGE.low}`);
for (const f of [55, 62, 72]) {
  const x = sound(f, 3);
  const heard = await run(x, 0.95), not = await run(x, 0.05), none = await run(x, null);
  check(`${f} Hz, the voice detector hears a voice: posted at ${f}`, at(heard, f) >= 0.95, pc(at(heard, f)));
  check(`${f} Hz: pitch, confidence and voiced agree on every post`, invariant(heard) && invariant(not) && invariant(none));
  check(`${f} Hz, it hears none: exactly the posts without a detector`, not.length === none.length && not.every((m, i) => m.pitch === none[i].pitch && m.confidence === none[i].confidence), `at ${f}: ${pc(at(not, f))}`);
  if (f < 70) check(`${f} Hz: ... which the harmonic guard refuses (the case is live)`, at(none, f) < 0.5, pc(at(none, f)));
}
{
  // the decision of each hop is the one that counts: a voice heard in the first half only (then the 2 s hangover)
  const ps = await run(sound(58, 8), (n) => (n < 200 ? 0.95 : 0.02)); // 10 ms frames: 2 s
  const on = ps.filter((m) => m.vad?.voice), off = ps.filter((m) => m.vad && !m.vad.voice);
  check("58 Hz: shown while a voice is heard, not after", on.length > 80 && off.length > 80 && at(on, 58) >= 0.95 && at(off, 58) < 0.5, `${pc(at(on, 58))}, then ${pc(at(off, 58))}`);
}
{
  const ps = await run(sound(60, 3, { partials: 1, noise: 0.002 }), 0.95);
  const n = ps.filter((m) => m.pitch !== null).length;
  check("a 60 Hz hum without partials is not posted even while a voice is heard (stray frames within the guard's debounce)", n <= 3, `${n} of ${ps.length}`);
}
for (const f of [120, 220]) {
  const x = sound(f, 2), a = await run(x, 0.95), b = await run(x, null);
  check(`${f} Hz: the detector changes nothing`, at(a, f) === 1 && a.length === b.length && a.every((m, i) => m.pitch === b[i].pitch && m.confidence === b[i].confidence));
}
{
  // the line's tip (audio/earlyTip.js): what a post foretells is what the next one says
  const ps = await run(sound(100, 3), 0.95); let told = 0, right = 0;
  for (let i = 0; i + 1 < ps.length; i++) if (ps[i].early > 0) { told++; if (ps[i + 1].pitch === ps[i].early) right++; }
  check("100 Hz: the foretold pitch is the next post's", told > 20 && right === told, `${right} of ${told}`);
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
