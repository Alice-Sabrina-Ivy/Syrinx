// session.mjs — what a version of the app draws of a recording, without a browser: its REAL pitch worker (voice detector, pitch network, the wait, high pitches), its REAL DSP
// worker and its REAL useAudioPipeline hook (opening of the voice filter, room memory, own voice, silence gate, placing), in Node on a clock of its own, every message on time.
// Works for the live version (git archive origin/main src) as for this branch. After scripts/live-timing/same-session.mjs, which compares two versions message for message.
//
//   node scripts/line-truth/session.mjs --src=<src tree> --list=<rows.json: [{ id, file (48 kHz mono f32), lead? }]> --out=<dir> [--net=<weights.bin> | --net=off] [--part=0/2] [--redo]
//                                       needs node scripts/fetch-firered-model.mjs once
// lead: samples of silence before the recording, so that the 25 ms chunks fall as they fell on a page. Times count from the recording's first sample all the same.
// --net: the pitch network's weight file (default: <src>/../public/pitch-net/<the one model.js names>); a version without a network ignores it. off = the earlier detector draws.
// --posts=<dir>: what the pitch worker says is kept there, and read again by the next version instead of hearing the sound (four times as quick). Only for versions whose pitch worker
//      says the same: those that differ in what the page makes of it.
// -> <out>/<id>.json { seconds, detector: { net: 812, ac: 3 }, points: [[time, Hz or 0, kind, seen]], looks: [[time, level or 0, steadiness or -1, flags]] }
//    time: ms on the graph's clock with 0 = the moment the first sample was heard. kind: 1 = a reading, 2 = the value held over a dropout (nothing is drawn towards it), 3 = somebody
//    else's voice (grey), 0 = no voice. seen: when the point reached the graph. looks: every change of the numbers beside the graph; flags: 1 voiced, 2 holding.
import { register } from "node:module";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { deserialize, serialize } from "node:v8";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

if (process.env.SO_TAP !== "0") { // the oracle's module hooks without their tap; they read it when they load
  const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), ...process.argv.slice(2)], { stdio: "inherit", env: { ...process.env, SO_TAP: "0" } });
  process.exit(r.status ?? 1);
}
const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split(/=(.*)/s).slice(0, 2)));
const REPO = resolve(fileURLToPath(import.meta.url), "../../.."), SRC = resolve(arg.src ?? join(REPO, "src")), SR = 48000, HOP = 1200, ORIGIN = 1.7e12;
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
globalThis.fetch = () => Promise.reject(new Error("nothing is fetched here"));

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
let netModel = null;
if (arg.net !== "off" && existsSync(join(SRC, "pitch-net/pitch-net.js"))) {
  const { PITCH_NET } = await imp(join(SRC, "pitch-net/model.js")), { readPitchNet } = await imp(join(SRC, "pitch-net/pitch-net.js")), weights = arg.net ?? [SRC, REPO].map((d, i) => join(d, i ? "public" : "../public", PITCH_NET.dir, PITCH_NET.name)).find(existsSync);
  if (!weights) throw new Error(`no weight file ${PITCH_NET.name}: --net=<file> or --net=off`);
  netModel = { module: await WebAssembly.compile(readFileSync(join(SRC, "net-kernel/pitch.wasm"))), net: readPitchNet(new Uint8Array(readFileSync(weights)).buffer) };
}

