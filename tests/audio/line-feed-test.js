// line-feed-test.js — the pitch line's fields (src/audio/pitchPost.js), where its values are drawn (src/audio/lineFeed.js), and the REAL hook fed
// by another detector than the autocorrelation one: two values a message, on time, late and in bursts, a change of detector, a new session.
// (That today's detector draws exactly what it drew before is scripts/live-timing/same-session.mjs.)
//
//   node tests/audio/line-feed-test.js
import { register } from "node:module";
import { AC, HALF_WINDOW_S, hopValue, readingsVoice } from "../../src/audio/pitchPost.js";
import { createLineFeed, createPlacing } from "../../src/audio/lineFeed.js";
import { makeChecker } from "../net-kernel/net-test-lib.js";

register(new URL("../../scripts/session-oracle/lib/hooks.mjs", import.meta.url));
register("data:text/javascript," + encodeURIComponent(`
import { readFileSync } from "node:fs"; import { fileURLToPath } from "node:url";
export const load = (url, c, next) => (/useAudioPipeline\\.js/.test(url) ? { format: "module", shortCircuit: true, source: readFileSync(fileURLToPath(url.split("?")[0]), "utf8").replaceAll("import.meta.env.BASE_URL", '"/Syrinx/"') } : next(url, c));`));
const { M } = await import("../../scripts/session-oracle/lib/react-mock.mjs");
const { check, done } = makeChecker();
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e, voiced = (p) => p.filter((x) => x.voiced), rising = (p) => p.every((x, i) => !i || x.time >= p[i - 1].time);

{ // the one value a hop's readers take
  const ac = { pitch: 110, confidence: 0.8, voiced: true, contextTime: 2, early: 111 };
  check("no line in the message (made by hand): the autocorrelation fields", JSON.stringify(hopValue(ac)) === JSON.stringify({ detector: AC, pitch: 110, confidence: 0.8, voiced: true, regular: null, contextTime: 2, early: 111 }));
  const v = hopValue({ ...ac, detector: "net", line: [{ t: 1.95, hz: 60, conf: 0.9, regular: false }, { t: 1.9625, hz: 62, conf: 0.7, regular: true }] });
  check("another detector: its newest value, time as the autocorrelation posts have it, no early pitch", v.pitch === 62 && v.confidence === 0.7 && v.regular && near(v.contextTime, 1.9625 + HALF_WINDOW_S) && v.early === null);
  check("...a message without a value: no voice", hopValue({ ...ac, detector: "net", line: [] }).pitch === null && !hopValue({ ...ac, detector: "net", line: [] }).voiced);
}

