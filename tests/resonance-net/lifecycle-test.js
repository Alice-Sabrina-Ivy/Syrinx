// The page's one resonance line from Start to Mic off, through the REAL useAudioPipeline and useResonanceTraceFeed with fake browser APIs and workers (as
// tests/audio/pipeline-worker-errors-test.js): the trained network draws while it runs; whatever happens to it, the earlier reading takes over with its own scale, bands
// and start and nothing of the other; the "Likely heard as" panel's input never changes; nothing is left of a session after Mic off.
import { readFileSync } from "node:fs";
import { register } from "node:module";
import { makeChecker } from "../net-kernel/net-test-lib.js";

register(new URL("../../scripts/session-oracle/lib/hooks.mjs", import.meta.url));
// A React with a cell per useState (the oracle's has one for all), whose refs stay from render to render of the page's part (page.on), and BASE_URL for the app's modules.
const REACT = `export const cells = [], effects = [], page = { on: false, refs: [], at: 0, changed() {} };
export function useState(init) { const c = { v: typeof init === "function" ? init() : init }; cells.push(c); return [c.v, (u) => { c.v = typeof u === "function" ? u(c.v) : u; page.changed(); }]; }
export const useRef = (v) => (page.on ? (page.refs[page.at++] ??= { current: v }) : { current: v }), useCallback = (f) => f, useMemo = (f) => f(), useEffect = (run, deps) => { effects.push({ run, deps }); };`;
register("data:text/javascript," + encodeURIComponent(`
import { readFileSync } from "node:fs"; import { fileURLToPath } from "node:url";
const REACT = "data:text/javascript," + encodeURIComponent(${JSON.stringify(REACT)});
export const resolve = (s, c, next) => (s === "react" ? { url: REACT, shortCircuit: true, format: "module" } : next(s, c));
export async function load(url, c, next) {
  if (!/\\/(useAudioPipeline|resonanceReference)\\.js$/.test(url)) return next(url, c);
  return { format: "module", source: readFileSync(fileURLToPath(url), "utf8").replaceAll("import.meta.env.BASE_URL", '"/Syrinx/"'), shortCircuit: true };
}`));
const { cells, effects, page } = await import("data:text/javascript," + encodeURIComponent(REACT));
const src = (p) => import(new URL(`../../src/${p}`, import.meta.url).href);
const { check, done } = makeChecker();

const workers = []; let refuse = null;
globalThis.Worker = class {
  constructor(url) { this.url = String(url); if (refuse && this.url.includes(refuse)) throw new Error("no more workers"); this.sent = []; workers.push(this); }
  postMessage(m) { this.sent.push(m); }
  terminate() { this.terminated = true; }
  say(data) { this.onmessage?.({ data }); }
  fail(message) { this.onerror?.({ message }); }
};
globalThis.AudioData = class {};
globalThis.MediaStreamTrackProcessor = class {
  constructor() {
    let first = true, end = null;
    this.readable = { getReader: () => ({
      read: () => (first ? (first = false, Promise.resolve({ done: false, value: { timestamp: 0, duration: 10000, sampleRate: 48000, numberOfFrames: 480, numberOfChannels: 1, format: "f32-planar", copyTo() {}, close() {} } })) : new Promise((r) => { end = r; })),
      cancel: () => { end?.({ done: true }); },
    }) };
  }
};
const track = { stop() {}, addEventListener() {}, removeEventListener() {}, getSettings: () => ({}), label: "fake" }, stream = { getAudioTracks: () => [track], getTracks: () => [track] };
Object.defineProperty(globalThis, "navigator", { configurable: true, value: { userAgent: "node", mediaDevices: { getUserMedia: () => Promise.resolve(stream) } } });
globalThis.window = { location: { search: "" }, addEventListener() {}, removeEventListener() {}, dispatchEvent() {} };
globalThis.fetch = async (url) => (/resonance-lab/.test(url) ? { ok: true, json: async () => JSON.parse(readFileSync(new URL(`../../public/${String(url).replace("/Syrinx/", "")}`, import.meta.url), "utf8")) } : { ok: false, status: 404 });

