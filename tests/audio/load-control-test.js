// load-control-test.js — how far a worker is behind, and what the page stops when the computer is full (src/audio/loadControl.js): the rule alone,
// and through the REAL hook to the network worker. (The pitch worker's own rule for its voice detector: tests/dsp/pitch-worker-vad-test.js.)
//
//   node tests/audio/load-control-test.js
import { register } from "node:module";
import { createBehind, createLoadControl, LOAD } from "../../src/audio/loadControl.js";
import { makeChecker } from "../net-kernel/net-test-lib.js";
const { check, done } = makeChecker();

{ // behind. A worker takes chunk after chunk; each was sent at the end of its 25 ms of sound (shift: the sound's clock stood still for so long).
  let now = 0, said = [], b, k, shift; const start = () => { now = k = shift = 0; said = []; b = createBehind((s) => said.push(+s.toFixed(3))); };
  const chunk = (ms, outside = 0) => { const sentAt = 25 * ++k + shift; now = Math.max(now, sentAt); const s = b.turn(sentAt, now); now += ms + outside; return s; };
  start(); for (let i = 0; i < 81; i++) chunk(5); check("a worker that keeps up: 0, once a second", said.join() === "0,0", said.join());
  start(); for (let i = 0; i < 400; i++) chunk(24.8, 0.4); const s = chunk(5);
  check("time between two chunks counts too", Math.abs(s - 0.08) < 1e-9 && said.at(-1) > 0.07, `${s} s after 10 s`);
  start(); for (let i = 0; i < 400; i++) chunk(35); check("too slow: the smallest value of each second, never the newest", said.length > 9 && said.every((x, i) => !i || x > said[i - 1]) && said.at(-1) < chunk(35) - 0.2, said.join());
  for (const stop of [700, 10000, 120000]) {
    if (stop < 1e5) {
      start(); for (let i = 0; i < 100; i++) chunk(1); chunk(stop); const first = chunk(0.6); for (let i = 0; i < 6000; i++) chunk(0.6);
      check(`one stop of ${stop / 1000} s whose sound waits: the chunk after it has waited, no whole second has`, Math.abs(first - (stop - 25) / 1000) < 1e-6 && said.every((x) => x < LOAD.behindS), `${first} s, ${Math.max(...said)}`);
    }
    start(); for (let i = 0; i < 100; i++) chunk(1); chunk(stop); shift = stop; check(`one of ${stop / 1000} s in which nothing was recorded: not behind`, chunk(0.6) === 0 && chunk(0.6) === 0);
  }
  start(); for (let i = 0; i < 50; i++) chunk(1); const n = said.length; shift -= 3.6e6; now -= 3.6e6; for (let i = 0; i < 100; i++) chunk(1); check("a clock that is set back: the reports go on", said.length >= n + 2);
  check("a chunk that does not say when it was sent has not waited", b.turn(undefined) === 0);
}
{ // the capture says when a chunk was sent, on both ways into the workers
  const real = Date.now, got = []; let t = 5000; Date.now = () => t;
  globalThis.AudioWorkletProcessor = class { constructor() { this.port = { postMessage() {} }; } }; globalThis.sampleRate = 48000; globalThis.currentTime = 1; let Processor; globalThis.registerProcessor = (_, P) => { Processor = P; };
  await import("../../public/capture-processor.js"); const p = new Processor(); p.port.onmessage({ data: { type: "port", id: 1, port: { postMessage: (m) => got.push(m) } } });
  for (let i = 0; i < 20; i++) { t += 128 / 48; p.process([[new Float32Array(128)]]); } check("audio worklet", got.length === 2 && got.every((m, i) => Math.abs(m.sentAt - 5000 - ([10, 19][i] * 128) / 48) < 1e-6), got.map((m) => m.sentAt).join());
  let give; globalThis.AudioData = class {}; const frame = (i) => ({ value: { timestamp: 10000 * i, duration: 10000, sampleRate: 48000, numberOfFrames: 480, numberOfChannels: 1, format: "f32-planar", copyTo() {}, close() {} } });
  globalThis.MediaStreamTrackProcessor = class { constructor() { let i = 0; this.readable = { getReader: () => ({ cancel() {}, read: () => (i++ ? new Promise((r) => { give = () => r(frame(i)); }) : Promise.resolve(frame(0))) }) }; } };
  const track = { readyState: "live", stop() {}, addEventListener() {}, removeEventListener() {} }, src = await (await import("../../src/audio/captureSource.js")).createCaptureSource({ getAudioTracks: () => [track] });
  const port = src.connectConsumer(), heard = new Promise((r) => { port.onmessage = ({ data }) => r(data); }); for (let i = 0; i < 3; i++) { t = 6000 + i; give(); await new Promise((r) => { setImmediate(r); }); }
  const m = await heard; check("track processor", m.sentAt === 6001 && m.buffer.byteLength === 4800, m.sentAt); port.close(); src.close(); Date.now = real;
}
{ // the order
  const log = [], c = createLoadControl({ order: ["resonance", "pitch net"] }), say = (t, name, s) => { const o = c.report(name, s, t); if (o) log.push(`${t} ${o.name} ${o.run ? "on" : "off"}`); };
  const second = (t, late, who = "pitch") => { say(t, "pitch", who === "pitch" ? late : 0); say(t, "dsp", who === "dsp" ? late : 0); say(t, "resonance", 9); say(t, "gender", 9); };
  for (let t = 0; t < 10; t++) second(t, LOAD.behindS); check("at the limit, or another worker behind: nothing stops", log.length === 0, log.join());
  for (let t = 10; t < 20; t++) second(t, 0.3); check("the pitch line late: the first of the order, 3 s later the next, then nobody is left", log.join() === "10 resonance off,13 pitch net off" && c.stopped().length === 2, log.join());
  log.length = 0; for (let t = 20; t < 60; t++) second(t, 0); check("back after 20 s, the last one first, 3 s apart", log.join() === "33 pitch net on,36 resonance on", log.join());
  log.length = 0; for (let t = 60; t < 62; t++) second(t, 0.3, "dsp"); for (let t = 62; t < 200; t++) second(t, 0); check("the DSP worker late: the same; the second pause is twice as long", log.join() === "60 resonance off,100 resonance on", log.join());
  log.length = 0; for (let t = 200; t < 300; t++) second(t, 0.3); check("while the line is late nobody comes back", log.join() === "200 resonance off,203 pitch net off", log.join());
  log.length = 0; for (let t = 300; t < 400; t++) second(t, 0); check("...only 3 s after it was late for the last time", log[0] === "302 pitch net on", log.join());
  const e = createLoadControl({ order: ["resonance", "pitch net"], runs: (name) => name !== "resonance" }), first = e.report("pitch", 0.3, 0); check("a reader that does not run: the next one goes at once, and the first waits too", first.name === "pitch net" && !first.run && e.stopped().join() === "resonance,pitch net" && e.report("pitch", 0.3, 3) === null && e.report("pitch", 0, 20).name === "pitch net" && e.report("pitch", 0, 23).name === "resonance");
  const d = createLoadControl({ order: ["a"] }), gaps = []; let t = 0; for (let i = 0; i < 6; i++) { d.report("pitch", 1, t); const from = t; while (!d.report("pitch", 0, ++t)); gaps.push(t - from); t += 3; } check("the pause doubles up to 160 s", gaps.join() === "20,40,80,160,160,160", gaps.join());
  t += LOAD.calmS; const from = t; d.report("pitch", 1, t); while (!d.report("pitch", 0, ++t)); check("...and is short again after 5 quiet minutes", t - from === 20, t - from);
}

