// listen-test.js — when a sentence begins and ends (src/voice-preview/listen.js), with a made-up capture, a made-up clock and made-up pitch messages: the end after a rest, a cough
// before it, one short word, too little, nobody, the longest one, Done, the keyboard's way (only Done ends it, the first second is not used), a microphone that goes, giving up.
//
// Run: node tests/voice-preview/listen-test.js
let clock = 0; const timers = new Map(); let nextId = 0;
Object.defineProperty(globalThis, "performance", { configurable: true, value: { now: () => clock } });
globalThis.setInterval = (f, ms) => { timers.set(++nextId, { f, ms, at: clock + ms, again: true }); return nextId; };
globalThis.setTimeout = (f, ms) => { timers.set(++nextId, { f, ms, at: clock + ms }); return nextId; };
globalThis.clearInterval = globalThis.clearTimeout = (id) => timers.delete(id);
const pass = (ms) => { clock += ms; for (const [id, t] of [...timers]) if (t.at <= clock) { if (t.again) t.at = clock + t.ms; else timers.delete(id); t.f(); } };

const { setVoicePreviewCapture, voicePreviewPitchTap } = await import("../../src/voice-preview/bridge.js");
const { CALM_S, HALF_S, HALT_S, listen, MAX_S, REST_S } = await import("../../src/voice-preview/listen.js");
let failed = 0, passed = 0;
const check = (name, ok, detail = "") => { if (ok) passed++; else failed++; console.log(`  ${ok ? "ok  " : "FAIL"} ${name}${detail !== "" ? ` (${detail})` : ""}`); };

const RATE = 16000, N = 400, HOP = 0.025, LAG = 4; // the pitch of a moment comes four chunks later
let port = null, t = 100;
const plug = () => setVoicePreviewCapture({ sampleRate: RATE, connect: () => (port = { onmessage: null, closed: false, close() { this.closed = true; } }), disconnect: () => true });
const late = [];
/** seconds of voice (hz) or none (0); heard: the voice detector's word, as the line's unless told */
function sound(seconds, hz = 0, { heard = hz > 0, level = hz ? 0.1 : 0.001 } = {}) {
  for (let i = 0; i < Math.round(seconds / HOP); i++) {
    t += HOP; clock += 25;
    const x = new Float32Array(N).fill(level); port?.onmessage?.({ data: { buffer: x.buffer, contextTime: t } });
    late.push([{ contextTime: t }, hz ? [{ t: t - 0.01, hz }] : [], heard]);
    if (late.length > LAG) voicePreviewPitchTap(...late.shift());
    pass(0);
  }
}
const over = async (turn) => { const r = await Promise.race([turn.result, Promise.resolve("still")]); await null; return r; };
const begin = (how) => { late.length = 0; plug(); return listen(how); };

