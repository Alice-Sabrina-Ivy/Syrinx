// pitch.mjs — edge-drop study: the REAL pitch worker with the real FireRedVAD
// model over every stream of a list (as scripts/resonance/faster.mjs "pitch").
//   node scripts/resonance/edge/pitch.mjs --root=<study dir> --list=sc [--split=dev|conf] [--shard=i/n]
// -> <root>/pitch/<id>.json: per 25 ms chunk the posts [voiced, pitch, contextTime, vad.voice]
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("=");
const imp = (p) => import(pathToFileURL(path.join(repo, p)).href);
const root = path.resolve(arg("root", "build/resonance-edge"));
const [si, sn] = arg("shard", "0/1").split("/").map(Number);
const split = arg("split", "");
const items = JSON.parse(readFileSync(path.join(root, `${arg("list", "sc")}.json`), "utf8")).filter((r) => !split || r.split === split).filter((_, i) => i % sn === si);
const SR = 48000, CH = 1200, turn = () => new Promise((r) => setImmediate(r));
mkdirSync(path.join(root, "pitch"), { recursive: true });
Object.defineProperty(globalThis, "performance", { value: { now: () => 0, timeOrigin: 0, mark() {}, measure() {} }, configurable: true, writable: true });
const D = path.join(repo, "node_modules/onnxruntime-web/dist");
const ort = await import(pathToFileURL(path.join(D, "ort.wasm.bundle.min.mjs")).href);
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmBinary = readFileSync(path.join(D, "ort-wasm-simd-threaded.wasm"));
const { createFireRedRunner, parseKaldiCmvn } = await imp("src/dsp/firered-vad.js");
const { LOCAL_MODEL_DIR: MD, LOCAL_MODEL_HINT } = await imp("scripts/firered/local-model.mjs");
if (!existsSync(path.join(MD, "cmvn.ark"))) { console.error(`model files missing: ${LOCAL_MODEL_HINT}`); process.exit(2); }
const session = await ort.InferenceSession.create(readFileSync(path.join(MD, "fireredvad_stream_vad_with_cache.onnx")), { executionProviders: ["wasm"] });
const cmvn = parseKaldiCmvn(readFileSync(path.join(MD, "cmvn.ark")));
let target = [];
globalThis.self = { postMessage: (m) => target.push(m) };
const W = await imp("src/dsp/pitch-worker.js");
const on = self.onmessage;
for (const it of items) {
  const js = path.join(root, "pitch", `${it.id}.json`);
  if (existsSync(js)) continue;
  const b = readFileSync(it.file), y = new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4).slice();
  const posts = [];
  target = posts;
  W.setVadModelLoaderForTests(async () => ({ runner: createFireRedRunner(ort, session), cmvn }));
  on({ data: { type: "init", inputSampleRate: SR, vad: { modelBase: "test:" } } });
  const ready = () => posts.some((m) => m.type === "vad-status" && m.status === "ready");
  for (let i = 0; i < 200 && !ready(); i++) await turn();
  if (!ready()) throw new Error("detector not ready");
  const port = {};
  on({ data: { type: "audioPort", port } });
  const pick = (ms) => ms.filter((m) => m.type === "pitch").map((m) => [m.voiced ? 1 : 0, m.pitch, m.contextTime, m.vad ? (m.vad.voice ? 1 : 0) : -1]);
  const byChunk = [];
  let seen = posts.length;
  for (let k = 0; k * CH < y.length; k++) {
    const end = Math.min(y.length, (k + 1) * CH);
    port.onmessage({ data: { buffer: y.slice(k * CH, end).buffer, contextTime: end / SR } });
    await turn();
    byChunk.push(pick(posts.slice(seen)));
    seen = posts.length;
  }
  for (let i = 0; i < 50; i++) await turn();
  byChunk[byChunk.length - 1].push(...pick(posts.slice(seen)));
  W.setVadModelLoaderForTests(null);
  if (posts.some((m) => m.status === "error" || (m.type === "vad-status" && !["ready", "loading"].includes(m.status)))) throw new Error(`${it.id}: worker status`);
  writeFileSync(js, JSON.stringify({ id: it.id, dur: y.length / SR, byChunk }));
}
process.exit(0);
