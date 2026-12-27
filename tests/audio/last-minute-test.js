// last-minute-test.js — "Save last minute" and the check for a microphone that cuts quiet sound out (src/dsp/lastMinute.js, cutMic.js): in the REAL
// pitch worker, and through the REAL hook from Start over Mic off to the next Start. Nothing leaves the memory unless the user asks for it.
//
//   node tests/audio/last-minute-test.js
import { register } from "node:module";
import { makeChecker } from "../net-kernel/net-test-lib.js";

register(new URL("../../scripts/session-oracle/lib/hooks.mjs", import.meta.url));
register("data:text/javascript," + encodeURIComponent(`
import { readFileSync } from "node:fs"; import { fileURLToPath } from "node:url";
export const load = (url, c, next) => (/useAudioPipeline\\.js/.test(url) ? { format: "module", shortCircuit: true, source: readFileSync(fileURLToPath(url.split("?")[0]), "utf8").replaceAll("import.meta.env.BASE_URL", '"/Syrinx/"') } : next(url, c));`));
const { M } = await import("../../scripts/session-oracle/lib/react-mock.mjs");
const { check, done } = makeChecker();

const posts = []; globalThis.self = { postMessage: (m) => posts.push(m) };
await import("../../src/dsp/pitch-worker.js");
const RATE = 16000, CHUNK = 400;
{
  const port = {}; let k = 0;
  const start = () => { posts.length = 0; k = 0; self.onmessage({ data: { type: "init", inputSampleRate: RATE } }); self.onmessage({ data: { type: "audioPort", port } }); };
  const hear = (seconds, value) => { for (let i = 0; i < seconds * 40; i++) { const x = Float32Array.from({ length: CHUNK }, (_, j) => value(k * CHUNK + j)); k++; port.onmessage({ data: { buffer: x.buffer, contextTime: k / 40 } }); } };
  const ask = (type) => { self.onmessage({ data: { type } }); return posts.at(-1); };
  const sample = (b, i) => new DataView(b).getInt16(44 + 2 * i, true), count = (b) => (b.byteLength - 44) / 2;
  start(); check("nothing heard: an empty file", count(ask("save").buffer) === 0);
  hear(3, (i) => (i % 100) / 200);
  let w = ask("save");
  check("the sound as it came, 16-bit mono at the microphone's rate", w.type === "wav" && !w.end && count(w.buffer) === 3 * RATE && new DataView(w.buffer).getUint32(24, true) === RATE && [0, 77, 47999].every((i) => sample(w.buffer, i) === Math.trunc(((i % 100) / 200) * 32767)));
  hear(62, (i) => Math.sin(i / 1e5)); w = ask("end");
  check("no more than the last minute, its end is the newest sound", w.end && count(w.buffer) === 60 * RATE && sample(w.buffer, 60 * RATE - 1) === Math.trunc(Math.sin((65 * RATE - 1) / 1e5) * 32767) && sample(w.buffer, 0) === Math.trunc(Math.sin((5 * RATE) / 1e5) * 32767));
  self.onmessage({ data: { type: "forget" } }); check("Delete all data: it is empty", count(ask("save").buffer) === 0);
  hear(1, (i) => (i % 100) / 200); check("... and goes on with what comes after", count(ask("save").buffer) === RATE);
  start(); check("a new session starts with nothing", count(ask("save").buffer) === 0);
  const mic = () => posts.filter((m) => m.type === "mic").map((m) => `${m.cut}${m.now ? "!" : ""}`).join();
  hear(25, (i) => 0.1 * Math.sin(i / 20) + 1e-4 * Math.sin(i * i)); check("a room is never exactly silent: no word about the microphone", mic() === "");
  hear(12, (i) => ((i / RATE) % 1 < 0.7 ? 0.1 * Math.sin(i / 20) : 0)); check("sound that keeps dropping to nothing: said once", mic() === "true!", mic());
  hear(2.5, (i) => 0.1 * Math.sin(i / 20) + 1e-4); check("...it stands through a word", mic() === "true!", mic());
  hear(1, (i) => 0.1 * Math.sin(i / 20) + 1e-4); check("...and goes after 3 s of whole sound", mic() === "true!,true", mic());
  hear(0.5, () => 0); check("...comes back with the next cut", mic() === "true!,true,true!", mic());
  hear(25, (i) => 0.1 * Math.sin(i / 20) + 1e-4); check("...and the cause is taken back when it stops", mic() === "true!,true,true!,true,false", mic());
}

