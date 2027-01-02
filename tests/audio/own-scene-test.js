// own-scene-test.js — another voice on the page (src/audio/ownVoice.js): the user speaks, a video speaks much more quietly, the user goes on.
// The REAL hook with the rule switched on, whatever is shipped; then the words the page has for it.
//
//   node tests/audio/own-scene-test.js
import { register } from "node:module";
import { readFileSync } from "node:fs";
import { AC } from "../../src/audio/pitchPost.js";
import { cueSummary, pitchReadout } from "../../src/components/cueStripModel.js";
import { dotPoint } from "../../src/components/pitchLine.js";
import { makeChecker } from "../net-kernel/net-test-lib.js";

register(new URL("../../scripts/session-oracle/lib/hooks.mjs", import.meta.url));
register("data:text/javascript," + encodeURIComponent(`
import { readFileSync } from "node:fs"; import { fileURLToPath } from "node:url";
const read = (url) => readFileSync(fileURLToPath(url.split("?")[0]), "utf8"), module = (source) => ({ format: "module", shortCircuit: true, source });
export const load = (url, c, next) => (/useAudioPipeline\\.js/.test(url) ? module(read(url).replaceAll("import.meta.env.BASE_URL", '"/Syrinx/"'))
  : /ownVoice\\.js/.test(url) ? module(read(url).replace(/export const OWN_VOICE = [^;]+;/, "export let OWN_VOICE = null; globalThis.setOwnVoice = (rule) => { OWN_VOICE = rule; };")) : next(url, c));`));
const { M } = await import("../../scripts/session-oracle/lib/react-mock.mjs");
const { check, done } = makeChecker();
const RULE = { belowDb: 8, memoryS: 120, share: 0.15, trustS: 10, longestS: 12 };

// ---- the hook on a clock of its own (as in line-feed-test.js) ----
let clock = 0, ids = 0; const timers = new Map(), ORIGIN = 1.7e12;
Object.defineProperty(globalThis, "performance", { value: { now: () => clock, timeOrigin: ORIGIN, mark() {}, measure() {} }, configurable: true, writable: true });
globalThis.setTimeout = (fn, ms = 0) => { timers.set(++ids, { fn, at: clock + ms }); return ids; };
globalThis.clearTimeout = (id) => { timers.delete(id); };
const until = (t) => { for (;;) { const next = [...timers].filter(([, e]) => e.at <= t).sort((a, b) => a[1].at - b[1].at)[0]; if (!next) break; timers.delete(next[0]); clock = Math.max(clock, next[1].at); next[1].fn(); } clock = t; };
const workers = [];
globalThis.Worker = class {
  constructor(url) { this.name = /([a-z]+)-worker/.exec(String(url))[1]; this.sent = []; workers.push(this); }
  postMessage(m) { this.sent.push(m); }
  terminate() {}
};
globalThis.AudioData = class {};
globalThis.MediaStreamTrackProcessor = class { constructor() { let first = true; this.readable = { getReader: () => ({ cancel() {}, read: () => (first ? (first = false, Promise.resolve({ value: { timestamp: 0, duration: 10000, sampleRate: 48000, numberOfFrames: 480, numberOfChannels: 1, format: "f32-planar", copyTo() {}, close() {} } })) : new Promise(() => {})) }) }; } };
const track = { stop() {}, addEventListener() {}, removeEventListener() {}, getSettings: () => ({}) }, stream = { getAudioTracks: () => [track], getTracks: () => [track] };
Object.defineProperty(globalThis, "navigator", { configurable: true, value: { userAgent: "node", mediaDevices: { getUserMedia: () => Promise.resolve(stream) } } });
globalThis.window = { location: { search: "" }, addEventListener() {}, removeEventListener() {}, dispatchEvent() {} };
const HOOK = new URL("../../src/audio/useAudioPipeline.js", import.meta.url).href;
await import("../../src/audio/ownVoice.js");