{ // where values are drawn; message k holds the moments 25k and 25k + 12.5 ms and comes 60 ms later, unless it is late
  const f = createLineFeed(), hz = (k, i) => 100 + k + i / 2, message = (k) => [0, 1].map((i) => ({ t: 0.025 * k + 0.0125 * i, hz: hz(k, i), conf: 0.9, regular: true })), out = [];
  const come = (ks, now) => { for (const k of ks) f.add(message(k), { vadVoice: true }); out.push(...f.take(now)); };
  for (let k = 0; k < 10; k++) come([k], 25 * k + 72.5);
  come([10], 25 * 10 + 172.5); // 100 ms late
  come([11, 12, 13, 14], 25 * 14 + 72.5); // the waiting ones with the next in time
  come(Array.from({ length: 40 }, (_, i) => 15 + i), 25 * 54 + 72.5); // a second of them at once
  check("two values a message, late and at once: every one drawn once, in order, where its sound was", out.length === 110 && out.every((p, j) => p.pitch === hz(j >> 1, j % 2) && near(p.time, 12.5 * j + 60, 0.5)), JSON.stringify(out.slice(0, 3)));
  f.add(message(70), { vadVoice: true }); f.add(message(71), { vadVoice: false }); f.add(message(72), { vadVoice: true, own: false });
  const p = f.take(25 * 72 + 72.5, (v) => v === false);
  check("a hole breaks the line; what the voice gate hides is a gap; not the user's own voice is marked", p[0].pitch === null && p[1].pitch === hz(70, 0) && p[3].pitch === null && p[4].pitch === null && p[5].own === false && !("own" in p[1]));
  f.drawnAt(3000); f.add(message(110), {}); f.add(message(130), {});
  check("nothing lands before a point another detector has drawn", voiced(f.take(25 * 130 + 72.5)).every((x) => x.time >= 3000));
  const place = createPlacing(); place(0, 20); place(0.04, 60); place(0.12, 60000);
  check("an audio clock that stood still or was set back: from now on", place(0.16, 60040) === 60040 && place(-50, 60080) === 60080);
}
{ // a short moment without a pitch: the line goes on as a link (components/pitchLine.js draws from a reading to the next across `held` points)
  const joined = (nulls, { hide = [], from = 20 } = {}) => {
    const f = createLineFeed(), out = []; for (let j = 0; j < 80; j += 2) { f.add([j, j + 1].map((i) => ({ t: 0.0125 * i, hz: i >= from && i < from + nulls ? null : 100, conf: 0.5, regular: true })), { vadVoice: !hide.includes(j) }); out.push(...f.take(12.5 * j + 70, (v) => v === false)); }
    const a = out.findLastIndex((p, i) => p.voiced && i < from), b = out.findIndex((p, i) => p.voiced && i >= from + nulls); return out.length >= 80 && out.slice(a + 1, b).every((p) => p.held === true && !p.voiced && p.pitch === null);
  };
  check("no pitch for up to 150 ms from one reading to the next: linked; longer: a gap", [1, 2, 7, 11].every((n) => joined(n) && joined(n, { from: 21 })) && [12, 13, 20].every((n) => !joined(n) && !joined(n, { from: 21 })));
  check("what the voice gate hides is never linked, nor a moment beside it", !joined(2, { hide: [22] }) && !joined(0, { hide: [20], from: 22 }));
}
{ // the audio clock stands still for a while (message k comes 60 ms after its sound; from message 100 on everything `stop` ms later)
  const go = (stop, stamped, n = 400) => { const place = createPlacing({ memory: 400 }); return Array.from({ length: n }, (_, k) => { const sent = 25 * k + (k >= 100 ? stop : 0), now = sent + 60; return now - place(0.025 * k, now, stamped ? sent - 25 * k : null); }); };
  for (const [stop, stamped] of [[5000, false], [5000, true], [700, true]]) { const off = go(stop, stamped); check(`it stood still for ${stop / 1000} s${stamped ? " and the capture's stamp says so" : ""}: right again after 10 messages`, off.slice(100, 109).every((x) => near(x, stop)) && off.slice(109).every((x) => near(x, 0)), off.slice(100, 112).join()); }
  check("...for less than a second, and it cannot be told from late messages: left alone", go(700, false).slice(100, 400).every((x) => near(x, 700)));
  const place = createPlacing(), at = (k, now) => place(0.025 * k, now, 0); for (let k = 0; k < 100; k++) at(k, 25 * k + 60);
  check("messages that all are late by the same, or by more and more: still where their sound was", Array.from({ length: 60 }, (_, i) => 100 + i).every((k) => near(at(k, 25 * k + (k < 130 ? 960 : 960 + 20 * (k - 130))), 25 * k + 60)));
  check("a burst: too", Array.from({ length: 80 }, (_, i) => 160 + i).every((k) => near(at(k, 25 * 239 + 60), 25 * k + 60)));
  // the page itself was stuck, so the capture sent a second of sound at once: every stamp is late, and less so from one to the next
  const stuck = createPlacing(); for (let k = 0; k < 100; k++) stuck(0.025 * k, 25 * k + 60, 0);
  check("a page that was stuck for a second: still where its sound was", Array.from({ length: 80 }, (_, i) => 100 + i).every((k) => { const sent = Math.max(25 * k, 25 * 140); return near(stuck(0.025 * k, sent + 60, sent - 25 * k), 25 * k + 60); }));
  // an AudioContext that is starved gives 25 ms of sound every 38 ms, for 5 s
  const slow = createPlacing({ memory: 400 }), off = Array.from({ length: 700 }, (_, k) => { const sent = 25 * k + 13 * Math.min(Math.max(0, k - 100), 130), now = sent + 60; return now - slow(0.025 * k, now, sent - 25 * k); });
  check("an audio clock that loses a third of the time for 5 s: never more than 0.4 s behind, at most 0.25 s when it runs again, right within 10 s", off.every((x) => x >= -1e-6 && x < 400) && off.slice(240).every((x) => x <= 250) && near(off.at(-1), 0), `most ${Math.max(...off)}, then ${off[240]}, at the end ${off.at(-1)}`);
}
{ // the same through the feed: the points wait until it is certain, and none is drawn into the hole. Message k comes 60 ms after its sound's end
  const go = (sentAt, clockStops) => {
    const f = createLineFeed(), out = []; let longest = 0;
    for (let k = 0; k < 300; k++) { const sent = sentAt(k), now = sent + 60; f.add([0.0125, 0].map((b) => ({ t: 0.025 * k - b, hz: 100 + k, conf: 0.9, regular: true })), { clock: sent - 25 * k }); for (const p of f.take(now)) { out.push(p); if (p.voiced) longest = Math.max(longest, now - (sentAt(p.pitch - 100) + 60)); } }
    const v = voiced(out), right = v.every((p, j) => near(p.time, 25 * (j >> 1) - (j % 2 ? 0 : 12.5) + 60 + (clockStops && j >> 1 >= 100 ? sentAt(100) - 2500 : 0), 1));
    return { ok: v.length === 600 && right && rising(out), longest };
  };
  for (const stop of [250, 300, 400, 2000, 8000, 20000]) { const r = go((k) => 25 * k + (k >= 100 ? stop : 0), true); check(`it stood still for ${stop / 1000} s: every value once, at the right place from the first one on, none more than a quarter of a second late`, r.ok && r.longest <= 250, JSON.stringify(r)); }
  for (const s of [0.3, 1, 2.5]) { const r = go((k) => Math.max(25 * k, k >= 100 ? 2500 + 1000 * s : 0), false); check(`only the page stood still, for ${s} s: every value where its sound was, at once`, r.ok && r.longest <= 1, JSON.stringify(r)); }
  const f = createLineFeed(); for (let k = 0; k < 20; k++) { f.add([{ t: 0.025 * k, hz: 100, conf: 0.9, regular: true }], { clock: k < 17 ? 0 : 2000 }); if (k < 17) f.take(25 * k + 60); }
  check("...and when another detector takes over meanwhile, what waits is drawn, behind the hole", f.take(25 * 19 + 2060).length === 0 && voiced(f.take(25 * 19 + 2060, undefined, true)).map((p) => p.time).join() === [17, 18, 19].map((k) => 25 * k + 2060).join());
}

