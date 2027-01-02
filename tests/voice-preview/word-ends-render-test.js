// word-ends-render-test.js — the measuring of scripts/voice-preview/word-ends/ has to be done on the app's sound.
//
// It keeps what the network answers, and for that it hands makeVoice() a copy of the network. Until 2026-12-31 the copy did not say
// that this network is told the step: the measuring's voice was another one than the app's (measurements/voice-shaper-word-ends-2026-12-30.md).
//
// Run: node tests/voice-preview/word-ends-render-test.js
import { makeVoice } from "../../src/voice-preview/engine/maker.js";
import { kept, network } from "../../scripts/voice-preview/word-ends/lib.mjs";
import { makeChecker } from "./vp-test-lib.js";

const T = makeChecker(), rate = 48000, x = new Float32Array(rate), track = new Float32Array(40); // a second with half a second of voice at 125 Hz
for (let k = 0; k < 62; k++) for (let i = 0; i < 1500; i++) x[Math.round((0.2 + k / 125) * rate) + i] += 0.3 * Math.exp(-i / 200) * Math.sin((2 * Math.PI * 700 * i) / rate);
for (let k = 0; k < 40; k++) track[k] = k > 9 && k < 28 ? 125 : 0;

const net = await network("tests/voice-preview/fixtures/maker-tiny.onnx"), ear = kept(net), order = (n) => makeVoice({ x, rate, track, st: 6, pct: 10, net: n }), most = (a, b) => a.reduce((m, v, i) => Math.max(m, Math.abs(v - b[i])), 0);
const app = await order(net), here = await order(ear.net), untold = await order({ run: net.run });
T.check("the copy says of itself what the network says", net.tell === true && ear.net.tell === true && net.fall.length === 8 && ear.net.fall === net.fall);
T.check("and makes the app's sound, sample for sample", app.by === "maker" && most(app.pcm, here.pcm) === 0, `largest difference ${most(app.pcm, here.pcm)}`);
T.check("(one that is not told makes another)", most(app.pcm, untold.pcm) > 1e-4, `largest difference ${most(app.pcm, untold.pcm).toExponential(1)}`);
T.check("its answer is kept", ear.answer()?.length > 0 && ear.answer().some((v) => v !== 0));
await net.close();
T.done();