/** parts: [until s, hz, dB, voice heard][]; -> the page's state, recorded frame and hints of every hop, and the line */
let made = 0;
async function scene(rule, detector, parts) {
  M.refs = []; M.effects = []; M.state = null; workers.length = 0; timers.clear(); clock = 0;
  globalThis.setOwnVoice(rule);
  const page = (await import(`${HOOK}?own=${++made}`)).useAudioPipeline(), frames = [], states = [], fed = { heardAs: [], warning: [] }, heard = [];
  for (const e of M.effects) { try { e(); } catch { /* needs a page */ } }
  page.frameCallbackRef.current = (f) => frames.push(f);
  await page.start();
  const worker = (name) => workers.findLast((w) => w.name === name), dsp = worker("dsp"), pitch = worker("pitch"), first = worker("resonance");
  for (const [n, type] of [["pitch", "net-status"], ["net", "status"]]) worker(n).onmessage({ data: { type, status: "ready" } }); // the voice model loads after them
  for (const [name, ref] of [["heardAs", page.heardAsRef], ["warning", page.pitchOnlyRef]]) { const add = ref.current.addPitch; ref.current.addPitch = (m) => { fed[name].push(m.f0); add.call(ref.current, m); }; }
  for (let k = 1; k <= parts.at(-1)[0] * 40; k++) {
    const at = 0.025 * k, [, hz, db, voice = hz !== null] = parts.find(([end]) => at <= end), conf = hz === null ? 0.1 : 0.9;
    until(25 * k + 1);
    dsp.onmessage({ data: { type: "analysis", data: { intensity: db, formants: null, spectralTilt: null, hnr: hz === 110 ? 3 : 12, contextTime: at, absoluteTime: ORIGIN + clock } } });
    until(25 * k + 3);
    pitch.onmessage({ data: { type: "pitch", ts: ORIGIN + clock, contextTime: at - 0.05, triggerTime: at, pitch: hz, confidence: conf, voiced: hz !== null, detector, own: null, levelDb: db, vad: { p: hz === null && voice ? 0.9 : conf, voice },
      line: detector === AC ? [{ t: at - 0.09, hz, conf, regular: null }] : [0.06, 0.0475].map((back) => ({ t: at - back, hz, conf, regular: true })) } });
    if (k % 8 === 0) first.onmessage({ data: { type: "state", u: 1 } });
    states.push(M.state); heard.push(page.resonanceRef.current?.heard);
  }
  until(clock + 100);
  const between = (list, a, b) => list.slice(a * 40, b * 40);
  return {
    states: (a, b) => between(states, a, b), frames: (a, b) => between(frames, a, b), heard: (a, b) => between(heard, a, b), fed: (name, a, b) => between(fed[name], a, b),
    hints: (a, b) => workers.filter((w) => /resonance|net|gender/.test(w.name)).map((w) => between(w.sent.filter((m) => m.type === "pitch-hint"), a, b)),
    line: (hz) => page.pitchTraceRef.current.filter((p) => p.voiced && p.pitch === hz), trace: () => page.pitchTraceRef.current,
  };
}
const USER = [200, -25], VIDEO = [110, -45], QUIET = [null, -70];

