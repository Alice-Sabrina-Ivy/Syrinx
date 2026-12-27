// held-line-page-test.js — a long hum on the whole way from the workers' messages to what the page says: the REAL audio hook (useAudioPipeline.js) with the page's two
// clocks of what is shown (useShownVoice.js, as in App.jsx). While the hum stands although the voice detector no longer hears it (heldLine.js) the pitch number, the HNR
// and the dock's words go with the line; the resonance's flags do not.
//
//   node tests/audio/held-line-page-test.js
import { readFileSync } from "node:fs";
import { clock, later, render, unmount } from "./small-react.js";
import { makeChecker } from "../net-kernel/net-test-lib.js";

const { check, done } = makeChecker(), src = (p) => new URL(`../../src/${p}`, import.meta.url), text = (p) => readFileSync(src(p), "utf8").replace(/\r\n/g, "\n"), ORIGIN = 1.7e12;
performance.timeOrigin = ORIGIN; performance.mark = performance.measure = () => {};
const workers = [];
globalThis.Worker = class { constructor(url) { this.name = /([a-z]+)-worker/.exec(String(url))[1]; this.sent = []; workers.push(this); } postMessage(m) { this.sent.push(m); } terminate() {} };
globalThis.AudioData = class {};
globalThis.MediaStreamTrackProcessor = class { constructor() { let first = true; this.readable = { getReader: () => ({ cancel() {}, read: () => (first ? (first = false, Promise.resolve({ value: { timestamp: 0, duration: 10000, sampleRate: 48000, numberOfFrames: 480, numberOfChannels: 1, format: "f32-planar", copyTo() {}, close() {} } })) : new Promise(() => {})) }) }; } };
const track = { stop() {}, addEventListener() {}, removeEventListener() {}, getSettings: () => ({}) }, stream = { getAudioTracks: () => [track], getTracks: () => [track] };
Object.defineProperty(globalThis, "navigator", { configurable: true, value: { userAgent: "node", mediaDevices: { getUserMedia: () => Promise.resolve(stream) } } });
globalThis.window = { location: { search: "" }, addEventListener() {}, removeEventListener() {}, dispatchEvent() {} };
const { useAudioPipeline } = await import(src("audio/useAudioPipeline.js").href), { useShownVoice } = await import(src("components/useShownVoice.js").href);

// The page's own lines: App's two clocks and what it makes of them, and the dock's words.
const app = text("App.jsx"), dock = text("components/PracticeDock.jsx"), call = (name) => app.match(new RegExp(`const ${name} = useShownVoice\\(\\{([^}]*)\\}\\);`))[1];
const both = new Function("useShownVoice", "s", `const { voiced, holding, pitchVoiced, pitchHolding, voiceHeard = null, otherVoice, line: ofLine, pitch, pitchLevel, hnr, intensity, resonanceWarpRef } = s, earlierStatus = "ready";
  const shown = useShownVoice({${call("shown")}}), stood = useShownVoice({${call("stood")}}); ${app.match(/const line = \{ voiced: ofLine[^;]*;/)[0]} return { shown, stood, line, hnr: ${/hnr=\{(\w+\.hnr)\}/.exec(app)[1]} };`);
const words = new Function("noSound", "NO_SOUND_TEXT", "pitchVoiced", "pitchHolding", "noPitch", `return ${dock.match(/const statusText = ([^;]*);/)[1]};`);
const dockGets = Object.fromEntries([...text("components/CombinedDashboard.jsx").match(/<PracticeDock\b[^]*?\/>/)[0].matchAll(/(pitchVoiced|pitchHolding|noPitch)=\{([\w.]+)\}/g)].map((m) => [m[1], m[2]]));
check("the dock gets the line's own flags, all three", JSON.stringify(dockGets) === JSON.stringify({ pitchVoiced: "line.voiced", pitchHolding: "line.holding", noPitch: "line.noPitch" }), JSON.stringify(dockGets));

/** parts: [seconds, { hz (of the value's index; null: no pitch), p, voice: the detector's decision, db, intensity, hnr }]; -> what the page shows, one a chunk */
async function page(parts, { on = true } = {}) {
  clock.reset(); workers.length = 0;
  let api, out; const Page = () => { api = useAudioPipeline(); out = { t: clock.now(), ...both(useShownVoice, api) }; }, log = [];
  render(Page); const started = api.start(); for (let i = 0; i < 20; i++) await new Promise((r) => later(r, 0)); await started; api.setVoiceGateEnabled(on); render(Page);
  const worker = (n) => workers.findLast((w) => w.name === n), from = clock.now(), until = (t) => clock.run(from + t, () => render(Page)); let k = 0;
  for (const [s, { hz = () => null, p = 0, voice = false, db = -75, intensity = -60, hnr = 0 }] of parts) for (let i = 0; i < Math.round(s * 40); i++) {
    const t = ++k * 0.025, line = [0.09, 0.0775].map((b, j) => { const q = hz(2 * k + j); return { t: t - b, hz: q, conf: q ? 0.9 : 0.1, regular: true }; }), pitch = line[1].hz;
    until(25 * k + 1); worker("dsp").onmessage({ data: { type: "analysis", data: { intensity, formants: null, spectralTilt: null, hnr: k % 6 ? null : hnr, contextTime: t, absoluteTime: ORIGIN + clock.now() } } });
    until(25 * k + 3); worker("pitch").onmessage({ data: { type: "pitch", ts: ORIGIN + clock.now(), contextTime: t - 0.05, triggerTime: t, pitch, confidence: pitch ? 0.8 : 0.2, voiced: pitch !== null, detector: "net", own: null, levelDb: db, vad: { p, voice }, line } });
    render(Page); log.push(out);
  }
  api.stop(); unmount();
  return log.map((r) => ({ ...r, dock: words(false, "", r.line.voiced, r.line.holding, r.line.noPitch) }));
}