const workers = [];
globalThis.Worker = class {
  constructor(url) { this.name = /([a-z]+)-worker/.exec(String(url))[1]; this.sent = []; workers.push(this); }
  postMessage(m) { this.sent.push(m.type); }
  terminate() { this.gone = true; }
  say(data) { this.onmessage?.({ data }); }
};
globalThis.AudioData = class {};
globalThis.MediaStreamTrackProcessor = class { constructor() { let first = true; this.readable = { getReader: () => ({ cancel() {}, read: () => (first ? (first = false, Promise.resolve({ value: { timestamp: 0, duration: 10000, sampleRate: 48000, numberOfFrames: 480, numberOfChannels: 1, format: "f32-planar", copyTo() {}, close() {} } })) : new Promise(() => {})) }) }; } };
const track = { stop() {}, addEventListener() {}, removeEventListener() {}, getSettings: () => ({}) }, stream = { getAudioTracks: () => [track], getTracks: () => [track] };
Object.defineProperty(globalThis, "navigator", { configurable: true, value: { userAgent: "node", mediaDevices: { getUserMedia: () => Promise.resolve(stream) } } });
globalThis.window = { location: { search: "" }, addEventListener() {}, removeEventListener() {}, dispatchEvent() {} };
const files = []; let url = null;
globalThis.document = { createElement: () => ({ click() { files.push({ name: this.download, blob: url }); } }) };
URL.createObjectURL = (b) => { url = b; return "blob:"; }; URL.revokeObjectURL = () => {};
const real = globalThis.setTimeout, timers = []; globalThis.setTimeout = (fn, ms) => { timers.push({ fn, ms }); return timers.length - 1; }; globalThis.clearTimeout = (i) => { if (timers[i]) timers[i].fn = null; };

