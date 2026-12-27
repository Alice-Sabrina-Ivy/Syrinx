// replay.mjs — what a version of the app shows of a recording, pitch AND resonance, without a browser. scripts/line-truth/session.mjs with two more of the page's workers: the earlier
// resonance reading and, where the version has one, the resonance network. Every worker is the version's own, on a clock of its own, every message on time.
// Works for the live version (git archive <main> src public/resonance-lab) as for this branch.
//
//   node scripts/closed-check/replay.mjs --src=<src tree> --weights=<dir with the weight files> --list=<rows.json,..> --out=<dir> [--part=0/2] [--redo] [--only=<regular expression>]
//                                        needs node scripts/fetch-firered-model.mjs once
// rows: { id, file (48 kHz mono f32), or pack, start, n (16 kHz int16 in a file beside the list, make.py), res (true: the resonance too) }. A finished recording is left alone, so a run
// that broke off goes on where it was.
// -> <out>/<id>.json { seconds, detector, notes, points, looks: as session.mjs; raw: [[ms of sound, Hz]] what the pitch worker says before the page's rules (the network's line, or the
//    earlier detector's posts); vad: one character per 25 ms, 1 = the voice detector hears a voice, 0 = none, - = it does not know; hints: what the page tells the resonance network about
//    the voice, for answers.mjs }
//    <out>/<id>.page (v8) { states, shown, earlier }: for page.mjs, which makes the resonance row of them
import { register } from "node:module";
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readSync, renameSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { serialize } from "node:v8";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

if (process.env.SO_TAP !== "0") { // the oracle's module hooks without their tap; they read it when they load
  const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), ...process.argv.slice(2)], { stdio: "inherit", env: { ...process.env, SO_TAP: "0" } });
  process.exit(r.status ?? 1);
}
const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split(/=(.*)/s).slice(0, 2)));
const REPO = resolve(fileURLToPath(import.meta.url), "../../.."), SRC = resolve(arg.src), SR = 48000, HOP = 1200, ORIGIN = 1.7e12;
const [part, parts] = (arg.part ?? "0/1").split("/").map(Number);

register(new URL("../session-oracle/lib/hooks.mjs", import.meta.url));
// Workers get a `self` of their own (?w=<name>), the hook its base path.
register("data:text/javascript," + encodeURIComponent(`
import { readFileSync } from "node:fs"; import { fileURLToPath } from "node:url";
export async function load(url, c, next) {
  const w = /-worker\\.js\\?w=(\\w+)$/.exec(url)?.[1];
  if (!w && !/useAudioPipeline\\.js/.test(url)) return next(url, c);
  const text = readFileSync(fileURLToPath(url.split("?")[0]), "utf8");
  return { format: "module", shortCircuit: true, source: w ? text.replaceAll("self.", "globalThis.__self." + w + ".") : text.replaceAll("import.meta.env.BASE_URL", '"/Syrinx/"') };
}`));
const { M } = await import("../session-oracle/lib/react-mock.mjs");
const imp = (p) => import(pathToFileURL(resolve(p)).href), turn = () => new Promise((r) => { setImmediate(r); });

// ---- the clock: everything happens in the order of its time; what a worker still computes is waited for ----
const events = []; let clock = 0, count = 0, thinking = 0;
const at = (time, fn) => { const e = { time: Math.max(time, clock), id: ++count, fn }; events.push(e); return e.id; };
async function runUntil(end) {
  for (;;) {
    let i = -1;
    events.forEach((e, j) => { if (e.time <= end && (i < 0 || e.time < events[i].time || (e.time === events[i].time && e.id < events[i].id))) i = j; });
    if (i < 0) break;
    const [e] = events.splice(i, 1); clock = e.time; e.fn();
    do await turn(); while (thinking);
  }
  clock = end;
}
const cancel = (id) => { const i = events.findIndex((e) => e.id === id); if (i >= 0) events.splice(i, 1); };

