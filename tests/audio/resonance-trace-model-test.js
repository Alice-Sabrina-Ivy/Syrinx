// resonance-trace-model-test.js — the Dashboard's resonance graph buffer
// (src/components/resonanceTraceModel.js): a point is where the cue strip's
// resonance thumb was (axisPos with the clamp, dotOpacity), gaps where no
// thumb shows, a 15 s window, and listeners only while something visible is
// in it (no animation-frame loop on an empty graph).
//
// Usage: node tests/audio/resonance-trace-model-test.js

import { APART, createResonanceTrace, createRowGate, RESONANCE_TRACE_MS, ROW_WAIT_MS } from "../../src/components/resonanceTraceModel.js";
import { drawResonanceLine } from "../../src/components/resonanceLine.js";
import { axisPos, dotOpacity } from "../../src/components/cueStripModel.js";
import { createCatchingUpReader, createNewPoints } from "../../src/components/useCatchingUp.js";

let passed = 0, failed = 0;
function check(name, cond, detail = "") {
  if (cond) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; console.log(`  ✗ ${name}${detail ? `  (${detail})` : ""}`); }
}

console.log("points follow the thumb");
{
  const t = createResonanceTrace();
  t.push({ time: 0, state: "live", value: 0.8 });
  t.push({ time: 250, state: "holding", value: 0.8 });
  t.push({ time: 500, state: "idle", value: 0.8 });
  t.push({ time: 750, state: "warming", value: null });
  t.push({ time: 1000, state: "live", value: 5, clamp: 1 });
  t.push({ time: 1250, state: "narrowband", value: 0.4 });
  const [live, held, idle, warm, beyond, narrow] = t.points;
  check("live: the meter's position, full opacity", live.x === axisPos("resonance", 0.8).x && live.opacity === dotOpacity("live") && live.opacity === 1);
  check("holding: same position, the thumb's dimmed opacity", held.x === live.x && held.opacity === dotOpacity("holding"));
  check("idle: a gap even with a value", idle.x === null);
  check("warming: a gap", warm.x === null);
  check("beyond the scale: pinned at the brighter end", beyond.x === 1 && beyond.beyond === 1);
  check("phone-quality audio: a gap", narrow.x === null);
  for (const s of ["live", "holding", "settling", "sustained", "idle", "warming", "starting", "paused", "narrowband", "unavailable", "reload", "restarting"]) {
    const u = createResonanceTrace();
    u.push({ time: 0, state: s, value: 0.5 });
    if ((u.points[0].x !== null) !== (dotOpacity(s) !== null)) check(`state ${s}: a point exactly when the thumb shows`, false);
  }
  check("every state: a point exactly when the thumb shows", true);
}

console.log("\nthe end of the voice");
{
  const t = createResonanceTrace();
  let n = 0;
  t.subscribe(() => n++);
  t.push({ time: 0, state: "live", value: 0.5 });
  t.push({ time: 250, voiced: false, state: "live", value: 0.5 });
  t.push({ time: 500, voiced: false, state: "holding", value: 0.5 });
  check("without a voice no point is added, dim or not: the line ends where the voice did", t.points.length === 1 && t.points[0].time === 0);
  check("... and it goes on scrolling", n === 3, String(n));
  t.push({ time: 550, state: "live", value: 0.6 });
  check("a consonant leaves no gap entry, so the line can go on", t.points.length === 2 && t.points.every((p) => p.x !== null));
  t.push({ time: RESONANCE_TRACE_MS + 400, voiced: false, state: "idle", value: null });
  check("what is older than the window goes also while nobody speaks", t.points.length === 1);
}

