// page-speaking-test.js — "the page is speaking" (src/training/bridge.js) in the REAL hook: while Training plays a voice through the loudspeaker, and half a
// second after, nothing the microphone brings is the user's. The user speaks, the page speaks 15 dB louder, the user goes on.
// Without the flag nothing changes at all: shown on 2026-12-27 on whole runs of the hook with every real worker, old tree against new (docs/training.md).
//
//   node tests/training/page-speaking-test.js
import { clock, later, render, unmount } from "../audio/small-react.js";
import { makeChecker } from "../net-kernel/net-test-lib.js";
import { onPageSpeaking, pageSpan, pageSpoke } from "../../src/training/bridge.js";
import { setPageSpeaking, TAIL_MS } from "../../src/training/speaking.js";
import { addVoicePreviewPitchTap } from "../../src/voice-preview/bridge.js";

const { check, done } = makeChecker(), ORIGIN = 1.7e12;
Date.now = () => ORIGIN + clock.now();
performance.timeOrigin = ORIGIN; performance.mark = performance.measure = () => {};

{ // the bridge alone
  const heard = [], off = onPageSpeaking((s) => heard.push(s)), at = (ms) => { clock.run(ms, () => {}); };
  check("silent at first", !pageSpan() && !pageSpoke());
  setPageSpeaking(false); check("an end without a begin is nothing", heard.length === 0);
  at(1000); setPageSpeaking(true); setPageSpeaking(true);
  check("begun, told once", heard.length === 1 && pageSpoke() && !pageSpoke(ORIGIN + 999) && heard[0].to === Infinity);
  at(3000); setPageSpeaking(false); setPageSpeaking(false);
  check(`over ${TAIL_MS} ms after the end`, heard.length === 2 && heard[1].from === ORIGIN + 1000 && heard[1].to === ORIGIN + 3000 + TAIL_MS && pageSpoke() && !pageSpoke(ORIGIN + 3001 + TAIL_MS));
  at(3200); setPageSpeaking(true);
  check("the next sound within that time: one span", pageSpan().from === ORIGIN + 1000 && pageSpan().to === Infinity);
  at(4000); setPageSpeaking(false); at(6000);
  check("quiet now, but sound that arrives late is still known by its time", !pageSpoke() && pageSpoke(ORIGIN + 2000));
  setPageSpeaking(true); at(7000); setPageSpeaking(false);
  check("...after the next one, too", pageSpoke(ORIGIN + 2000) && !pageSpoke(ORIGIN + 5000) && pageSpoke(ORIGIN + 6500));
  off(); const n = heard.length; at(8000); setPageSpeaking(true); at(9000); setPageSpeaking(false, 300);
  check("a loudspeaker that is 300 ms late: so much longer", pageSpan().to === ORIGIN + 9300 + TAIL_MS); check("off is off", heard.length === n); at(10000);
}

const workers = [];
globalThis.Worker = class { constructor(url) { this.name = /([a-z]+)-worker/.exec(String(url))[1]; this.sent = []; workers.push(this); } postMessage(m) { this.sent.push(m); } terminate() {} };
globalThis.AudioData = class {};
globalThis.MediaStreamTrackProcessor = class { constructor() { let first = true; this.readable = { getReader: () => ({ cancel() {}, read: () => (first ? (first = false, Promise.resolve({ value: { timestamp: 0, duration: 10000, sampleRate: 48000, numberOfFrames: 480, numberOfChannels: 1, format: "f32-planar", copyTo() {}, close() {} } })) : new Promise(() => {})) }) }; } };
const track = { stop() {}, addEventListener() {}, removeEventListener() {}, getSettings: () => ({}) }, stream = { getAudioTracks: () => [track], getTracks: () => [track] };
Object.defineProperty(globalThis, "navigator", { configurable: true, value: { userAgent: "node", mediaDevices: { getUserMedia: () => Promise.resolve(stream) } } });
globalThis.window = { location: { search: "" }, addEventListener() {}, removeEventListener() {}, dispatchEvent() {} };
const { useAudioPipeline } = await import("../../src/audio/useAudioPipeline.js");

