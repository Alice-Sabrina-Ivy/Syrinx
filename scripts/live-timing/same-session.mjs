// same-session.mjs — do two versions of the app give the same live session? For changes that must not change anything the user sees.
//
// The REAL pitch worker (with the real FireRedVAD model), the REAL DSP worker and the REAL useAudioPipeline hook, from start() on, in Node on a
// clock of their own: 25 ms chunks go in, every message has a delivery time. For each stream and each way of arriving (on time; pitch late by up to
// 0.6 s; the page stuck for up to 0.9 s and then everything at once, with Mic off and on again half way; on time with the voice gate off) both
// versions run, and everything that comes out is compared in order: the workers' posts, the messages the hook sends to its workers, every state,
// every point and tip of the pitch graph, every recorded frame, what the "Likely heard as" pool and its warning are fed.
// Fields only the newer version has are listed in NEW and checked on their own. What only heldLine.js draws counts as hidden, as the older version has it.
// --reader=ac (default): the session of the earlier readers. --reader=net: of the two networks, both real, from the weight files in public/ (node
// scripts/fetch-net-weights.mjs), with everything the page is told of the resonance; --reader=none: the networks are asked for and cannot be loaded.
//
//   git archive <old revision> src | tar -x -C build/trees/old
//   node scripts/live-timing/same-session.mjs --base=build/trees/old/src [--head=src] --list=<json: [{ id, file }], 48 kHz mono f32> [--sec=20]
//        [--shard=0/4] [--reader=ac|net|none]          needs node scripts/fetch-firered-model.mjs once
// --frames=<folder>: compares nothing; what a recording of each stream of the list keeps (the head version, on time), for session-figures.mjs.
import { register } from "node:module";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { basename, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";

if (process.env.SO_TAP !== "0") { // the oracle's module hooks without their tap; they read it when they load
  const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), ...process.argv.slice(2)], { stdio: "inherit", env: { ...process.env, SO_TAP: "0" } });
  process.exit(r.status ?? 1);
}
const arg = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split(/=(.*)/s).slice(0, 2)));
const REPO = resolve(fileURLToPath(import.meta.url), "../../.."), SR = 48000, HOP = 1200, SEC = +(arg.sec ?? 20), ORIGIN = 1.7e12;
const NET = arg.reader === "net", NAMES = NET ? ["dsp", "pitch", "net"] : ["dsp", "pitch"], PLACE = { dsp: "dsp", pitch: "dsp", net: "resonance-net" };
const [shard, shards] = (arg.shard ?? "0/1").split("/").map(Number);
const LOADS = { pitch: ["net-status", "vad-status"], net: ["status"] }; // what a worker says of the models it loads
const NEW = { messages: ["load", "mic", "net-status"], pitch: ["line", "detector", "levelDb", "own", "clock"], state: ["epoch", "micCut", "canSaveLastMinute", "pitchDetector", "pitchNetStatus", "pitchNetReason", "line", "steadinessHz", "startError"], point: ["level", "heardLevel"], hint: ["own"], net: ["rough"] };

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

// ---- the clock: everything happens in order of its time; what a worker still computes is waited for ----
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
globalThis.fetch = NET ? async (url) => { // the kernels of each version, the weight files of this checkout
  const u = String(url), own = new URL(u, location.href), [, net] = /syrinx-(pitch-net|resonance-net)\/resolve\//.exec(u) ?? [];
  const file = u.startsWith("file:") ? fileURLToPath(u) : join(REPO, "public", net ? `${net}/${basename(own.pathname)}` : own.pathname.replace("/Syrinx/", ""));
  return new Response(readFileSync(file));
} : () => Promise.reject(new Error("nothing is fetched here"));
if (NET) globalThis.MessageChannel = class { constructor() { const a = this.port1 = {}, b = this.port2 = {}; a.postMessage = (data) => at(clock, () => b.onmessage?.({ data })); b.postMessage = (data) => at(clock, () => a.onmessage?.({ data })); } }; // on the clock too

// ---- the voice detector's model ----
const ORT = join(REPO, "node_modules/onnxruntime-web/dist"), ort = await imp(join(ORT, "ort.wasm.bundle.min.mjs"));
ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = readFileSync(join(ORT, "ort-wasm-simd-threaded.wasm"));
const { LOCAL_MODEL_DIR } = await import("../firered/local-model.mjs");

