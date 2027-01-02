// takes.mjs — sentences of public people, said into Voice Shaper in a made-up room, through the app's own code: the REAL pitch worker with both its networks, the REAL hook and the REAL listen.js, in Node on a
// clock of their own. What listen.js keeps of each, with the moment at which the clean sentence began in it: for count.mjs.
//
//   node scripts/voice-preview/lead/takes.mjs --list=<json: [{ key, pack, spk, sex, start, n }]> --pack=<48 kHz mono i16> --out=<folder> [--rooms=still,35,25,15,esc35,esc25] [--noise=<folder with rooms.json, rooms.i16>]
//        [--packs=vctk24,ears] [--each=6] [--shard=0/4]        needs node scripts/fetch-net-weights.mjs and node scripts/fetch-firered-model.mjs
//
// A number is a room of made-up hiss, so many dB under the sentence's loud parts; esc..: one that was recorded (ESC-50); still: hiss 80 dB under them, and what the recording itself has.
// A person says their sentences one after the other, in one session per room, a second and a half apart at least.
// The rule needs to know where the first voice is heard in a take; the app does not (the rule was not taken), so it is added to listen.js as that is loaded here.
// "Began": the first 10 ms of the clean recording that lie less than 35 dB under its loud parts (the level that one in ten of them has), with the next 10 ms; and the same with 45 dB, where the recording itself is stiller than 50.
import { register } from "node:module";
import { closeSync, mkdirSync, openSync, readFileSync, readSync, writeFileSync } from "node:fs";
import os from "node:os";
import { basename, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

if (process.env.SO_TAP !== "0") { const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), ...process.argv.slice(2)], { stdio: "inherit", env: { ...process.env, SO_TAP: "0" } }); process.exit(r.status ?? 1); } // (the oracle's module hooks without their tap)
os.setPriority(os.constants.priority.PRIORITY_LOW);
const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split(/=(.*)/s).slice(0, 2))), REPO = resolve(import.meta.dirname, "../../.."), SR = 48000, CHUNK = 1200, HOP = 480, [shard, shards] = (arg.shard ?? "0/1").split("/").map(Number), ROOMS = (arg.rooms ?? "still,35,25,15").split(","), EACH = Number(arg.each ?? 99);
register(new URL("../../session-oracle/lib/hooks.mjs", import.meta.url));
register("data:text/javascript," + encodeURIComponent(`import { readFileSync } from "node:fs"; import { fileURLToPath } from "node:url";
export async function load(url, c, next) { const w = /-worker\\.js\\?w=(\\w+)$/.exec(url)?.[1]; if (/voice-preview\\/listen\\.js$/.test(url)) { const text = readFileSync(fileURLToPath(url), "utf8"), more = text.replace("seconds, voicedS, pts:", "seconds, voicedS, from: first - start, pts:"); if (more === text) throw new Error("listen.js has changed: where does the first voice stand in a take?"); return { format: "module", shortCircuit: true, source: more }; } if (!w && !/useAudioPipeline\\.js/.test(url)) return next(url, c); const text = readFileSync(fileURLToPath(url.split("?")[0]), "utf8"); return { format: "module", shortCircuit: true, source: w ? text.replaceAll("self.", "globalThis.__self." + w + ".") : text.replaceAll("import.meta.env.BASE_URL", '"/Syrinx/"') }; }`));
const imp = (p) => import(pathToFileURL(resolve(REPO, p)).href), { M } = await import("../../session-oracle/lib/react-mock.mjs"), turn = () => new Promise((r) => { setImmediate(r); });