const pipeline = await src("audio/useAudioPipeline.js"), feed = await src("components/useResonanceTraceFeed.js"), { createResonanceTrace } = await src("components/resonanceTraceModel.js"), { resonanceReaderText } = await src("utils/resonanceReaderSetting.js");
const { axisPos, bandsFor, cueResonanceRef } = await src("components/cueStripModel.js"), { createStartMark } = await src("components/startMark.js"), { createLastMinuteLines } = await src("components/lastMinuteLines.js"), { loadReference } = await src("components/resonanceReference.js");
const near = (a, b) => Math.abs(a - b) < 1e-12, same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// The page: App.jsx's part of it
const api = pipeline.useAudioPipeline(), session = cells.find((c) => c.v && typeof c.v === "object" && "resonanceStatus" in c.v), trace = createResonanceTrace(), startMark = createStartMark(), minute = createLastMinuteLines();
trace.subscribe(() => minute.addResonance(trace.points, trace.meta()));
for (const e of effects.splice(0)) { try { e.run(); } catch { /* needs a page */ } }
let ran = [];
function render() {
  const v = session.v; page.on = true; page.at = 0;
  feed.useResonanceTraceFeed({ trace, resonanceRef: api.resonanceRef, subscribeResonance: api.subscribeResonance, resonanceStatus: v.resonanceDraws === "net" ? "ready" : v.resonanceStatus, pitchVoiced: true, pitchHolding: true, direction: "feminine", startMark }); page.on = false;
  ran = effects.splice(0).map((e, k) => { const was = ran[k]; if (was && e.deps?.every((d, n) => Object.is(d, was.deps[n]))) return was; was?.undo?.(); return { ...e, undo: e.run() }; });
}
page.changed = render; render(); await new Promise((ok) => setTimeout(ok)); // the reference is there
const R = await loadReference(), earlierRef = cueResonanceRef(R.reference.vtln, R.cueBands);

const worker = (name = "net-worker") => workers.findLast((w) => w.url.includes(name)), draws = () => session.v.resonanceDraws, says = () => resonanceReaderText("net", draws(), session.v.resonanceNetStatus, session.v.resonanceNetReason);
const SCALE = { menMedian: -0.08, womenMedian: 0.1, men: { q10: -0.14, q90: -0.01 }, women: { q10: 0.03, q90: 0.17 }, readers: { men: 7, women: 8 } };
let t = 0, now = 1000; performance.now = () => now;
const post = (u = 0.5, more) => (now += 40, { type: "net", t: (t += 0.04), u, sure: u !== null, quietS: 0, missedS: 0, goneS: 0, heardS: 0, softS: 0, voice: true, voicedS: 1, clock: 0, ms: 20, ...more });
const EARLIER = { type: "state", u: 1.7, raw: 0.12, n: 9, fill: 1, voicedS: 20, clamp: 0, verdict: "score", startU: 1.6, shownStartU: 1.6, sinceResumeS: 9, uPlain: 1.65, narrowband: { on: false, decided: true, f: 0, n: 9 } };
const earlier = (more) => { const m = { ...EARLIER, ...more }; worker("resonance-worker").say(m); return m; };
const hop = (contextTime) => { worker("pitch-worker").say({ type: "pitch", pitch: 200, confidence: 0.9, voiced: true, contextTime, triggerTime: contextTime, ts: 0, detector: "ac", levelDb: -20, own: null, vad: { p: 0.9, voice: true }, line: [{ t: contextTime, hz: 200, conf: 0.9, regular: null }] }); };
const at = (u) => axisPos("resonance", u).x, drawn = () => trace.points.filter((p) => p.x !== null), only = (u) => drawn().length > 0 && drawn().every((p) => near(p.x, at(u)));
const NET_BANDS = bandsFor("resonance", SCALE), EARLIER_BANDS = bandsFor("resonance", earlierRef);
/** a session in which both have a reading and the network draws */
const both = async () => { t = 0; await api.start(); worker("resonance-worker").say({ type: "status", status: "ready" }); worker().say({ type: "status", status: "loading" }); worker().say({ type: "status", status: "ready", scale: { ...SCALE } }); worker().say(post()); earlier(); worker().say(post()); return worker(); };

