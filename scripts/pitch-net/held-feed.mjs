// held-feed.mjs — voice-feed.mjs for one recording at three levels at once (as it is, 10 and 20 dB softer: a constant for the detector's front end), without the hum filter.
// A recording's name + .npy, float32 (messages, 7): score and decision (0 / 1) at each level, the level of the message's chunk as recorded (dB). For held-test.mjs beside it.
//
//   node scripts/pitch-net/held-feed.mjs --list=<rows.json,..> --out=<dir>
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { applyCmvn, createFireRedFrontend, createFireRedRunner, createVoiceGate, framesAvailableAt, parseKaldiCmvn } from "../../src/dsp/firered-vad.js";
import { createStreamingResampler } from "../../src/ml/audio-utils.js";
import { writeNpy } from "../net-kernel/npy.mjs";

export const SHIFTS = [0, -10, -20];
const CHUNK = 1200, WIDTH = 7, repo = path.dirname(path.dirname(path.dirname(fileURLToPath(import.meta.url))));

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  os.setPriority(os.constants.priority.PRIORITY_LOW);
  const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.slice(2).split(/=(.*)/s))), dist = path.join(repo, "node_modules/onnxruntime-web/dist"), ort = await import(pathToFileURL(path.join(dist, "ort.wasm.bundle.min.mjs")).href);
  ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = readFileSync(path.join(dist, "ort-wasm-simd-threaded.wasm"));
  const model = (f) => readFileSync(path.join(repo, "build/models/firered", f)), cmvn = parseKaldiCmvn(model("cmvn.ark")), session = await ort.InferenceSession.create(model("fireredvad_stream_vad_with_cache.onnx"), { executionProviders: ["wasm"] });
  mkdirSync(arg.out, { recursive: true });
  for (const r of arg.list.split(",").flatMap((f) => JSON.parse(readFileSync(f, "utf8")))) {
    const to = path.join(arg.out, `${r.id}.npy`);
    if (existsSync(to)) continue;
    const b = readFileSync(r.file), x = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.byteLength & ~3))), n = Math.floor(x.length / CHUNK), feed = new Float32Array(n * WIDTH), down = createStreamingResampler(48000, 16000), front = createFireRedFrontend(null), frames = [], there = [];
    for (let k = 0; k < n; k++) {
      const chunk = x.slice(k * CHUNK, (k + 1) * CHUNK); let e = 0;
      for (const v of chunk) e += v * v;
      feed[k * WIDTH + 6] = 10 * Math.log10(e / CHUNK + 1e-12);
      for (const f of front.push(down(chunk))) frames.push(f);
      there.push(frames.length);
    }
    for (const [s, dB] of SHIFTS.entries()) {
      const run = createFireRedRunner(ort, session), gate = createVoiceGate(), probs = [];
      for (let i = 0; i < frames.length; i += 400) probs.push(...await run.run(frames.slice(i, i + 400).map((f) => applyCmvn(Float64Array.from(f, (v) => v + dB * Math.log(10) / 10), cmvn))));
      for (let k = 0, at = 0; k < n; k++) {
        const t = (k + 1) / 40, end = Math.min(framesAvailableAt(t), there[k]);
        while (at < end) gate.addFrame(probs[at++]);
        const { p, voice } = gate.hop(t); feed.set([p, Number(voice)], k * WIDTH + 2 * s);
      }
    }
    writeFileSync(to + ".part", writeNpy(feed, WIDTH)); renameSync(to + ".part", to);
  }
  process.exit(0);
}
