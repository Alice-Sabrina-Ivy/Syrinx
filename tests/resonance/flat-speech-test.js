// Flat speech is not a held note (measurements/resonance-flat-speech-2026-12-15.md):
// the resonance cue ignores a level pitch only while the sound itself stands still.
//   node tests/resonance/flat-speech-test.js
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createSpectralMovement, MOVING_DB } from "../../src/resonance/spectralMovement.js";
import { createResonanceCue } from "../../src/resonance/resonanceCue.js";
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const asset = (f) => JSON.parse(readFileSync(path.join(repo, "public/resonance-lab", f), "utf8"));
let passed = 0, failed = 0;
function check(name, ok, info = "") { if (ok) passed++; else failed++; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${info ? `  (${info})` : ""}`); }
const NAT = Math.LN10 / 10; // dB -> the envelope's natural-log power

// --- the measure
{
  const m = createSpectralMovement();
  const still = Float64Array.from({ length: 92 }, (_, d) => Math.sin(d / 9));
  for (let i = 0; i < 19; i++) m.frame(0.01 * i, still);
  m.now(0.2);
  check("under 200 ms of voice: no answer, so not moving", m.value(1) === null && !m.moving(1));
  for (let i = 19; i < 100; i++) m.frame(0.01 * i, still);
  m.now(1);
  check("one unchanging sound: 0 dB, not moving", m.value(1) < 1e-6 && !m.moving(1));
  const swing = (dB) => { const s = createSpectralMovement(); for (let i = 0; i < 100; i++) s.frame(0.01 * i, still.map((v, d) => v + (i % 2 ? 1 : -1) * (d % 8 ? 1 : -1) * dB * NAT)); s.now(1); return s; };
  check("a swing of ±5 dB measures 5 dB", Math.abs(swing(5).value(1) - 5) < 0.01, swing(5).value(1).toFixed(4));
  check("the threshold is MOVING_DB", swing(MOVING_DB + 0.1).moving(1) && !swing(MOVING_DB - 0.1).moving(1));
  const s = createSpectralMovement();
  for (let i = 0; i < 100; i++) s.frame(0.01 * i, still.map((v) => v + (i < 50 ? i % 2 : 0) * 20 * (Math.random() - 0.5)));
  s.now(1);
  check("only the lookback counts", s.value(0.4) < 1e-6 && s.value(1) > 1);
}

// --- the cue: the same flat pitch, with the sound standing still or changing
const reference = asset("reference.json");
function flatPitch(opts, band) {
  const cue = createResonanceCue({ reference, ...opts }), v = [];
  for (let k = 1; k <= 200; k++) { // 5 s, the capture clock 40 s ahead of the engine's
    const t = 0.025 * k;
    v.push(cue.noteChunk(40 + t, t));
    if (band) for (const dt of [0.02, 0.01]) cue.noteBand(t - 0.09 - dt, band(t));
    cue.notePitchHint({ voiced: true, pitch: 200, contextTime: 40 + t });
  }
  return v.slice(60);
}
const A = new Float64Array(92), changing = (t) => A.map((_, d) => 6 * NAT * Math.sin(12 * t + d / 10));
const share = (v, x) => v.filter((y) => y === x).length / v.length;
check("flat pitch, the sound stands still: held", share(flatPitch({}, () => A), "sustained") === 1);
check("flat pitch, the sound changes: counted", share(flatPitch({}, changing), "score") === 1);
check("no envelopes: pitch alone decides, as before", share(flatPitch({}, null), "sustained") === 1);
check("movingDb null: pitch alone decides, as before", share(flatPitch({ movingDb: null }, changing), "sustained") === 1);

// --- the real worker: a buzz on one pitch through vowel formants
const posts = [];
globalThis.self = { postMessage: (m) => posts.push(m) };
globalThis.fetch = async (url) => ({ ok: true, status: 200, json: async () => asset(String(url).split("/").pop()) });
await import("../../src/resonance/resonance-worker.js");
const SR = 48000, CH = 1200, SEC = 8;
// the fifth resonance keeps energy above 4.5 kHz, or the phone-quality detector pauses the readout
const AH = [730, 1090, 2440, 3400, 4900], EE = [270, 2290, 3010, 3600, 4900], BW = [80, 100, 140, 200, 200];
function buzz(mix) { // mix(t): 0 = "ah", 1 = "ee"
  const y = new Float32Array(SR * SEC), z = BW.map(() => [0, 0]);
  let last = 0;
  for (let i = 0; i < y.length; i++) {
    let x = i % 240 === 0 ? 1 : 0; // 200 Hz
    const m = mix(i / SR);
    for (let f = 0; f < 5; f++) {
      const F = AH[f] + m * (EE[f] - AH[f]), r = Math.exp(-Math.PI * BW[f] / SR), c = 2 * r * Math.cos(2 * Math.PI * F / SR);
      const o = x * (1 - c + r * r) + c * z[f][0] - r * r * z[f][1];
      z[f][1] = z[f][0]; z[f][0] = o; x = o;
    }
    y[i] = 20 * (x - last); // the lips' +6 dB per octave
    last = x;
  }
  return y;
}
async function verdicts(y) {
  posts.length = 0;
  self.onmessage({ data: { type: "init", sampleRate: SR, assetBase: "/", diag: false } });
  for (let i = 0; i < 200 && !posts.some((m) => m.status === "ready"); i++) await new Promise((r) => setImmediate(r));
  const port = {};
  self.onmessage({ data: { type: "audioPort", port } });
  for (let k = 0; k < y.length / CH; k++) {
    const contextTime = 40 + (k + 1) * 0.025;
    port.onmessage({ data: { buffer: y.slice(k * CH, (k + 1) * CH).buffer, contextTime } });
    self.onmessage({ data: { type: "pitch-hint", voiced: true, pitch: 200, contextTime } });
  }
  return posts.filter((m) => m.type === "state").slice(10);
}
{
  const held = await verdicts(buzz(() => 0)), moving = await verdicts(buzz((t) => 0.5 - 0.5 * Math.cos(2 * Math.PI * 2 * t)));
  check("worker, one vowel held on one pitch: held throughout, nothing counted", share(held.map((m) => m.verdict), "sustained") === 1 && held.at(-1).n === 0 && !held.at(-1).narrowband.on, `${held.length} posts`);
  check("worker, vowels changing on one pitch: never held, the readout fills", share(moving.map((m) => m.verdict), "sustained") === 0 && moving.at(-1).fill >= 1, `fill ${moving.at(-1).fill.toFixed(2)}, n ${moving.at(-1).n}`);
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
