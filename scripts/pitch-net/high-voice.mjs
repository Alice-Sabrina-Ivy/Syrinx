// high-voice.mjs — the page's pitch line without its upper limit, for measurements/pitch-high-prereg-2026-12-23.md: which value would stand on the graph with
// the limit at 400, 600, ... Hz. The limit is asked after the decoder has decided (net-kernel/path.h), so one run serves all of them; --check proves it.
//
//   node scripts/pitch-net/high-voice.mjs --list=<rows.json> --out=<dir> --kernel=<pitch.wasm built with a CEILING over 942> --limits=400,600,700 --firered=<folder of the
//          detector's two files> [--net] [--part=0/2]
//   node scripts/pitch-net/high-voice.mjs --check --list=... --kernel=... --limit=400 [--against=<pitch.wasm with that limit>] [--part=0/2]
//
// Rows: { id, file, fmt: "f32" | "i16", sr: 48000 | 16000, start, n (samples) }. Out: <dir>/<id>.f64, a row per value of the line: t (s), Hz (0: none), certainty, regular
// (1 / 0 / -1), the page's filter (1 shows, 0 hides, -1 no decision), the detector's score, level of the message (dB), end of the message's sound, then for every limit
// whose voice it is (1 own / 0 not / -1 undecided). --net: the network alone; the filter's columns are -2.
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readSync, renameSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createPitchNet, readPitchNet } from "../../src/pitch-net/pitch-net.js";
import { PITCH_NET } from "../../src/pitch-net/model.js";

os.setPriority(os.constants.priority.PRIORITY_LOW);
// the worker measures its own lag; here its clock is the sound's, so that a full PC never switches a part of it off
let clock = 0; Object.defineProperty(performance, "now", { value: () => clock, configurable: true });
const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.slice(2).split(/=(.*)/s))), [part, parts] = (arg.part ?? "0/1").split("/").map(Number);
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.."), SR = 48000, HOP = 1200, turn = () => new Promise((r) => { setImmediate(r); });
const rows = JSON.parse(readFileSync(arg.list, "utf8")).filter((_, i) => i % parts === part), compile = (f) => WebAssembly.compile(readFileSync(f));
const net = readPitchNet(new Uint8Array(readFileSync(path.join(repo, "public", PITCH_NET.dir, PITCH_NET.name))));

// 16 kHz -> 48 kHz, windowed sinc
const TAPS = 32, UP = Array.from({ length: 3 }, (_, p) => Float64Array.from({ length: 2 * TAPS }, (_, k) => { const x = k - TAPS + 1 - p / 3; return (x === 0 ? 1 : Math.sin(Math.PI * 0.95 * x) / (Math.PI * 0.95 * x)) * 0.95 * (Math.abs(x) >= TAPS ? 0 : 0.5 + 0.5 * Math.cos((Math.PI * x) / TAPS)); }));
function up3(x) { const y = new Float32Array(3 * x.length); for (let i = 0; i < x.length; i++) for (let p = 0; p < 3; p++) { let s = 0; const h = UP[p]; for (let k = 0; k < 2 * TAPS; k++) { const j = i + k - TAPS + 1; if (j >= 0 && j < x.length) s += h[k] * x[j]; } y[3 * i + p] = s; } return y; }
function sound(r) {
  const b = r.fmt === "i16" ? 2 : 4, buf = Buffer.alloc(r.n * b), fd = openSync(r.file, "r"); readSync(fd, buf, 0, buf.length, r.start * b); closeSync(fd);
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length), x = b === 2 ? Float32Array.from(new Int16Array(ab), (v) => v / 32768) : new Float32Array(ab);
  return r.sr === 16000 ? up3(x) : x;
}
const chunks = (x) => Array.from({ length: Math.floor(x.length / HOP) }, (_, k) => x.slice(k * HOP, (k + 1) * HOP));

if ("check" in arg) {
  const limit = Number(arg.limit), open = createPitchNet(await compile(arg.kernel), net, SR), shut = createPitchNet(await compile(arg.against ?? path.join(repo, "src/net-kernel/pitch.wasm")), net, SR);
  let n = 0, over = 0, differ = 0, seconds = 0;
  for (const r of rows) {
    const x = sound(r); open.reset(); shut.reset(); seconds += x.length / SR;
    for (const [k, c] of chunks(x).entries()) {
      const end = ((k + 1) * HOP) / SR, a = open.push(c, end), b = shut.push(c, end);
      a.forEach((s, i) => {
        const e = s.early?.hz ?? 0, f = b[i].early?.hz ?? 0; if (e > limit ? f !== 0 : e !== f) differ++;
        s.line.forEach((v, j) => { const w = b[i].line[j]; n++; if (v.hz > limit) { over++; if (w.hz !== null || !(w.conf < 0.5)) differ++; } else if (v.hz !== w.hz || v.conf !== w.conf || v.regular !== w.regular) differ++; });
      });
    }
  }
  console.log(`limit ${limit}: ${rows.length} recordings, ${(seconds / 60).toFixed(1)} min, ${n} values, ${over} over the limit; not as expected: ${differ}`); process.exit(differ ? 1 : 0);
}