const api = (await import("../../src/audio/useAudioPipeline.js")).useAudioPipeline();
for (const e of M.effects) { try { e(); } catch { /* needs a page */ } }
const pitch = () => workers.findLast((w) => w.name === "pitch"), wav = (n, end = false) => ({ type: "wav", buffer: new Uint8Array(n).buffer, end }), ready = () => pitch().say({ type: "status", status: "ready" });
api.saveLastMinute(); check("before the first start: nothing to save", files.length === 0 && !M.state.canSaveLastMinute);
await api.start(); check("the worker has not started yet: nothing to save", !M.state.canSaveLastMinute);
ready(); const one = pitch(); one.say({ type: "mic", cut: true, now: true });
check("listening: can be saved; the microphone's check is in the state", M.state.canSaveLastMinute && M.state.micCut && M.state.micCutNow);
api.saveLastMinute(); check("Save asks the worker", one.sent.at(-1) === "save" && files.length === 0);
one.say(wav(10)); check("...and its answer is a file, under the name it always had", files.length === 1 && files[0].blob.size === 10 && /^syrinx-test-\d{4}-\d\d-\d\d-\d{6}\.wav$/.test(files[0].name), files[0]?.name);
api.stop(); check("Mic off: the worker hands the last minute over, everybody else is gone", one.sent.at(-1) === "end" && !one.gone && workers.every((w) => w === one || w.gone) && M.state.canSaveLastMinute && !M.state.micCut && M.state.status === "idle");
one.say({ type: "pitch", pitch: 100, confidence: 1, voiced: true, contextTime: 1 }); check("...and nothing else it says counts", api.heardAsRef.current && M.state.pitch === null);
one.say(wav(20, true)); check("...then it ends; no file by itself", one.gone && files.length === 1);
api.saveLastMinute(); api.saveLastMinute(); check("after Mic off it can be saved, as often as wanted", files.length === 3 && files[2].blob.size === 20);
await api.start(); check("the next start forgets it", !M.state.canSaveLastMinute); ready(); const two = pitch();
api.stop(); api.saveLastMinute(); check("Save between Mic off and the worker's answer waits for it", files.length === 3); two.say(wav(30, true)); check("...", files.length === 4 && files[3].blob.size === 30 && two.gone);
await api.start(); ready(); const three = pitch(); api.stop(); await api.start(); three.say(wav(40, true));
check("a start before the answer: the old worker is gone, its answer is dropped", three.gone && !M.state.canSaveLastMinute); ready();
api.saveLastMinute(); check("...Save asks the new one", pitch() !== three && pitch().sent.at(-1) === "save" && files.length === 4);
api.stop(); const late = pitch(); api.saveLastMinute(); await api.start(); ready();
check("Save after Mic off, then Start before the file has come: the old worker still hands it over", !late.gone && files.length === 4); late.say(wav(50)); late.say(wav(60, true)); late.say(wav(70, true));
check("...one file, then it ends, and the new session knows nothing of it", files.length === 6 && files[4].blob.size === 50 && files[5].blob.size === 60 && late.gone && !pitch().gone && M.state.canSaveLastMinute);
api.stop(); const mute = pitch(); api.saveLastMinute(); await api.start(); ready(); timers.filter((t) => t.ms === 5000 && t.fn).at(-1).fn(); check("...and one that never answers ends without a word", mute.gone && !pitch().gone && M.state.canSaveLastMinute && files.length === 6);
const kept = pitch(); api.pitchTraceRef.current.push({ time: 1, pitch: 100, voiced: true }); let drawn = 0; api.subscribeTrace(() => { drawn = api.pitchTraceRef.current.length ? "old" : "empty"; });
api.forget(); check("Delete all data while listening: the line is empty and drawn so, the worker forgets, it goes on", drawn === "empty" && kept.sent.at(-1) === "forget" && !kept.gone && M.state.canSaveLastMinute && M.state.status === "running", JSON.stringify([drawn, kept.sent.at(-1), M.state.status]));
{
  // "Likely heard as": 9 s of a voice, then everything is deleted.
  const speak = () => { for (let ms = 0; ms <= 9000; ms += 25) { api.heardAsRef.current.addPitch({ audioMs: ms, f0: 200 }); if (ms >= 1000 && ms % 150 === 0) api.heardAsRef.current.addWindow({ audioMs: ms, logit: 1, mode: "gated" }); } };
  for (let ms = 0; ms < 3000; ms += 25) api.unreadVoiceRef.current.add(ms, true, false, "quieter");
  const why = () => [api.unreadVoiceRef.current.unread(3000), api.unreadVoiceRef.current.kept(3000).quieter], why0 = why();
  speak(); const before = api.heardAsRef.current.estimate(9000, "scoring"), told = []; const note = api.pitchOnlyRef.current, reset = note.reset; note.reset = () => { told.push("note"); reset(); };
  api.forget(); const after = api.heardAsRef.current.estimate(9000, "scoring"); note.reset = reset;
  check("... \"Likely heard as\" and its note begin again, and so does the start the note compares with", !before.hidden && after.hidden === "listening" && told.length === 1 && workers.findLast((w) => w.name === "resonance").sent.at(-1) === "forget", JSON.stringify([before, after, told]));
  check("... nor does it say why it could not read what was said before", why0.join() === "true,3000" && why().join() === "false,0", JSON.stringify([why0, why()]));
}
api.stop(); kept.say(wav(80, true)); api.forget(); check("... after Mic off: the sound is gone", api.lastMinuteRef.current === null && !M.state.canSaveLastMinute); api.saveLastMinute(); check("... and nothing can be saved", files.length === 6);
await api.start(); ready(); const five = pitch(); api.stop(); api.forget(); check("... before the worker has handed it over: that worker is ended", five.gone && api.lastMinuteRef.current === null && !M.state.canSaveLastMinute); await api.start(); ready();
const four = pitch(); api.stop(); timers.filter((t) => t.ms === 5000 && t.fn).at(-1).fn(); check("a worker that never answers is ended, and there is nothing to save", four.gone && !M.state.canSaveLastMinute);
globalThis.setTimeout = real;
done();