// ---- the browser ----
const every = (fn, ms) => { let id; const h = { stop: () => cancel(id) }, go = () => { id = at(clock + ms, () => { go(); fn(); }); }; go(); return h; };
Object.defineProperty(globalThis, "performance", { value: { now: () => clock, timeOrigin: ORIGIN, mark() {}, measure() {} }, configurable: true, writable: true });
Date.now = () => ORIGIN + clock;
globalThis.AudioData = class {};
globalThis.MediaStreamTrackProcessor = class {
  constructor() {
    let first = true, end = null;
    this.readable = { getReader: () => ({
      read: () => (first ? (first = false, Promise.resolve({ done: false, value: { timestamp: 0, duration: 10000, sampleRate: SR, numberOfFrames: 480, numberOfChannels: 1, format: "f32-planar", copyTo() {}, close() {} } })) : new Promise((r) => { end = r; })),
      cancel: () => { end?.({ done: true }); },
    }) };
  }
};
const track = { stop() {}, addEventListener() {}, removeEventListener() {}, getSettings: () => ({}), label: "fake" }, stream = { getAudioTracks: () => [track], getTracks: () => [track] };
Object.defineProperty(globalThis, "navigator", { configurable: true, value: { userAgent: "node", mediaDevices: { getUserMedia: () => Promise.resolve(stream) } } });
globalThis.window = { location: { search: "" }, addEventListener() {}, removeEventListener() {}, dispatchEvent() {} };
globalThis.location = { href: "https://example.test/Syrinx/", search: "" };
globalThis.__self = {};
globalThis.MessageChannel = class { // net-worker.js: one chunk per task
  constructor() { this.port1 = { onmessage: null }; this.port2 = { postMessage: (data) => at(clock, () => this.port1.onmessage?.({ data })) }; }
};
// Files come from the disk, never from a host: the reading's reference values, the kernels, and a weight file by its name (the app's own loader checks its sha256).
const asked = new Set();
globalThis.fetch = async (url) => {
  const u = String(url), name = basename(u.split("?")[0]), f = u.startsWith("file:") ? fileURLToPath(u) : u.includes("resonance-lab/") ? join(SRC, "../public/resonance-lab", name) : /\.bin$/.test(name) ? join(arg.weights, name) : null;
  asked.add(name); if (!f || !existsSync(f)) return new Response(null, { status: 404 });
  return new Response(readFileSync(f));
};

// ---- the models ----
const ORT = join(REPO, "node_modules/onnxruntime-web/dist"), ort = await imp(join(ORT, "ort.wasm.bundle.min.mjs"));
ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = readFileSync(join(ORT, "ort-wasm-simd-threaded.wasm"));
const { LOCAL_MODEL_DIR } = await import("../firered/local-model.mjs");
const FV = await imp(join(SRC, "dsp/firered-vad.js")), file = (key) => readFileSync(join(LOCAL_MODEL_DIR, FV.FIRERED_MODEL.files.find((f) => f.key === key).name));
const onnx = await ort.InferenceSession.create(file("onnx"), { executionProviders: ["wasm"] }), cmvn = FV.parseKaldiCmvn(file("cmvn"));
const voiceModel = async () => { // a runner that is waited for
  const r = FV.createFireRedRunner(ort, onnx);
  return { cmvn, runner: { ...r, reset: () => r.reset(), async run(f) { thinking++; try { return await r.run(f); } finally { thinking--; } } } };
};
const HAS_NET = existsSync(join(SRC, "pitch-net/pitch-net.js"));
let netModel = null;
if (HAS_NET) {
  const { PITCH_NET } = await imp(join(SRC, "pitch-net/model.js")), { readPitchNet } = await imp(join(SRC, "pitch-net/pitch-net.js"));
  netModel = { module: await WebAssembly.compile(readFileSync(join(SRC, "net-kernel/pitch.wasm"))), net: readPitchNet(new Uint8Array(readFileSync(join(arg.weights, PITCH_NET.name))).buffer) };
}
const DIR = { dsp: "dsp", pitch: "dsp", resonance: "resonance", net: "resonance-net" }, HALF_WINDOW_MS = 40;