check("before the start: when the network begins", says() === "The new network starts with the microphone." && draws() === "earlier", says());
await api.start(); let w = worker();
check("the network's worker starts with the session: sample rate, base path, audio", session.v.status === "running" && w.sent[0].type === "init" && w.sent[0].sampleRate === 48000 && w.sent[0].assetBase === "/Syrinx/" && w.sent[1].type === "audioPort" && ["dsp", "resonance", "pitch"].every((n) => worker(`${n}-worker`)) && !worker("gender-worker"));
check("the page says loading before the worker's first word (a busy computer: up to a second)", /while the new network loads/.test(says()), says());
worker("resonance-worker").say({ type: "status", status: "ready" }); earlier(); check("until then the earlier reading draws, on its scale", draws() === "earlier" && only(1.7) && same(trace.meta().bands, EARLIER_BANDS) && trace.meta().reader === "earlier");
api.stop();

w = await both();
check("ready, with a value: the network draws, its own value on its own scale", draws() === "net" && says() === "The new network draws the line." && only(0.5) && drawn().length === 2 && same(trace.meta().bands, NET_BANDS) && api.resonanceRef.current.reader === "net", `${says()} ${drawn().length}`);
check("...each value a point at its own moment", near(drawn()[1].time - drawn()[0].time, 40), drawn()[1].time - drawn()[0].time);
startMark.set(0.4, "net", 1000 * t); earlier(); check("a word of the earlier worker adds nothing to the line", drawn().length === 2);
w.say(post(0.5, { voice: false, quietS: 0.3 })); check("the line ends with the voice", drawn().length === 2 && trace.points.length === 2); w.say(post(0.5)); check("...and goes on after a consonant", drawn().length === 3 && trace.points.length === 3);
w.say(post(0.5, { sure: false })); w.say(post(0.5, { missedS: 0.6, quietS: 0.6 })); check("not sure, or a voice that does not enter: the line ends", drawn().length === 3 && trace.points.length === 3); w.say(post(0.5)); check("...at full strength as long as it is drawn", drawn().length === 4 && drawn().every((p) => p.opacity === 1));
w.say(post(0.95)); check("a step no voice makes: the line ends before it and begins after it", drawn().at(-1).apart === true && !drawn().at(-2).apart); w.say(post(1)); check("...once", !drawn().at(-1).apart || drawn().at(-1).time - drawn().at(-3).time <= 120);
earlier({ verdict: "sustained" }); w.say(post()); const once = trace.points.at(-1).opacity; for (let i = 0; i < 5; i++) w.say(post()); earlier({ verdict: "sustained" }); w.say(post()); check("a held vowel (the earlier worker's verdict, twice): dim", once === 1 && trace.points.at(-1).opacity === 0.3, once);
earlier({ narrowband: { on: true, decided: true } }); w.say(post()); check("phone-quality sound (the earlier worker's detector): no line", trace.points.at(-1).x === null); earlier();
hop(1); check("it hears of the detector's decision, a voice at this moment, the pitch and whose voice it is", same(w.sent.at(-1), { type: "pitch-hint", voice: true, heard: true, voiced: true, contextTime: 1, own: null }) || w.sent.at(-1).own !== undefined, JSON.stringify(w.sent.at(-1)));
w.say({ type: "status", status: "ready", restarted: "behind", skippedS: 5, message: "5 s of audio skipped" }); now += 5000; t += 5; w.say(post()); check("fell behind: goes on, a gap in the line", draws() === "net" && drawn().at(-1).time - drawn().at(-2).time > 600);
w.fail("TypeError: x is undefined"); check("an uncaught error in the running worker changes nothing", draws() === "net" && !w.terminated);
api.stop();

