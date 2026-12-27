// cut-mic-test.js — when the notice "Something is cutting quiet sounds out" stands (src/dsp/cutMic.js; measurements/room-noise-2026-12-23.md): with the
// voice detector's score only for silences inside speech, without it as before. The module, and the REAL pitch worker with a detector that answers.
//
//   node tests/dsp/cut-mic-test.js
import { makeChecker } from "../net-kernel/net-test-lib.js";

const posts = []; globalThis.self = { postMessage: (m) => posts.push(m) };
const W = await import("../../src/dsp/pitch-worker.js"), { createCutMicCheck } = await import("../../src/dsp/cutMic.js");
const { check, done } = makeChecker(), D = 0.025;

/** plan: [seconds, sound?, score or null] ... -> the notice after every chunk */
const play = (...plan) => { const c = createCutMicCheck(), out = []; for (const [s, sound, p] of plan) for (let i = 0; i < Math.round(s / D); i++) out.push(c.push(D, sound ? 0.1 : 0, p)); return out; };
const many = (n, ...plan) => Array.from({ length: n }, () => plan).flat(), on = (r) => r.filter((x) => x.now).length * D, first = (r) => r.findIndex((x) => x.now) * D;
const word = [0.5, true, 0.9], chop = [0.1, false, 0.6];
{
  const r = play(...many(6, word, chop), [6, true, 0.9]), at = first(r);
  check("words with silences in them: with the third", Math.abs(at - 1.8) < 0.03, at);
  check("...gone 5 s after the last", !r.at(-1).now && r.at(-20).now === false && on(r) > 5);
  check("...and the help says so while the notice stands", r.every((x) => !x.now || x.cut));
}
check("a pause that is cut silent, however often: never", on(play([5, true, 0.9], ...many(30, [0.4, false, 0], [0.4, true, 0.05]), [5, true, 0.9])) === 0);
check("the end of a phrase and the silence after it: never", on(play(...many(12, [2, true, 0.9], [1.5, false, 0.1]))) === 0);
check("a long pause between two chopped stretches: nothing in it", (() => { const r = play(...many(8, word, chop), ...many(40, [0.3, false, 0], [0.2, true, 0]), word); return on(r.slice(-Math.round(14 / D))) === 0; })());
check("a microphone that cuts nothing, and one that gives nothing: never", on(play([60, true, 0.9])) === 0 && on(play([60, false, 0])) === 0);
{
  const r = play(...many(12, [0.7, true, null], [0.3, false, null]), [4, true, null]);
  check("no detector: five silences and 0.6 s, gone after 3 s without one", Math.abs(first(r) - 4.7) < 0.03 && Math.abs((r.findLastIndex((x) => x.now) + 1) * D - 12 - 3) < 0.06 && r.at(-1).cut, `${first(r)}`);
}

{ // the worker: at 16 kHz its filters work in the chunk itself
  const RATE = 16000, tick = () => new Promise((r) => setImmediate(r));
  let score = 1;
  const run = async (plan) => {
    let model; posts.length = 0; W.setVadModelLoaderForTests(() => new Promise((r) => { model = r; }));
    self.onmessage({ data: { type: "init", inputSampleRate: RATE, vad: { modelBase: "test:" } } });
    const port = {}; self.onmessage({ data: { type: "audioPort", port } });
    model({ cmvn: { mean: new Float64Array(80), istd: new Float64Array(80).fill(1) }, runner: { run: async (frames) => new Float32Array(frames.length).fill(score), reset() {} } });
    await tick(); let k = 0;
    for (const [s, sound, p] of plan) for (let i = 0; i < Math.round(s / D); i++, k++) {
      score = p; const x = Float32Array.from({ length: 400 }, (_, j) => (sound ? 0.1 * Math.sin((k * 400 + j) / 20) + 1e-4 : 0));
      port.onmessage({ data: { buffer: x.buffer, contextTime: (k + 1) * D } }); await tick();
    }
    W.setVadModelLoaderForTests(null); return posts.filter((m) => m.type === "mic").map((m) => `${m.cut}${m.now ? "!" : ""}`).join();
  };
  const talk = await run([[1, true, 1], ...many(6, word, chop), [6, true, 0.9]]), pause = await run([[1, true, 1], [3, true, 0], ...many(12, [0.4, false, 0], [0.4, true, 0])]);
  check("the worker says it for chopped words, and takes it back", talk.startsWith("true!") && !talk.endsWith("!"), talk);
  check("...in a pause only that something cuts (the help), no notice", pause === "true", pause);
}
done();