// ---- the hook on a clock of its own ----
let clock = 0, ids = 0; const timers = new Map(), ORIGIN = 1.7e12;
Object.defineProperty(globalThis, "performance", { value: { now: () => clock, timeOrigin: ORIGIN, mark() {}, measure() {} }, configurable: true, writable: true });
globalThis.setTimeout = (fn, ms = 0) => { timers.set(++ids, { fn, at: clock + ms }); return ids; };
globalThis.clearTimeout = (id) => { timers.delete(id); };
const until = (t) => { for (;;) { const next = [...timers].filter(([, e]) => e.at <= t).sort((a, b) => a[1].at - b[1].at)[0]; if (!next) break; timers.delete(next[0]); clock = Math.max(clock, next[1].at); next[1].fn(); } clock = t; };
const workers = []; let refuse = null;
globalThis.Worker = class {
  constructor(url) { this.name = /([a-z]+)-worker/.exec(String(url))[1]; if (this.name === refuse) throw new Error("no more workers"); this.sent = []; workers.push(this); }
  postMessage(m) { this.sent.push(m); }
  terminate() { this.gone = true; }
};
globalThis.AudioData = class {};
globalThis.MediaStreamTrackProcessor = class { constructor() { let first = true; this.readable = { getReader: () => ({ cancel() {}, read: () => (first ? (first = false, Promise.resolve({ value: { timestamp: 0, duration: 10000, sampleRate: 48000, numberOfFrames: 480, numberOfChannels: 1, format: "f32-planar", copyTo() {}, close() {} } })) : new Promise(() => {})) }) }; } };
const track = { stop() {}, addEventListener() {}, removeEventListener() {}, getSettings: () => ({}) }, stream = { getAudioTracks: () => [track], getTracks: () => [track] };
Object.defineProperty(globalThis, "navigator", { configurable: true, value: { userAgent: "node", mediaDevices: { getUserMedia: () => Promise.resolve(stream) } } });
globalThis.window = { location: { search: "" }, addEventListener() {}, removeEventListener() {}, dispatchEvent() {} };
const HOOK = new URL("../../src/audio/useAudioPipeline.js", import.meta.url).href;