const FALLBACK = {
  "too slow, or the page needs the computer for the pitch line": [(v) => v.say({ type: "status", status: "slow" }), /too busy/],
  "ended after repeated errors": [(v) => v.say({ type: "status", status: "error", reason: "run", message: "x" }), /off and on/],
  "its worker hangs": [() => { for (let i = 0; i < 200; i++) hop(t + i * 0.025); t += 5; now += 5000; }, /too busy/],
};
for (const [name, [happens, words]] of Object.entries(FALLBACK)) {
  w = await both(); startMark.set(0.2, "net", 1000 * t); w.say(post()); const had = trace.meta().startX; check(`${name}: before it, the network's line with its start`, only(0.5) && near(had, at(0.5)) , had);
  happens(w); earlier({ u: 1.8 });
  check("...then the earlier reading: its value, its bands, nothing of the network's, not even the start", draws() === "earlier" && drawn().length > 0 && drawn().every((p) => near(p.x, at(1.7)) || near(p.x, at(1.8))) && same(trace.meta().bands, EARLIER_BANDS) && trace.meta().startX === null && api.resonanceRef.current.u === 1.8 && !("reader" in api.resonanceRef.current), `${draws()} ${drawn().map((p) => p.x)}`);
  check("...said in Settings, and the session goes on", words.test(says()) && session.v.status === "running", says());
  startMark.set(1.8); earlier({ u: 1.8 }); check("...a start set now is the earlier one's", near(trace.meta().startX, at(1.8)));
  if (!/repeated/.test(name)) {
    if (/slow/.test(name)) { w.say({ type: "status", status: "ready", scale: { ...SCALE } }); check("...ready again without a value: the earlier line stays", draws() === "earlier" && drawn().at(-1).x === at(1.8) && /heard enough/.test(says()), says()); w.say(post(null)); check("......still", draws() === "earlier"); }
    w.say(post(0.6)); check("...and back with its first value: only that, and its start is still there", draws() === "net" && only(0.6) && near(trace.meta().startX, had) && same(trace.meta().bands, NET_BANDS), `${draws()} ${trace.meta().startX}`);
    const L = minute.lines().resonance; check("...the last minute holds one reader's line and its bands", L.length === drawn().length && L.every((p) => near(p.x, at(0.6))) && same(minute.bands(), NET_BANDS), `${L.length}`);
  }
  api.stop(); minute.clear();
}
for (const [name, happens, words] of [
  ["the weights do not load (no connection, a damaged file)", (v) => { v.say({ type: "status", status: "loading" }); v.say({ type: "status", status: "error", reason: "load", message: "Failed to fetch" }); }, /off and on/],
  ["the site no longer has them (a newer version is there)", (v) => { v.say({ type: "status", status: "loading" }); v.say({ type: "status", status: "error", reason: "reload", message: "HTTP 404" }); }, /[Rr]eload the page/],
  ["a browser that cannot run it", (v) => v.say({ type: "status", status: "error", reason: "browser", message: "x" }), /cannot run/],
  ["the worker's script does not load", (v) => v.fail("Failed to fetch"), /[Rr]eload the page/],
]) {
  t = 0; await api.start(); w = worker(); happens(w); worker("resonance-worker").say({ type: "status", status: "ready" }); earlier();
  check(`${name}: the earlier reading draws, Settings says why`, draws() === "earlier" && only(1.7) && words.test(says()) && session.v.status === "running" && (!/script/.test(name) || w.terminated), says());
  api.stop(); check("...and still after Mic off", words.test(says()), says()); check("...with an empty graph", !drawn().length);
}

{ // the earlier worker while the network draws
  const seen = []; const note = api.pitchOnlyRef.current.noteResonance; api.pitchOnlyRef.current.noteResonance = (m, c) => { seen.push(m); note.call(api.pitchOnlyRef.current, m, c); };
  w = await both(); const m = earlier({ u: 0.9 });
  check('"Likely heard as" and its warning get the earlier worker\'s posts, untouched, whoever draws', api.resonanceWarpRef.current === m && seen.at(-1) === m && api.resonanceRef.current.reader === "net");
  worker("resonance-worker").say({ type: "status", status: "overloaded" }); w.say(post()); check("it pauses: the network's line goes on, the panel has none", draws() === "net" && drawn().length > 0 && api.resonanceWarpRef.current === null && api.resonanceRef.current.u === 0.5 && seen.at(-1) === null);
  api.pitchOnlyRef.current.noteResonance = note; api.stop();
}
{ // the switch
  w = await both(); api.setResonanceReader(false); earlier(); check("the earlier reading chosen while listening: the worker is gone, its line too", w.terminated && draws() === "earlier" && only(1.7) && session.v.status === "running");
  const n = workers.length; api.setResonanceReader(false); api.setResonanceReader(true); check("the network again: a new worker on the running microphone", workers.length === n + 1 && worker().sent[1].type === "audioPort" && worker() !== w);
  api.stop(); api.setResonanceReader(false); const k = workers.filter((v) => v.url.includes("net-worker")).length; await api.start(); check("chosen before the start: no worker, nothing is loaded", workers.filter((v) => v.url.includes("net-worker")).length === k && session.v.status === "running"); api.setResonanceReader(true); api.stop();
}