// ---- the clock, as in ../../live-timing/same-session.mjs
const events = []; let clock = 0, count = 0, thinking = 0;
const at = (time, fn) => { const e = { time: Math.max(time, clock), id: ++count, fn }; events.push(e); return e.id; }, cancel = (id) => { const i = events.findIndex((e) => e.id === id); if (i >= 0) events.splice(i, 1); };
async function runUntil(end) {
  for (;;) {
    let i = -1; events.forEach((e, j) => { if (e.time <= end && (i < 0 || e.time < events[i].time || (e.time === events[i].time && e.id < events[i].id))) i = j; });
    if (i < 0) break;
    const [e] = events.splice(i, 1); clock = e.time; e.fn();
    do await turn(); while (thinking);
  }
  clock = end;
}
const every = (fn, ms) => { let id; const h = { stop: () => cancel(id) }, go = () => { id = at(clock + ms, () => { go(); fn(); }); }; go(); return h; }, ORIGIN = 1.7e12;
Object.defineProperty(globalThis, "performance", { value: { now: () => clock, timeOrigin: ORIGIN, mark() {}, measure() {} }, configurable: true, writable: true }); Date.now = () => ORIGIN + clock;
globalThis.AudioData = class {};
globalThis.MediaStreamTrackProcessor = class { constructor() { let first = true, end = null; this.readable = { getReader: () => ({ read: () => (first ? (first = false, Promise.resolve({ done: false, value: { timestamp: 0, duration: 10000, sampleRate: SR, numberOfFrames: 480, numberOfChannels: 1, format: "f32-planar", copyTo() {}, close() {} } })) : new Promise((r) => { end = r; })), cancel: () => { end?.({ done: true }); } }) }; } };
const track = { stop() {}, addEventListener() {}, removeEventListener() {}, getSettings: () => ({}), label: "made up" };
Object.defineProperty(globalThis, "navigator", { configurable: true, value: { userAgent: "node", mediaDevices: { getUserMedia: () => Promise.resolve({ getAudioTracks: () => [track], getTracks: () => [track] }) } } });
globalThis.window = { location: { search: "" }, addEventListener() {}, removeEventListener() {}, dispatchEvent() {} }; globalThis.location = { href: "https://example.test/Syrinx/", search: "" }; globalThis.__self = {};
globalThis.fetch = async (url) => { const u = String(url), own = new URL(u, location.href), [, net] = /syrinx-(pitch-net|resonance-net)\/resolve\//.exec(u) ?? []; return new Response(readFileSync(u.startsWith("file:") ? fileURLToPath(u) : join(REPO, "public", net ? `${net}/${basename(own.pathname)}` : own.pathname.replace("/Syrinx/", "")))); };
globalThis.MessageChannel = class { constructor() { const a = this.port1 = { close() {} }, b = this.port2 = { close() {} }; a.postMessage = (data) => at(clock, () => b.onmessage?.({ data })); b.postMessage = (data) => at(clock, () => a.onmessage?.({ data })); } };
Object.assign(globalThis, { setTimeout: (fn, ms = 0) => at(clock + ms, fn), clearTimeout: cancel, setInterval: every, clearInterval: (h) => h?.stop() });

const ORT = join(REPO, "node_modules/onnxruntime-web/dist"), ort = await imp(join(ORT, "ort.wasm.bundle.min.mjs")); ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = readFileSync(join(ORT, "ort-wasm-simd-threaded.wasm"));
const { LOCAL_MODEL_DIR } = await import("../../firered/local-model.mjs"), FV = await imp("src/dsp/firered-vad.js"), model = (key) => readFileSync(join(LOCAL_MODEL_DIR, FV.FIRERED_MODEL.files.find((f) => f.key === key).name)), detector = await ort.InferenceSession.create(model("onnx"), { executionProviders: ["wasm"] }), cmvn = FV.parseKaldiCmvn(model("cmvn"));
const loader = async () => { const r = FV.createFireRedRunner(ort, detector); return { cmvn, runner: { ...r, reset: () => r.reset(), async run(f) { thinking++; try { return await r.run(f); } finally { thinking--; } } } }; };
const { setVoicePreviewCapture } = await imp("src/voice-preview/bridge.js"), { listen } = await imp("src/voice-preview/listen.js");

// ---- a session: the hook with its pitch worker, and somebody who says one sentence after the other
let made = 0;
async function session() {
  events.length = 0; clock = 0; const id = `pitch${++made}`, self = globalThis.__self[id] = {}, worker = await import(`${pathToFileURL(join(REPO, "src/dsp/pitch-worker.js")).href}?w=${id}`); worker.setVadModelLoaderForTests(loader);
  let real = null, port = null, ear = null, told = {}, gone = false;
  globalThis.Worker = class {
    constructor(url) { if (/pitch-worker/.test(String(url)) && !real) { real = this; self.postMessage = (m) => { if (["net-status", "vad-status"].includes(m.type)) told[m.type] = m.status; const data = structuredClone(m); at(clock + 2.5, () => { if (!gone) this.onmessage?.({ data }); }); }; } }
    postMessage(m) { if (this !== real) return; if (m.port) { port = {}; self.onmessage({ data: { type: m.type, port } }); return; } const data = structuredClone(m); at(clock + 0.1, () => self.onmessage({ data })); }
    terminate() { if (this === real) gone = true; }
  };
  M.refs = []; M.effects = []; M.state = null;
  const api = (await import(`${pathToFileURL(join(REPO, "src/audio/useAudioPipeline.js")).href}?g=${made}`)).useAudioPipeline(); for (const e of M.effects) { try { e(); } catch { /* needs a page */ } }
  api.setVoiceGateEnabled(true); api.setHeardAsEnabled(false); api.setPitchReader(true); const p = api.start(); for (let i = 0; i < 20; i++) await turn(); await p; await runUntil(clock + 5);
  while (["net-status", "vad-status"].some((t) => (told[t] ?? "loading") === "loading")) await turn();
  if (!["net-status", "vad-status"].every((t) => told[t] === "ready")) throw new Error(`not loaded: ${JSON.stringify(told)}`);
  setVoicePreviewCapture({ sampleRate: SR, connect: () => (ear = { close() {} }), disconnect() { ear = null; } }); // (its own sound, chunk by chunk, on this clock)
  let k = 0; const t0 = clock;
  return {
    get heard() { return k * CHUNK; }, listen,
    async hear(x) { const end = t0 + 25 * (k + 1), contextTime = ((k + 1) * CHUNK) / SR; k++; at(end + 0.5, () => { port.onmessage({ data: { buffer: x.slice().buffer, contextTime } }); ear?.onmessage?.({ data: { buffer: x.slice().buffer, contextTime } }); }); await runUntil(end); },
    async stop() { api.stop(); await runUntil(clock + 100); delete globalThis.__self[id]; },
  };
}

// ---- rooms and sentences
const list = JSON.parse(readFileSync(arg.list, "utf8")).filter((r) => r.hold !== 1 && (!arg.packs || arg.packs.split(",").includes(r.pack))), by = new Map(); for (const r of list) { const k = `${r.pack}:${r.spk}`; if (!by.has(k)) by.set(k, []); if (by.get(k).length < EACH) by.get(k).push(r); }
const file = openSync(arg.pack, "r"), noise = arg.noise ? { rows: JSON.parse(readFileSync(join(arg.noise, "rooms.json"), "utf8")), pcm: readFileSync(join(arg.noise, "rooms.i16")) } : null;
const from16 = (b) => Float32Array.from({ length: b.length >> 1 }, (_, i) => b.readInt16LE(2 * i) / 32768), read = ({ start, n }) => { const b = Buffer.alloc(2 * n); readSync(file, b, 0, b.length, 2 * start); return from16(b); };
const levels = (x) => Array.from({ length: Math.floor(x.length / HOP) }, (_, j) => { let s = 0; for (let i = j * HOP; i < (j + 1) * HOP; i++) s += x[i] * x[i]; return 10 * Math.log10(s / HOP + 1e-12); }), pct = (l, p) => [...l].sort((a, b) => a - b)[Math.floor(p * (l.length - 1))];
const begins = (e, under, loud) => { const j = e.findIndex((v, i) => v > loud - under && e[i + 1] > loud - under); return j < 0 ? null : (j * HOP) / SR; };
const chance = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }, number = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

