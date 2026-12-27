// log.mjs — what the page's pitch chain says of a recording, message by message, as Training's microphone (src/training/mic.js) gets it: the real pitch worker
// with the voice detector and the pitch network, and the real hook's handlePitchMessage. On a clock of its own; every message on time.
//
//   node scripts/training/first-visit/log.mjs --in=<rows.json,..> --out=<dir> [--part=0/2]      needs node scripts/fetch-firered-model.mjs once
// rows: { id, pack, start, n } 16 kHz int16 in a file beside the rows. A finished recording is left alone.
// -> <out>/<id>.json { hops: [[t, heard, p, dB, ac, [[t, hz, doubtful], ..]], ..] }: t the end of its 25 ms of sound (s); heard: does the detector hear a voice now; p its score; dB the
//    level of these 25 ms; ac: what the earlier detector says of 0.09 s before t (Hz, 0 none); the values the line draws, doubtful: 1 where the vocal folds beat unevenly
import { register } from "node:module";
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readSync, renameSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

if (process.env.SO_TAP !== "0") { // the oracle's module hooks without their tap; they read it when they load
  const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), ...process.argv.slice(2)], { stdio: "inherit", env: { ...process.env, SO_TAP: "0" } });
  process.exit(r.status ?? 1);
}
const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split(/=(.*)/s).slice(0, 2)));
const REPO = resolve(fileURLToPath(import.meta.url), "../../../.."), SRC = join(REPO, "src"), SR = 48000, HOP = 1200, ORIGIN = 1.7e12;
register(new URL("../../session-oracle/lib/hooks.mjs", import.meta.url));
register("data:text/javascript," + encodeURIComponent(`
import { readFileSync } from "node:fs"; import { fileURLToPath } from "node:url";
export async function load(url, c, next) {
  const w = /-worker\\.js\\?w=(\\w+)$/.exec(url)?.[1];
  if (!w && !/useAudioPipeline\\.js/.test(url)) return next(url, c);
  const text = readFileSync(fileURLToPath(url.split("?")[0]), "utf8");
  return { format: "module", shortCircuit: true, source: w ? text.replaceAll("self.", "globalThis.__self." + w + ".") : text.replaceAll("import.meta.env.BASE_URL", '"/Syrinx/"') };
}`));
const imp = (p) => import(pathToFileURL(p).href), turn = () => new Promise((r) => { setImmediate(r); });
let clock = 0;
Object.defineProperty(globalThis, "performance", { value: { now: () => clock, timeOrigin: ORIGIN, mark() {}, measure() {} }, configurable: true, writable: true });
Date.now = () => ORIGIN + clock;
globalThis.window = { location: { search: "" }, addEventListener() {}, removeEventListener() {}, dispatchEvent() {} };
globalThis.location = { href: "https://example.test/Syrinx/", search: "" };
globalThis.__self = {};
globalThis.fetch = async (u) => { throw new Error(`asked for ${u}`); };

const ORT = join(REPO, "node_modules/onnxruntime-web/dist"), ort = await imp(join(ORT, "ort.wasm.bundle.min.mjs"));
ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = readFileSync(join(ORT, "ort-wasm-simd-threaded.wasm"));
const { LOCAL_MODEL_DIR } = await import("../../firered/local-model.mjs");
const FV = await imp(join(SRC, "dsp/firered-vad.js")), file = (key) => readFileSync(join(LOCAL_MODEL_DIR, FV.FIRERED_MODEL.files.find((f) => f.key === key).name));
const onnx = await ort.InferenceSession.create(file("onnx"), { executionProviders: ["wasm"] }), cmvn = FV.parseKaldiCmvn(file("cmvn"));
const { PITCH_NET } = await imp(join(SRC, "pitch-net/model.js")), { readPitchNet } = await imp(join(SRC, "pitch-net/pitch-net.js"));
const netModel = { module: await WebAssembly.compile(readFileSync(join(SRC, "net-kernel/pitch.wasm"))), net: readPitchNet(new Uint8Array(readFileSync(join(REPO, "public/pitch-net", PITCH_NET.name))).buffer) };
const { addVoicePreviewPitchTap, setVoicePreviewPitchTap } = await imp(join(SRC, "voice-preview/bridge.js"));
const { M } = await import("../../session-oracle/lib/react-mock.mjs");
globalThis.Worker = class { postMessage() {} terminate() {} };

