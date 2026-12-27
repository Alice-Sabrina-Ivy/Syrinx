// shown-voice-test.js — what the page shows of a voice that stops, or goes on
// without a readable pitch: the real useShownVoice.js and
// useResonanceTraceFeed.js on a small React and a clock of the test's own, fed
// states like the audio hook's (five a second).
//
//   node tests/audio/shown-voice-test.js

import { clock, later, render, unmount } from "./small-react.js";

const src = (p) => import(new URL(`../../src/components/${p}`, import.meta.url).href);
const { useShownVoice, nextHeld, NOTHING_HELD } = await src("useShownVoice.js");
const { useResonanceTraceFeed } = await src("useResonanceTraceFeed.js");
const { createResonanceTrace } = await src("resonanceTraceModel.js");
const { cueRowStates, HELD_WORD, NO_PITCH_WORD, pitchReadout, shownResonance } = await src("cueStripModel.js"), { createStartMark } = await src("startMark.js");

let passed = 0, failed = 0;
function check(name, cond, detail = "") {
  if (cond) { passed++; console.log(`  PASS  ${name}`); } else { failed++; console.log(`  FAIL  ${name}${detail ? `  (${detail})` : ""}`); }
}

const SNAP = { u: 0.6, raw: 0.05, fill: 1, voicedS: 20, verdict: "score", sinceResumeS: 9, startU: 0.6, narrowband: { on: false, decided: true } };
const pitched = { voiced: true, holding: false, pitchVoiced: true, pitchHolding: false, pitch: 200, pitchLevel: 200, intensity: -26 };
const ROOM = -46; // dBFS: over the audio hook's silence threshold (-50), so it holds its values for 0.4 s only
/** What the hook says t ms after the last pitch: in a room it hears it bridges 0.4 s, in a silent one it holds 5 s. */
const pause = (t, intensity) => (t < 400 || (intensity < -50 && t < 5000)
  ? { voiced: false, holding: true, pitchVoiced: false, pitchHolding: true, pitch: 200, pitchLevel: 200, intensity }
  : { voiced: false, holding: false, pitchVoiced: false, pitchHolding: false, pitch: null, pitchLevel: null, intensity });
const lasts = (s, make) => Array.from({ length: s * 5 }, (_, i) => make(i * 200));
const without = (heard, intensity) => (t) => ({ ...pause(t, intensity), voiceHeard: heard });
/** Speech with short pauses, so that the row hold knows the voice and the room; it ends with a word. */
const word = (heard) => lasts(1.4, () => ({ ...pitched, voiceHeard: heard }));
const speech = (heard, room = ROOM) => [...Array.from({ length: 8 }, () => [...word(heard), ...lasts(0.6, (t) => ({ ...pause(t, room), voiceHeard: heard }))]).flat(), ...word(heard)];

/** The hook's states, one per 200 ms -> what the page shows after each. */
async function run(states, { gotSnap = () => SNAP, told = false } = {}) {
  clock.reset();
  const trace = createResonanceTrace({ windowMs: Infinity }), startMark = createStartMark(), resonanceRef = { current: null };
  let state = states[0], out = null, tell = null;
  const subscribeResonance = told ? (fn) => { tell = fn; return () => { tell = null; }; } : null;
  const Page = () => {
    const { pitchVoiced } = state, shown = useShownVoice({ ...state, resonanceRef, resonanceStatus: "ready" });
    const row = { pitchVoiced, pitchHolding: shown.hold, quiet: shown.quiet, noPitch: shown.noPitch };
    useResonanceTraceFeed({ trace, resonanceRef, subscribeResonance, resonanceStatus: "ready", ...row, voice: shown.voice, direction: "feminine", startMark });
    const snap = resonanceRef.current;
    out = {
      t: clock.now(), ...shown,
      number: pitchReadout({ voiced: pitchVoiced, holding: shown.hold, quiet: shown.quiet, noPitch: shown.noPitch, pitchLevel: shown.pitchLevel, pitch: shown.pitch, direction: "feminine" }),
      resonance: shownResonance(cueRowStates({ ...row, pitchLevel: shown.pitchLevel, snap, workerStatus: "ready" }).resonance, { quiet: shown.quiet, snap }),
    };
  };
  const log = [];
  render(Page);
  await new Promise((r) => later(r, 0)); // the reference's fetch
  for (let i = 0; i < states.length; i++) {
    resonanceRef.current = gotSnap(i); tell?.(); // the value is there before the page's state that goes with it
    state = states[i]; render(Page);
    clock.run(clock.now() + 200, () => render(Page));
    log.push(out);
  }
  unmount();
  return { log, points: trace.points };
}
/** The longest time without a drawn point in [from, to]. */
const hole = (points, from, to) => {
  const t = [from, ...points.filter((p) => p.x !== null && p.time >= from && p.time <= to).map((p) => p.time), to];
  return Math.max(...t.slice(1).map((v, i) => v - t[i]));
};

