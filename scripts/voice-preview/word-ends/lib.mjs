// lib.mjs — what the scripts of this folder share: files, the app's pitch line of a recording, the app's network.
import { readFileSync, writeFileSync } from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
import { createMakerNet } from "../../../src/voice-preview/engine/maker-net.js";
import { createPitchNet, readPitchNet } from "../../../src/pitch-net/pitch-net.js";

export const REPO = path.resolve(import.meta.dirname, "../../..");
export const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("=");
export const load = (f) => JSON.parse(readFileSync(f, "utf8"));
export const read = (f) => { const b = readFileSync(f); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
export const save = (f, x) => writeFileSync(f, Buffer.from(Float32Array.from(x).buffer));
const file = (f) => readFileSync(path.join(REPO, f));

/** (x) -> the pitch line of the app's pitch network over it, [{ t, hz }] */
export async function lineOf(rate) {
  const net = createPitchNet(await WebAssembly.compile(file("src/net-kernel/pitch.wasm")), readPitchNet(file("public/pitch-net/pitch-c5.bin")), rate), piece = Math.round(rate / 40), lead = 20 * piece;
  return (x) => {
    net.reset(); const pts = [], y = new Float32Array(x.length + lead + 5 * piece); y.set(x, lead);
    for (let i = 0; i + piece <= y.length; i += piece) for (const s of net.push(y.subarray(i, i + piece), (i + piece) / rate)) for (const v of s.line) if (v.hz > 0 && v.t >= lead / rate && v.t < (lead + x.length) / rate) pts.push({ t: v.t - lead / rate, hz: v.hz });
    return pts;
  };
}
/** the voice maker's network, as the app's worker makes it (file: another one, for the test) */
export async function network(name = "public/models/voice-maker/voice-maker.onnx") {
  const dist = path.join(REPO, "node_modules/onnxruntime-web/dist"), url = (f) => pathToFileURL(path.join(dist, f)).href, ort = await import("onnxruntime-web/wasm");
  ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = { mjs: url("ort-wasm-simd-threaded.mjs"), wasm: url("ort-wasm-simd-threaded.wasm") };
  return createMakerNet({ bytes: new Uint8Array(file(name)), ort });
}
/** The same network with its answer kept. It has to say of itself all that the network says: whether it is told the step (tell), how much breath it is ordered (fall).
 *  Until 2026-12-31 both got lost on the way, and no sound of this study was quite the app's: "What the reviews found" of the note. tests/voice-preview/word-ends-render-test.js */
export function kept(net) { let y = null; return { net: { ...net, run: async (...a) => (y = await net.run(...a)) }, answer: () => y }; }
