// pitch-reader-test.js — who reads the pitch: Settings' choice (src/utils/pitchReaderSetting.js), its words, and the REAL hook between the page and
// the pitch worker (a fake one here; the real one: tests/pitch-net/net-reader-test.js).
//
//   node tests/audio/pitch-reader-test.js
import { register } from "node:module";
import { readFileSync } from "node:fs";
import { loadReader, READER_DEFAULT, READER_KEY, READERS, readerText, saveReader } from "../../src/utils/pitchReaderSetting.js";
import { makeChecker } from "../net-kernel/net-test-lib.js";
const { check, done } = makeChecker(), src = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

{ // the setting
  const kept = {}, box = { getItem: (k) => kept[k] ?? null, setItem: (k, v) => { kept[k] = v; } }, blocked = () => { throw new Error("no"); };
  check("the network by default, also with a word nobody knows or without site data", READER_DEFAULT === "net" && loadReader(() => box) === "net" && loadReader(blocked) === "net" && loadReader(() => ({ getItem: () => "x" })) === "net");
  saveReader("ac", () => box); saveReader("ac", blocked); check("kept", kept[READER_KEY] === "ac" && loadReader(() => box) === "ac");
  const cases = [["idle"], ["loading"], ["ready"], ["slow"], ["error", "browser"], ["error", "load"], ["error", "reload"], ["error", "run"]], words = cases.map(([s, r]) => readerText("net", s, r));
  check("a word for each thing that can happen, all different, plain and short", new Set(words).size === cases.length && words.every((w) => /^[A-Z].*\.$/.test(w) && w.length <= 130 && !/[_{}]|undefined|WebAssembly|worker|detector:$/.test(w)), words.join(" | "));
  check("...and it says who draws the line", words.filter((w) => w.startsWith("The earlier detector draws the line")).length === 6 && /microphone off and on/.test(readerText("net", "error", "load")) && readerText("ac", "error", "load") === "The earlier detector draws the line.");
  const app = src("src/App.jsx"), settings = src("src/components/DataManagement.jsx");
  check("Settings shows the choice; Delete all data brings the default back", READERS.length === 2 && /options=\{READERS\} value=\{pitchReader\}/.test(settings) && /setPitchReaderState\(loadReader\(\)\)/.test(app) && /setPitchReader\(pitchReader === "net"\)/.test(app) && /pitchNetStatus=\{pitchNetStatus\}/.test(app));
}

register(new URL("../../scripts/session-oracle/lib/hooks.mjs", import.meta.url));
register("data:text/javascript," + encodeURIComponent(`
import { readFileSync } from "node:fs"; import { fileURLToPath } from "node:url";
export const load = (url, c, next) => (/useAudioPipeline\\.js/.test(url) ? { format: "module", shortCircuit: true, source: readFileSync(fileURLToPath(url.split("?")[0]), "utf8").replaceAll("import.meta.env.BASE_URL", '"/Syrinx/"') } : next(url, c));`));
const { M } = await import("../../scripts/session-oracle/lib/react-mock.mjs"), workers = [];
globalThis.Worker = class { constructor(url) { this.name = /([a-z]+)-worker/.exec(String(url))[1]; this.sent = []; workers.push(this); } postMessage(m) { this.sent.push(m); } terminate() { this.gone = true; } };
globalThis.AudioData = class {};
globalThis.MediaStreamTrackProcessor = class { constructor() { let first = true; this.readable = { getReader: () => ({ cancel() {}, read: () => (first ? (first = false, Promise.resolve({ value: { timestamp: 0, duration: 10000, sampleRate: 48000, numberOfFrames: 480, numberOfChannels: 1, format: "f32-planar", copyTo() {}, close() {} } })) : new Promise(() => {})) }) }; } };
const track = { stop() {}, addEventListener() {}, removeEventListener() {}, getSettings: () => ({}) }, stream = { getAudioTracks: () => [track], getTracks: () => [track] };
Object.defineProperty(globalThis, "navigator", { configurable: true, value: { userAgent: "node", mediaDevices: { getUserMedia: () => Promise.resolve(stream) } } });
globalThis.window = { location: { search: "" }, addEventListener() {}, removeEventListener() {}, dispatchEvent() {} };
let clock = 0; const timers = []; globalThis.setTimeout = (fn, ms) => timers.push({ fn, at: clock + ms }); globalThis.clearTimeout = (i) => { if (timers[i - 1]) timers[i - 1].fn = () => {}; };
Object.defineProperty(globalThis, "performance", { value: { now: () => clock, timeOrigin: 0, mark() {}, measure() {} }, configurable: true, writable: true });