console.log("\na step no voice makes");
{
  /** values 40 ms apart -> the pieces that are drawn, as lists of values */
  const pieces = (values, reader = "net") => {
    const t = createResonanceTrace(), subs = []; t.setMeta({ reader });
    values.forEach((v, i) => t.push({ time: 40 * i, state: "live", value: v }));
    drawResonanceLine({ beginPath() {}, stroke() {}, moveTo: (x) => subs.push([x]), lineTo: (x) => subs.at(-1).push(x) }, t.points, "", { x: (time) => values[time / 40], y: (x) => x, dpr: 1 });
    return JSON.stringify(subs);
  }, far = Math.round(100 * (APART.steps + 0.1)) / 100, half = Math.round(50 * (APART.steps + 0.02)) / 100;
  check("a slow movement stays in one piece, however far it goes", pieces([0, half / 2, half, 1.5 * half, 2 * half]) === JSON.stringify([[0, half / 2, half, 1.5 * half, 2 * half]]));
  check("a jump: the line ends before it and begins after it", pieces([0, 0, far, far, far]) === JSON.stringify([[0, 0], [far, far, far]]), pieces([0, 0, far, far, far]));
  check("in two or three moments too: no stroke to those on the way", pieces([0, 0, half, 2 * half, 2 * half, 2 * half, 2 * half]) === JSON.stringify([[0, 0], [2 * half, 2 * half, 2 * half]]) || pieces([0, 0, half, 2 * half, 2 * half, 2 * half, 2 * half]) === JSON.stringify([[0, 0], [2 * half, 2 * half, 2 * half, 2 * half]]), pieces([0, 0, half, 2 * half, 2 * half, 2 * half, 2 * half]));
  check("the earlier reading has another scale and no such rule", pieces([0, 0, far, far], "earlier") === JSON.stringify([[0, 0, far, far]]));
}

console.log("\na reading that is catching up (useCatchingUp.js, utils/catchingUp.js)");
{
  // 25 ms of voice per point; the level as the page has it.
  const speak = (reader, data, hz, seconds, more = {}) => { const said = []; for (let i = 0; i < seconds * 40; i++) { const time = (data.at(-1)?.time ?? 0) + 25; data.push(hz ? { time, pitch: hz, voiced: true, level: hz, ...more } : { time, pitch: null, voiced: false }); said.push(reader(data)); if (data.length > 600) data.splice(0, 40); } return said; };
  const on = (said, name) => said.filter((s) => s[name]).length / 40;
  const data = [{ time: 0, pitch: 300, voiced: true, level: 300 }], read = createCatchingUpReader(data, { semitones: 7, share: 0.5 });
  const steady = speak(read, data, 100, 10);
  check("points from before the start are not read, and one voice never", steady.every((s) => !s.resonance && !s.heardAs));
  const up = speak(read, data, 200, 10);
  // Half of the weights 2^(-age / 2.5 s) over 5 s: 1.70 s; half of 8 s; each as much later as the middle of its pieces of sound.
  check("another pitch from one moment to the next: both, until half of their evidence is the new voice", Math.abs(on(up, "resonance") - 2.2) <= 0.05 && Math.abs(on(up, "heardAs") - 4.375) <= 0.05 && up[0].resonance && up[0].heardAs, `${on(up, "resonance")} ${on(up, "heardAs")}`);
  const deaf = createCatchingUpReader([], { semitones: 7, share: 0.5 }), creak = []; speak(deaf, creak, 200, 5);
  check("a voice the readings do not get (creak) does not end it", speak(deaf, creak, 80, 7, { unread: true }).every((s) => s.resonance && s.heardAs));
  const pause = speak(read, data, null, 3), again = speak(read, data, 100, 1);
  check("a pause changes nothing", pause.every((s) => s === up.at(-1)) && again.every((s) => s.resonance));
  const step = speak(createCatchingUpReader(data, { semitones: 7, share: 0.5 }), data, 140, 3);
  check("less than the distance: nothing", step.every((s) => !s.resonance && !s.heardAs));
  const other = createCatchingUpReader([], { semitones: 7, share: 0.5 }), list = []; speak(other, list, 100, 5);
  check("somebody else's voice and held values say nothing", [...speak(other, list, 250, 2, { own: false }), ...speak(other, list, 250, 1, { held: true })].every((s) => !s.resonance));
  const loud = createCatchingUpReader([], { semitones: 7, share: 0.5 }), call = []; speak(loud, call, 200, 6);
  const over = speak(loud, call, 520, 4, { unread: true }), back = speak(loud, call, 200, 2);
  check("a jump over 400 Hz, where no reading gets a pitch: the guess is of the voice before, and the resonance row speaks for itself", over.every((s) => s.heardAs && !s.resonance) && back.every((s) => !s.heardAs && !s.resonance), `${on(over, "heardAs")} ${on(back, "heardAs")}`);
  check("... and once 8 s of it have passed the guess has nothing of the voice before", on(speak(loud, call, 520, 12, { unread: true }), "heardAs") <= 8.5 && !speak(loud, call, 520, 1, { unread: true }).some((s) => s.heardAs));
  check("without a rule: never", speak(createCatchingUpReader([], null), [], 100, 1).concat(speak(createCatchingUpReader([], null), [], 200, 1)).every((s) => !s.resonance));
}
{
  const old = [{ time: 1 }, { time: 2 }], data = [...old], read = createNewPoints(data), times = () => read(data).map((p) => p.time).join();
  check("new points: none of those from before", times() === "");
  data.push({ time: 300 }, { time: 325 }); const first = times(); data.splice(3, 0, { time: 325, pitch: null }); // a break before a point that is known
  check("... every one once, also after a break went in before one, and after the oldest were dropped", first === "300,325" && times() === "" && (data.splice(0, 3), data.push({ time: 350 }), times()) === "350");
}