/** A page that listens: hop(k, message, when) = chunk k with its display frame on time and its pitch message at `when`. */
let made = 0;
async function page() {
  M.refs = []; M.effects = []; M.state = null; workers.length = 0; timers.clear(); clock = 0;
  const api = (await import(`${HOOK}?g=${++made}`)).useAudioPipeline(), frames = [], states = [];
  for (const e of M.effects) { try { e(); } catch { /* needs a page */ } }
  api.frameCallbackRef.current = (f) => frames.push(f);
  await api.start(); for (const [n, type] of [["pitch", "net-status"], ["net", "status"]]) workers.findLast((w) => w.name === n).onmessage({ data: { type, status: "ready" } }); // the voice model loads after them
  const worker = (name) => workers.findLast((w) => w.name === name), dsp = worker("dsp"), pitch = worker("pitch"), plan = [];
  const hop = (k, m, when = 25 * k + 3, db = -25) => {
    const contextTime = 0.025 * k;
    plan.push({ at: 25 * k + 1, fn: () => dsp.onmessage({ data: { type: "analysis", data: { intensity: db, formants: null, spectralTilt: null, hnr: null, contextTime, absoluteTime: ORIGIN + clock } } }) });
    plan.push({ at: when, fn: () => pitch.onmessage({ data: { type: "pitch", ts: ORIGIN + clock, contextTime: contextTime - 0.05, triggerTime: contextTime, ...m } }) });
  };
  const run = () => { for (const { at, fn } of plan.splice(0).map((p, i) => ({ ...p, i })).sort((a, b) => a.at - b.at || a.i - b.i)) { until(at); fn(); states.push(M.state); } until(clock + 100); return api.pitchTraceRef.current; };
  return { api, frames, states, worker, all: (name) => workers.filter((w) => w.name === name), hop, run };
}
const ac = (hz) => ({ pitch: hz, confidence: hz ? 0.8 : 0.2, voiced: hz !== null, detector: AC, own: null, levelDb: -20, line: [{ t: 0, hz, conf: hz ? 0.8 : 0.2, regular: null }] });
/** Message k of the other detector: the moments 60 and 47.5 ms before the end of its chunk. */
const net = (k, a, b, more = {}) => ({ ...ac(110), detector: "net", vad: { p: 0.9, voice: true }, line: [a, b].map((hz, i) => ({ t: 0.025 * k - 0.06 + 0.0125 * i, hz, conf: hz ? 0.9 : 0.1, regular: true })), ...more });

const inOrder = (f) => { let t = 0; return (k) => (t = Math.max(t, f(k))); };
for (const [way, when] of [["on time", undefined], ["late, up to 120 ms", inOrder((k) => 25 * k + 3 + (k % 40 > 20 && k % 40 < 30 ? 120 : 9 * (k % 3)))], ["in bursts of 0.6 s", (k) => 25 * (k < 5 ? k : 24 * Math.ceil(k / 24)) + 3]]) {
  const P = await page(), a = (k) => 200 + 10 * Math.sin(k / 5), b = (k) => a(k + 0.5), last = 192;
  for (let k = 1; k <= last; k++) P.hop(k, net(k, a(k), k === 100 ? 2 * b(k) : b(k)), when?.(k));
  for (let k = last + 1; k <= last + 8; k++) P.hop(k, net(k, null, null), when?.(k));
  const line = P.run(), v = voiced(line), want = Array.from({ length: 2 * last }, (_, j) => { const k = (j >> 1) + 1; return j % 2 ? (k === 100 ? 2 * b(k) : b(k)) : a(k); });
  check(`${way}: the graph has every value once, as it came, in order`, v.length === want.length && v.every((p, j) => p.pitch === want[j]) && rising(line), `${v.length} of ${want.length}`);
  const at = v.map((p, j) => p.time - ORIGIN - 12.5 * j), spread = Math.max(...at) - Math.min(...at);
  check(`...each where its sound was`, spread <= 26, `${spread.toFixed(1)} ms`); // a frame gives its time to what has come by then
  check("...with a break on both sides of a jump of an octave, and no other", line.slice(0, line.lastIndexOf(v.at(-1))).filter((p) => !p.voiced).length === 2);
  if (when) continue;
  check("Hz, note, recorded frames: one value a hop, the newest, unsmoothed", P.frames[last - 1].f0 === b(last) && P.frames[99].f0 === 2 * b(100) && P.frames.slice(0, last).every((f) => f.voiced && f.painted) && P.states.some((s) => s.pitch === b(120)));
  check("...and the frame names its detector", P.frames.every((f) => f.detector === "net"));
  check("the readers of the autocorrelation detector stay on it", ["dsp", "gender", "resonance"].every((n) => P.worker(n).sent.filter((m) => m.type === "pitch-hint").every((m) => m.pitch === 110)) && P.worker("dsp").sent.filter((m) => m.type === "pitch-hint").length === last + 8);
  const hints = P.worker("net").sent.filter((m) => m.type === "pitch-hint").slice(0, last);
  check("the resonance network hears of every chunk whether there is a voice, on the audio clock", hints.length === last && hints.every((m, i) => m.voice && m.heard && m.voiced === (b(i + 1) * (i === 99 ? 2 : 1) <= 400) && near(m.contextTime, 0.025 * (i + 1) - 0.05)));
}

