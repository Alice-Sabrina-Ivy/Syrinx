// sound-watch-test.js — sound stops coming from the microphone without a word (src/audio/soundWatch.js): the rule alone, how both ways of capture count
// the sound, and what the REAL hook then shows, in the lines too, and that it all goes on when the sound is back.
//
//   node tests/audio/sound-watch-test.js
import { register } from "node:module";
import { createSoundWatch, SOUND } from "../../src/audio/soundWatch.js";
import { makeChecker } from "../net-kernel/net-test-lib.js";
const { check, done } = makeChecker();

{ // the rule. sound(t): the count at t ms; ticks: when the page's timer comes
  const run = (sound, ms, ticks = (t) => t + SOUND.tickMs) => { const tick = createSoundWatch(), said = []; for (let t = 0; t <= ms; t = ticks(t)) { const is = tick(t, sound(t)); if (is !== (said.at(-1)?.[1] ?? null)) said.push([t, is]); } return said.join(" "); };
  check("sound all the time: nothing", run((t) => t, 60000) === "");
  check("...in pieces 742 ms apart (the longest gap of a browser on one processor), or 900", run((t) => Math.floor(t / 742), 60000) === "" && run((t) => Math.floor(t / 900), 60000) === "");
  check("none any more: a gap after 1 s, gone after 3 s", run((t) => Math.min(t, 5000), 20000) === "6000,gap 8000,gone", run((t) => Math.min(t, 5000), 20000));
  check("it comes back: at once", run((t) => (t < 9000 ? 0 : t), 20000) === "1000,gap 3000,gone 9000,");
  check("the page stood still for a minute (its timer too): not the microphone", run((t) => (t < 5000 || t > 65050 ? t : 5000), 90000, (t) => (t === 5000 ? 65000 : t + 100)) === "");
  check("a timer that comes once a second (a tab behind): later, but it says so", run(() => 1, 20000, (t) => t + 1000) === "4000,gap 10000,gone", run(() => 1, 20000, (t) => t + 1000));
  check("a clock that is set back does no harm", (() => { const tick = createSoundWatch(); tick(5000, 1); return tick(1000, 1) === null && tick(1100, 1) === null; })());
}

// ---- the two ways of capture
const frame = (i) => ({ value: { timestamp: 10000 * i, duration: 10000, sampleRate: 48000, numberOfFrames: 480, numberOfChannels: 1, format: "f32-planar", copyTo() {}, close() {} } });
let give = null, frames = 0;
globalThis.AudioData = class {};
globalThis.MediaStreamTrackProcessor = class { constructor() { this.readable = { getReader: () => ({ cancel() {}, read: () => (frames++ ? new Promise((r) => { give = () => r(frame(frames)); }) : Promise.resolve(frame(0))) }) }; } };
const track = { readyState: "live", stop() {}, addEventListener() {}, removeEventListener() {}, getSettings: () => ({}) }, stream = { getAudioTracks: () => [track], getTracks: () => [track] };
const soon = () => new Promise((r) => { setImmediate(r); });
const { createCaptureSource } = await import("../../src/audio/captureSource.js");
{
  const src = await createCaptureSource(stream), a = src.sound(); await soon(); give(); await soon(); const b = src.sound(); await soon();
  check("track processor: every piece counts", b === a + 1 && src.sound() === b, `${a} ${b}`); src.close();
}
{ // the worklet tells the page five times a second
  const said = []; let Processor;
  globalThis.AudioWorkletProcessor = class { constructor() { this.port = { postMessage: (m) => said.push(m) }; } }; globalThis.sampleRate = 48000; globalThis.currentTime = 0; globalThis.registerProcessor = (_, P) => { Processor = P; };
  await import("../../public/capture-processor.js"); const p = new Processor(); p.port.onmessage({ data: { type: "port", id: 1, port: { postMessage() {} } } });
  for (let i = 0; i < 375; i++) p.process([[new Float32Array(128)]]); const n = said.filter((m) => m.type === "sound").length; for (let i = 0; i < 375; i++) p.process([[]]);
  check("audio worklet: five times a second, not while its input is empty", n === 5 && said.filter((m) => m.type === "sound").length === 5, n);
  let ctx, port; globalThis.AudioContext = class { constructor() { ctx = this; this.state = "running"; this.sampleRate = 48000; this.audioWorklet = { addModule: async () => {} }; this.resumed = 0; } createMediaStreamSource() { return { connect() {}, disconnect() {} }; } createGain() { return { gain: {}, connect() {} }; } resume() { this.resumed++; return this.refuse ? Promise.reject(new Error("no")) : Promise.resolve(); } close() { this.state = "closed"; this.onstatechange?.(); } };
  globalThis.AudioWorkletNode = class { constructor() { this.port = { addEventListener: (_, f) => { port = f; }, start() {}, postMessage() {} }; } connect() {} disconnect() {} };
  const src = await createCaptureSource(stream, { forceKind: "audiocontext" }), a = src.sound(); port({ data: { type: "sound" } }); check("...and the page counts it", src.sound() === a + 1);
  ctx.onstatechange(); const calm = ctx.resumed; ctx.state = "suspended"; ctx.onstatechange(); const once = ctx.resumed; ctx.refuse = true; src.wake(); await soon();
  check("a context that something suspended is asked back, one that runs is not", calm === 0 && once === 1 && ctx.resumed === 2);
  src.close(); check("...nor one that the page has closed", ctx.resumed === 2);
}