/** parts: [until s, hz, dB]; plays: [from s, to s]; lateMs: how much later than the sound the pitch posts come; detector: who reads the pitch */
async function scene(parts, plays, { lateMs = 0, detector = "net" } = {}) {
  clock.reset(); clock.run(100000 * (scene.n = (scene.n ?? 0) + 1), () => {}); workers.length = 0; // each on a later clock: the bridge's spans are the page's
  let api; const Page = () => { api = useAudioPipeline(); };
  render(Page); const started = api.start(); for (let i = 0; i < 20; i++) await new Promise((r) => later(r, 0)); await started; render(Page);
  const from = clock.now(), worker = (n) => workers.findLast((w) => w.name === n), frames = [], tapped = [], states = [], posts = [], fed = [], due = plays.flatMap(([a, b]) => [[a, true], [b, false]]);
  for (const [n, type] of [["pitch", "net-status"], ["net", "status"]]) worker(n).onmessage({ data: { type, status: "ready" } });
  api.frameCallbackRef.current = (f) => frames.push(f); const tapOff = addVoicePreviewPitchTap((posted, values, heard) => tapped.push({ t: posted.triggerTime, values, heard }));
  const add = api.heardAsRef.current.addPitch; api.heardAsRef.current.addPitch = (m) => { fed.push(m.f0); add.call(api.heardAsRef.current, m); };
  const until = (t) => clock.run(from + t, () => render(Page)), n = Math.round(parts.at(-1)[0] * 40);
  for (let k = 1; k <= n + lateMs / 25; k++) {
    const t = k * 0.025; until(25 * k);
    while (due.length && due[0][0] * 1000 <= 25 * k) setPageSpeaking(due.shift()[1]);
    const [, hz, db] = parts.find(([end]) => t <= end) ?? parts.at(-1);
    if (k <= n) {
      posts.push({ type: "pitch", ts: Date.now(), contextTime: t - 0.05, triggerTime: t, clock: ORIGIN + from, pitch: hz, confidence: hz ? 0.9 : 0.1, voiced: hz !== null, detector, own: null, levelDb: db, vad: { p: hz ? 0.9 : 0, voice: hz !== null }, line: [0.09, 0.0775].map((b) => ({ t: t - b, hz, conf: hz ? 0.9 : 0.1, regular: true })) });
      worker("dsp").onmessage({ data: { type: "analysis", data: { intensity: db, formants: null, spectralTilt: null, hnr: null, contextTime: t, absoluteTime: Date.now() } } });
    }
    until(25 * k + 3); const post = posts[k - 1 - lateMs / 25]; if (post) worker("pitch").onmessage({ data: post });
    render(Page); states.push({ voiced: api.pitchVoiced, other: api.otherVoice, level: api.pitchLevel });
  }
  const drawn = api.pitchTraceRef.current.filter((p) => p.voiced);
  tapOff(); const sent = Object.fromEntries(workers.map((w) => [w.name, w.sent])); api.stop(); unmount();
  const cut = (list, a, b) => list.slice(a * 40, b * 40);
  return { frames: (a, b) => cut(frames, a, b), tapped, states: (a, b) => cut(states, a, b), fed: (a, b) => cut(fed, a, b), hints: (name, a, b) => cut(sent[name].filter((m) => m.type === "pitch-hint"), a, b), told: sent.net.filter((m) => m.type === "page"), from: ORIGIN + from, drawn };
}
const YOU = [200, -30], PAGE = [230, -15], QUIET = [null, -70], VISIT = [[12, ...YOU], [12.5, ...QUIET], [15.5, ...PAGE], [16.5, ...QUIET], [20, ...YOU]], PLAY = [[12.5, 15.5]];