{ // a voice over 400 Hz, where the autocorrelation detector says nothing: 2 s at 200 Hz, 3 s at 520 Hz, 2 s at 200 Hz again
  const run = async (high, vad = { p: 0.9, voice: true }) => { const P = await page(); for (let k = 1; k <= 280; k++) { const up = k > 80 && k <= 200, hz = up ? high : 200; P.hop(k, net(k, hz, hz, { vad, ...(up ? { pitch: null, voiced: false, confidence: 0.2 } : {}) })); } return { P, line: P.run() }; };
  const { P, line } = await run(520), v = voiced(line), high = P.states.filter((s) => s.pitch === 520), none = (await run(null)).P, hints = (p, n) => p.worker(n).sent.filter((m) => m.type === "pitch-hint");
  check("a voice over 400 Hz: the line goes on, with its true values", v.length === 560 && v.filter((p) => p.pitch === 520).length === 240 && line.slice(line.indexOf(v[0]), line.lastIndexOf(v.at(-1))).filter((p) => !p.voiced).length === 2); // a break at each leap of an octave and more
  check("...number, level, steadiness and recorded frames too", high.length > 0 && high.at(-1).pitchLevel === 520 && high.at(-1).steadiness !== null && high.at(-1).steadinessHz !== null && P.frames.slice(81, 200).every((f) => f.voiced && f.painted && f.f0 === 520));
  check("...the readings beside it hear what they heard without a value there", ["dsp", "gender", "resonance", "net"].every((n) => JSON.stringify(hints(P, n)) === JSON.stringify(hints(none, n))) && hints(P, "net").length === 280 && !hints(P, "net")[150].voiced && hints(P, "net")[150].heard);
  const after = await run(520, { p: 0.3, voice: true }), off = await page(); off.api.setVoiceGateEnabled(false); for (let k = 1; k <= 60; k++) off.hop(k, net(k, 520, 520, { vad: { p: 0.3, voice: true } }));
  check("...only while the detector hears a voice, not for the 2 s after; under 400 Hz as ever; with the setting off always", voiced(after.line).length === 320 && voiced(after.line).every((p) => p.pitch === 200) && voiced(off.run()).length === 120);
  check("...and are not called too rough to read", !P.api.unreadVoiceRef.current.unread(5000) && [399, 400, 401].map((pitch) => readingsVoice({ voiced: true, pitch })).join() === "true,true,false");
}

for (const panel of [true, false]) { // creak: the network hears all of it, the earlier detector 4 of 40 hops; the earlier reading of the resonance has nothing yet
  const P = await page(); P.api.setResonanceReader(false); P.api.setHeardAsEnabled(panel);
  for (let k = 1; k <= 320; k++) P.hop(k, net(k, 105, 105, k % 40 < 4 ? { pitch: 105 } : { pitch: null, voiced: false, confidence: 0.2 }));
  P.run(); P.worker("resonance").onmessage({ data: { type: "state", u: null, raw: null, uPlain: null, n: 3, fill: 0.2, voicedS: 0.6, clamp: 0, startU: null, startProgress: 0, contextTime: 8 } });
  check(`creak, "Likely heard as" ${panel ? "on" : "off"}: the earlier reading of the resonance is told that the voice cannot be read`, P.api.resonanceRef.current?.unread === true, JSON.stringify(P.api.resonanceRef.current?.unread));
}

