// room-memory-page-test.js — the REAL hook (src/audio/useAudioPipeline.js) in a room with a steady tone: what the memory of the room (roomMemory.js) hides of
// the pitch line, and what goes with it: the number, the flags, the recorded frames, the hint of the resonance; and a long hum that stands although
// the voice detector no longer hears it (heldLine.js), with everything that must not notice.
//
//   node tests/audio/room-memory-page-test.js
import { register } from "node:module";
import { createLineFeed } from "../../src/audio/lineFeed.js";
import { createCatchingUpReader } from "../../src/components/useCatchingUp.js";
import { isCounted } from "../../src/utils/sessionStats.js";
import { makeChecker } from "../net-kernel/net-test-lib.js";

register(new URL("../../scripts/session-oracle/lib/hooks.mjs", import.meta.url));
register("data:text/javascript," + encodeURIComponent(`
import { readFileSync } from "node:fs"; import { fileURLToPath } from "node:url";
export const load = (url, c, next) => (/useAudioPipeline\\.js/.test(url) ? { format: "module", shortCircuit: true, source: readFileSync(fileURLToPath(url.split("?")[0]), "utf8").replaceAll("import.meta.env.BASE_URL", '"/Syrinx/"').replace("createHeldLine()", /&without/.test(url) ? "createHeldLine({ need: Infinity })" : "createHeldLine()") } : next(url, c));`));
const { M } = await import("../../scripts/session-oracle/lib/react-mock.mjs");
const { check, done } = makeChecker();

{ // the feed: a value's own word goes before its message's
  const f = createLineFeed(), v = (t, shown) => ({ t, hz: 100, ...(shown === undefined ? {} : { shown }) }), hides = (vadVoice, shown = vadVoice !== false) => !shown;
  f.add([v(0.075, true), v(0.0875, false)], { vadVoice: true }); f.add([v(0.1), v(0.1125)], { vadVoice: false });
  check("the graph hides value by value, or a message where nothing is said of its values", f.take(200, hides).map((p) => Number(p.voiced)).join("") === "1000");
  check("...and only a value that is shown counts as a voice heard", f.heardWithin(0.03) && !f.heardWithin(0.03, true) && f.heardWithin(0.05, true));
}