console.log("\nthe 15 s window");
{
  const t = createResonanceTrace();
  for (let i = 0; i <= 80; i++) t.push({ time: i * 250, state: "live", value: 0.5 });
  const oldest = t.points[0].time, newest = t.points[t.points.length - 1].time;
  check("keeps 15 s", newest - oldest === RESONANCE_TRACE_MS, `${oldest}…${newest}`);
}

console.log("\nlisteners");
{
  const t = createResonanceTrace();
  let n = 0;
  const off = t.subscribe(() => n++);
  for (let i = 0; i < 8; i++) t.push({ time: i * 250, state: "idle", value: null });
  check("nothing visible yet: no notifications", n === 0, String(n));
  t.push({ time: 2000, state: "live", value: 0.5 });
  check("a visible point notifies", n === 1, String(n));
  let time = 2000;
  for (; time < 2000 + RESONANCE_TRACE_MS; time += 250) t.push({ time: time + 250, state: "idle", value: null });
  const before = n;
  t.push({ time: time + 500, state: "idle", value: null });
  t.push({ time: time + 750, state: "idle", value: null });
  check("notifies while the point scrolls across, then stops", before > 50 && n === before, `${before} → ${n}`);
  t.setMeta({ bands: null, highlight: null, startX: 0.4 });
  check("a meta change notifies", n === before + 1);
  t.setMeta({ bands: null, highlight: null, startX: 0.4 });
  check("an unchanged meta does not", n === before + 1);
  off();
  t.push({ time: time + 1000, state: "live", value: 0.5 });
  check("unsubscribe stops it", n === before + 1);
}

console.log("\nthe network's points while the row shows no value (2026-12-24)");
{
  const gate = createRowGate(), at = (list) => list.map((p) => p.time).join(" "), p = (time) => [{ time }];
  check("the row shows one: drawn at once", at(gate(true, 1000, p(960))) === "960");
  check("it shows none: nothing", at(gate(false, 1040, p(1000))) === "" && at(gate(false, 1200, p(1160))) === "");
  check("it shows one again within the wait: they are drawn where they belong, in order", at(gate(true, 1240, p(1200))) === "1000 1160 1200" && at(gate(true, 1280, p(1240))) === "1240");
  gate(false, 2000, p(1960)); gate(false, 2000 + ROW_WAIT_MS, p(1960 + ROW_WAIT_MS));
  check("older ones are not", at(gate(true, 2040 + ROW_WAIT_MS, [])) === String(1960 + ROW_WAIT_MS));
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