async function tree(src) {
  const FV = await imp(join(src, "dsp/firered-vad.js")), file = (key) => readFileSync(join(LOCAL_MODEL_DIR, FV.FIRERED_MODEL.files.find((f) => f.key === key).name));
  const session = await ort.InferenceSession.create(file("onnx"), { executionProviders: ["wasm"] }), cmvn = FV.parseKaldiCmvn(file("cmvn"));
  const model = async () => { // a runner that is waited for
    const r = FV.createFireRedRunner(ort, session);
    return { cmvn, runner: { ...r, reset: () => r.reset(), async run(f) { thinking++; try { return await r.run(f); } finally { thinking--; } } } };
  };
  return { src: resolve(src), model, level: (await imp(join(src, "utils/pitchLevel.js"))).pitchLevelAt };
}
const base = arg.frames ? null : await tree(arg.base), head = await tree(arg.head ?? join(REPO, "src"));

// ---- how messages arrive ----
const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const text = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
function arrival(way, seed) {
  const r = rng(seed);
  if (way === "late") {
    let left = 0, extra = 0;
    return { chunk: (t) => t, post: (name, t) => { if (name === "net") return t + 4; if (name !== "pitch") return t + 1 + 3 * r(); if (--left < 0) { left = 10 + 50 * r(); extra = r() < 0.55 ? 3 * r() : r() < 0.1 ? 600 : 15 + 165 * r(); } return t + 2 + extra; }, page: (t) => t };
  }
  if (way === "stuck") {
    const holes = []; for (let t = 1500; t < 60000; t += 1500 + 2500 * r()) holes.push([t, t += 200 + 700 * r()]);
    const free = (t) => holes.find(([a, b]) => t >= a && t < b)?.[1] ?? t;
    return { chunk: free, post: (name, t) => t + (name === "pitch" ? 2.5 : 1), page: free, micOff: (t) => holes.find(([a]) => a > t)[1] + 1 }; // a second's messages on their way
  }
  return { chunk: (t) => t, post: (name, t) => (name === "net" ? t + 4 : t + (name === "pitch" ? 2.5 : 1) + 0.5 * r()), page: (t) => t };
}