console.log("by itself");
{
  const turn = begin(); check("it is one's turn at once", turn.getState().phase === "turn"); sound(1); sound(2, 200); sound(0.8); sound(1, 220); sound(REST_S - 0.1);
  check("a rest inside the sentence does not end it", (await over(turn)) === "still"); sound(0.3); const r = await over(turn);
  check("the end: 2 s after the last voice", r.why === null && turn.getState().phase === "over"); check("the sound: half a second before the first voice to half a second after the last", Math.abs(r.take.seconds - (3.8 + 1)) < 0.08 && r.take.pcm.length === Math.round(r.take.seconds * RATE), r.take.seconds.toFixed(2));
  check("its pitch, on its own clock", r.take.pts.length === 120 && r.take.pts[0].t > 0.45 && r.take.pts[0].t < 0.55 && r.take.pts.at(-1).hz === 220 && r.take.pts.every((p, i) => !i || p.t > r.take.pts[i - 1].t)); check("it lets go of the capture", port.closed);
}
{ const turn = begin(); sound(1); sound(0.4, 150); sound(2.4); check("a cough first: it goes on listening", (await over(turn)) === "still"); sound(2, 200); sound(2.3); const r = await over(turn); check("... and the cough is not in the sentence", r.why === null && r.take.pts.every((p) => p.hz === 200) && r.take.seconds < 3.2, r.take?.seconds.toFixed(2)); }
{ const turn = begin(); sound(0.5); sound(0.15, 150); sound(2.4); sound(0.15, 150); sound(2.3); check("two knocks: nobody was heard", (await over(turn)).why === "unheard"); }
{ const turn = begin(); sound(0.5); check("before a word it asks for nothing", !turn.getState().short); sound(0.35, 150); sound(1.8); check("one short word: its end is not known yet", !turn.getState().short); sound(0.4); check("... 2 s after it the page asks for a whole sentence", turn.getState().short && (await over(turn)) === "still"); sound(0.5, 200); check("... until something comes", !turn.getState().short); turn.cancel(); }
{ const turn = begin(); sound(0.5); sound(0.35, 150); sound(MAX_S + 3); check("one short word and no more: that was too little. The microphone works, so it is not asked for", (await over(turn)).why === "little"); }
{ const turn = begin(); sound(0.5); sound(2, 200); sound(0.8, 190, { heard: false }); sound(REST_S + 0.3); const r = await over(turn); check("a soft end that only the line hears, not the voice detector, belongs to the sentence", r.take?.pts.filter((p) => p.hz === 190).length === 32, r.take?.pts.filter((p) => p.hz === 190).length); }
{ const turn = begin(); sound(0.5); sound(0.7, 150); sound(2.4); sound(0.7, 150); sound(2.3); check("two short words: too little", (await over(turn)).why === "little"); }
{ const turn = begin(); sound(0.5); sound(0.95, 150); sound(2.3); check("not a second of voice: too little", (await over(turn)).why === "little"); }
{ const turn = begin(); sound(0.5); sound(3, 0, { heard: true }); sound(2.3); check("a voice without any pitch: the page asks not to whisper", (await over(turn)).why === "whisper"); }
{ const turn = begin(); sound(0.5); sound(0.6, 0, { heard: true }); sound(2.4); sound(0.6, 0, { heard: true }); sound(2.3); check("two whispered words: the same", (await over(turn)).why === "whisper"); }
{ const turn = begin(); sound(0.5); sound(0.35, 150); sound(2.4); sound(3, 0, { heard: true }); sound(2.3); check("a cough with a pitch, then a whispered sentence: the same", (await over(turn)).why === "whisper"); }
{ const turn = begin(); sound(0.5); sound(0.35, 150); sound(2.4); sound(0.4, 0, { heard: true }); sound(2.3); check("a word with a pitch and a noise without one: too little, nobody is told not to whisper", (await over(turn)).why === "little"); }
{ const turn = begin(); sound(7); check("nobody speaks: at first it says nothing", !turn.getState().quiet); sound(1.5); check("after 8 s it says so", turn.getState().quiet); sound(MAX_S - 8.5 - 2.5); check("in the last three seconds it counts", turn.getState().stopsIn === 3, turn.getState().stopsIn); sound(3); check("then it is over", (await over(turn)).why === "unheard"); }
{ const turn = begin(); sound(5); sound(MAX_S - 1, 200); check("somebody who speaks on and on: it counts from their first word", turn.getState().stopsIn === 2, turn.getState().stopsIn); sound(1.3, 200); pass(500); const r = await over(turn); check("the longest one", r.why === null && r.take.seconds < MAX_S + 1 && r.take.seconds > MAX_S - 0.5, r.take?.seconds.toFixed(2)); }