for (const stamped of [false, true]) { // the audio clock stands still for 5 s in the middle of a voice
  const P = await page(), stood = 5000, clocked = (k, late) => (stamped ? { clock: late } : {}); for (let k = 1; k <= 200; k++) P.hop(k, net(k, 100 + k / 10, 100 + k / 10, clocked(k, 0)));
  let line = P.run(); clock += stood; const dsp = P.worker("dsp"), pitch = P.worker("pitch"), from = ORIGIN + stood;
  for (let k = 201; k <= 400; k++) { until(25 * k + stood + 101); dsp.onmessage({ data: { type: "analysis", data: { intensity: -25, formants: null, spectralTilt: null, hnr: null, contextTime: 0.025 * k, absoluteTime: ORIGIN + clock } } }); pitch.onmessage({ data: { type: "pitch", ts: ORIGIN + clock, contextTime: 0.025 * k - 0.05, triggerTime: 0.025 * k, ...net(k, 100 + k / 10, 100 + k / 10, clocked(k, stood)) } }); }
  line = P.api.pitchTraceRef.current; const lastOld = line.findLastIndex((p) => p.pitch === 120 + (stamped ? 0 : 0.9)), firstNew = line.findIndex((p) => p.pitch === (stamped ? 120.1 : 121));
  if (stamped) check("...the capture's stamp says so: nothing at all is drawn into the hole", firstNew === lastOld + 2 && line[firstNew - 1].pitch === null && line.slice(firstNew).filter((p) => p.voiced).length === 400 && line.slice(firstNew).filter((p) => p.voiced).every((p) => { const age = 25 * (p.pitch * 10 - 1000) + from + 101 - p.time; return age > -30 && age < 80; }), `${lastOld} ${firstNew} ${line[lastOld]?.time - ORIGIN} ${line[firstNew]?.time - ORIGIN}`);
  else check("the audio clock stood still for 5 s: after 0.25 s the line is at the right place again, with a break before it", firstNew > 0 && line.slice(firstNew).filter((p) => p.voiced).every((p) => { const age = 25 * (p.pitch * 10 - 1000) + from + 101 - p.time; return age > -30 && age < 30; }) && line[firstNew - 1].pitch === null && near(line[lastOld].time, ORIGIN + 25 * 209, 30), `${lastOld} ${firstNew}`);
}

{ // a message 30 ms late: longer than its frame waits
  const P = await page(); for (let k = 1; k <= 200; k++) P.hop(k, net(k, 100, 100), 25 * k + (k % 5 ? 3 : 31)); for (let k = 201; k <= 220; k++) P.hop(k, net(k, null, null));
  P.run(); const shown = P.states.slice(20, 380).filter((s) => s.pitch !== null || s.voiced);
  check("a late message is no end of the voice: the number does not go dim", shown.length > 300 && shown.every((s) => s.pitchVoiced && s.pitch === 100), `${shown.filter((s) => !s.pitchVoiced).length} of ${shown.length}`);
  check("...it is no new detection either, and the voice still ends at once", P.frames.slice(20, 200).some((f) => !f.voiced && f.painted) && P.frames.slice(-15).every((f) => !f.voiced && !f.painted));
}

{ // a short dropout in the hook: linked, unless the voice comes back an octave away; and chunks that brought the network no step (44.1 kHz)
  const P = await page(); for (let k = 1; k <= 120; k++) { const gone = k % 40 >= 20 && k % 40 < 24, hz = k > 80 && k % 40 >= 24 ? 210 : 100; P.hop(k, net(k, gone ? null : hz, gone ? null : hz)); }
  const line = P.run(), gaps = [20, 60, 100].map((k) => { const i = line.findIndex((p) => p.time - ORIGIN > 25 * k - 20 && !p.voiced), e = line.findIndex((p, j) => j > i && p.voiced); return line.slice(i, e).map((p) => (p.held ? "link" : "gap")); });
  check("a dropout of 100 ms: linked; no link across an octave", gaps[0].length === 8 && gaps[0].every((x) => x === "link") && gaps[1].every((x) => x === "link") && gaps[2].at(-1) === "gap", JSON.stringify(gaps));
  check("...nothing of it is recorded or shown as a pitch", P.frames.slice(20, 23).every((f) => !f.voiced && f.f0 === null && !f.painted));
  const Q = await page(); for (let k = 1; k <= 200; k++) Q.hop(k, k % 25 ? net(k, 100, 101) : { ...net(k, 1, 1), line: [] });
  Q.run(); const hints = Q.worker("net").sent.filter((m) => m.type === "pitch-hint"), shown = Q.states.slice(20, 390);
  check("a chunk without a step says nothing new: the number stays, nobody is told that the voice stopped", shown.every((s) => s.pitch === null ? !s.voiced : s.pitch === 101 && s.pitchVoiced) && shown.filter((s) => s.pitch === 101).length > 300 && hints.length === 200 && hints.every((m) => m.voiced) && Q.api.pitchTraceRef.current.filter((p) => !p.voiced && !p.held && p.time > ORIGIN + 100).length === 0, `${hints.length} ${shown.filter((s) => s.pitch !== 101).length}`);
  check("...steady all the while", Q.states.at(-1).steadiness !== null && Q.states.at(-1).steadiness < 0.2, Q.states.at(-1).steadiness);
}

