// whole.mjs — recordings all the way through the app's own makeVoice(), for whole.py, which makes the same sounds with the measuring's code.
//   node whole.mjs --file=<32-bit file.onnx> --set=<folder with set.json, set/> --voices=a,b --steps=0/0,6/10 --out=<folder>
// Writes <voice>.noise.f32 (the breath's noise, the same for every step), <voice>__<st>_<pct>.f32 (finished) and .g.f32 (the grain engine's sound) and rows.json with the pulses, where they went, where the recording ends (Hz), and what join() answered. Made of recordings: never into the repo.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
import * as grains from "../../src/voice-preview/engine/grains.js";
import { makeVoice, readVoice } from "../../src/voice-preview/engine/maker.js";
import { createMakerNet } from "../../src/voice-preview/engine/maker-net.js";
import { whiteNoise } from "../../src/voice-preview/engine/maker-inputs.js";

const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("="), set = arg("set", ""), out = arg("out", ""), names = arg("voices", "").split(","), steps = arg("steps", "0/0,6/10,-3/-16").split(",").map((s) => s.split("/").map(Number));
const read = (f) => { const b = readFileSync(f); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); }, write = (f, a) => writeFileSync(path.join(out, f), Buffer.from(a.buffer, a.byteOffset, a.byteLength));
const DIST = path.resolve(import.meta.dirname, "../../node_modules/onnxruntime-web/dist"), url = (f) => pathToFileURL(path.join(DIST, f)).href;
const ort = await import("onnxruntime-web/wasm"); ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = { mjs: url("ort-wasm-simd-threaded.mjs"), wasm: url("ort-wasm-simd-threaded.wasm") };

const net = await createMakerNet({ bytes: readFileSync(arg("file", "")), ort }), rows = [], rate = 48000; mkdirSync(out, { recursive: true });
for (const r of JSON.parse(readFileSync(path.join(set, "set.json"), "utf8")).filter((q) => names.includes(q.name))) {
  const x = read(path.join(set, "set", `${r.name}.f32`)), noise = whiteNoise(Math.max(4, Math.ceil(x.length / 512)) * 256 + 512, 1), { marks, end } = readVoice({ x, rate, track: r.pts }); write(`${r.name}.noise.f32`, noise);
  for (const [st, pct] of steps) {
    const a = await makeVoice({ x, rate, track: r.pts, st, pct, net, noise, rebuild: true });
    write(`${r.name}__${st}_${pct}.f32`, a.pcm); write(`${r.name}__${st}_${pct}.g.f32`, grains.reshape(x, rate, marks, st, pct)); rows.push({ name: r.name, hz: r.hz, st, pct, marks, moved: grains.newMarks(marks, st), end, way: a.way, gains: a.gains });
  }
}
writeFileSync(path.join(out, "rows.json"), JSON.stringify(rows)); await net.close(); process.exit(0);