const limits = (arg.limits ?? "400").split(",").map(Number), columns = 8 + limits.length, module = await compile(arg.kernel); mkdirSync(arg.out, { recursive: true });
const write = (r, a) => { const to = path.join(arg.out, `${r.id}.f64`); writeFileSync(to + ".part", new Uint8Array(Float64Array.from(a).buffer)); renameSync(to + ".part", to); };
const left = rows.filter((r) => !existsSync(path.join(arg.out, `${r.id}.f64`))), even = (v) => (v.regular === null ? -1 : +v.regular);

if ("net" in arg) {
  const N = createPitchNet(module, net, SR);
  for (const r of left) { const a = []; N.reset(); for (const [k, c] of chunks(sound(r)).entries()) for (const s of N.push(c, ((k + 1) * HOP) / SR)) for (const v of s.line) a.push(v.t, v.hz ?? 0, v.conf, even(v), ...Array(columns - 4).fill(-2)); write(r, a); }
  console.log("done", left.length); process.exit(0);
}

const dist = path.join(repo, "node_modules/onnxruntime-web/dist"), ort = await import(pathToFileURL(path.join(dist, "ort.wasm.bundle.min.mjs")).href), FV = await import("../../src/dsp/firered-vad.js");
ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = readFileSync(path.join(dist, "ort-wasm-simd-threaded.wasm"));
const model = (key) => readFileSync(path.join(arg.firered, FV.FIRERED_MODEL.files.find((f) => f.key === key).name)), session = await ort.InferenceSession.create(model("onnx"), { executionProviders: ["wasm"] }), cmvn = FV.parseKaldiCmvn(model("cmvn"));
const { createVoiceOpening } = await import("../../src/audio/voiceOpening.js"), { createOwnVoiceFeed } = await import("../../src/audio/ownVoice.js");
let busy = 0, posts = []; globalThis.self = { postMessage: (m) => posts.push(m) };
const W = await import("../../src/dsp/pitch-worker.js");
W.setVadModelLoaderForTests(async () => { const r = FV.createFireRedRunner(ort, session); return { cmvn, runner: { reset: () => r.reset(), async run(f) { busy++; try { return await r.run(f); } finally { busy--; } } } }; });
W.setNetLoaderForTests(async () => ({ module, net }));
for (const r of left) {
  const port = {}; posts = [];
  self.onmessage({ data: { type: "init", inputSampleRate: SR, vad: { modelBase: "test:" }, net: { assetBase: "/", on: true } } });
  self.onmessage({ data: { type: "audioPort", port } }); await turn(); await turn(); await turn();
  for (const [k, c] of chunks(sound(r)).entries()) { clock += 25; port.onmessage({ data: { buffer: c.buffer, contextTime: ((k + 1) * HOP) / SR } }); do await turn(); while (busy); }
  await turn(); await turn();
  const odd = posts.find((m) => (m.type === "load" && m.short) || (m.type.endsWith("status") && !["loading", "ready"].includes(m.status))); if (odd) throw new Error(`${r.id}: ${JSON.stringify(odd)}`);
  const opening = createVoiceOpening({ threshold: FV.FIRERED_GATE.threshold }), feeds = limits.map(() => createOwnVoiceFeed()), a = [];
  for (const m of posts.filter((p) => p.type === "pitch")) {
    const vad = m.vad && typeof m.vad.voice === "boolean" ? m.vad : null, open = opening.push(vad), line = m.line ?? [];
    const own = feeds.map((f, i) => { const q = f.message({ ...m, line: line.map((v) => (v.hz > limits[i] ? { ...v, hz: null } : v)) }, vad?.voice === false); return q === null || q === undefined ? -1 : +q; });
    if (m.detector === "net") for (const v of line) a.push(v.t, v.hz ?? 0, v.conf, even(v), open === null ? -1 : +open, vad ? vad.p : -1, m.levelDb ?? -200, m.triggerTime, ...own);
  }
  write(r, a);
}
console.log("done", left.length); process.exit(0);
