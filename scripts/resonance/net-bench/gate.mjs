// gate.mjs — what the app would let the resonance line use, and what the shipped line shows, on the bench's streams.
//
//   node scripts/resonance/net-bench/gate.mjs --bench=<bench dir> --set=live [--shard=i/n] [--shipped=half|all|only|none] [--detector]
//   node scripts/resonance/net-bench/gate.mjs --bench=<bench dir> --set=live --collect --raw=<raw outputs dir>
//
// Every stream (16 kHz, brought to 48 kHz) goes through the REAL pitch worker with the real FireRedVAD (as ../edge/pitch.mjs). Then, per 20 ms step:
//   app   the voice detector alone says "a voice" (2 s hangover) and the sound is not more than 12 dB under the user's own recent voice (ownVoice.js)
//   app0  the same with today's hint: the detector AND a pitch
// --shipped: the REAL resonance worker runs on the same posts (half = a fixed half of the voices; only = that half and nothing else). --half-of=live takes the half from another set
//   (the long clean readings that the live voices are compared with: --set=clean --shipped=only --half-of=live).
// --rows=<regular expression>: only streams whose id fits.
// --detector: only the voice detector, the whole stream in one call: `app` without `app0`, about 20 times as fast. --check compares it with the streams that are there.
// Results are kept per stream in <bench>/gate/<set>/ (resumable); --collect joins them into <set>.app.u8, <set>.app0.u8 and <raw>/S0/<set>.jsonl.
// Needs the detector's model files once: node scripts/fetch-firered-model.mjs
import { readFileSync, writeFileSync, existsSync, mkdirSync, openSync, readSync, closeSync, renameSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const arg = (k, d) => (process.argv.find((a) => a === `--${k}` || a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("=");
const imp = (p) => import(pathToFileURL(path.join(repo, p)).href);
const bench = path.resolve(arg("bench")), set = arg("set"), shipped = arg("shipped", "none"), [si, sn] = arg("shard", "0/1").split("/").map(Number);
const rows = JSON.parse(readFileSync(path.join(bench, `${set}.json`), "utf8")), dir = path.join(bench, "gate", set);
const file = (i) => path.join(dir, `${i}.json`), voiceOnly = (i) => path.join(dir, `${i}.voice.json`), HOP = 320, SR = 48000, CH = 1200, STEP = 0.02;

if (process.argv.includes("--collect")) {
  const app = [], app0 = [], s0 = []; let missing = 0;
  rows.forEach((r, i) => {
    const f = [file(i), voiceOnly(i)].find(existsSync);
    if (!f) { missing++; return; }
    const g = JSON.parse(readFileSync(f, "utf8"));
    if (g.app) app.push(Buffer.from(g.app, "latin1").map((c) => c - 48));
    if (g.app0) app0.push(Buffer.from(g.app0, "latin1").map((c) => c - 48));
    if (g.u) s0.push(JSON.stringify({ i, id: r.id, t: g.t, u: g.u, ...(g.held ? { held: g.held } : {}) }));
  });
  for (const [k, g] of [["app", app], ["app0", app0]]) if (g.length === rows.length) writeFileSync(path.join(bench, `${set}.${k}.u8`), Buffer.concat(g));
  const raw = path.join(path.resolve(arg("raw")), "S0"); mkdirSync(raw, { recursive: true });
  if (s0.length) writeFileSync(path.join(raw, `${set}.jsonl`), s0.join("\n") + "\n");
  console.log(`${set}: ${rows.length} streams, gate for ${app.length}, shipped line for ${s0.length}, missing ${missing}`);
  process.exit(0);
}

mkdirSync(dir, { recursive: true });
const turn = () => new Promise((r) => setImmediate(r));
Object.defineProperty(globalThis, "performance", { value: { now: () => 0, timeOrigin: 0, mark() {}, measure() {} }, configurable: true, writable: true });
const D = path.join(repo, "node_modules/onnxruntime-web/dist");
const ort = await import(pathToFileURL(path.join(D, "ort.wasm.bundle.min.mjs")).href);
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmBinary = readFileSync(path.join(D, "ort-wasm-simd-threaded.wasm"));
const { createFireRedRunner, parseKaldiCmvn, createFireRedFrontend, createVoiceGate, framesAvailableAt } = await imp("src/dsp/firered-vad.js");
const { LOCAL_MODEL_DIR: MD, LOCAL_MODEL_HINT } = await imp("scripts/firered/local-model.mjs");
if (!existsSync(path.join(MD, "cmvn.ark"))) { console.error(`model files missing: ${LOCAL_MODEL_HINT}`); process.exit(2); }
const session = await ort.InferenceSession.create(readFileSync(path.join(MD, "fireredvad_stream_vad_with_cache.onnx")), { executionProviders: ["wasm"] });
const cmvn = parseKaldiCmvn(readFileSync(path.join(MD, "cmvn.ark")));
const { createOwnVoice } = await imp("src/resonance-net/ownVoice.js");
let posts = [];
const pub = path.join(repo, "public/resonance-lab");
globalThis.self = { postMessage: (m) => posts.push(m) };
globalThis.fetch = async (url) => ({ ok: true, status: 200, json: async () => JSON.parse(readFileSync(path.join(pub, String(url).split("resonance-lab/").pop()), "utf8")) });
const W = await imp("src/dsp/pitch-worker.js"), pitchOn = self.onmessage;
let resoOn = null;
if (shipped !== "none") { await imp("src/resonance/resonance-worker.js"); resoOn = self.onmessage; }

// 16 -> 48 kHz: the zero-phase filter of scipy.signal.resample_poly(x, 3, 1)
const taps = (() => {
  const i0 = (x) => { let s = 1, t = 1; for (let k = 1; k < 40; k++) { t *= (x / (2 * k)) ** 2; s += t; } return s; };
  const h = Float64Array.from({ length: 61 }, (_, n) => { const m = n - 30, a = (Math.PI * m) / 3; return (m ? Math.sin(a) / a : 1) * i0(5 * Math.sqrt(1 - (m / 30) ** 2)); });
  const s = h.reduce((p, q) => p + q, 0); return h.map((v) => (3 * v) / s);
})();
function up3(x) {
  const y = new Float32Array(3 * x.length);
  for (let i = 0; i < y.length; i++) { let s = 0; for (let j = Math.max(0, Math.ceil((i - 30) / 3)); 3 * j <= i + 30 && j < x.length; j++) s += x[j] * taps[i - 3 * j + 30]; y[i] = s; }
  return y;
}
async function pitch(y) {
  posts = [];
  W.setVadModelLoaderForTests(async () => ({ runner: createFireRedRunner(ort, session), cmvn }));
  pitchOn({ data: { type: "init", inputSampleRate: SR, vad: { modelBase: "test:" } } });
  const ready = () => posts.some((m) => m.type === "vad-status" && m.status === "ready");
  for (let i = 0; i < 200 && !ready(); i++) await turn();
  if (!ready()) throw new Error("detector not ready");
  const port = {}, by = []; let seen = 0;
  pitchOn({ data: { type: "audioPort", port } });
  const pick = (ms) => ms.filter((m) => m.type === "pitch").map((m) => ({ voiced: !!m.voiced, pitch: m.pitch, contextTime: m.contextTime, voice: !!m.vad?.voice, known: !!m.vad }));
  seen = posts.length;
  for (let k = 0; k * CH < y.length; k++) {
    const end = Math.min(y.length, (k + 1) * CH);
    port.onmessage({ data: { buffer: y.slice(k * CH, end).buffer, contextTime: end / SR } }); await turn();
    by.push(pick(posts.slice(seen))); seen = posts.length;
  }
  for (let i = 0; i < 50; i++) await turn();
  by[by.length - 1].push(...pick(posts.slice(seen)));
  W.setVadModelLoaderForTests(null);
  if (posts.some((m) => m.status === "error" || (m.type === "vad-status" && !["ready", "loading"].includes(m.status)))) throw new Error("pitch worker status");
  return by;
}
/** the detector alone: posts as `pitch` gives them, from the third complete 80 ms buffer on, each about the chunk two before it */
async function detector(x) {
  const frames = createFireRedFrontend(cmvn).push(x), run = createFireRedRunner(ort, session), p = [], g = createVoiceGate(), by = []; let used = 0;
  for (let a = 0; a < frames.length; a += 1000) p.push(...await run.run(frames.slice(a, a + 1000)));
  for (let k = 0; k * 400 < x.length; k++) {
    const t = Math.min(x.length, (k + 1) * 400) / 16000; for (const n = Math.min(framesAvailableAt(t), Math.floor((Math.min(x.length, (k + 1) * 400) - 400) / 160) + 1, p.length); used < n; used++) g.addFrame(p[used]);
    const d = g.hop(t); by.push(k < 5 ? [] : [{ voice: d.voice, contextTime: (k - 1) * 0.025 }]);
  }
  return by;
}
/** one character per step: '1' = the line may use it */
function gate(x, by, voiced) {
  const own = createOwnVoice(), T = x.length / HOP, out = new Array(T).fill("0"); let k = 0;
  for (let s = 0; s < T; s++) {
    const t = (s + 1) * STEP;
    for (; k < by.length && (k + 1) * (CH / SR) <= t + 1e-9; k++) for (const h of by[k]) own.hint({ voiced: voiced(h), contextTime: h.contextTime });
    let pw = 0; const e = (s + 1) * HOP; for (let i = Math.max(0, e - 512); i < e; i++) pw += x[i] * x[i];
    const r = own.step(t, 10 * Math.log10(pw / 512 + 1e-12), STEP, s);
    if (Array.isArray(r)) for (const q of r) out[q] = "1"; else if (r) out[s] = "1";      // a version that may decide late returns the steps that count
  }
  return out.join("");
}
async function shippedLine(y, by) {
  posts = []; resoOn({ data: { type: "init", sampleRate: SR, assetBase: "/", diag: false } });
  for (let i = 0; i < 200 && !posts.some((m) => m.status === "ready"); i++) await turn();
  const port = {}, t = [], u = [], held = []; resoOn({ data: { type: "audioPort", port } }); posts.length = 0;
  for (let k = 0; k < by.length; k++) {
    const end = Math.min(y.length, (k + 1) * CH), p0 = posts.length; port.onmessage({ data: { buffer: y.slice(k * CH, end).buffer, contextTime: end / SR } });
    for (const m of posts.slice(p0)) if (m.type === "state") { t.push(+(end / SR).toFixed(3)); u.push(m.u === null ? null : +m.u.toFixed(4)); held.push(m.verdict === "sustained" ? 1 : 0); }
    for (const h of by[k]) resoOn({ data: { type: "pitch-hint", voiced: h.known && !h.voice ? false : h.voiced, pitch: h.pitch, contextTime: h.contextTime } });
  }
  return { t, u, held };
}
const voices = [...new Set((arg("half-of", "") ? JSON.parse(readFileSync(path.join(bench, `${arg("half-of")}.json`), "utf8")) : rows).map((r) => r.voice))], half = new Set(voices.filter((_, i) => i % 4 < 2)), f = openSync(path.join(bench, `${set}.i16`), "r"), only = new RegExp(arg("rows", "")); let done = 0;
for (let i = si; i < rows.length; i += sn) {
  if (!only.test(rows[i].id)) continue;
  const r = rows[i], quick = process.argv.includes("--detector"), check = process.argv.includes("--check"), want = shipped === "all" || ((shipped === "half" || shipped === "only") && half.has(r.voice));
  if (existsSync(file(i)) !== check || (shipped === "only" && !want) || (quick && existsSync(voiceOnly(i)))) continue;
  const b = Buffer.alloc(2 * r.n); readSync(f, b, 0, b.length, 2 * r.start);
  const x = Float32Array.from(new Int16Array(b.buffer, b.byteOffset, r.n), (v) => v / 32767);
  if (check) { const a = gate(x, await detector(x), (h) => h.voice), g = JSON.parse(readFileSync(file(i), "utf8")).app; let d = 0; for (let k = 0; k < a.length; k++) d += a[k] !== g[k]; console.log(r.id, "steps that differ", d, "of", a.length); continue; }
  if (quick) { writeFileSync(voiceOnly(i), JSON.stringify({ app: gate(x, await detector(x), (h) => h.voice) })); if (++done % 50 === 0) console.log(`${new Date().toISOString()} ${set} ${si}/${sn}: ${done}`); continue; }
  const y = up3(x), by = await pitch(y);
  const o = { app: gate(x, by, (h) => h.voice), app0: gate(x, by, (h) => h.voiced && h.voice), ...(want ? await shippedLine(y, by) : {}) };
  writeFileSync(file(i) + ".part", JSON.stringify(o)); renameSync(file(i) + ".part", file(i));
  if (++done % 20 === 0) console.log(`${new Date().toISOString()} ${set} ${si}/${sn}: ${done}`);
}
closeSync(f); console.log("done", set, `${si}/${sn}`, done); process.exit(0);
