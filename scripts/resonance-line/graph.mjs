// graph.mjs — when does the resonance graph draw a value, and does the row show one then? The page's own hooks (useShownVoice.js, useResonanceTraceFeed.js) on
// the small React of the tests, fed as the page is: its state five times a second, made of the posts, and the worker's values 25 times a second.
//   node scripts/resonance-line/graph.mjs --rows=<json: id, group, sex> --heard=<dir with <id>.f32 (raws) and <id>.json (posts)> [--waits=0,400,800]
// Printed for every group, women and men apart, against the page without a wait: the time in which the newest point is of now (up to .15 s old) while the row
// shows nothing, how much is drawn then, the points that are never drawn, and those that come more than .2 s later. measurements/next-page-2026-12-24.md
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { clock, later, render, unmount } from "../../tests/audio/small-react.js";
import { args, CHUNK_S, hintsOf, hopLine, replay, scale, SEXES, sound, STEP_S } from "./lib.mjs";
import { createOwnVoice } from "../../src/audio/ownVoice.js";
import { createVoiceOpening } from "../../src/audio/voiceOpening.js";
const src = (p) => import(new URL(`../../src/components/${p}`, import.meta.url).href);
const { useShownVoice } = await src("useShownVoice.js"), { useResonanceTraceFeed } = await src("useResonanceTraceFeed.js"), { createResonanceTrace } = await src("resonanceTraceModel.js");
const { cueRowStates, dotOpacity } = await src("cueStripModel.js"), { createStartMark } = await src("startMark.js");

const THRESHOLD = 0.55, POST_S = 2 * STEP_S, NOW_MS = 150, LATE_MS = 200;
const STATE_HOPS = 8, STATE_LATE_MS = 25, VALUE_LATE_MS = 15; // the state every 200 ms, on the screen a frame or two later; the worker's answer after its sound

/** the audio hook's state at every hop that sends one */
function states({ net, level, vad, p }) {
  const own = createOwnVoice(), open = createVoiceOpening({ threshold: THRESHOLD }), out = []; let mineAt = -9, otherAt = -9, anyAt = -9, hiddenAt = -9, hz = null;
  hopLine({ net }).forEach((f, k) => {
    const t = (k + 1) * CHUNK_S, opened = open.push(vad[k] < 0 ? null : { p: p[k], voice: vad[k] === 1 }), pitch = f > 0 && opened !== false;
    const mine = own.push(t - 0.0775, level[Math.max(0, k - 3)], f > 0 && vad[k] !== 0);
    if (f > 0) { anyAt = t; if (!pitch) hiddenAt = t; }
    if (pitch) { if (mine === false) otherAt = t; else { mineAt = t; hz = f; } }
    if (k % STATE_HOPS) return;
    const on = t - mineAt <= 0.4, other = !on && t - otherAt <= 0.4, held = !on && !other && level[k] < -50 && t - mineAt <= 5;
    out.push({ at: 1000 * t + STATE_LATE_MS, voiced: t - anyAt <= 0.4, holding: held, pitchVoiced: on, pitchHolding: held && hiddenAt < mineAt, otherVoice: other, voiceHeard: vad[k] < 0 ? null : p[k] >= THRESHOLD, pitch: on || held ? hz : null, pitchLevel: on || held ? hz : null, hnr: null, intensity: level[k] });
  });
  return out;
}