{ // the page's voiced flag keeps up over the moments without a pitch that speech is full of, as with the earlier detector (its 400 ms)
  const state = async (gone, db = -25) => { const P = await page(); for (let k = 1; k <= 200; k++) { const off = k > 100 && k <= 100 + gone; P.hop(k, net(k, off ? null : 100, off ? null : 100), undefined, off ? db : -25); } const line = P.run(), at = (ms) => P.states.filter((_, i) => (i >> 1) * 25 >= ms); return { P, line, at, gap: P.states.slice(200, 2 * (100 + gone)) }; };
  for (const [name, db] of [["", -25], [" (and silence between the sounds)", -70]]) {
    const short = await state(12, db), s = short.at(300); // 0.3 s
    check(`0.3 s without a pitch${name}: the flags and the number stay`, s.length > 200 && s.every((x) => x.pitchVoiced && x.voiced && !x.pitchHolding && !x.holding && x.pitch === 100 && x.pitchLevel === 100), `${s.filter((x) => !x.pitchVoiced).length} of ${s.length}`);
    check("...nothing of it is drawn or recorded as a pitch", short.P.frames.slice(100, 112).every((f) => !f.voiced && !f.painted && f.f0 === null) && short.line.filter((p) => p.voiced).length === 2 * (200 - 12));
    const long = await state(60, db), up = long.gap.findIndex((x) => !x.pitchVoiced), end = long.gap.at(-1);
    check(`...1.5 s${name}: they fall after 0.4 s, at the page's next look (0.2 s)`, up >= 2 * 15 && up <= 2 * 25 && long.gap.slice(up).every((x) => !x.pitchVoiced && !x.voiced), String(up * 12.5)); check("...then the voice is held or gone, as the silence says", end.pitchHolding === (db === -70));
  }
  const P = await page(); for (let k = 1; k <= 60; k++) P.hop(k, net(k, 100, 100)); P.run(); const dsp = P.worker("dsp"); // the pitch worker says nothing more
  for (let k = 61; k <= 100; k++) { until(25 * k + 200); dsp.onmessage({ data: { type: "analysis", data: { intensity: -25, formants: null, spectralTilt: null, hnr: null, contextTime: 0.025 * k, absoluteTime: ORIGIN + clock } } }); } until(clock + 100);
  check("a pitch worker that has stopped keeps no flag up", !M.state.pitchVoiced && !M.state.voiced);
}

{ // no voice, creak, the voice gate, a stalled worker
  const heard = async (gate) => {
    const P = await page(); P.api.setVoiceGateEnabled(gate);
    for (let k = 1; k <= 200; k++) P.hop(k, net(k, 100, 100, k > 150 ? { vad: { p: 0.1, voice: false } } : {}));
    for (let k = 201; k <= 260; k++) P.hop(k, net(k, null, null));
    return { P, line: P.run(), told: (n) => P.worker(n).sent.filter((m) => m.type === "pitch-hint").slice(150, 200) };
  };
  { // "Only show pitch while I'm speaking" off
    const { P, line, told } = await heard(false), said = P.frames.findIndex((f) => f.voiceGate === "novoice");
    check("setting off: the voice detector's \"no voice\" takes nothing from the network's line: drawn, recorded, a number, steady, told to the learned line", said === 150 && !P.frames.some((f) => f.voiceGate === "hidden") && voiced(line).length === 400 && P.frames.slice(3, 200).every((f) => f.f0 === 100 && f.painted) && P.states.slice(160, 200).every((s) => s.pitch === 100 && s.pitchVoiced && s.steadiness !== null) && told("net").every((m) => m.voiced), `${said} ${voiced(line).length}`);
    check("no voice: a gap at once, nothing held", P.frames.slice(200).every((f) => !f.voiced && f.f0 === null) && line.at(-1).pitch === null);
  }
  { // on, as it is by default
    const { P, line, told } = await heard(true), said = P.frames.findIndex((f) => f.voiceGate === "hidden"), after = P.states.slice(-60), hidden = P.states.slice(350, 400); // 0.4 s after the last pitch it lets through, and the state comes at 5 a second
    check("setting on: nothing of the network's line is drawn while the voice detector hears no voice", said === 150 && voiced(line).length === 300 && P.frames.slice(150, 200).every((f) => !f.painted), `${said} ${voiced(line).length}`);
    check("...no voiced flag, no number, no steadiness then or after it; the recorded pitch stays", [...hidden, ...after].every((s) => !s.pitchVoiced && !s.pitchHolding && s.pitch === null && s.steadiness === null && s.steadinessHz === null) && P.frames.slice(150, 200).every((f) => f.f0 === 100));
    check("...the shipped resonance worker is told as ever", told("resonance").length === 50 && told("resonance").every((m) => !m.voiced));
  }
  const Q = await page(); let r = 0;
  for (let k = 1; k <= 120; k++) { const creak = k % 3 === 0; r = creak ? 60 + 20 * (k % 2) : 100; const m = net(k, r, r); m.line.forEach((x) => { x.regular = !creak; }); Q.hop(k, m); }
  Q.run();
  check("uneven beats (creak) do not count as a wobble of the pitch", Q.states.at(-1).steadiness !== null && Q.states.at(-1).steadiness < 0.05 && Q.states.at(-1).steadinessHz < 0.3, Q.states.at(-1).steadiness);
}