let made = 0; const round = (x, d = 100) => Math.round(x * d) / d;
export async function session(samples, res) {
  const n = Math.floor(samples.length / HOP), points = [], looks = [], detector = {}, notes = [], raw = [], vad = [], hints = [], page = { states: [], shown: [], earlier: [] };
  events.length = 0; clock = 0;
  const ready = {}, open = [], names = ["dsp", "pitch", ...(res ? ["resonance", ...(HAS_NET ? ["net"] : [])] : [])];
  for (const name of names) {
    const id = `${name}${++made}`, self = globalThis.__self[id] = {}, mod = await import(`${pathToFileURL(join(SRC, DIR[name], `${name}-worker.js`)).href}?w=${id}`);
    if (name === "pitch") { mod.setVadModelLoaderForTests(voiceModel); mod.setNetLoaderForTests?.(async () => netModel); }
    (ready[name] ??= []).push(self);
  }
  let t0 = null;
  globalThis.Worker = class {
    constructor(url) {
      this.name = /([a-z]+)-worker/.exec(String(url))[1]; this.real = ready[this.name]?.shift() ?? null; open.push(this);
      const posts = (m) => {
        if (this.gone) return;
        if (m.type === "pitch") {
          detector[m.detector ?? "ac"] = (detector[m.detector ?? "ac"] ?? 0) + 1;
          if (t0 !== null) {
            for (const q of m.line ?? [{ t: m.contextTime === null ? null : m.contextTime - HALF_WINDOW_MS / 1000, hz: m.pitch }]) if (q.t !== null) raw.push([round(1000 * q.t, 10), q.hz > 0 ? round(q.hz) : 0]);
            vad[Math.round((clock - t0) / 25) - 1] = m.vad ? (m.vad.voice ? "1" : "0") : "-";
          }
        } else if (m.type === "status" && ["ready", "error", "slow", "overloaded"].includes(m.status)) this.settled = m.status;
        if (/status|error|load/.test(m.type)) notes.push([Math.round(clock), this.name, m.type, m.status ?? m.behindS, m.message ?? m.reason ?? ""]);
        this.say(m, clock + (this.name === "pitch" ? 2.5 : 1));
      };
      if (this.real) this.real.postMessage = posts;
      let before = 0; this.say = (m, t = clock) => { const data = structuredClone(m); before = Math.max(before, t); at(before, () => this.onmessage?.({ data })); };
    }
    postMessage(m) {
      if (!this.real) return;
      if (m.port) { this.port = {}; this.real.onmessage({ data: { type: m.type, port: this.port } }); return; }
      if (this.name === "net" && m.type === "pitch-hint") { const { contextTime, voice, voiced, heard, own } = m; hints.push({ contextTime, voice, voiced, heard, own }); }
      const data = structuredClone(m); at(clock + 0.1, () => { if (!this.gone) this.real.onmessage({ data }); });
    }
    terminate() { this.gone = true; }
  };
  const real = { setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout, setInterval: globalThis.setInterval, clearInterval: globalThis.clearInterval };
  Object.assign(globalThis, { setTimeout: (fn, ms = 0) => at(clock + ms, fn), clearTimeout: cancel, setInterval: every, clearInterval: (h) => h?.stop() });
  M.refs = []; M.effects = []; M.state = null;
  const api = (await import(`${pathToFileURL(join(SRC, "audio/useAudioPipeline.js")).href}?g=${++made}`)).useAudioPipeline();
  for (const e of M.effects) { try { e(); } catch { /* needs a page */ } }
  api.setVoiceGateEnabled(true); api.setHeardAsEnabled(true); api.setPitchReader?.(true); api.setResonanceReader?.(true);
  const p = api.start(); for (let i = 0; i < 20; i++) await turn(); await p;
  await runUntil(clock + 5); // the models are there before the first sound, as on every visit but the first
  const waits = open.filter((w) => w.real && ["resonance", "net"].includes(w.name)), began = process.hrtime.bigint();
  while (waits.some((w) => !w.settled)) { await turn(); if (process.hrtime.bigint() - began > 60e9) throw new Error(`not ready: ${waits.filter((w) => !w.settled).map((w) => w.name)}; ${JSON.stringify(notes).slice(0, 500)}`); }
  await runUntil(clock + 400); t0 = clock + 5; const seen = new WeakSet(); let last = null;
  api.subscribeTrace(() => {
    const trace = api.pitchTraceRef.current, fresh = []; for (let i = trace.length - 1; i >= 0 && !seen.has(trace[i]); i--) { fresh.unshift(trace[i]); seen.add(trace[i]); }
    for (const q of fresh) points.push([round(q.time - ORIGIN - t0, 10), q.voiced && q.pitch !== null ? round(q.pitch) : 0, q.held && !(q.voiced && q.pitch !== null) ? 2 : !q.voiced || q.pitch === null ? 0 : q.held ? 2 : q.own === false ? 3 : 1, round(clock - t0, 10)]);
  });
  let was = null, before = null;
  const put = () => { // what the page's resonance row reads
    const now = api.resonanceRef.current, warp = (api.resonanceWarpRef ?? api.resonanceRef).current;
    if (now !== was) { was = now; page.shown.push([round(clock - t0, 10), now && structuredClone(now)]); }
    if (warp !== before) { before = warp; page.earlier.push([round(clock - t0, 10), warp && structuredClone(warp)]); }
  };
  if (res) api.subscribeResonance(put);
  const look = () => {
    const s = M.state; if (!s || s === last) return; last = s;
    const v = [round(s.pitchLevel ?? 0), round(s.steadiness ?? -1, 1000), (s.pitchVoiced ? 1 : 0) + (s.pitchHolding ? 2 : 0)], w = looks.at(-1); if (!w || v.some((x, i) => x !== w[i + 1])) looks.push([round(clock - t0, 10), ...v]);
    if (res) { const { voiced, holding, pitchVoiced, pitchHolding, voiceHeard, otherVoice, pitch, pitchLevel, intensity, resonanceStatus } = s; page.states.push([round(clock - t0, 10), { voiced, holding, pitchVoiced, pitchHolding, voiceHeard, otherVoice, pitch, pitchLevel, intensity, resonanceStatus }]); }
  };
  look(); put();
  for (let k = 0; k < n; k++) {
    const end = t0 + 25 * (k + 1), contextTime = ((k + 1) * HOP) / SR, sound = samples.slice(k * HOP, (k + 1) * HOP);
    for (const w of open) if (w.port) at(end + 0.5, () => { if (w.port) w.port.onmessage({ data: { buffer: sound.slice().buffer, contextTime, sentAt: ORIGIN + end } }); });
    await runUntil(end); look();
  }
  await runUntil(clock + 600); look(); api.stop(); await runUntil(clock + 500);
  Object.assign(globalThis, real); for (const id of Object.keys(globalThis.__self)) delete globalThis.__self[id];
  return { out: { seconds: n * 0.025, detector, notes, points, looks, raw, vad: Array.from({ length: n }, (_, k) => vad[k] ?? "-").join(""), ...(hints.length ? { hints } : {}) }, page };
}