register(new URL("../../scripts/session-oracle/lib/hooks.mjs", import.meta.url));
register("data:text/javascript," + encodeURIComponent(`
import { readFileSync } from "node:fs"; import { fileURLToPath } from "node:url";
export const load = (url, c, next) => (/useAudioPipeline\\.js/.test(url) ? { format: "module", shortCircuit: true, source: readFileSync(fileURLToPath(url.split("?")[0]), "utf8").replaceAll("import.meta.env.BASE_URL", '"/Syrinx/"') } : next(url, c));`));
const { M } = await import("../../scripts/session-oracle/lib/react-mock.mjs"), workers = [];
globalThis.Worker = class { constructor(url) { this.name = /([a-z]+)-worker/.exec(String(url))[1]; this.sent = []; workers.push(this); } postMessage(m) { this.sent.push(m.type); } terminate() { this.gone = true; } };
globalThis.AudioData = class {};
globalThis.MediaStreamTrackProcessor = class { constructor() { let first = true; this.readable = { getReader: () => ({ cancel() {}, read: () => (first ? (first = false, Promise.resolve({ value: { timestamp: 0, duration: 10000, sampleRate: 48000, numberOfFrames: 480, numberOfChannels: 1, format: "f32-planar", copyTo() {}, close() {} } })) : new Promise(() => {})) }) }; } };
const track = { stop() {}, addEventListener() {}, removeEventListener() {}, getSettings: () => ({}) }, stream = { getAudioTracks: () => [track], getTracks: () => [track] };
Object.defineProperty(globalThis, "navigator", { configurable: true, value: { userAgent: "node", mediaDevices: { getUserMedia: () => Promise.resolve(stream) } } });
globalThis.window = { location: { search: "" }, addEventListener() {}, removeEventListener() {}, dispatchEvent() {} };
let clock = 0; Object.defineProperty(globalThis, "performance", { value: { now: () => clock, timeOrigin: 0, mark() {}, measure() {} }, configurable: true, writable: true });
{
  const api = (await import("../../src/audio/useAudioPipeline.js")).useAudioPipeline(); for (const e of M.effects) { try { e(); } catch { /* needs a page */ } }
  await api.start(); const w = (n) => workers.findLast((x) => x.name === n), second = (from, name, behindS) => { for (const n of ["dsp", "pitch", "resonance", "gender", "net"]) from(n)?.onmessage({ data: { type: "load", behindS: n === name ? behindS : 0 } }); clock += 1000; }, before = M.state;
  second(w, "gender", 2); second(w, "net", 2); check("a late reader stops nobody", !w("net").sent.includes("pause"));
  second(w, "pitch", 0.4); check("the pitch worker late for a second: the resonance network pauses", w("net").sent.at(-1) === "pause");
  for (let i = 0; i < 25; i++) second(w); check("...and comes back", w("net").sent.filter((m) => m === "resume").length === 1 && w("net").sent.at(-1) === "resume" && M.state === before);
  second(w, "dsp", 0.4); const old = [...workers]; api.stop(); await api.start(); second(w, "pitch", 0.2);
  for (const o of old) if (o.name !== "net") o.onmessage({ data: { type: "load", behindS: 3 } }); check("a new session starts with everybody, and does not listen to the old one's workers", !w("net").sent.includes("pause"));
  api.setResonanceReader(false); second((n) => (n === "net" ? null : w(n)), "pitch", 0.4); api.setResonanceReader(true); check("the resonance network switched on while the computer is full: it waits like the others", w("net").sent.join() === "init,audioPort,pause", w("net").sent.join());
  // The pitch network works in the pitch worker, and its turn to stop can come before it is there.
  const says = (status) => w("pitch").onmessage({ data: { type: "net-status", status } }), orders = () => w("pitch").sent.filter((m) => m === "pause" || m === "resume").join();
  for (const how of ["still loading", "switched on"]) {
    api.stop(); await api.start(); if (how === "switched on") api.setPitchReader(false); else says("loading");
    for (let i = 0; i < 8; i++) second(w, "pitch", 0.4);
    const early = orders(); if (how === "switched on") api.setPitchReader(true); says("ready"); const then = orders(); says("slow"); for (let i = 0; i < 60; i++) second(w);
    check(`the pitch network ${how} while the computer is full: it stops as soon as it is ready, and comes back`, early === "" && then === "pause" && orders() === "pause,resume", `${early} | ${then} | ${orders()}`); says("ready"); check("... then it stays", orders() === "pause,resume", orders());
  }
}
done();