let made = 0;
async function session(app, samples, way, seed) {
  const out = [], log = (kind, v) => { out.push([kind, structuredClone(v)]); }, when = arrival(way, seed), n = Math.floor(samples.length / HOP);
  events.length = 0; clock = 0;
  // Workers: the two real ones ready before start(), the others say what a script tells them to.
  const ready = { dsp: [], pitch: [], net: [] }, open = [];
  let held = null; // The networks load in the PC's own time, while the session's clock stands: what the workers say meanwhile, delivered worker by worker afterwards.
  for (let k = 0; k < (way === "stuck" ? 2 : 1); k++) for (const name of NAMES) {
    const id = `${name}${++made}`, self = globalThis.__self[id] = {};
    const mod = await import(`${pathToFileURL(join(app.src, `${PLACE[name]}/${name}-worker.js`)).href}?w=${id}`);
    if (name === "pitch") mod.setVadModelLoaderForTests(app.model);
    ready[name].push(self);
  }
  globalThis.Worker = class {
    constructor(url) {
      this.name = /([a-z]+)-worker/.exec(String(url))[1]; this.real = ready[this.name]?.shift() ?? null; open.push(this);
      this.told = {};
      if (this.real) this.real.postMessage = (m) => { if (this.gone) return; if (LOADS[this.name]?.includes(m.type)) this.told[m.type] = m.status; if (held) held.push([this, m]); else this.tell(m); };
      this.tell = (m) => { if (NEW.messages.includes(m.type)) this.onmessage?.({ data: m }); else this.say(m, when.post(this.name, clock)); }; // the new ones must not move the others' times
      let before = 0; this.say = (m, t = clock) => { const data = structuredClone(m); if (this.real && data.type !== "wav") log(`${this.name} says`, data); before = Math.max(before, when.page(t)); at(before, () => this.onmessage?.({ data })); };
    }
    postMessage(m) {
      if (!this.real) { if (m.type === "pitch-hint") log(`to ${this.name}`, m); return; }
      if (m.port) { this.port = {}; this.real.onmessage({ data: { type: m.type, port: this.port } }); return; }
      if (m.type === "pitch-hint") log(`to ${this.name}`, m);
      const data = structuredClone(m); at(clock + 0.1, () => { if (!this.gone) this.real.onmessage({ data }); });
    }
    terminate() { this.gone = true; }
  };
  const real = { setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout, setInterval: globalThis.setInterval, clearInterval: globalThis.clearInterval };
  Object.assign(globalThis, { setTimeout: (fn, ms = 0) => at(clock + ms, fn), clearTimeout: cancel, setInterval: every, clearInterval: (h) => h?.stop() });
  M.refs = []; M.effects = []; M.state = null;
  const api = (await import(`${pathToFileURL(join(app.src, "audio/useAudioPipeline.js")).href}?g=${++made}`)).useAudioPipeline();
  for (const e of M.effects) { try { e(); } catch { /* needs a page */ } }
  api.setVoiceGateEnabled(way !== "gate off"); api.setHeardAsEnabled(true); api.setPitchReader?.(arg.reader === "net" || arg.reader === "none"); if (NET) { api.setResonanceReader(true); api.subscribeResonance(() => log("resonance", api.resonanceRef.current)); }
  const spy = (o, name, m) => { const f = o[m].bind(o); o[m] = (...a) => { log(name, a); return f(...a); }; };
  spy(api.heardAsRef.current, "pool", "addPitch"); spy(api.pitchOnlyRef.current, "warning", "addPitch"); spy(api.pitchOnlyRef.current, "warning resonance", "noteResonance");
  const seen = new WeakSet(); let last = null;
  api.subscribeTrace(() => {
    const trace = api.pitchTraceRef.current, fresh = []; for (let i = trace.length - 1; i >= 0 && !seen.has(trace[i]); i--) { fresh.unshift(trace[i]); seen.add(trace[i]); }
    for (const p of fresh) log("point", app === head ? { ...p, readouts: p.voiced ? app.level(trace, p.time) : null } : p);
    log("graph", { length: trace.length, tip: api.pitchTipRef.current, gate: api.dspGateRef.current });
  });
  api.frameCallbackRef.current = (f) => log("frame", arg.frames ? { timestampMs: Math.round(clock), ...f } : f);
  const states = () => { if (M.state !== last) { last = M.state; log("state", last); } };
  const say = (name, m) => open.findLast((w) => w.name === name && !w.gone)?.say(m);

  const loaded = async () => {
    held = []; await runUntil(clock + 5);
    while (open.some((w) => !w.gone && LOADS[w.name]?.some((t) => (w.told[t] ?? "loading") === "loading"))) await turn();
    const said = held.sort(([a], [b]) => open.indexOf(a) - open.indexOf(b)); held = null;
    for (const [w, m] of said) if (!w.gone) w.tell(m);
  };
  const go = async () => { const p = api.start(); for (let i = 0; i < 20; i++) await turn(); await p; if (NET) await loaded(); states(); };
  await go();
  let t0 = clock + 5, first = 0; const off = when.micOff?.(12.5 * n) ?? Infinity, half = Math.floor((off - t0) / 25);
  for (let k = 0; k < n; k++) {
    if (k === half) { // Mic off with everything still on its way, and on again: a new audio clock, new workers
      await runUntil(off); const late = events.length; api.stop(); for (const w of open) w.port = null; states(); if (late > 10) log("stopped with messages under way", late); await go(); t0 = clock + 5; first = k; log("started again", k);
    }
    const end = t0 + 25 * (k + 1 - first), contextTime = ((k + 1 - first) * HOP) / SR, sound = samples.slice(k * HOP, (k + 1) * HOP);
    for (const w of open) if (w.port) at(when.chunk(end) + 0.5, () => { if (w.port) w.port.onmessage({ data: { buffer: sound.slice().buffer, contextTime } }); });
    if (k % 8 === 0) at(end + 3, () => say("resonance", k ? { type: "state", u: Math.sin(k / 90), raw: 0, n: k, fill: 1, voicedS: k / 40, clamp: 0, verdict: k % 400 > 360 ? "sustained" : "ok", startU: 0.1, narrowband: { on: false } } : { type: "status", status: "ready" }));
    if (k % 18 === 0) at(end + 4, () => say("gender", { type: "score", score: 50, confidence: 0.5, ts: ORIGIN + clock, logit: Math.cos(k / 50), audioMs: contextTime * 1000, spanId: 1, mode: "speech" }));
    await runUntil(end); states();
  }
  await runUntil(clock + 1500); states(); api.stop(); states(); await runUntil(clock + 1500); states();
  Object.assign(globalThis, real); for (const id of Object.keys(globalThis.__self)) delete globalThis.__self[id];
  return out;
}