let clock = 0; const ORIGIN = 1.7e12, workers = [];
Object.defineProperty(globalThis, "performance", { value: { now: () => clock, timeOrigin: ORIGIN, mark() {}, measure() {} }, configurable: true, writable: true });
const timers = new Map(); let ids = 0;
globalThis.setTimeout = (fn, ms = 0) => { timers.set(++ids, { fn, at: clock + ms }); return ids; }; globalThis.clearTimeout = (id) => { timers.delete(id); };
const until = (t) => { for (;;) { const next = [...timers].filter(([, e]) => e.at <= t).sort((a, b) => a[1].at - b[1].at)[0]; if (!next) break; timers.delete(next[0]); clock = Math.max(clock, next[1].at); next[1].fn(); } clock = t; };
globalThis.Worker = class { constructor(url) { this.name = /([a-z]+)-worker/.exec(String(url))[1]; this.sent = []; workers.push(this); } postMessage(m) { this.sent.push(m); } terminate() {} };
globalThis.AudioData = class {};
globalThis.MediaStreamTrackProcessor = class { constructor() { let first = true; this.readable = { getReader: () => ({ cancel() {}, read: () => (first ? (first = false, Promise.resolve({ value: { timestamp: 0, duration: 10000, sampleRate: 48000, numberOfFrames: 480, numberOfChannels: 1, format: "f32-planar", copyTo() {}, close() {} } })) : new Promise(() => {})) }) }; } };
const track = { stop() {}, addEventListener() {}, removeEventListener() {}, getSettings: () => ({}) }, stream = { getAudioTracks: () => [track], getTracks: () => [track] };
Object.defineProperty(globalThis, "navigator", { configurable: true, value: { userAgent: "node", mediaDevices: { getUserMedia: () => Promise.resolve(stream) } } });
globalThis.window = { location: { search: "" }, addEventListener() {}, removeEventListener() {}, dispatchEvent() {} };
const HOOK = new URL("../../src/audio/useAudioPipeline.js", import.meta.url).href;
let made = 0;
/** parts: [seconds, { hz (null: no pitch), first (Hz of a message's first value, else hz), p, voice: the detector's decision, db, none: messages without a value }]; hz may be a function of the value's index; without: the page without heldLine.js -> { line, frames, states, hints: one a chunk } */
async function hear(parts, { on = true, vad = true, again = null, without = false } = {}) {
  M.refs = []; M.effects = []; M.state = null; workers.length = 0; timers.clear(); clock = 0;
  const api = (await import(`${HOOK}?p=${++made}${without ? "&without" : ""}`)).useAudioPipeline(), frames = [], states = [];
  for (const e of M.effects) { try { e(); } catch { /* needs a page */ } }
  api.frameCallbackRef.current = (f) => frames.push(f); await api.start(); api.setVoiceGateEnabled(on);
  const worker = (n) => workers.findLast((w) => w.name === n), hints = []; let k = 0;
  const play = async (list) => { for (const [s, { hz: is = null, first: was = is, p = 0, voice = false, db = -60, none = false, intensity = -40, hnr = 12 }] of list) for (let i = 0; i < Math.round(s * 40); i++) {
    const t = ++k * 0.025, [first, hz] = [was, is].map((q, j) => (typeof q === "function" ? q(2 * k + j) : q)); until(25 * k + 1);
    worker("dsp").onmessage({ data: { type: "analysis", data: { intensity, formants: null, spectralTilt: null, hnr: k % 6 ? null : hnr, contextTime: t, absoluteTime: ORIGIN + clock } } });
    until(25 * k + 3);
    worker("pitch").onmessage({ data: { type: "pitch", ts: ORIGIN + clock, contextTime: t - 0.05, triggerTime: t, pitch: hz, confidence: hz ? 0.8 : 0.2, voiced: hz !== null, detector: "net", own: null, levelDb: db, ...(vad ? { vad: { p, voice } } : {}),
      line: none ? [] : [[0.09, first], [0.0775, hz]].map(([b, q]) => ({ t: t - b, hz: q, conf: q ? 0.9 : 0.1, regular: true })) } });
    states.push(M.state); hints.push(worker("resonance").sent.findLast((m) => m.type === "pitch-hint"));
  } };
  await play(parts);
  if (again) { until(clock + 200); api.stop(); await api.start(); frames.length = states.length = 0; await play(again); }
  until(clock + 200);
  return { line: api.pitchTraceRef.current.filter((q) => q.voiced), frames, states, hints };
}
const fan = (s, more = {}) => [s, { hz: 120, ...more }], after = (s, more = {}) => fan(s, { voice: true, ...more }), voice = (s, more = {}) => [s, { hz: 200, p: 0.9, voice: true, db: -30, ...more }];
const of = (line, hz) => line.filter((q) => q.pitch === hz).length;
{
  const parts = [fan(3), voice(1), after(2), fan(1), after(0.5), voice(1), after(2)], { line, frames, states, hints } = await hear(parts);
  check("a fan's tone in the 2 s after a voice and just before the next: the graph draws the voice, and of the tone only the voice's own end", of(line, 200) >= 152 && of(line, 120) <= 2 * 80 * 0.3, `${of(line, 200)} ${of(line, 120)}`);
  const s = states.slice(195, 235);
  check("...there is no number there, as in a quiet room", s.every((q) => !q.pitchVoiced && q.pitch === null), JSON.stringify([...new Set(s.map((q) => `${q.pitchVoiced} ${q.pitchHolding} ${q.pitch}`))]));
  check("...nor a voice without a number on the way there", states.every((q) => !q.pitchVoiced || q.pitch !== null), states.findIndex((q) => q.pitchVoiced && q.pitch === null));
  check("...the recorded pitch stays, marked as not painted", frames.slice(180, 235).every((f) => f.f0 === 120 && !f.painted && f.voiceGate === "hidden"), JSON.stringify(frames[200]));
  check("...the resonance goes on reading as before: by the detector's decision", hints.slice(180, 235).every((h) => h.voiced) && hints.slice(10, 110).every((h) => !h.voiced));
  const same = await hear([fan(3, { hz: 90 }), voice(1), after(2, { hz: 150 }), fan(1, { hz: 90 })]);
  check("another pitch than the room's stays drawn after a voice, as long as the room has not had it", of(same.line, 150) > 40, of(same.line, 150));
  const off = await hear(parts, { on: false }), none = await hear(parts, { vad: false });
  check("the setting off, or no decision of the detector: everything is drawn", [off, none].every((r) => r.line.length === 840), `${off.line.length} ${none.line.length}`);
}
{
  const { line } = await hear([fan(3), voice(1, { hz: 120, db: -50 }), after(6, { db: -50 })]);
  check("a note on the fan's own pitch, 10 dB over it, is drawn from its first moment on and as long as the decision holds", line.length >= 2 * 40 * 7 - 8, line.length);
}
{
  const { frames, line } = await hear([fan(3), voice(1), after(1), [0.1, { hz: 120, voice: true, none: true }], after(0.5, { hz: 150, first: 120 })]);
  check("a message without a value: as the one before it", frames.slice(200, 204).every((f) => f.voiceGate === "hidden" && !f.painted), JSON.stringify(frames[202]));
  check("a message half of the tone, half of a voice: the graph draws the voice's half, and the frame counts as a voice", of(line, 150) === 20 && !line.some((q) => q.pitch === 120 && q.time > line.find((v) => v.pitch === 150).time)
    && frames.slice(-20).every((f) => f.voiceGate === "voice" && f.painted), `${of(line, 150)}`);
}
{
  const { line } = await hear([fan(5), voice(1)], { again: [after(0.3, { hz: 120, p: 0.1 }), voice(0.2, { p: 0.9 })] });
  check("a new start knows nothing of the room before", of(line, 120) === 24, of(line, 120));
}
{ // a voice, a breath, then a hum the detector hears for its first 0.6 s; the decision goes on for 2 s; the hum for 8, with one short hole; then a still room
  const talk = [2, { hz: (n) => 200 * 2 ** (Math.sin(n / 6) / 4), p: 0.9, voice: true, db: -30 }], hz = (n) => 120 * 2 ** ((n % 2) * 0.0025), hum = (s, more = {}) => [s, { hz, db: -30, hnr: 25, ...more }], still = (s, more = {}) => [s, { db: -75, ...more }];
  const parts = [still(1), talk, still(1, { voice: true }), hum(0.6, { p: 0.9, voice: true }), hum(2, { voice: true }), hum(3), [0.025, { db: -30 }], hum(2.375), still(3, { intensity: -60 })], [from, to] = [6.6, 12].map((s) => 40 * s);
  const page = await hear(parts), before = await hear(parts, { without: true }), off = await hear(parts, { on: false }), { frames, states, line, hints } = page, deaf = (list) => list.slice(from + 10, to);
  const inHum = (l) => l.filter((q) => q.pitch < 125).length;
  check("a hum goes on being drawn when the detector no longer hears it, and is marked", inHum(line) >= 2 * 40 * 7.95 - 4 && inHum(line) === inHum(off.line) && inHum(before.line) < 2 * 40 * 2.8 && line.some((q) => q.stands) && !before.line.some((q) => q.stands) && !off.line.some((q) => q.stands), `${inHum(line)} ${inHum(before.line)} ${inHum(off.line)}`);
  check("...with its number and its steadiness all the time, also over a short hole", deaf(states).every((s) => s.line.voiced && Math.round(s.line.pitchLevel) === 120 && s.steadiness !== null && s.steadiness < 0.1 && s.steadinessHz !== null && s.steadinessHz < 1), JSON.stringify(deaf(states).find((s) => !s.line.voiced || !s.line.pitchLevel || s.steadiness === null)?.line));
  check("...and its HNR, which without the rule is a dash there", deaf(states).every((s) => s.hnr >= 12) && deaf(states).slice(120).every((s) => s.hnr === 25) && deaf(before.states).every((s) => s.hnr === null), JSON.stringify([...new Set(deaf(states).map((s) => s.hnr))]));
  const after = states.slice(to + 30, to + 100);
  check("...after it the number stays, dim, as after every sound", after.every((s) => !s.line.voiced && s.line.holding && Math.round(s.line.pitchLevel) === 120 && s.hnr === 25) && states.slice(to + 30, to + 100).every((s) => !s.pitchHolding), JSON.stringify(after[0].line));
  check("...the recorded frames say \"held\", painted, and count", deaf(frames).filter((f) => f.voiced).length > 200 && deaf(frames).every((f) => !f.voiced || (f.voiceGate === "held" && f.painted && isCounted(f))) && deaf(before.frames).every((f) => f.voiceGate === "hidden" && !f.painted));
  // Whatever else the page says is as without the rule: flags and values of the resonance row and "Likely heard as", the hint of the resonance worker. The HNR and the
  // dock's words go with the line (at first they did not: a dash and "Waiting for voice..." stood beside a line that went on). The dock: held-line-page-test.js.
  const but = (...left) => (list) => JSON.stringify(list, (k, v) => (left.includes(k) ? undefined : v)), rest = but("line", "steadiness", "steadinessHz", "steadinessHeld", "hnr"), record = but("painted", "voiceGate");
  check("...nothing else on the page notices", rest(states) === rest(before.states) && JSON.stringify(hints) === JSON.stringify(before.hints) && record(frames) === record(before.frames) && frames.some((f) => f.hnr === 25) && deaf(states).slice(20).every((s) => !s.pitchVoiced && s.pitch === null));
  const same = (list) => list.every((s) => s.line.voiced === s.pitchVoiced && s.line.holding === s.pitchHolding && s.line.other === s.otherVoice && s.line.pitch === s.pitch && s.line.pitchLevel === s.pitchLevel);
  check("where nothing is held the line's flags and values are everybody's", same(before.states) && same(off.states) && same(states.slice(0, from)));
  const heard = (l) => { const read = createCatchingUpReader(), seen = []; for (let i = 1; i <= l.length; i++) seen.push(read(l.slice(0, i))); return seen.filter((_, i) => !l[i].stands).map((s) => `${s.resonance}${s.heardAs}`).join(); };
  const talks = [...parts.slice(0, -1), still(0.5), talk], [a, b] = [await hear(talks), await hear(talks, { without: true })];
  check("...and what is still made from another voice is told as before, also when talk goes on after the hum", heard(a.line) === heard(b.line) && a.line.some((q) => q.heardLevel), `${a.line.length} ${b.line.length}`);
  check("...so is the number everybody else reads", rest(a.states) === rest(b.states));
}
done();