console.log("a new line has to be read first; the page has just played something");
{
  const turn = begin({ skipS: 0.7, waitS: 30 }); check("the end of the page's own sound: not one's turn yet", turn.getState().phase === "soon"); sound(0.6, 180); check("... it is not used", turn.getState().phase === "soon"); sound(0.2); check("then it is", turn.getState().phase === "turn"); sound(MAX_S); check("somebody who reads slowly is let read: nothing counts, nobody is asked for", (await over(turn)) === "still" && !turn.getState().quiet && turn.getState().stopsIn === 0);
  sound(30 - MAX_S - CALM_S + 0.1); check("after 20 s it says that it hears nobody", turn.getState().quiet); sound(7.2); check("in the last three seconds it counts", (await over(turn)) === "still" && turn.getState().stopsIn > 0 && turn.getState().stopsIn <= 3, turn.getState().stopsIn); sound(1, 200); check("a voice in the last moment: the sentence has its whole time", turn.getState().stopsIn === 0); sound(2, 200); sound(REST_S + 0.3); const r = await over(turn); check("... and is taken, without the page's sound", r.why === null && r.take.pts.every((p) => p.hz === 200) && r.take.seconds < 4.2, r.take?.seconds.toFixed(2));
}
{ const turn = begin({ waitS: 30 }); check("nothing has played: it is one's turn at once", turn.getState().phase === "turn"); sound(29.5); check("30 s long", (await over(turn)) === "still"); sound(1); check("... then it is over", (await over(turn)).why === "unheard"); }
{ const turn = begin({ waitS: 30 }); sound(20); sound(MAX_S + 0.3, 200); pass(500); const r = await over(turn); check("once somebody speaks, the longest sentence is as long as ever", r.why === null && r.take.seconds < MAX_S + 1, r.take?.seconds.toFixed(2)); }
{
  const turn = begin({ waitS: 30 }); sound(2); for (let i = 0; i < 3; i++) { sound(0.45, 150); sound(4); } check("murmurs while the new line is read, three of them: it still listens, and asks for a whole sentence", (await over(turn)) === "still" && turn.getState().phase === "turn" && turn.getState().short);
  sound(2.4, 200); sound(REST_S + 0.3); const r = await over(turn); check("... and none of them is in the sentence that comes after them", r.why === null && r.take.pts.every((p) => p.hz === 200) && r.take.seconds < 3.6, r.take?.seconds.toFixed(2));
}
{ const turn = begin({ waitS: 30 }); sound(1); sound(0.45, 150); sound(2.5); sound(2.4, 200); sound(REST_S + 0.3); const r = await over(turn); check("one that is only 2.5 s before the sentence is not in it either", r.why === null && r.take.pts.every((p) => p.hz === 200), r.take?.seconds.toFixed(2)); }
{ const turn = begin({ waitS: 30 }); for (let i = 0; i < 7; i++) { sound(0.45, 150); sound(4); } check("when the time to read is over, one more is answered: it does not go on for ever", (await over(turn)) === "still"); sound(0.45, 150); sound(REST_S + 0.3); check("... too little", (await over(turn)).why === "little"); }
for (const halt of [2.3, 3]) { const turn = begin({ waitS: 30 }); sound(3); sound(1.5, 200); sound(halt); check(`a new line, a halt of ${halt} s in the middle of it: it waits`, (await over(turn)) === "still"); sound(1.5, 220); sound(REST_S + 0.3); const r = await over(turn); check("... for the whole, which is over 2 s after its last voice", r.why === null && Math.abs(r.take.seconds - (3 + halt + 1)) < 0.08 && r.take.pts.some((p) => p.hz === 200) && r.take.pts.some((p) => p.hz === 220), r.take?.seconds.toFixed(2)); }
{ const turn = begin({ waitS: 30 }); sound(1); sound(1.5, 200); sound(HALT_S - 0.1); check("only half of it and no more: it waits as long as for a halt", (await over(turn)) === "still"); sound(0.3); check("... then that is the sentence", (await over(turn)).why === null); }
{ const turn = begin({ waitS: 30 }); sound(1); sound(HALF_S + 0.1, 200); sound(REST_S - 0.1); const was = await over(turn); sound(0.3); check("a whole line: over 2 s after its last voice, nobody waits longer than before", was === "still" && (await over(turn)).why === null); }
{ const turn = begin(); sound(1); sound(1.5, 200); sound(REST_S + 0.2); check("no new line: 2 s, whatever was said", (await over(turn)).why === null); }

console.log("Done");
{ const turn = begin(); sound(1); turn.done(); const r = await over(turn); check("before a word: back, without a reproach", r.why === "first" && r.take === null); }
{ const turn = begin(); sound(0.5); sound(2, 200); turn.done(); check("after it: a moment for the last of the pitch", turn.getState().phase === "moment"); sound(0.2); pass(500); const r = await over(turn); check("... which is in it, up to the press", r.why === null && r.take.pts.length >= 78 && r.take.pts.length <= 80, r.take?.pts.length); }
{ const turn = begin(); sound(0.5); sound(0.6, 200); sound(2.4); turn.done(); pass(500); check("after a word that was let go: too little, not nothing", (await over(turn)).why === "little"); }

console.log("by key");
{
  const turn = begin({ byKey: true }); check("a second for the screen reader", turn.getState().phase === "soon"); sound(0.9, 180); check("... which is not used", turn.getState().phase === "soon"); sound(0.2); check("then it is one's turn", turn.getState().phase === "turn");
  sound(2, 200); sound(6); check("a long rest does not end it", (await over(turn)) === "still"); turn.done(); pass(500); const r = await over(turn); check("Done does; the screen reader is not in it", r.why === null && r.take.pts.every((p) => p.hz === 200) && r.take.seconds < 3.2, r.take?.seconds.toFixed(2));
}

console.log("it goes wrong");
{ const turn = begin(); sound(1, 200); setVoicePreviewCapture(null); check("the microphone is turned off", (await over(turn)).why === "lost"); }
{ const turn = begin(); sound(1, 200); for (let i = 0; i < 8; i++) pass(500); check("no sound comes any more", (await over(turn)).why === "lost"); }
{ const turn = begin(); sound(1, 200); turn.cancel(); check("given up: no answer at all", (await over(turn)) === null && port.closed); sound(3); check("... and nothing comes after it", turn.getState().phase === "over"); }
{ setVoicePreviewCapture(null); const turn = listen(); check("no microphone", (await over(turn)).why === "lost"); }
{ const turn = begin(); sound(0.5); sound(2, 200); const seen = []; turn.subscribe(() => seen.push(turn.getState().level)); sound(0.5, 200); sound(0.5); check("the level: high in a voice, low without one", Math.max(...seen) > 0.8 && seen.at(-1) < 0.1, `${Math.max(...seen).toFixed(2)}, ${seen.at(-1).toFixed(2)}`); turn.cancel(); }

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