/** The newer version's fields say what they must; without them the rest has to be the same. */
function known(out, samples) {
  const restart = out.find(([k]) => k === "started again")?.[1]; let lastChunk = -1, shift = 0;
  const bad = [], drop = (o, names) => { for (const k of names) delete o[k]; };
  if (out.some(([k, v]) => k === "state" && "steadinessHz" in v && (v.steadiness === null) !== (v.steadinessHz === null))) bad.push("steadinessHz without steadiness, or the other way round");
  const heads = [...out.filter(([k, v]) => k === "state" && v.epoch > 0).map(([, v]) => v.epoch)];
  if (heads.some((e, i) => i && e < heads[i - 1])) bad.push("epoch falls");
  for (const [kind, v] of out) {
    if (kind === "pitch says" && v.type === "pitch") {
      const [l] = v.line, k = Math.round((v.contextTime * SR) / HOP) - 1;
      if (!NET && (v.line.length !== 1 || l.hz !== v.pitch || l.conf !== v.confidence || l.t !== v.contextTime - 0.04 || l.regular !== null || v.detector !== "ac" || v.own !== null)) bad.push(`line ${JSON.stringify(v)}`);
      const db = (from) => { let e = 0; for (let i = 0; i < HOP; i++) e += samples[from + i] ** 2; return 10 * Math.log10(e / HOP + 1e-12); };
      if (k < lastChunk) shift = restart; lastChunk = k; // Mic off and on: the audio clock starts again
      if (Math.abs(db((k + shift) * HOP) - v.levelDb) > 1e-6) bad.push(`levelDb ${v.levelDb} at ${v.contextTime}`);
      drop(v, NEW.pitch);
    } else if (kind === "state") drop(v, NEW.state);
    else if (kind === "point") { if (!NET && v.level !== v.readouts) bad.push(`level ${JSON.stringify(v)}`); drop(v, [...NEW.point, "readouts"]); } else if (kind === "to net") drop(v, NEW.hint);
    else if (ofNet(kind, v)) { const r = v.rough; if (r && !(r.goneS < v.goneS || (r.goneS === v.goneS && r.u === v.u))) bad.push(`rough ${JSON.stringify(v)}`); drop(v, NEW.net); } // never older than the value at full strength
  }
  return bad;
}

function sounds() {
  const r = rng(5), n = SEC * SR, make = (f) => Float32Array.from({ length: n }, (_, i) => f(i / SR, i)); let b = 0;
  const hum = (t, f) => [1, 2, 3, 5].reduce((s, h) => s + Math.sin(2 * Math.PI * f * h * t) / h, 0);
  return [
    { id: "silence", samples: () => make(() => 0) }, { id: "room noise", samples: () => make(() => (b = 0.98 * b + 0.002 * (r() - 0.5))) }, { id: "loud noise", samples: () => make(() => 0.2 * (r() - 0.5)) },
    { id: "120 Hz hum", samples: () => make((t) => 0.01 * hum(t, 120)) }, { id: "tone jumps an octave", samples: () => make((t) => (t % 3 < 2.6 ? 0.1 * hum(t, Math.floor(t / 1.5) % 2 ? 220 : 110) : 0)) },
  ];
}
/**
 * What only heldLine.js draws, in either version, is hidden for everybody else, as it was for all: points and frames are put back to that, and the readings that go with the
 * line (steadiness, HNR) are left out while they may still have it in them. Where the sound ends in a held note, its line is closed with one more point.
 * Elsewhere the line's own flags and values are everybody's. -> [points, faults]
 */
