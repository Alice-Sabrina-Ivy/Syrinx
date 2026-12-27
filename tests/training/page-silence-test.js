// page-silence-test.js — "the page is speaking" in the REAL resonance worker (src/resonance-net/net-worker.js): a voice the page plays itself is silence to it.
// Hints alone would not do: the network's own sense of loudness falls by 4 dB a second, so after a loud playback the user's next try would look soft to it.
// Public speech: the resonance lab's LibriSpeech fixtures; a small made-up network.
//
//   node tests/training/page-silence-test.js
import { createHash } from "node:crypto";
import { file, makeChecker, resonanceNet, wav16 } from "../net-kernel/net-test-lib.js";

const made = resonanceNet().file, { check, done } = makeChecker(), model = { key: "t", mirrorCommit: null, dir: "resonance-net/", name: "made-up.bin", bytes: made.length, sha256: createHash("sha256").update(made).digest("hex") };
let sink = [];
globalThis.self = { postMessage: (m) => sink.push(m) };
globalThis.fetch = async (url) => { const name = String(url).split("/").pop(), b = name.endsWith(".wasm") ? file(`src/net-kernel/${name}`) : made; return { ok: true, status: 200, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; };
await import("../../src/resonance-net/net-worker.js");

const SR = 48000, N = 1200, S = N / SR, EPOCH = 1.7e12;
const up = (x) => Float32Array.from({ length: 3 * x.length }, (_, i) => { const k = Math.floor(i / 3), f = (i % 3) / 3; return x[k] * (1 - f) + (x[k + 1] ?? 0) * f; });
const user = up(wav16("ls_man_low.wav")), other = up(wav16("ls_woman_high.wav"));
const FROM = 4, TO = 7, TAIL = 0.5, END = 11;

/** heard: what the microphone brings while the page plays; flag: is the worker told? -> its posts */
async function run(heard, flag) {
  sink = []; await self.onmessage({ data: { type: "init", sampleRate: SR, assetBase: "/", model } });
  const port = {}; self.onmessage({ data: { type: "audioPort", port } });
  for (let k = 1; k <= END / S; k++) {
    const t = k * S, page = t >= FROM && t <= TO + TAIL, plays = t > FROM && t <= TO, sentAt = EPOCH + 1000 * t, at = ((k - 1) * N) % (user.length - N);
    if (flag && Math.abs(t - FROM) < S / 2) self.onmessage({ data: { type: "page", from: sentAt, to: Infinity } });
    if (flag && Math.abs(t - TO) < S / 2) self.onmessage({ data: { type: "page", from: EPOCH + 1000 * FROM, to: sentAt + 1000 * TAIL } });
    const x = plays ? heard((k - 1) * N) : page ? new Float32Array(N) : user.slice(at, at + N);
    port.onmessage({ data: { buffer: x.buffer, contextTime: t, sentAt } });
    const yes = !page; self.onmessage({ data: { type: "pitch-hint", contextTime: t - 0.05, voice: yes, heard: yes, voiced: yes, own: yes } });
    for (let i = 0; i < 2; i++) await new Promise((r) => setImmediate(r));
  }
  return sink.filter((m) => m.type === "net").map(({ ms, ...m }) => { void ms; return m; });
}
const loud = (i) => Float32Array.from(other.subarray(i % (other.length - N), (i % (other.length - N)) + N), (v) => Math.max(-1, Math.min(1, 6 * v))), none = () => new Float32Array(N);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), after = (p) => p.filter((m) => m.t > TO + TAIL + 0.3);

// (told last: the runs share a clock, and the worker would remember the time)
const untold = await run(loud, false), silence = await run(none, false), told = await run(loud, true);
check("told: every post is that of a microphone that heard nothing there", told.length > 270 && same(told, silence), told.length);
check("...one every 40 ms all the while: the page never takes the worker for lost", told.every((m, i) => !i || m.t - told[i - 1].t < 0.0601));
check("...and the last value stands meanwhile, no longer of now", told.filter((m) => m.t > FROM + 1 && m.t < TO).every((m) => m.u !== null && m.quietS > 0.5 && !m.voice));
check("without the message the playback goes on in the values after it, though no hint called it a voice", same(untold.filter((m) => m.t < FROM), silence.filter((m) => m.t < FROM)) && !same(after(untold), after(silence)));
done();