console.log("a voice without a readable pitch (creak)");
for (const [heard, name] of [[true, "the voice detector hears it"], [null, "no answer from the detector"]]) {
  const before = speech(heard), creak = lasts(2, without(heard, -30));
  const { log, points } = await run([...before, ...creak, ...speech(heard)]);
  const from = before.length * 200, during = log.filter((r) => r.t > from && r.t <= from + 2000);
  check(`2 s of it (${name}): the resonance line stays in one piece`, hole(points, from - 1000, from + 3000) <= 300, `${hole(points, from - 1000, from + 3000)} ms`);
  check("... the values stand, dim after a moment, and judge nothing", during.every((r) => r.pitchLevel === 200) && during.slice(4).every((r) => r.quiet && r.number.held && r.number.status === null && r.resonance === "holding"));
}
{
  const { log } = await run([...speech(true), ...lasts(3, without(true, -30))]);
  const unclear = log.filter((r) => r.noPitch);
  check("said in words, and never with a judgement", unclear.length > 8 && unclear.every((r) => r.number.word === NO_PITCH_WORD && r.number.status === null && !r.number.hollow), `${unclear.length} states`);
  const { log: end, points } = await run([...speech(true), ...lasts(8, without(true, -30))]);
  check("a sound the detector takes for a voice holds nothing for longer than 5 s", end.at(-1).hold === false && end.at(-1).pitchLevel === null && points.at(-1).time <= 17400 + 5300, `${points.at(-1).time} ms`);
  const { log: never, points: none } = await run(lasts(6, () => ({ ...pause(9999, -30), voiceHeard: true })));
  check("a whisper before any pitch: no value, no line", never.every((r) => !r.hold && !r.voice && r.pitchLevel === null) && !none.some((p) => p.x !== null));
}

console.log("\nthe trained network's value: the graph shows what the row shows");
{
  const net = (i, more) => ({ reader: "net", ref: { menMedian: 0, womenMedian: 1, men: { q10: -0.5, q90: 0.5 }, women: { q10: 0.5, q90: 1.5 } }, t: 0.2 * i, clock: 0, u: 0.6, sure: true, quietS: 0, missedS: 0, goneS: 0, heardS: 0, softS: 0, voicedS: 9, voice: true, verdict: null, heldAt: -Infinity, narrowband: null, ...more });
  // a whisper: never a pitch, and the voice detector's answer comes and goes, too short for the page to take it for a voice
  const flicker = lasts(6, (t) => ({ ...pause(9999, -30), voiceHeard: t % 600 === 0 })), { log, points } = await run(flicker, { gotSnap: net, told: true });
  check("a whisper in which the page hears no voice: nothing in the row, nothing in the graph", log.every((r) => r.resonance === "idle") && !points.some((p) => p.x !== null), `${points.filter((p) => p.x !== null).length} points`);
  const { log: real, points: line } = await run([{ ...pause(9999, -30), voiceHeard: true }, ...word(true), ...word(true)], { gotSnap: net, told: true });
  check("a voice whose first pitch the page learns of after the value: nothing is lost", real[0].resonance === "idle" && real[1].resonance === "live" && line.filter((p) => p.x !== null).length === real.length, `${line.length} of ${real.length}`);
}

console.log("\nafter the voice: one clock for pitch and resonance");
for (const [room, name] of [[ROOM, "a room that is heard (-46 dBFS)"], [-60, "a quiet room"]]) for (const heard of [false, null]) {
  const talk = speech(heard === null ? null : true, room), from = talk.length * 200;
  const { log, points } = await run([...talk, ...lasts(9, without(heard, room))]);
  const after = log.filter((r) => r.t > from), pitch = after.map((r) => r.number.state), resonance = after.map((r) => r.resonance);
  const held = after.filter((r) => r.number.word === HELD_WORD).length * 0.2;
  check(`${name}${heard === null ? ", no detector" : ""}: number and resonance turn dim and go together`, pitch.every((s, i) => s === resonance[i]), pitch.map((s, i) => `${s}/${resonance[i]}`).join(" "));
  check("... \"last heard\" stands for seconds, once, for up to 5 s", held >= 3 && held <= 5 && pitch.join(" ").replace(/(\w+)( \1)*/g, "$1") === "live holding idle", `${held.toFixed(1)} s: ${pitch.join(" ")}`);
  // Without the detector, noise and a voice without a pitch look the same: there the line goes on, dim, as long as the values stand.
  const end = points.findLast((p) => p.x !== null).time - from;
  check(heard === null && room === ROOM ? "... the line goes with them" : "... the line ends with the voice", end <= (heard === null && room === ROOM ? 5300 : 300), `${end} ms`);
}
{
  const { log } = await run([...speech(true), { voiced: true, holding: false, pitchVoiced: false, pitchHolding: false, pitch: null, pitchLevel: null, intensity: -30, voiceHeard: false }]);
  check("what the voice gate has hidden is not held", log.at(-1).hold === false && log.at(-1).number.state === "idle");
}
{
  const gone = nextHeld({ on: true, pitch: 200, pitchLevel: 200 }, { ...pause(9999, ROOM), goesOn: false });
  check("once gone it comes back only with a new pitch", gone === NOTHING_HELD && nextHeld(gone, { ...pause(0, ROOM), goesOn: true }) === NOTHING_HELD && nextHeld(gone, { ...pitched, goesOn: false }).pitchLevel === 200);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