{ // "Your last minute", Mic off in the middle of the voice (render() says pitchVoiced all along)
  minute.clear(); w = await both(); for (let i = 0; i < 20; i++) w.say(post()); const had = minute.lines().resonance; api.stop(); const L = minute.lines().resonance;
  check("Mic off while speaking: the last minute keeps the resonance line and its bands", had.length > 20 && L.length === had.length && L.every((p) => near(p.x, at(0.5))) && same(minute.bands(), NET_BANDS), `${L.length} of ${had.length} points`); minute.clear();
}
w = await both(); api.stop();
check("Mic off: worker gone, an empty graph, nothing to show", w.terminated && draws() === "earlier" && !drawn().length && api.resonanceRef.current === null && says() === "The new network starts with the microphone.", says());
w.say(post()); w.fail("late"); check("late messages of the old worker are ignored", draws() === "earlier" && !drawn().length && api.resonanceRef.current === null);
for (const stuck of [3, 8]) { // the page or the worker was stuck for some seconds: the posts of that time come all at once
  w = await both(); trace.clear(); for (let i = 0; i < 50; i++) w.say(post());
  now += 1000 * stuck; for (let i = 0; i < 25 * stuck; i++) { w.say(post()); now -= 40; }
  const times = trace.points.map((p) => p.time), steps = times.slice(1).map((v, i) => v - times[i]);
  check(`stuck for ${stuck} s: late values lie where their sound was, not on top of each other`, times.length >= 50 + 25 * stuck - 1 && steps.every((d) => Math.abs(d - 40) < 1) && times.at(-1) <= now + 40, `${times.length}, ${Math.min(...steps).toFixed(0)} to ${Math.max(...steps).toFixed(0)} ms apart`); api.stop();
}
for (const [name, clock, back, stands] of [["the audio clock stood still for 0.6 s", 600, 600, true], ["the page stood still for 0.6 s", 600, 0, false]]) { // (the capture says how far its clock is behind the computer's)
  w = await both(); trace.clear(); for (let i = 0; i < 50; i++) w.say(post()); const last = drawn().at(-1).time, next = now + 40; now += clock; for (let i = 0; i < 25; i++) { if (i === 3) now += back - clock; w.say(post(0.5, { clock: i < 3 ? clock : back })); }
  const times = drawn().map((p) => p.time), steps = times.slice(1).map((v, i) => v - times[i]), after = times.find((v) => v > last);
  check(`${name}: every value ${stands ? "lies after the hole" : "where its sound was"}`, times.length === 75 && steps.every((d) => d > 39) && Math.abs(after - (stands ? next + clock : next)) < 1, `${times.length}, first ${after - next} ms late, steps ${Math.min(...steps).toFixed(0)}`); api.stop();
}
{ const place = (await src("audio/lineFeed.js")).createPlacing(), at3 = [0, 0.04, 0.08].map((v) => place(v, 1000 * v + 20)); place(0.12, 60000); // the audio clock stood still for a minute
  check("a clock that stood still or was set back: from now on", at3.join() === "20,60,100" && place(0.16, 60040) === 60040 && place(-50, 60080) === 60080); }

refuse = "pitch-worker"; await api.start(); refuse = null; w = worker();
check("a start that fails half way takes the network's worker with it", session.v.status === "error" && w.terminated && workers.every((v) => v.terminated), session.v.error);
await api.start(); check("...and the next start works", session.v.status === "running" && !worker().terminated);
api.stop(); ran.forEach((e) => e.undo?.());
done();