{ // from one detector to the other and back
  const P = await page();
  for (let k = 1; k <= 180; k++) P.hop(k, k <= 60 || k > 120 ? ac(110) : net(k, 111, 111));
  const line = P.run(), v = voiced(line), change = v.findIndex((p) => p.pitch === 111), back = v.findIndex((p, i) => i > change && p.pitch === 110);
  const broken = (i) => line.slice(line.indexOf(v[i - 1]), line.indexOf(v[i])).some((p) => !p.voiced);
  check("a change of detector: the line breaks, runs forward in time and has all values of both", change > 50 && back > change && broken(change) && broken(back) && rising(line) && v.slice(change, back).every((p) => p.pitch === 111) && back - change >= 110, `${change} ${back}`);
  check("...the autocorrelation detector's chain starts afresh: its first frames wait for confirmation", P.frames.slice(120, 122).every((f) => !f.painted) && P.frames[125].painted);
}

{ // creak from hop 41 on, where the shipped resonance worker gets no pitch
  const Q = await page(), says = []; for (let i = 1; i <= 80; i++) { Q.hop(i, i <= 40 ? net(i, 100, 100) : { ...net(i, 70, 70), ...ac(null), detector: "net", line: net(i, 70, 70).line }); if (i % 8 === 0) { Q.run(); Q.all("resonance")[0].onmessage({ data: { type: "state", u: i } }); says.push(Q.api.resonanceRef.current.heard); } }
  check("the page learns from the resonance post whether its worker had a pitch in the last 400 ms; the panel's post stays as it came", says.join() === "true,true,true,true,true,true,true,false,false,false" && !("heard" in Q.api.resonanceWarpRef.current), says.join());
  Q.hop(81, ac(110)); Q.run(); Q.all("resonance")[0].onmessage({ data: { type: "state", u: 1 } }); check("...not while the earlier detector draws", Q.api.resonanceRef.current === Q.api.resonanceWarpRef.current);
  { // a pause, then the same voice: its first moments are not "unheard"
    const V = await page(), heard = []; for (let i = 1; i <= 100; i++) { V.hop(i, i <= 40 || i > 80 ? net(i, 100, 100) : { ...ac(null), detector: "net", line: net(i, null, null).line }); if (i % 8 === 0) { V.run(); V.all("resonance")[0].onmessage({ data: { type: "state", u: i } }); heard.push(V.api.resonanceRef.current.heard); } }
    check("...of voice: a pause takes nothing away", heard.every(Boolean), heard.join());
  }
}

{ // sessions
  const P = await page(), first = P.worker("pitch"), firstDsp = P.worker("dsp"), epoch = M.state.epoch;
  for (let k = 1; k <= 40; k++) P.hop(k, net(k, 100, 100)); P.run(); P.api.stop();
  check("Mic off: an empty graph", P.api.pitchTraceRef.current.length === 0);
  refuse = "pitch"; await P.api.start(); refuse = null; const failed = M.state, half = P.worker("resonance");
  await P.api.start();
  first.onmessage({ data: { type: "pitch", ts: ORIGIN + clock, contextTime: 1, triggerTime: 1, ...net(40, 100, 100) } });
  firstDsp.onmessage({ data: { type: "analysis", data: { intensity: -25, contextTime: 1, absoluteTime: ORIGIN + clock } } });
  until(clock + 100); half.onmessage({ data: { type: "state", u: 1 } });
  check("late messages of the last session and of a start that failed say nothing in the next one", failed.status === "error" && P.worker("pitch") !== first && P.api.pitchTraceRef.current.length === 0 && P.api.resonanceRef.current === null);
  P.worker("resonance").onmessage({ data: { type: "state", u: 2 } });
  check("the shipped resonance post, untouched, for the panel; the page shows the same one", P.api.resonanceWarpRef.current.u === 2 && P.api.resonanceRef.current === P.api.resonanceWarpRef.current);
  check("the session's number rises with every start", epoch > 0 && failed.epoch > epoch && M.state.epoch > failed.epoch, [epoch, failed.epoch, M.state.epoch].join());
}
done();