mkdirSync(arg.out, { recursive: true }); const rows = [], out = openSync(join(arg.out, `takes-${shard}.i16`), "w"); let wrote = 0, seconds = 0;
const { writeSync } = await import("node:fs"), people = [...by].filter((_, i) => i % shards === shard), begun = process.hrtime.bigint();
for (const [who, said] of people) for (const room of ROOMS) {
  const s = await session(), r = chance(number(who + room)), rec = /^esc/.test(room), under = room === "still" ? 80 : Number(room.replace("esc", "")), piece = rec ? noise.rows[Math.floor(r() * noise.rows.length)] : null, loop = piece && from16(noise.pcm.subarray(2 * piece.start, 2 * (piece.start + piece.n))); let y = 0, n = Math.floor(r() * 1e5);
  const loopDb = loop && 10 * Math.log10(loop.reduce((a, v) => a + v * v, 0) / loop.length), hush = (db) => { if (loop) return loop[n++ % loop.length] * 10 ** ((db - loopDb) / 20); y = 0.9 * y + r() - 0.5; return 1.5 * y * 10 ** (db / 20); }, level = pct(levels(read(said[0])), 0.9) - under;
  const still = async (sec) => { for (let i = 0; i < Math.round(sec * 40); i++) await s.hear(Float32Array.from({ length: CHUNK }, () => hush(level))); };
  await still(2);
  for (const q of said) {
    const x = read(q), e = levels(x), loud = pct(e, 0.9), own = e.filter((v) => v > -115).sort((a, b) => a - b), floor = own[Math.floor(0.03 * own.length)] - loud, on = begins(e, 35, loud), on45 = floor < -50 ? begins(e, 45, loud) : null, ear = s.listen(), stream = []; let over = null; ear.result.then((v) => { over = v; });
    const first = s.heard, hear = async (c) => { stream.push(c); await s.hear(c); }, pause = Math.round((1 + r()) * 40); for (let i = 0; i < pause; i++) await hear(Float32Array.from({ length: CHUNK }, () => hush(loud - under)));
    const begin = s.heard - first; for (let i = 0; i + CHUNK <= x.length; i += CHUNK) await hear(Float32Array.from({ length: CHUNK }, (_, j) => x[i + j] + hush(loud - under)));
    for (let i = 0; i < 160 && !over; i++) await hear(Float32Array.from({ length: CHUNK }, () => hush(loud - under)));
    const row = { key: q.key, pack: q.pack, spk: q.spk, sex: q.sex, hz: q.hz, room, kind: piece?.kind ?? null, why: over ? over.why : "never over", floor: +floor.toFixed(1) }; rows.push(row);
    if (!over) { ear.cancel(); continue; } if (!over.take) continue;
    const { take } = over, same = (i, from = 0) => take.pcm[from] === stream[i][0] && take.pcm[from + 7] === stream[i][7] && take.pcm[from + CHUNK - 1] === stream[i][CHUNK - 1], where = stream.findIndex((_, i) => same(i)); // (the piece of sound that was on its way as it began to listen is the take's, too: then that one is first, and where is -1)
    if (where < 0 && !same(0, CHUNK)) throw new Error(`${q.key}, ${room}: the take is not a piece of what was said`);
    const b = Buffer.alloc(2 * take.pcm.length); take.pcm.forEach((v, i) => b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(32768 * v))), 2 * i)); writeSync(out, b); const t0 = (begin - where * CHUNK) / SR; seconds += take.seconds;
    Object.assign(row, { start: wrote, n: take.pcm.length, on: +(t0 + on).toFixed(3), on45: on45 === null ? null : +(t0 + on45).toFixed(3), pts: take.pts.map((p) => [+p.t.toFixed(4), +p.hz.toFixed(1)]), from: take.from, zero: +t0.toFixed(4), clean: e.slice(0, Math.max(0, Math.ceil((take.pts[0].t + 0.3 - t0) * 100))).map((v) => Math.round(v - loud)) }); // (zero, clean: where the clean recording begins in the take, and how loud every 10 ms of it is, dB, against its loud parts)
     wrote += take.pcm.length;
  }
  await s.stop();
}
closeSync(out); closeSync(file); writeFileSync(join(arg.out, `takes-${shard}.json`), JSON.stringify(rows));
console.log(`${rows.length} sentences, ${rows.filter((r) => r.n).length} takes, ${(seconds / 60).toFixed(1)} min, in ${(Number(process.hrtime.bigint() - begun) / 1e9).toFixed(0)} s`); process.exit(0);
