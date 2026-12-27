// session-rule-test.js — "Count on your target" and a session's figures say the same of the same voice: the REAL audio hook
// (useAudioPipeline.js) under the pitch network's messages, a session's recording and the exercises' tap listening at once.
// The voice: talk, a noise the voice filter hides, a hum that stands after the filter has stopped hearing it (audio/heldLine.js), silence.
// docs/guided-exercises-design.md §8, §12.
//
//   node tests/exercises/session-rule-test.js
import { clock, later, render, unmount } from "../audio/small-react.js";
import { makeChecker } from "../net-kernel/net-test-lib.js";
import { setExerciseFrameTap } from "../../src/exercises/bridge.js";
import { countResult, createFrameLog } from "../../src/exercises/results.js";
import { createTakeVoiceLog } from "../../src/exercises/takeChecks.js";
import { computeSummaryStats, isCounted } from "../../src/utils/sessionStats.js";

const { check, done } = makeChecker(), ORIGIN = 1.7e12;
performance.timeOrigin = ORIGIN; performance.mark = performance.measure = () => {};
const workers = [];
globalThis.Worker = class { constructor(url) { this.name = /([a-z]+)-worker/.exec(String(url))[1]; workers.push(this); } postMessage() {} terminate() {} };
globalThis.AudioData = class {};
globalThis.MediaStreamTrackProcessor = class { constructor() { let first = true; this.readable = { getReader: () => ({ cancel() {}, read: () => (first ? (first = false, Promise.resolve({ value: { timestamp: 0, duration: 10000, sampleRate: 48000, numberOfFrames: 480, numberOfChannels: 1, format: "f32-planar", copyTo() {}, close() {} } })) : new Promise(() => {})) }) }; } };
const track = { stop() {}, addEventListener() {}, removeEventListener() {}, getSettings: () => ({}) }, stream = { getAudioTracks: () => [track], getTracks: () => [track] };
Object.defineProperty(globalThis, "navigator", { configurable: true, value: { userAgent: "node", mediaDevices: { getUserMedia: () => Promise.resolve(stream) } } });
globalThis.window = { location: { search: "" }, addEventListener() {}, removeEventListener() {}, dispatchEvent() {} };
const { useAudioPipeline } = await import("../../src/audio/useAudioPipeline.js");

/** parts: [seconds, { hz, p, voice, db }] -> { rows: as CombinedDashboard keeps them, log, take } */
async function listen(parts) {
  clock.reset(); workers.length = 0;
  let api; const Page = () => { api = useAudioPipeline(); };
  render(Page); const started = api.start(); for (let i = 0; i < 20; i++) await new Promise((r) => later(r, 0)); await started; render(Page);
  const rows = [], log = createFrameLog(), take = createTakeVoiceLog(), from = clock.now();
  api.frameCallbackRef.current = (f) => rows.push({ ...f, timestampMs: clock.now() - from });
  setExerciseFrameTap((f) => { log.push(f, clock.now() - from); take.push(f); });
  const worker = (n) => workers.findLast((w) => w.name === n), until = (t) => clock.run(from + t, () => render(Page)); let k = 0;
  for (const [s, { hz = () => null, p = 0, voice = false, db = -75 }] of parts) for (let i = 0; i < Math.round(s * 40); i++) {
    const t = ++k * 0.025, line = [0.09, 0.0775].map((b, j) => { const q = hz(2 * k + j); return { t: t - b, hz: q, conf: q ? 0.9 : 0.1, regular: true }; }), pitch = line[1].hz;
    until(25 * k + 1); worker("dsp").onmessage({ data: { type: "analysis", data: { intensity: db, formants: null, spectralTilt: null, hnr: null, contextTime: t, absoluteTime: ORIGIN + clock.now() } } });
    until(25 * k + 3); worker("pitch").onmessage({ data: { type: "pitch", ts: ORIGIN + clock.now(), contextTime: t - 0.05, triggerTime: t, pitch, confidence: pitch ? 0.8 : 0.2, voiced: pitch !== null, detector: "net", own: null, levelDb: db, vad: { p, voice }, line } });
    render(Page);
  }
  setExerciseFrameTap(null); api.stop(); unmount();
  return { rows, log, take };
}

const loud = { db: -30 }, talk = (s, hz) => [s, { hz: (n) => hz * 2 ** (Math.sin(n / 6) / 4), p: 0.9, voice: true, ...loud }];
const hum = (s, more = {}) => [s, { hz: (n) => 120 * 2 ** ((n % 2) * 0.0025), ...loud, ...more }];
const { rows, log, take } = await listen([[1, {}], talk(4, 200), [1, { voice: true }], [3, {}], [4, { hz: (n) => 90 * 2 ** (Math.sin(n / 3) / 2), ...loud }], [2, {}], talk(1, 200), [1, { voice: true }], hum(0.6, { p: 0.9, voice: true }), hum(2, { voice: true }), hum(6), [2, {}]]);
const gates = new Set(rows.map((r) => r.voiceGate)), counted = rows.filter(isCounted).length * 0.025;
check("the run holds all of it: heard, hidden and held moments, of the network", ["voice", "hidden", "held"].every((g) => gates.has(g)) && rows.some((r) => r.voiced && r.voiceGate === "hidden") && rows.filter((r) => r.voiced).every((r) => r.detector === "net"), [...gates].join());
check("the tap got every frame the session got", log.length === rows.length && rows.length > 900, `${log.length} ${rows.length}`);
for (const direction of ["feminine", "masculine", "androgynous"]) {
  const own = countResult(log.frames(), direction), session = computeSummaryStats(rows, { directionLog: [{ atMs: 0, direction }] });
  check(`${direction}: the same share in the band, the same voiced time`, own.inBandPct === session.pctTimeInPitchTarget && Math.abs(own.voicedS - counted) < 0.06 && Math.round(counted) === session.voicedDurationSeconds, JSON.stringify([own, session.pctTimeInPitchTarget, session.voicedDurationSeconds]));
}
check("\"Voice so far\" and a take's voice are that time too, without the noise that was hidden", Math.abs(log.voicedSeconds() - counted) < 1e-6 && Math.abs(take.stats().voicedS - counted) < 0.01 && counted > 12 && counted < 14.5, `${log.voicedSeconds()} ${take.stats().voicedS} ${counted}`);
done();