{
  const P = await scene(RULE, "net", [[20, ...USER], [20.5, ...QUIET], [27, ...VIDEO], [27.5, ...QUIET], [32, ...USER]]);
  const video = P.states(21, 27), back = P.states(28, 32), theirs = P.line(110);
  check("the video is on the line, marked, and has no level to be judged by", theirs.length > 480 && theirs.filter((p) => p.own !== false).length <= 16 && theirs.every((p) => p.own !== false || p.level === null), theirs.filter((p) => p.own !== false).length);
  check("...the user is not, but for the first hop of a new phrase", P.line(200).length > 300 && P.line(200).filter((p) => p.own === false).length <= 2, P.line(200).filter((p) => p.own === false).length);
  check("no number, no level, no steadiness, no voice quality: they were the user's", video.every((s) => s.pitch === null && s.pitchLevel === null && s.noteName === null && s.steadiness === null && s.steadinessHz === null && s.hnr === null));
  check("the page knows why", video.every((s) => s.otherVoice && !s.pitchVoiced && !s.pitchHolding && s.voiceHeard !== false));
  check("recorded as nobody's voice of the session, with its mark", P.frames(21, 27).every((f) => !f.voiced && f.own === false) && P.frames(1, 20).every((f) => f.voiced && !("own" in f)));
  check("the user is back at once", back.every((s) => s.pitch === 200 && s.pitchVoiced && !s.otherVoice) && P.frames(28, 32).every((f) => f.voiced && !("own" in f)));
  const mute = P.hints(21, 27), open = [...P.hints(1, 20), ...P.hints(28, 32)];
  check("the three workers that take a pitch hear of no voice meanwhile", mute.length === 3 && mute.every((h) => h.length === 240 && h.every((m) => !m.voiced || m.own === false)) && open.every((h) => h.every((m) => m.voiced && m.own !== false)), mute.map((h) => h.length));
  check("...nor do the two that count pitches", ["heardAs", "warning"].every((n) => P.fed(n, 21, 27).every((hz) => hz === null) && P.fed(n, 1, 20).every((hz) => hz === 200)));
  check("the resonance row is told that its worker had nothing", P.heard(1, 20).every(Boolean) && P.heard(21.3, 27).every((h) => h === false) && P.heard(28, 32).every(Boolean));
  check("in the pause after the video: no old number", P.states(27.2, 27.5).every((s) => s.pitch === null));
  check("the voice quality afterwards is the user's alone", back.every((s) => s.hnr === 12), JSON.stringify(back[0]?.hnr));
}
{
  const P = await scene(RULE, "net", [[20, ...USER], [40, ...VIDEO]]);
  const Q = await scene(RULE, "net", [[20, ...USER], [20.5, ...QUIET], [27, 210, -45], [30, ...USER]]);
  check("steadiness has nothing of the video when the user goes straight on", Q.states(27.1, 30).every((s) => s.steadiness === null || s.steadiness < 0.1) && Q.states(28, 30).every((s) => s.steadiness !== null));
  check(`a softer voice that goes on counts after ${RULE.longestS} s`, P.states(21, 31.5).every((s) => s.otherVoice) && P.states(33, 40).every((s) => s.pitch === 110 && s.pitchVoiced && !s.otherVoice));
}
{ // the 0.4 s the voiced flags stay up after the last pitch the voice filter lets through (it opens after three hops) belong to whoever spoke
  const gap = (db) => [null, db, true];
  const P = await scene(RULE, "net", [[20, ...USER], [20.5, ...QUIET], [23, ...VIDEO], [23.2, ...gap(-45)], [25, ...VIDEO], [25.3, ...QUIET], [27, ...VIDEO], [28, ...USER], [28.2, ...gap(-25)], [30, ...USER]]);
  check("between the words of the quieter voice: still theirs, never the user's", P.states(21, 27).every((s) => s.otherVoice && !s.pitchVoiced && s.pitch === null), P.states(21, 27).filter((s) => !s.otherVoice || s.pitchVoiced).length);
  check("...and between the user's words the user's", P.states(27.5, 30).every((s) => s.pitchVoiced && !s.otherVoice));
}
{ // what App asks for "Voice heard, no clear pitch"
  const P = await scene(null, "net", [[2, ...USER], [4, null, -30, true], [6, null, -30, false]]);
  const all = (a, b, want) => P.states(a, b).every((s) => s.voiceHeard === want);
  check("a voice without a pitch is heard, noise is not", all(1, 2, true) && all(6 - 1.5, 6, false), JSON.stringify(P.states(2.5, 4).at(-1).voiceHeard));
}
{
  const parts = [[20, ...USER], [20.5, ...QUIET], [27, ...VIDEO], [32, ...USER]], off = await scene(null, "net", parts), ac = await scene(RULE, AC, parts);
  for (const [name, P] of [["no rule", off], ["the autocorrelation detector's line", ac]]) check(`${name}: everybody is the user`, P.states(21, 27).every((s) => s.pitch === 110 && s.pitchVoiced && !s.otherVoice) && P.trace().every((p) => p.own !== false) && P.frames(21, 27).every((f) => f.voiced && !("own" in f)));
}
{ // the words, and the dot
  const points = (n, more) => Array.from({ length: n }, () => ({ pitch: 200, voiced: true, ...more })), line = (mine) => [...points(8, { own: false }), ...points(mine)].map((p, i) => ({ ...p, time: 12.5 * i }));
  check("the dot waits for a piece of the user's own line, as after a pause", dotPoint(line(5), null, 170) === null && dotPoint(line(9), null, 220)?.index === 16);
  const said = pitchReadout({ voiced: false, holding: false, quiet: true, noPitch: "quieter", direction: "feminine" });
  check("the word beside the number", said.word === "quieter, not counted" && said.status === null, JSON.stringify(said));
  check("...and for screen readers", cueSummary("pitch", { state: "idle", noPitch: "quieter" }) === "Pitch: a voice much quieter than yours, not counted.");
  const src = (f) => readFileSync(new URL(`../../src/${f}`, import.meta.url), "utf8");
  check("the dock says so too, and gets it from the hook", /noPitch === "quieter" \? "Quieter voice, not counted"/.test(src("components/PracticeDock.jsx")) && /voiceHeard, (pitchVoiced, )?otherVoice/.test(src("App.jsx")));
}
done();
