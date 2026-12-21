// low-voice-test.js — Voice Shaper with voices of 50-75 Hz, which the pitch worker posts since 2026-12-16
// (src/voice-preview/engine/preview.js lowVoice). At 48 kHz WORLD's usual FFT analyses any frame under 70.4 Hz as if it
// were 500 Hz; a deep voice gets the larger one. measurements/pitch-floor-consumers-2026-12-21.md
//
//   node tests/voice-preview/low-voice-test.js
import { PreviewEngine, lowVoice, LOW_F0_FLOOR } from "../../src/voice-preview/engine/preview.js";
import { WorldSession } from "../../src/voice-preview/engine/world.js";
import { postedToFrames } from "../../src/voice-preview/engine/frontend.js";
import { finish } from "../../src/voice-preview/engine/finish.js";
import { BOERSMA_DEFAULTS } from "../../src/dsp/boersma-ac.js";
import { loadWorld, makeChecker, sha256 } from "./vp-test-lib.js";

const T = makeChecker();
const SR = 48000, S = 2, HOPS = S * 40;

console.log("which recordings get the larger analysis");
{
  const ordinary = Float32Array.from({ length: 100 }, (_, i) => (i % 5 ? 110 : 0));
  const a = lowVoice(ordinary, 71.8);
  T.check("no low hop: the same track, WORLD's usual floor", a.posted === ordinary && a.f0Floor === undefined);
  const stray = ordinary.slice(); stray[41] = 60; stray[42] = 58;
  const b = lowVoice(stray, 71.8);
  T.check("two stray low hops of 80: left unvoiced, everything else kept", b.f0Floor === undefined && b.posted[41] === 0 && b.posted[42] === 0 && b.posted[43] === stray[43] && stray[41] === 60);
  const deep = ordinary.map((v, i) => (v && i % 2 ? 62 : v));
  const c = lowVoice(deep, 71.8);
  T.check("a deep voice: its track kept, the 50 Hz floor", c.posted === deep && c.f0Floor === LOW_F0_FLOOR);
  T.check("the floor is the pitch detector's", LOW_F0_FLOOR === BOERSMA_DEFAULTS.minPitchHz);
}

// a 62 Hz voice: harmonics at -9 dB per octave with two formant bumps
const F0 = 62, x = new Float32Array(S * SR);
for (let k = 1; k * F0 < 5000; k++) {
  const f = k * F0, g = 2 ** (-1.5 * Math.log2(k)) * (1 + 4 * Math.exp(-(((f - 500) / 120) ** 2)) + 3 * Math.exp(-(((f - 1500) / 150) ** 2)));
  for (let i = 0; i < x.length; i++) x[i] += 0.08 * g * Math.sin(2 * Math.PI * f * i / SR + k * k);
}
const track = new Float32Array(HOPS).fill(F0);
/** Power at partial k of F0 over 0.5 s, dB. */
const partial = (y, k) => { let a = 0, b = 0; const n = SR / 2, o = SR / 2; for (let i = 0; i < n; i++) { const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / n), p = 2 * Math.PI * k * F0 * i / SR; a += w * y[o + i] * Math.cos(p); b += w * y[o + i] * Math.sin(p); } return 10 * Math.log10(a * a + b * b + 1e-12); };
const distance = (y) => { let s = 0; for (let k = 1; k <= 40; k++) s += (partial(y, k) - partial(x, k)) ** 2; return Math.sqrt(s / 40); };

console.log("\na 62 Hz voice rebuilt");
{
  const world = await loadWorld("simd");
  const eng = new PreviewEngine(world);
  const y = eng.analyse(x, SR, track).rebuild, d = distance(y);
  eng.free();
  const s = new WorldSession(world, x, SR); s.analyse(postedToFrames(track, x.length, SR));
  const old = distance(finish(s.render(0, 1).y, x)); s.free();
  T.check("its partials come back within 3 dB (rms)", d < 3, `${d.toFixed(2)} dB`);
  T.check("... the case is live: with the usual FFT they do not", old > d + 2, `${old.toFixed(2)} dB`);
  // a stray low hop changes nothing against the same track with that hop unvoiced
  const usual = new Float32Array(HOPS).fill(124), stray = usual.slice(), zero = usual.slice(); stray[30] = 60; zero[30] = 0;
  const e2 = new PreviewEngine(world), ra = sha256(e2.analyse(x, SR, stray).rebuild), rb = sha256(e2.analyse(x, SR, zero).rebuild); e2.free();
  T.check("a stray low hop renders exactly as an unvoiced one", ra === rb);
}
T.done();
