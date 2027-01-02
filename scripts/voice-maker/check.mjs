// check.mjs — the voice maker's file through the app's own runner (src/voice-preview/engine/maker-net.js, ONNX Runtime Web, one thread, in Node) against torch.
//   node check.mjs --file=<file.onnx> --cases=<folder> [--limit=-30]
// cases: what check.py --keep wrote (inputs of real voices and the training's own output for them). In one piece, in pieces of several lengths, and only some frames wanted.
// Ends with 1 if the output lies less than --limit dB under torch's (the app's form: about -30, 32 bit: under -110) or if pieces and whole differ by more than -100 dB. That is rounding and no more: with
// 18 of the 39 frames of neighbours left out they lie at -56 to -77, with 12 left out nothing shows. One value of one frame can bring 25 frames to -109 all the same (the network of step 204,927).
import { readFileSync } from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
import { createMakerNet, LOOK, MAPS, BINS } from "../../src/voice-preview/engine/maker-net.js";

const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("=");
const dir = arg("cases", ""), limit = Number(arg("limit", "-30")), read = (f) => { const b = readFileSync(f); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const DIST = path.resolve(import.meta.dirname, "../../node_modules/onnxruntime-web/dist"), url = (f) => pathToFileURL(path.join(DIST, f)).href;
const ort = await import("onnxruntime-web/wasm"); ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = { mjs: url("ort-wasm-simd-threaded.mjs"), wasm: url("ort-wasm-simd-threaded.wasm") };
/** the difference under the size of `want`, dB; F, frames: only these frames [[from, to], ..] */
const db = (y, want, F, frames = [[0, F]]) => { let e = 0, s = 0; for (let r = 0; r < MAPS * BINS; r++) for (const [a, b] of frames) for (let i = r * F + a; i < r * F + b; i++) { e += (y[i] - want[i]) ** 2; s += want[i] ** 2; } return 10 * Math.log10((e + 1e-30) / (s + 1e-30)); };

const net = await createMakerNet({ bytes: readFileSync(arg("file", "")), ort }); let bad = 0;
for (const c of JSON.parse(readFileSync(path.join(dir, "cases.json"), "utf8"))) {
  const [cond, maps, want] = ["cond", "maps", "out"].map((k) => read(path.join(dir, `${c.name}.${k}.f32`))), F = c.F, t = performance.now(), y = await net.run(cond, maps, F, { piece: Infinity }), ms = performance.now() - t;
  const e = db(y, want, F), parts = []; for (const piece of [1, 40, 96, 250]) if (piece > 1 || F < 340) parts.push(db(await net.run(cond, maps, F, { piece }), y, F));
  const wanted = [[Math.floor(F * .3), Math.floor(F * .3) + 5], [F - 20, F + 9]], some = await net.run(cond, maps, F, { wanted }), w = db(some, y, F, [wanted[0], [F - 20, F]]);
  const ok = e < limit && Math.max(...parts, w) < -100; if (!ok) bad++;
  console.log(`${ok ? "ok  " : "BAD "} ${c.name.padEnd(12)} ${F} frames in ${ms.toFixed(0)} ms: against torch ${e.toFixed(1)} dB; pieces against whole ${parts.map((v) => v.toFixed(0)).join(", ")} dB; ${wanted.length} short stretches alone ${w.toFixed(0)} dB (${LOOK} frames of neighbours)`);
}
await net.close(); process.exit(bad ? 1 : 0);