let made = 0; const round = (x, d = 100) => Math.round(x * d) / d;
export async function log(samples) {
  const n = Math.floor(samples.length / HOP), hops = [], id = `pitch${++made}`, self = globalThis.__self[id] = {}, posts = [], port = {}; clock = 0;
  self.postMessage = (m) => { if (m.type === "pitch") posts.push(m); };
  const mod = await import(`${pathToFileURL(join(SRC, "dsp/pitch-worker.js")).href}?w=${id}`);
  mod.setVadModelLoaderForTests(async () => ({ runner: FV.createFireRedRunner(ort, onnx), cmvn })); mod.setNetLoaderForTests(async () => netModel);
  M.refs = []; M.effects = []; M.state = null; setVoicePreviewPitchTap(null);
  const api = (await import(`${pathToFileURL(join(SRC, "audio/useAudioPipeline.js")).href}?g=${made}`)).useAudioPipeline();
  for (const e of M.effects) { try { e(); } catch { /* needs a page */ } }
  api.setVoiceGateEnabled(true);
  const handle = M.refs.map((r) => r.current).filter((f) => typeof f === "function" && /^function handlePitchMessage\b/.test(String(f)))[0];
  let now = null;
  addVoicePreviewPitchTap((posted, values, heard) => { now = [round(posted.triggerTime, 1e4), heard ? 1 : 0, posted.vad ? round(posted.vad.p, 1000) : -1, 0, posted.pitch > 0 ? round(posted.pitch) : 0, values.map((v) => [round(v.t, 1e4), round(v.hz), v.regular === false ? 1 : 0])]; });
  self.onmessage({ data: { type: "init", inputSampleRate: SR, vad: { modelBase: "x", source: "mirror" }, net: { assetBase: "/", on: true } } });
  self.onmessage({ data: { type: "audioPort", port } });
  for (let i = 0; i < 40; i++) await turn();
  let net = 0;
  for (let k = 0; k < n; k++) {
    clock = 25 * (k + 1); const x = samples.slice(k * HOP, (k + 1) * HOP), had = posts.length; let power = 0; for (const v of x) power += v * v;
    port.onmessage({ data: { buffer: x.buffer, contextTime: ((k + 1) * HOP) / SR, sentAt: ORIGIN + clock } });
    for (let i = 0; i < 400 && posts.length === had && (k > 5 || i < 4); i++) await turn();
    for (const m of posts.slice(had)) { now = null; handle(m); if (m.detector === "net") net++; if (now) hops.push(now); }
    const h = hops.at(-1); if (h && posts.length > had) h[3] = round(10 * Math.log10(power / HOP + 1e-12), 10);
  }
  for (const key of Object.keys(globalThis.__self)) delete globalThis.__self[key];
  if (!(net > 0.9 * n)) throw new Error(`the pitch network drew ${net} of ${n}`);
  if (hops.filter((h) => h[2] >= 0).length < 0.9 * n) throw new Error("no voice detector");
  return { hops };
}

// 16 -> 48 kHz: the filter of scipy.signal.resample_poly(x, 3, 1), as scripts/closed-check/replay.mjs
const TAPS = (() => { const i0 = (x) => { let s = 1, t = 1; for (let k = 1; k < 40; k++) { t *= (x / (2 * k)) ** 2; s += t; } return s; }, h = Float64Array.from({ length: 61 }, (_, n) => { const m = n - 30, a = (Math.PI * m) / 3; return (m ? Math.sin(a) / a : 1) * i0(5 * Math.sqrt(1 - (m / 30) ** 2)); }), s = h.reduce((p, q) => p + q, 0); return h.map((v) => (3 * v) / s); })();
const up3 = (x) => { const y = new Float32Array(3 * x.length); for (let i = 0; i < y.length; i++) { let s = 0; for (let j = Math.max(0, Math.ceil((i - 30) / 3)); 3 * j <= i + 30 && j < x.length; j++) s += x[j] * TAPS[i - 3 * j + 30]; y[i] = s; } return y; };
const samplesOf = (r) => { const b = Buffer.alloc(2 * r.n), fd = openSync(r.pack, "r"); readSync(fd, b, 0, b.length, 2 * r.start); closeSync(fd); return up3(Float32Array.from({ length: r.n }, (_, i) => b.readInt16LE(2 * i) / 32768)); };

const [part, parts] = (arg.part ?? "0/1").split("/").map(Number), rows = arg.in.split(",").flatMap((f) => JSON.parse(readFileSync(f, "utf8")).map((r) => ({ ...r, pack: resolve(dirname(f), r.pack) }))).filter((_, i) => i % parts === part);
mkdirSync(arg.out, { recursive: true });
const t0 = process.hrtime.bigint(), cpu = process.cpuUsage(); let done = 0, sound = 0;
for (const r of rows) {
  const to = join(arg.out, `${r.id}.json`); if (existsSync(to)) continue;
  writeFileSync(`${to}.part`, JSON.stringify(await log(samplesOf(r)))); renameSync(`${to}.part`, to); done++; sound += r.n / 16000;
  if (done % 10 === 0) console.log(part, done, "of", rows.length, `${(sound / 60).toFixed(1)} min`);
}
const used = process.cpuUsage(cpu); console.log(`DONE ${done} of ${rows.length}, ${(sound / 60).toFixed(1)} min of sound in ${(Number(process.hrtime.bigint() - t0) / 1e9).toFixed(0)} s, ${((used.user + used.system) / 1e3 / Math.max(1, sound)).toFixed(0)} ms of processor per second`);
process.exit(0);