const api = (await import("../../src/audio/useAudioPipeline.js")).useAudioPipeline(); for (const e of M.effects) { try { e(); } catch { /* needs a page */ } }
const w = (n) => workers.findLast((x) => x.name === n), say = (m, from = w("pitch")) => from.onmessage({ data: m }), status = (s, reason) => say({ type: "net-status", status: s, ...(reason ? { reason } : {}) }), words = () => [M.state.pitchNetStatus, M.state.pitchNetReason, M.state.pitchDetector].join();
const orders = (n = "pitch") => w(n).sent.map((m) => m.type).filter((t) => t === "pause" || t === "resume");
let k = 0; const hop = (detector) => { k++; clock += 25; const t = k / 40; w("dsp").onmessage({ data: { type: "analysis", data: { intensity: -20, contextTime: t, absoluteTime: clock } } });
  say({ type: "pitch", pitch: 110, confidence: 0.9, voiced: true, contextTime: t - 0.05, triggerTime: t, ts: clock, detector, levelDb: -20, own: null, line: detector === "ac" ? [{ t: t - 0.09, hz: 110, conf: 0.9, regular: null }] : [{ t: t - 0.09, hz: 55, conf: 0.9, regular: false }, { t: t - 0.0775, hz: 56, conf: 0.9, regular: false }] }); };

api.setResonanceReader(false); await api.start(); const init = w("pitch").sent[0];
check("the pitch worker is told where the network is and that it is wanted; until it speaks the earlier detector draws", init.type === "init" && init.net.on === true && init.net.assetBase === "/Syrinx/" && words() === "idle,,ac", JSON.stringify(init.net));
status("loading"); check("loading", words() === "loading,,ac"); status("ready"); hop("ac"); check("ready, but the earlier one still draws", words() === "ready,,ac"); for (let i = 0; i < 12; i++) hop("ac");
const levels = () => api.pitchTraceRef.current.filter((p) => p.voiced).map((p) => p.level), before = levels().length; hop("net"); hop("net");
check("the network draws", words() === "ready,,net");
check("...and the pitch level is of its values alone", before > 5 && levels().slice(0, before).every((v) => v === 110) && levels().length > before && levels().slice(before).every((v) => v < 60), levels().join());
{
  const late = (from, more = {}) => { for (const n of ["dsp", "pitch"]) say({ type: "load", behindS: n === from ? 0.4 : 0 , ...(n === "pitch" ? more : {}) }, w(n)); clock += 1000; };
  late("pitch"); check("the computer is full, the resonance network off: the pitch network goes at once", orders().join() === "pause", orders().join()); status("slow"); hop("ac"); check("...and the page knows", words() === "slow,,ac");
  for (let i = 0; i < 30; i++) late(); check("...and comes back", orders().join() === "pause,resume"); status("ready"); hop("net");
  api.setResonanceReader(true); late("pitch", { behindS: 0.1, short: true }); check("the voice detector goes without: the resonance network first", orders("net").join() === "pause" && orders().length === 2);
  for (let i = 0; i < 4; i++) late("pitch", { behindS: 0.1, short: true }); check("...then the pitch network, never the detector", orders().join() === "pause,resume,pause" && w("pitch").sent.every((m) => m.type !== "vad"));
  status("slow"); hop("ac");
}
for (const reason of ["browser", "load", "run"]) { status("error", reason); check(`error, ${reason}: the earlier detector draws and the reason is there`, words() === `error,${reason},ac`); }
api.stop(); check("Mic off: what went wrong can still be read", words() === "error,load,ac" || words() === "error,run,ac");
await api.start(); status("loading"); status("ready"); hop("net"); const first = w("pitch");
api.setPitchReader(false); check("the earlier detector chosen while it runs: the worker is told, once", first.sent.filter((m) => m.type === "net").map((m) => m.on).join() === "false" && M.state.pitchNetStatus === "idle"); api.setPitchReader(false); status("ready"); status("error", "run");
check("...what it said just before it heard so changes nothing", M.state.pitchNetStatus === "idle" && M.state.pitchNetReason === null); hop("ac");
check("...and draws", M.state.pitchDetector === "ac" && first.sent.filter((m) => m.type === "net").length === 1);
api.stop(); check("Mic off", M.state.pitchNetStatus === "idle"); await api.start(); check("the next start keeps the choice", w("pitch") !== first && w("pitch").sent[0].net.on === false);
api.setPitchReader(true); check("the network chosen again", w("pitch").sent.at(-1).type === "net" && w("pitch").sent.at(-1).on === true);
say({ type: "net-status", status: "error", reason: "run" }, first); check("a word of the last session's worker changes nothing", M.state.pitchNetStatus === "idle");
done();