function unheld(a, b) {
  const held = (o) => o.filter(([k, v]) => k === "point" && v.stands).map(([, v]) => v.time), its = held(b); // the older version may have an earlier rule for them
  const times = [...held(a), ...its].sort((x, y) => x - y), after = (t, ms) => times.some((h) => t >= h && t - h < ms), bad = [];
  for (const o of [a, b]) {
    let now = -Infinity, more = 0, kept = false; // kept: after a longer pause the readout begins with the last HNR it showed
    for (const e of [...o]) {
      const [kind, v] = e;
      if (kind === "point") {
        if (v.time === now && !v.voiced && v.time === times.at(-1)) { o.splice(o.indexOf(e), 1); more = 1; }
        now = v.time;
        if (v.stands) e[1] = { time: v.time, pitch: null, voiced: false }; else if (v.held && after(v.time, 200)) delete v.held;
      } else if (kind === "graph") {
        if (!v.length) more = 0; // Mic off
        v.length -= more;
      } else if (kind === "frame" && v.voiceGate === "held") Object.assign(v, { voiceGate: "hidden", painted: false });
      else if (kind === "state") {
        const own = { voiced: v.pitchVoiced, other: v.otherVoice, holding: v.pitchHolding, pitch: v.pitch, pitchLevel: v.pitchLevel };
        const near = after(now, 6000); if (kept && !near && v.hnr !== null) { delete v.hnr; kept = false; }
        if (near) { kept = true; for (const k of ["steadiness", "steadinessHz", "steadinessHeld", "hnr"]) delete v[k]; }
        else if (v.line && !isDeepStrictEqual(v.line, own)) bad.push(`line ${JSON.stringify([v.line, own])}`);
      }
    }
  }
  return [its.length, bad];
}

const ofNet = (kind, v) => (kind === "net says" && v.type === "net") || (kind === "resonance" && !!v);
/** The older version may have some of these fields too. */
function without(out) { const NAMES = { "pitch says": NEW.pitch, state: NEW.state, point: NEW.point, "to net": NEW.hint }; for (const [kind, v] of out) if (kind !== "pitch says" || v.type === "pitch") for (const k of (ofNet(kind, v) ? NEW.net : NAMES[kind]) ?? []) delete v[k]; }
const given = JSON.parse(readFileSync(arg.list, "utf8")), list = [...given.map((s) => ({ id: s.id, samples: () => { const b = readFileSync(s.file), n = Math.min(SEC * SR, Math.floor(b.length / 4)); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + 4 * n)); } })), ...(arg.frames ? [] : sounds())];
if (arg.frames) {
  mkdirSync(arg.frames, { recursive: true });
  for (const [i, s] of list.entries()) if (i % shards === shard) {
    const { sex, kind } = given[i], frames = (await session(head, s.samples(), "on time", text(s.id))).filter(([k]) => k === "frame").map(([, f]) => f);
    writeFileSync(join(arg.frames, `${s.id}.json`), JSON.stringify({ id: s.id, sex, kind, frames })); console.log(s.id, frames.length);
  }
  process.exit(0);
}
let runs = 0, differ = 0; const seen = {};
for (const [i, s] of list.entries()) {
  if (i % shards !== shard) continue;
  const samples = s.samples();
  for (const way of ["on time", "late", "stuck", "gate off"]) {
    const a = await session(base, samples, way, text(s.id)), b = await session(head, samples, way, text(s.id)), [held, wrong] = unheld(a, b), bad = [...wrong, ...known(b, samples)]; without(a);
    for (const o of [a, b]) { let before; o.splice(0, o.length, ...o.filter(([k, v]) => k !== "state" || (!isDeepStrictEqual(v, before) && (before = v, true)))); } // a state in which only a new field is another
    const first = a.findIndex((x, j) => !isDeepStrictEqual(x, b[j])), same = first < 0 && a.length === b.length && !bad.length;
    runs++; if (!same) differ++;
    for (const [k, v] of a) { const name = k === "point" && v.voiced ? "voiced point" : k; seen[name] = (seen[name] ?? 0) + 1; }
    console.log(same ? "same  " : "DIFFER", s.id, way, a.length, held ? `(${held} points only of a held note)` : "", same ? "" : `\n   ${JSON.stringify(a[first])?.slice(0, 900)}\n   ${JSON.stringify(b[first])?.slice(0, 900)}\n   ${bad.slice(0, 3).join("\n   ")}`);
  }
}
console.log(JSON.stringify({ runs, differ, compared: seen }));
process.exit(differ ? 1 : 0);
