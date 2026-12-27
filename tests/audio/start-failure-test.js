// start-failure-test.js — a microphone that does not start, or goes: what the page says, and that the last minute and its lines stay until
// listening begins again. The REAL hook with fakes for the microphone and the workers.
//
//   node tests/audio/start-failure-test.js
import { register } from "node:module";
import { startErrorText } from "../../src/audio/startError.js";
import { makeChecker } from "../net-kernel/net-test-lib.js";
const { check, done } = makeChecker();
const err = (name, message = "x") => Object.assign(new Error(message), { name });

check("no microphone, one in use, one refused: said in plain words", startErrorText(err("NotFoundError")) === "No microphone found. Plug one in, then try again."
  && startErrorText(err("NotReadableError")) === "Another program is using the microphone. Close it, then try again." && startErrorText(err("NotAllowedError")) === "Microphone access denied. Allow the microphone for this site, then try again.");
check("anything else: what the browser says, or that it could not be started", startErrorText(err("AbortError", "gone")) === "gone" && startErrorText(err("OverconstrainedError", "")) === "The microphone could not be started." && startErrorText(null) === "The microphone could not be started.");

register(new URL("../../scripts/session-oracle/lib/hooks.mjs", import.meta.url));
register("data:text/javascript," + encodeURIComponent(`
import { readFileSync } from "node:fs"; import { fileURLToPath } from "node:url";
export const load = (url, c, next) => (/useAudioPipeline\\.js/.test(url) ? { format: "module", shortCircuit: true, source: readFileSync(fileURLToPath(url.split("?")[0]), "utf8").replaceAll("import.meta.env.BASE_URL", '"/Syrinx/"') } : next(url, c));`));
const { M } = await import("../../scripts/session-oracle/lib/react-mock.mjs"), workers = [], soon = () => new Promise((r) => { setTimeout(r, 5); });
globalThis.Worker = class { constructor(url) { this.name = /([a-z]+)-worker/.exec(String(url))[1]; this.sent = []; workers.push(this); } postMessage(m) { this.sent.push(m); } terminate() { this.ended = true; } };
const mic = () => { const t = { readyState: "live", on: {}, stop() { t.readyState = "ended"; }, addEventListener: (k, f) => { t.on[k] = f; }, removeEventListener() {}, getSettings: () => ({}) }; return { t, getAudioTracks: () => [t], getTracks: () => [t] }; };
let ask = null; Object.defineProperty(globalThis, "navigator", { configurable: true, value: { userAgent: "node", mediaDevices: { getUserMedia: () => ask() } } });
globalThis.window = { location: { search: "" }, addEventListener() {}, removeEventListener() {}, dispatchEvent() {} };
globalThis.AudioData = class {};
globalThis.MediaStreamTrackProcessor = class { constructor() { let n = 0; this.readable = { getReader: () => ({ cancel() {}, read: () => (n++ ? new Promise(() => {}) : Promise.resolve({ value: { timestamp: 0, duration: 10000, sampleRate: 48000, numberOfFrames: 480, numberOfChannels: 1, format: "f32-planar", copyTo() {}, close() {} } })) }) }; } };
const api = (await import("../../src/audio/useAudioPipeline.js")).useAudioPipeline(); for (const e of M.effects) { try { e(); } catch { /* needs a page */ } }
const S = () => M.state, live = () => workers.filter((w) => !w.ended && w.name !== "pitch").length;

const first = mic(); ask = () => Promise.resolve(first); await api.start(); const listening = S().minuteEpoch;
check("listening: the last minute is this session's", S().status === "running" && listening === S().epoch);
const pitch = workers.findLast((w) => w.name === "pitch"), minute = new ArrayBuffer(8), kept = () => api.lastMinuteRef.current === minute;
pitch.onmessage({ data: { type: "status", status: "ready" } }); first.t.on.ended(); pitch.onmessage({ data: { type: "wav", end: true, buffer: minute } });
check("the microphone goes: an error, nothing runs on, the last minute can be kept", S().status === "error" && live() === 0 && S().minuteEpoch === listening && S().canSaveLastMinute && kept(), `${S().status} ${live()} ${S().canSaveLastMinute}`);
for (const name of ["NotFoundError", "NotReadableError"]) { ask = () => Promise.reject(err(name)); await api.start(); check(`...also after a start that fails (${name})`, S().status === "error" && S().error === startErrorText(err(name)) && S().minuteEpoch === listening && S().canSaveLastMinute && kept() && S().epoch !== listening); }

const late = mic(); let answer; ask = () => new Promise((r) => { answer = r; }); const waiting = api.start(); check("the browser asks", S().status === "requesting");
api.cancelStart(); check("given up: off again, no error, the last minute stays", S().status === "idle" && S().error === null && S().canSaveLastMinute && kept() && S().minuteEpoch === listening);
const before = workers.length; answer(late); await waiting; await soon(); check("...an answer that comes then turns nothing on", late.t.readyState === "ended" && workers.length === before && S().status === "idle");
{ // allowed, and then no sound comes
  const mute = mic(), Processor = globalThis.MediaStreamTrackProcessor; let end = null;
  mute.t.stop = () => { mute.t.readyState = "ended"; end?.({ done: true }); };
  globalThis.MediaStreamTrackProcessor = class { constructor() { this.readable = { getReader: () => ({ cancel() {}, read: () => new Promise((r) => { end = r; }) }) }; } };
  ask = () => Promise.resolve(mute); const still = api.start(); await soon(); const waits = S().status === "requesting" && mute.t.readyState === "live", n = workers.length;
  api.cancelStart(); check("given up while the microphone sends nothing: it is let go at once", waits && mute.t.readyState === "ended" && S().status === "idle" && S().error === null);
  await still; await soon(); check("...and nothing comes after it", workers.length === n && S().status === "idle" && S().error === null && S().canSaveLastMinute && kept());
  globalThis.MediaStreamTrackProcessor = Processor;
}
let refuse; ask = () => new Promise((_, r) => { refuse = r; }); const again = api.start(); api.cancelStart(); const other = mic(); ask = () => Promise.resolve(other); await api.start(); refuse(err("NotAllowedError")); await again;
check("a start after one that was given up: the first one's refusal does not touch it", S().status === "running" && S().error === null && other.t.readyState === "live");
check("...and now the last minute is the new session's", S().minuteEpoch === S().epoch && S().minuteEpoch !== listening && S().canSaveLastMinute === false && !kept());
api.cancelStart(); check("giving up means only a start, not listening", S().status === "running");
api.stop(); check("Mic off", S().status === "idle" && other.t.readyState === "ended");
done();
