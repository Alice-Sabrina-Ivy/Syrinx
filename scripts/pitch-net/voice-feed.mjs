// voice-feed.mjs — what the page knows beside the pitch network's line, per message (25 ms): the voice detector's answer, the level, the hum filter's lines. For
// room-memory.mjs and noise4-test.mjs beside it. The page's own modules; the detector's files:
// node scripts/fetch-firered-model.mjs. A recording's name + .npy, float64 (messages, 12): score, decision with its 2 s (0 / 1), level of the message's chunk
// (dB), 4 x (Hz, tolerance) of a hum line (0: none), largest sample of the chunk.
//
//   node scripts/pitch-net/voice-feed.mjs --list=<rows.json,..> --out=<dir> [--part=0/3]
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { applyCmvn, createFireRedFrontend, createFireRedRunner, createVoiceGate, framesAvailableAt, parseKaldiCmvn } from "../../src/dsp/firered-vad.js";
import { createNoiseNotch } from "../../src/dsp/noise-notch.js";
import { createStreamingResampler } from "../../src/ml/audio-utils.js";
import { writeNpy } from "../net-kernel/npy.mjs";

os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.slice(2).split(/=(.*)/s))), [part, parts] = (arg.part ?? "0/1").split("/").map(Number);
const RATE = 48000, CHUNK = 1200, WIDTH = 12, repo = path.dirname(path.dirname(path.dirname(fileURLToPath(import.meta.url))));
const dist = path.join(repo, "node_modules/onnxruntime-web/dist"), ort = await import(pathToFileURL(path.join(dist, "ort.wasm.bundle.min.mjs")).href);
ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = readFileSync(path.join(dist, "ort-wasm-simd-threaded.wasm"));
const model = (f) => readFileSync(path.join(repo, "build/models/firered", f)), cmvn = parseKaldiCmvn(model("cmvn.ark"));
const session = await ort.InferenceSession.create(model("fireredvad_stream_vad_with_cache.onnx"), { executionProviders: ["wasm"] });
const rows = arg.list.split(",").flatMap((f) => JSON.parse(readFileSync(f, "utf8"))).filter((_, i) => i % parts === part);
if (rows.some((r) => r.part === "conf")) { console.error("recordings of the closed confirmation sets"); process.exit(1); }
mkdirSync(arg.out, { recursive: true });

let seconds = 0;
for (const r of rows) {
  const to = path.join(arg.out, `${r.id}.npy`);
  if (existsSync(to)) continue;
  const b = readFileSync(r.file), x = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.byteLength & ~3))), n = Math.floor(x.length / CHUNK), feed = new Float64Array(n * WIDTH);
  const down = createStreamingResampler(RATE, 16000), notch = createNoiseNotch(16000), front = createFireRedFrontend(null), run = createFireRedRunner(ort, session), gate = createVoiceGate(), frames = [], there = [], probs = [];
  for (let k = 0; k < n; k++) {
    const chunk = x.slice(k * CHUNK, (k + 1) * CHUNK), x16 = down(chunk.slice());
    for (const f of front.push(x16)) frames.push(applyCmvn(f, cmvn));
    there.push(frames.length);
    notch.process(x16.slice());
    let e = 0, most = 0;
    for (const v of chunk) { e += v * v; most = Math.max(most, Math.abs(v)); }
    feed[k * WIDTH + 2] = 10 * Math.log10(e / CHUNK + 1e-12); feed[k * WIDTH + 11] = most;
    notch.activeLines().slice(0, 4).forEach(({ freq, dev }, j) => feed.set([freq, Math.max(0.02 * freq, 6 * dev)], k * WIDTH + 3 + 2 * j));
  }
  for (let i = 0; i < frames.length; i += 400) probs.push(...await run.run(frames.slice(i, i + 400)));
  for (let k = 0, at = 0; k < n; k++) {
    const t = (k + 1) / 40, end = Math.min(framesAvailableAt(t), there[k]);
    while (at < end) gate.addFrame(probs[at++]);
    const { p, voice } = gate.hop(t);
    feed.set([p, Number(voice)], k * WIDTH);
  }
  writeFileSync(to + ".part", writeNpy(feed, WIDTH)); renameSync(to + ".part", to); seconds += x.length / RATE;
}
const cpu = process.cpuUsage();
console.log(`${rows.length} recordings, ${(seconds / 60).toFixed(1)} min new, ${((cpu.user + cpu.system) / 1000 / (seconds || 1)).toFixed(0)} ms/s`);
process.exit(0);