// 16 -> 48 kHz: the filter of scipy.signal.resample_poly(x, 3, 1), as scripts/resonance/net-bench/gate.mjs
const TAPS = (() => { const i0 = (x) => { let s = 1, t = 1; for (let k = 1; k < 40; k++) { t *= (x / (2 * k)) ** 2; s += t; } return s; }, h = Float64Array.from({ length: 61 }, (_, n) => { const m = n - 30, a = (Math.PI * m) / 3; return (m ? Math.sin(a) / a : 1) * i0(5 * Math.sqrt(1 - (m / 30) ** 2)); }), s = h.reduce((p, q) => p + q, 0); return h.map((v) => (3 * v) / s); })();
function up3(x) { const y = new Float32Array(3 * x.length); for (let i = 0; i < y.length; i++) { let s = 0; for (let j = Math.max(0, Math.ceil((i - 30) / 3)); 3 * j <= i + 30 && j < x.length; j++) s += x[j] * TAPS[i - 3 * j + 30]; y[i] = s; } return y; }
function samplesOf(r) {
  if (!r.pack) { const b = readFileSync(r.file); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + 4 * Math.floor(b.length / 4))); }
  const b = Buffer.alloc(2 * r.n), fd = openSync(r.pack, "r"); readSync(fd, b, 0, b.length, 2 * r.start); closeSync(fd); return up3(Float32Array.from({ length: r.n }, (_, i) => b.readInt16LE(2 * i) / 32768));
}

const only = new RegExp(arg.only ?? ""), rows = arg.list.split(",").flatMap((f) => JSON.parse(readFileSync(f, "utf8")).map((r) => (r.pack ? { ...r, pack: resolve(dirname(f), r.pack) } : r))).filter((r) => only.test(r.id)).filter((_, i) => i % parts === part); mkdirSync(arg.out, { recursive: true });
let done = 0, sound = 0; const began = process.hrtime.bigint(), cpu = process.cpuUsage(), bad = [];
for (const r of rows) {
  const to = join(arg.out, `${r.id}.json`); if (existsSync(to) && !("redo" in arg)) continue;
  const { out, page } = await session(samplesOf(r), !!r.res);
  // a version that did not run what it should have run is no result
  const wrong = [netModel && !(out.detector.net > 0.9 * (out.detector.ac ?? 0)) && "no pitch network", !out.vad.includes("1") && !out.vad.includes("0") && "no voice detector", r.res && !page.shown.some(([, s]) => s) && "no resonance", r.res && HAS_NET && !page.shown.some(([, s]) => s?.reader === "net") && "no resonance network"].filter(Boolean);
  if (wrong.length) { bad.push(r.id); console.log("FAULT", r.id, wrong.join(", "), JSON.stringify(out.notes).slice(0, 600)); continue; }
  if (r.res) writeFileSync(join(arg.out, `${r.id}.page`), serialize(page));
  writeFileSync(`${to}.part`, JSON.stringify(out)); renameSync(`${to}.part`, to); done++; sound += out.seconds;
  if (done % 10 === 0) console.log(part, done, "of", rows.length, `${(sound / 60).toFixed(1)} min`);
}
const used = process.cpuUsage(cpu); console.log(`DONE ${done} of ${rows.length}, ${(sound / 60).toFixed(1)} min of sound, ${(Number(process.hrtime.bigint() - began) / 1e9).toFixed(0)} s, ${((used.user + used.system) / 1e3 / Math.max(1, sound)).toFixed(0)} ms of processor per second${bad.length ? `; ${bad.length} WITH A FAULT: ${bad.join(" ")}` : ""}; files read: ${[...asked].join(" ")}`);
process.exit(bad.length ? 3 : 0);