{
  const S = await scene(VISIT, PLAY), no = (m) => m.own === false && !m.voiced, yes = (m) => m.voiced && m.own !== false;
  check("the resonance network: told when, and no voice, no pitch, nobody's from the first moment to the end of the tail", S.told.length === 2 && S.told[0].from === S.from + 12500 && S.told[1].to === S.from + 15500 + TAIL_MS
    && S.hints("net", 12.5, 16).every((m) => no(m) && m.voice === false && !m.heard), JSON.stringify(S.told));
  check("...the user's voice before and after is as ever", [...S.hints("net", 1, 12), ...S.hints("net", 16.6, 20)].every((m) => yes(m) && m.voice === true && m.heard));
  check("the earlier resonance reading hears of no voice either", S.hints("resonance", 12.5, 16).every((m) => !m.voiced) && S.hints("resonance", 16.6, 20).every((m) => m.voiced));
  check("recorded frames: nobody's, none of it counted", S.frames(12.6, 15.9).every((f) => !f.voiced) && S.frames(12.7, 15.4).every((f) => f.own === false) && S.frames(16.6, 20).every((f) => f.voiced && !("own" in f)));
  const values = S.tapped.flatMap((m) => m.values), after = values.filter((v) => v.t > 16);
  check("Training's microphone gets none of it", S.tapped.length === 800 && values.length > 1000 && values.every((v) => v.hz === 200) && S.tapped.every((m) => !m.heard || m.t < 12.55 || m.t > 16), values.length);
  check("...and else the very values the line draws, and whether a voice is heard", Math.abs(after.length - S.drawn.slice(S.drawn.findLastIndex((p) => p.pitch > 215) + 1).length) <= 4 && after.length > 250 && S.tapped.filter((m) => m.heard).length > 600, after.length);
  check("no level of the user's from it", S.states(12.7, 15.9).every((s) => !s.voiced && s.level === null) && S.states(18.2, 20).every((s) => s.voiced && s.level === 200));
  // 15 dB louder and above the user's level: had it been learned, their own voice would be the soft one of two
  check("the user's own voice is the user's again at once", S.states(16.7, 20).every((s) => !s.other));
}
{ // much more playback than voice: the rule that knows the user by loudness must not have learned it
  const many = [], plays = []; let t = 11; many.push([t, ...YOU]);
  for (let i = 0; i < 26; i++) { many.push([t + 0.5, ...QUIET], [t + 5.5, ...PAGE], [t + 6.5, ...QUIET]); plays.push([t + 0.5, t + 5.5]); t += 6.5; }
  many.push([t + 4, ...YOU]);
  const S = await scene(many, plays), U = await scene(many, []);
  check("two minutes of playback in 26 pieces: the user is still the user", S.states(t + 0.5, t + 4).every((s) => !s.other && s.voiced));
  check("...and without the flag they are not: that is what it is for", U.states(t + 0.5, t + 2).some((s) => s.other), `${U.states(t + 0.5, t + 4).filter((s) => s.other).length} of 140 hops`);
  check("...nor is the resonance worker told anything then", U.told.length === 0);
}
{ // a busy computer: the posts come 1 s after their sound
  const S = await scene(VISIT, PLAY, { lateMs: 1000 });
  check("late posts are judged by when their sound was heard", S.hints("net", 12.5, 16).every((m) => m.own === false && m.voice === false) && [...S.hints("net", 1, 12), ...S.hints("net", 16.6, 20)].every((m) => m.voice && m.own !== false));
}
{ // the earlier detector draws its own line: "nobody's" is new there, and only while the page speaks
  const few = [[11, ...YOU], [11.5, ...QUIET], [14.5, ...PAGE], [15.5, ...QUIET], [19, ...YOU]], S = await scene(few, [[11.5, 14.5]], { detector: "boersma-ac" }), U = await scene(few, [], { detector: "boersma-ac" }), nobodys = (s) => s.drawn.filter((p) => p.own === false);
  check("the earlier detector's line: what the page plays is nobody's", nobodys(S).length > 60 && nobodys(S).every((p) => p.pitch > 215) && S.drawn.filter((p) => p.pitch > 215).length === nobodys(S).length, `${nobodys(S).length} of ${S.drawn.length}`);
  check("...and without the flag every point is as it was", U.drawn.length > 200 && nobodys(U).length === 0, U.drawn.length);
}
done();
