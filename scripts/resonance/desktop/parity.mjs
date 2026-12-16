// parity.mjs — the app's live path (src/resonance-net, ONNX Runtime Web) against the trained network's own output.
//   node scripts/resonance/desktop/parity.mjs --ref=<dir with par16.f32 par48.f32 par.json> --model=<onnx>
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createFeatures, BINS } from "../../../src/resonance-net/features.js";
import { createSincResampler } from "../../../src/resonance-lab/sinc-resampler.js";
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../.."), arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`)).split("=").slice(1).join("=");
const dist = path.join(repo, "node_modules/onnxruntime-web/dist"), ort = await import(pathToFileURL(path.join(dist, "ort.wasm.bundle.min.mjs")).href);
ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = readFileSync(path.join(dist, "ort-wasm-simd-threaded.wasm"));
const s = await ort.InferenceSession.create(readFileSync(arg("model")), { executionProviders: ["wasm"] }), ref = JSON.parse(readFileSync(path.join(arg("ref"), "par.json"), "utf8"));
const f32 = (f) => { const b = readFileSync(path.join(arg("ref"), f)); return new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4).slice(); };
const N = JSON.parse(readFileSync(path.join(repo, "public/resonance-net/net.json"), "utf8")).state;
for (const [f, chunk, rs] of [["par16.f32", 400, (x) => x], ["par48.f32", 1200, createSincResampler(48000, 16000)]]) {
  const x = f32(f), F = [new Float32Array(2 * BINS)], push = createFeatures((v) => F.push(v.slice())); const c0 = process.cpuUsage(), t0 = performance.now();
  for (let i = 0; i < x.length; i += chunk) push(rs(x.slice(i, i + chunk)));
  const t1 = performance.now(); let st = new ort.Tensor("float32", new Float32Array(N), [1, N]), dv = 0, dc = 0, n = 0;
  for (let k = 0; 2 * k + 1 < F.length; k++) {
    const y = new Float32Array(4 * BINS); for (let i = 0; i < 2 * BINS; i++) { y[2 * i] = F[2 * k][i]; y[2 * i + 1] = F[2 * k + 1][i]; }
    const r = await s.run({ frames: new ort.Tensor("float32", y, [1, 2, BINS, 2]), state: st }); st = r.next;
    if (k > 100 && ref.c[k] > -2.5) { dv = Math.max(dv, Math.abs(r.value.data[0] - ref.v[k])); dc = Math.max(dc, Math.abs(r.value.data[1] - ref.c[k])); n++; }
  }
  const cpu = process.cpuUsage(c0); console.log(f, "feature column 200 max diff", Math.max(...ref.f.map((v, i) => Math.abs(v - F[201][i]))).toExponential(1), "| value max diff", dv.toFixed(5), "certainty", dc.toFixed(3), "over", n, "sure steps | features", ((t1 - t0) / 8).toFixed(1), "ms, all", ((cpu.user + cpu.system) / 8000).toFixed(1), "ms CPU per audio s");
}