const loud = { db: -30, intensity: -30 }, talk = [2, { hz: (n) => 200 * 2 ** (Math.sin(n / 6) / 4), p: 0.9, voice: true, hnr: 12, ...loud }], hum = (s, more = {}) => [s, { hz: (n) => 120 * 2 ** ((n % 2) * 0.0025), hnr: 25, ...loud, ...more }];
// Heard for its first .6 s, the decision goes on for 2 s, then 6 s in which the detector hears nothing.
const parts = [[1, {}], talk, [1, { voice: true }], hum(0.6, { p: 0.9, voice: true }), hum(2, { voice: true }), hum(6), [7, {}]], begins = 4, deafFrom = 6.6, ends = 12.6;
const log = await page(parts), at = (a, b, of = log) => of.slice(Math.round(40 * a), Math.round(40 * b)), all = (list, f) => list.length > 0 && list.every(f), first = (list, f) => JSON.stringify(list.find((r) => !f(r)) ?? "");
{
  const deaf = at(deafFrom + 0.4, ends), says = (r) => r.dock === "Voice detected" && Math.round(r.hnr) === 25 && Math.round(r.line.pitchLevel) === 120 && !r.line.quiet;
  check("in the part of the hum that only stands: number, HNR and \"Voice detected\", none of them dim", all(deaf, says), first(deaf, says));
  check("...the resonance's flags say no voice there", all(at(deafFrom + 1.2, ends), (r) => r.shown.quiet && !r.shown.voice));
  const word = at(begins + 0.4, ends).map((r) => r.dock);
  check("...and the dock says it from the hum's beginning to its end without a break", all(word, (w) => w === "Voice detected"), [...new Set(word)].join(" / "));
}
{
  const spoken = await page([[1, {}], talk, [7, {}]]), off = 3, shape = (list) => list.map((r) => `${r.dock} ${r.hnr !== null} ${r.line.quiet}`);
  const a = shape(at(ends, ends + 7)), b = shape(at(off, off + 7, spoken)), differ = a.filter((s, i) => s !== b[i]).length;
  // The page's state goes on five times a second, so the same change can come up to .2 s apart.
  check("after it dock and HNR go as after talk: dim, then nothing", a[0] === b[0] && a.at(-1) === b.at(-1) && a.at(-1) === "Waiting for voice... false true" && [...new Set(a)].join() === [...new Set(b)].join() && differ <= 4 * 8, `${differ} of ${a.length}: ${[...new Set(a)].join(", ")} | ${[...new Set(b)].join(", ")}`);
}
{
  // A short breath, a scrap of pitch that does not stand, nothing: what has gone does not come back for a blink. (The page's state goes on every .2 s: at each place in that time.)
  const back = [];
  for (const more of [0, 0.025, 0.05, 0.075, 0.1, 0.125, 0.15, 0.175]) {
    const end = await page([...parts.slice(0, -2), hum(6 + more), [0.075, loud], [0.1, { ...loud, hz: () => 160 }], [2, loud]]);
    for (const [what, is] of [["dock", (r) => r.dock === "Voice detected"], ["HNR", (r) => r.hnr !== null]]) {
      const s = at(ends + more, ends + more + 2, end).map(is), gone = s.indexOf(false);
      if (!s[0] || gone < 0 || s.slice(gone).includes(true)) back.push(`${what} ${more}`);
    }
  }
  check("a scrap of pitch after it: neither the dock's word nor the HNR comes back once it has gone", back.length === 0, back.join(", "));
}
{
  // Nobody has talked: an open vowel, then the closed mouth, 14 dB softer; and a hum that stays as it is, of which only the detector's score says that it is a voice.
  const closing = await page([[2, {}], hum(0.6, { p: 0.98, voice: true }), hum(0.3, { p: 0.6, voice: true, db: -44, intensity: -44 }), hum(1.7, { voice: true, db: -44, intensity: -44 }), hum(6, { db: -44, intensity: -44 }), [2, {}]]);
  const sure = (p) => page([[2, {}], hum(0.6, { p, voice: true }), hum(2, { voice: true }), hum(6), [2, {}]]), stands = (r) => r.dock === "Voice detected" && Math.round(r.line.pitchLevel ?? 0) === 120 && !r.line.quiet;
  check("a hum without a word before it that begins with an open mouth: number and dock go on to its end", all(at(2.4, 10.5, closing), stands), first(at(2.4, 10.5, closing), stands));
  check("one the detector was sure of, too; one it was not sure of ends with its two seconds", all(at(2.4, 10.5, await sure(0.98)), stands) && all(at(6, 10.5, await sure(0.7)), (r) => r.dock === "Waiting for voice..."));
}
{
  const free = await page(parts, { on: false }), says = (r) => `${r.dock} ${Math.round(r.hnr)}`;
  check("with the voice filter off the same is said", all(at(deafFrom, ends), (r, i) => says(r) === says(at(deafFrom, ends, free)[i])));
  const fan = await page([talk, [3, { ...loud }], [6, { hz: () => 120, hnr: 25, ...loud }]]), deaf = at(7.5, 11, fan);
  check("a steady tone after talk, which does not stand: no number, no HNR, \"Waiting for voice...\"", all(deaf, (r) => r.dock === "Waiting for voice..." && r.hnr === null && r.line.pitchLevel === null), first(deaf, (r) => r.hnr === null));
}
done();