/** -> { points: [{ time, at (when it was drawn) }], none: s in which the newest point is of now and the row shows nothing, into: s of line that was drawn then } */
async function play(posts, values, waitMs) {
  clock.reset();
  const trace = createResonanceTrace({ windowMs: Infinity }), startMark = createStartMark(), resonanceRef = { current: null }, points = [], drawn = trace.push; let tell = null, state = null, row = null, none = 0, into = 0;
  trace.push = (p) => { const n = trace.points.length; drawn(p); if (trace.points.length > n && trace.points.at(-1).x !== null) points.push({ time: Math.round(p.time), at: clock.now() }); };
  const subscribe = (fn) => { tell = fn; return () => { tell = null; }; }, events = [...states(posts).map((s) => ({ at: s.at, state: s })), ...values.map((v) => ({ at: 1000 * v.t + VALUE_LATE_MS, value: v }))].sort((a, b) => a.at - b.at);
  const Page = () => {
    const shown = useShownVoice({ ...state, resonanceRef, resonanceStatus: "ready" }), flags = { pitchVoiced: state.pitchVoiced, pitchHolding: shown.hold, quiet: shown.quiet, noPitch: shown.noPitch };
    row = flags; useResonanceTraceFeed({ trace, resonanceRef, subscribeResonance: subscribe, resonanceStatus: "ready", ...flags, voice: shown.voice, direction: null, startMark, waitMs });
  };
  for (const e of events) {
    if (state !== null) clock.run(e.at, () => render(Page)); else if (!e.state) continue;
    if (e.state) { state = e.state; render(Page); continue; }
    const n = points.length; resonanceRef.current = e.value; tell?.();
    if (points.length && clock.now() - points.at(-1).time <= NOW_MS && dotOpacity(cueRowStates({ ...row, snap: e.value, workerStatus: "ready" }).resonance) === null) { none += POST_S; into += (points.length - n) * POST_S; }
  }
  unmount();
  return { points, none, into };
}

const rows = JSON.parse(readFileSync(args.rows, "utf8")).filter((r) => existsSync(path.join(args.heard, `${r.id}.json`))), waits = (args.waits ?? "0,400,800").split(",").map(Number), all = [];
await new Promise((r) => later(r, 0));
for (const r of rows) {
  const posts = JSON.parse(readFileSync(path.join(args.heard, `${r.id}.json`), "utf8")), values = [];
  replay(sound(path.join(args.heard, `${r.id}.f32`)), hintsOf(posts), { each: (k, t, snap, heard) => { if (k % 2) values.push({ reader: "net", ref: scale, ...snap, t, voice: heard, clock: 0, verdict: null, heldAt: -Infinity, narrowband: null }); } });
  const before = await play(posts, values, null), of = { ...r, group: r.group.split(" usual")[0].split(" high")[0], drawn: before.points.length, before: before.none, into: before.into, waits: [] };
  for (const w of waits) {
    const after = await play(posts, values, w), was = new Map(before.points.map((p) => [p.time, p.at])), is = new Set(after.points.map((p) => p.time));
    of.waits.push({ w, none: after.none, into: after.into, lost: before.points.filter((p) => !is.has(p.time)).length, late: after.points.filter((p) => p.at - (was.get(p.time) ?? p.at) > LATE_MS).length, more: after.points.filter((p) => !was.has(p.time)).length });
  }
  all.push(of);
}
const sum = (a) => a.reduce((x, y) => x + y, 0), s = (n) => (n * POST_S).toFixed(1);
for (const g of new Set(all.map((r) => r.group))) for (const [name, x] of SEXES) {
  const G = all.filter((r) => r.group === g && r.sex === x), n = sum(G.map((r) => r.drawn)); if (!G.length) continue;
  console.log(`${g}, ${G.length} ${name}: ${s(n)} s drawn; while the row shows nothing ${sum(G.map((r) => r.before)).toFixed(1)} s, drawn then ${sum(G.map((r) => r.into)).toFixed(1)} s`);
  waits.forEach((w, i) => { const W = G.map((r) => r.waits[i]), lost = sum(W.map((q) => q.lost)); console.log(`   wait ${w} ms: while the row shows nothing ${sum(W.map((q) => q.none)).toFixed(1)} s, drawn then ${sum(W.map((q) => q.into)).toFixed(1)} s; never drawn ${s(lost)} s (${((100 * lost) / n).toFixed(2)} %, one voice at most ${Math.max(...G.map((r) => (100 * r.waits[i].lost) / (r.drawn || 1))).toFixed(2)} %); over .2 s later ${((100 * sum(W.map((q) => q.late))) / n).toFixed(2)} %${sum(W.map((q) => q.more)) ? `; ${sum(W.map((q) => q.more))} points that were not there before` : ""}`); });
}
if ("each" in args) for (const r of all) console.log(r.id, r.sex, r.group, s(r.drawn), r.before.toFixed(1), JSON.stringify(r.waits));
process.exit(0);