// ---- the hook
register(new URL("../../scripts/session-oracle/lib/hooks.mjs", import.meta.url));
register("data:text/javascript," + encodeURIComponent(`
import { readFileSync } from "node:fs"; import { fileURLToPath } from "node:url";
export const load = (url, c, next) => (/useAudioPipeline\\.js/.test(url) ? { format: "module", shortCircuit: true, source: readFileSync(fileURLToPath(url.split("?")[0]), "utf8").replaceAll("import.meta.env.BASE_URL", '"/Syrinx/"') } : next(url, c));`));
const { M } = await import("../../scripts/session-oracle/lib/react-mock.mjs"), workers = [];
globalThis.Worker = class { constructor(url) { this.name = /([a-z]+)-worker/.exec(String(url))[1]; workers.push(this); } postMessage() {} terminate() {} };
Object.defineProperty(globalThis, "navigator", { configurable: true, value: { userAgent: "node", mediaDevices: { getUserMedia: () => Promise.resolve(stream) } } });
globalThis.window = { location: { search: "" }, addEventListener() {}, removeEventListener() {}, dispatchEvent() {} };
const ORIGIN = 1.7e12; let clock = 0; Object.defineProperty(globalThis, "performance", { value: { now: () => clock, timeOrigin: ORIGIN, mark() {}, measure() {} }, configurable: true, writable: true });
const timers = new Map(), real = globalThis.setInterval; let ids = 0; globalThis.setInterval = (fn, ms) => { timers.set(++ids, { fn, ms, at: clock + ms }); return ids; }; globalThis.clearInterval = (id) => timers.delete(id);
const until = (t) => { for (;;) { const next = [...timers.values()].filter((x) => x.at <= t).sort((a, b) => a.at - b.at)[0]; if (!next) break; clock = next.at; next.at += next.ms; next.fn(); } clock = t; };
for (const [who, detector] of [["the network's line", "net"], ["the earlier detector's", "ac"]]) {
  M.refs = []; M.effects = []; M.state = null; workers.length = 0; timers.clear(); clock = 0; frames = 0;
  const api = (await import(`../../src/audio/useAudioPipeline.js?${who}`)).useAudioPipeline(), recorded = []; for (const e of M.effects) { try { e(); } catch { /* needs a page */ } }
  api.frameCallbackRef.current = (f) => recorded.push(f); await api.start(); await soon(); const w = (n) => workers.findLast((x) => x.name === n);
  const speak = (from, to, hz, vad) => { for (let t = from; t < to; t += 25) { until(t); const c = t / 1000; w("pitch").onmessage({ data: { type: "pitch", ts: ORIGIN + clock, contextTime: c - 0.05, triggerTime: c, pitch: hz, confidence: hz ? 0.8 : 0.2, voiced: hz !== null, detector, own: null, levelDb: -20, vad, line: [0, 1].map((i) => ({ t: c - 0.06 + 0.0125 * i, hz, conf: hz ? 0.8 : 0.2, regular: true })) } }); w("dsp").onmessage({ data: { type: "analysis", data: { intensity: hz ? -25 : -70, formants: null, spectralTilt: null, hnr: null, contextTime: c, absoluteTime: ORIGIN + clock } } }); } };
  const vad = { p: 0.9, voice: true }, says = () => (({ pitchVoiced, pitchHolding, pitch, voiceHeard, noSound }) => [pitchVoiced, pitchHolding, pitch === null ? null : Math.round(pitch), voiceHeard, noSound].join())(M.state), trace = api.pitchTraceRef.current;
  speak(25, 4000, 200, vad); const before = says(), n = recorded.length, last = trace.findLast((p) => p.voiced);
  until(4900); const late = says(); until(5200); const gap = says(), at = trace.length; until(7200); const gone = says(); until(12000); const idle = says();
  check(`${who}: 0.9 s late is only late`, before === "true,false,200,true,false" && late === before, `${before} | ${late}`);
  check("...1.2 s: no voice, the last number is held, as in silence", gap === "false,true,200,false,false", gap);
  check("...3.2 s: the page says that no sound comes", gone === "false,true,200,false,true", gone);
  check("...and after the hold there is no number", idle === "false,false,,false,true", idle);
  check("the line ends where the sound ended", trace.findLast((p) => p.voiced) === last && !trace[trace.indexOf(last) + 1].voiced && trace.slice(trace.indexOf(last) + 1, at).every((p) => !p.voiced));
  check("nothing is recorded of it", recorded.length === n, `${recorded.length - n}`);
  speak(12000, 13000, 210, vad); check("the sound is back: everything goes on by itself", says() === "true,false,210,true,false", says());
  const first = trace.findIndex((p, i) => i > trace.indexOf(last) && p.voiced); check("...the line with a gap between", first > 0 && !trace[first - 1].voiced && recorded.length > n);
  api.stop(); check("Mic off: the watch ends", timers.size === 0 && M.state.noSound === false, timers.size);
}
globalThis.setInterval = real;
done();