let made = 0; const round = (x, d = 100) => Math.round(x * d) / d;
/** kept: the pitch worker's messages of an earlier run [[ms, message], ...]; keep: gets them */
export async function session(samples, { kept = null, keep = null } = {}) {
  const n = Math.floor(samples.length / HOP), points = [], looks = [], detector = {}, notes = [];
  events.length = 0; clock = 0;
  const ready = { dsp: [], pitch: [] }, open = [];
  for (const name of kept ? ["dsp"] : ["dsp", "pitch"]) {
    const id = `${name}${++made}`, self = globalThis.__self[id] = {}, mod = await import(`${pathToFileURL(join(SRC, `dsp/${name}-worker.js`)).href}?w=${id}`);
    if (name === "pitch") { mod.setVadModelLoaderForTests(voiceModel); mod.setNetLoaderForTests?.(async () => netModel); }
    ready[name].push(self);
  }
  globalThis.Worker = class {
    constructor(url) {
      this.name = /([a-z]+)-worker/.exec(String(url))[1]; this.real = ready[this.name]?.shift() ?? null; open.push(this);
      const posts = (m) => {
        if (this.gone) return;
        if (this.name === "pitch") keep?.push([clock, structuredClone(m)]);
        if (m.type === "pitch") detector[m.detector ?? "ac"] = (detector[m.detector ?? "ac"] ?? 0) + 1; else if (/status|error|load/.test(m.type)) notes.push([Math.round(clock), m.type, m.status ?? m.behindS, m.message ?? m.reason ?? ""]);
        this.say(m, clock + (this.name === "pitch" ? 2.5 : 1));
      };
      if (this.real) this.real.postMessage = posts;
      if (this.name === "pitch" && kept) { const next = (i) => { if (i < kept.length) at(kept[i][0], () => { posts(kept[i][1]); next(i + 1); }); }; next(0); }
      let before = 0; this.say = (m, t = clock) => { const data = structuredClone(m); before = Math.max(before, t); at(before, () => this.onmessage?.({ data })); };
    }
    postMessage(m) {
      if (!this.real) return;
      if (m.port) { this.port = {}; this.real.onmessage({ data: { type: m.type, port: this.port } }); return; }
      const data = structuredClone(m); at(clock + 0.1, () => { if (!this.gone) this.real.onmessage({ data }); });
    }
    terminate() { this.gone = true; }
  };
  const real = { setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout, setInterval: globalThis.setInterval, clearInterval: globalThis.clearInterval };
  Object.assign(globalThis, { setTimeout: (fn, ms = 0) => at(clock + ms, fn), clearTimeout: cancel, setInterval: every, clearInterval: (h) => h?.stop() });
  M.refs = []; M.effects = []; M.state = null;
  const api = (await import(`${pathToFileURL(join(SRC, "audio/useAudioPipeline.js")).href}?g=${++made}`)).useAudioPipeline();
  for (const e of M.effects) { try { e(); } catch { /* needs a page */ } }
  api.setVoiceGateEnabled(true); api.setHeardAsEnabled(true); api.setPitchReader?.(arg.net !== "off");
  const p = api.start(); for (let i = 0; i < 20; i++) await turn(); await p;
  await runUntil(clock + 400); // the models are there before the first sound, as on every visit but the first
  const t0 = clock + 5, seen = new WeakSet(); let last = null;
  api.subscribeTrace(() => {
    const trace = api.pitchTraceRef.current, fresh = []; for (let i = trace.length - 1; i >= 0 && !seen.has(trace[i]); i--) { fresh.unshift(trace[i]); seen.add(trace[i]); }
    for (const q of fresh) points.push([round(q.time - ORIGIN - t0, 10), q.voiced && q.pitch !== null ? round(q.pitch) : 0, q.held && !(q.voiced && q.pitch !== null) ? 2 : !q.voiced || q.pitch === null ? 0 : q.held ? 2 : q.own === false ? 3 : 1, round(clock - t0, 10)]);
  });
  const look = () => { const s = M.state; if (!s || s === last) return; last = s; const v = [round(s.pitchLevel ?? 0), round(s.steadiness ?? -1, 1000), (s.pitchVoiced ? 1 : 0) + (s.pitchHolding ? 2 : 0)], w = looks.at(-1); if (!w || v.some((x, i) => x !== w[i + 1])) looks.push([round(clock - t0, 10), ...v]); };
  for (let k = 0; k < n; k++) {
    const end = t0 + 25 * (k + 1), contextTime = ((k + 1) * HOP) / SR, sound = samples.slice(k * HOP, (k + 1) * HOP);
    for (const w of open) if (w.port) at(end + 0.5, () => { if (w.port) w.port.onmessage({ data: { buffer: sound.slice().buffer, contextTime, sentAt: ORIGIN + end } }); });
    await runUntil(end); look();
  }
  await runUntil(clock + 600); look(); api.stop(); await runUntil(clock + 500);
  Object.assign(globalThis, real); for (const id of Object.keys(globalThis.__self)) delete globalThis.__self[id];
  return { seconds: n * 0.025, detector, notes, points, looks };
}

const rows = JSON.parse(readFileSync(arg.list, "utf8")).filter((_, i) => i % parts === part); mkdirSync(arg.out, { recursive: true }); if (arg.posts) mkdirSync(arg.posts, { recursive: true });
let done = 0, sound = 0; const began = process.hrtime.bigint(), cpu = process.cpuUsage();
for (const r of rows) {
  const to = join(arg.out, `${r.id}.json`); if (existsSync(to) && !("redo" in arg)) continue;
  const b = readFileSync(r.file), x = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + 4 * Math.floor(b.length / 4))), lead = r.lead ?? 0, y = new Float32Array(lead + x.length); y.set(x, lead);
  const said = arg.posts && join(arg.posts, `${r.id}.bin`), kept = said && existsSync(said) ? deserialize(readFileSync(said)) : null, keep = said && !kept ? [] : null;
  const s = await session(y, { kept, keep }); if (keep) { writeFileSync(`${said}.part`, serialize(keep)); renameSync(`${said}.part`, said); } if (lead) for (const [q, i] of [[s.points, 0], [s.points, 3], [s.looks, 0]]) for (const v of q) v[i] = round(v[i] - (1000 * lead) / SR, 10);
  if (netModel && !(s.detector.net > 0.9 * (s.detector.ac ?? 0))) console.log("NO NETWORK", r.id, JSON.stringify(s.detector), JSON.stringify(s.notes).slice(0, 600));
  writeFileSync(`${to}.part`, JSON.stringify(s)); renameSync(`${to}.part`, to); done++; sound += s.seconds;
  if (done % 10 === 0) console.log(part, done, "of", rows.length, `${(sound / 60).toFixed(1)} min`);
}
const used = process.cpuUsage(cpu); console.log(`DONE ${done} of ${rows.length}, ${(sound / 60).toFixed(1)} min of sound, ${(Number(process.hrtime.bigint() - began) / 1e9).toFixed(0)} s, ${((used.user + used.system) / 1e3 / Math.max(1, sound)).toFixed(0)} ms of processor per second`);
process.exit(0);
