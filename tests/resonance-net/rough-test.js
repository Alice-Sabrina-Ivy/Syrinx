// rough-test.js — a resonance value that is only roughly right is shown as a rough one (measurements/resonance-rough-prereg-2026-12-26.md): the looser reading beside the
// one at full strength (standing.js), the row's state, words and marker, the line, the last minute, the start. Full strength stays as it was, bit for bit.
// The tests bring a rule with round numbers; the page's own is the first check.
//
//   node tests/resonance-net/rough-test.js
import { CALIBRATION, makeChecker, random } from "../net-kernel/net-test-lib.js";
import { clock, later, render, unmount } from "../audio/small-react.js";
import { isOfNow } from "../../src/resonance-net/asOfNow.js";
import { readoutOf, STEP_S } from "../../src/resonance-net/readout.js";
import { atRough, NET_ROW, netRowState, valueOf } from "../../src/resonance-net/rowState.js";
import { createStanding, RETURN } from "../../src/resonance-net/standing.js";

const src = (p) => import(new URL(`../../src/components/${p}`, import.meta.url).href), { check, done } = makeChecker();
const { cueRowStates, cueSummary, dotOpacity, resonanceHeader, rowValue } = await src("cueStripModel.js"), { createStartMark } = await src("startMark.js");
const { useShownVoice } = await src("useShownVoice.js"), { useResonanceTraceFeed } = await src("useResonanceTraceFeed.js"), { createResonanceTrace } = await src("resonanceTraceModel.js"), { createLastMinuteLines } = await src("lastMinuteLines.js"), { useCueRows } = await src("useCueRows.js");
const C = readoutOf({ calibration: CALIBRATION, outputs: [[-0.6, 0.6], [-12, 12], [-11, -2]].map((range) => ({ range })) });
/** the information (ln) of every moment with which a long voice's stated error comes to e */
const tells = (e, lb = -11) => { const held = 1 / (1 - 0.5 ** (STEP_S / C.slowS)); return Math.log(C.c[0] / ((e * e - C.c[1] * Math.exp(lb)) * held)); };

const TRY = Object.freeze({ ...RETURN, rough: Object.freeze({ times: 2 }) });

check("the page's rule: limits 2.4 times as wide, averages twice as slow, only once it has stood for a second", JSON.stringify(RETURN.rough) === '{"times":2.4,"slower":2,"stayS":1}');

// ---- the looser reading
{ // twenty minutes of anything: voices, pauses, changes, sounds that say little, holes
  const r = random(7), A = createStanding(C, { ...RETURN, rough: null }), B = createStanding(C, TRY); let t = 0, n = 0, full = 0, only = 0, differ = 0, lost = 0;
  while (n < 60000) {
    const s = 0.1 + 4 * r() ** 2, v = 0.5 * (r() - 0.5), la = -4 + 12 * r(), counts = r() < 0.7, heard = counts || r() < 0.5; if (r() < 0.02) { const gap = 3 * r(), back = r() < 0.2; A.pause(gap, back); B.pause(gap, back); }
    for (let k = 0; k < s / STEP_S; k++, n++) {
      const y = [v + 0.1 * (r() - 0.5), la, -9]; t += STEP_S; A.step(t, y, counts, heard); B.step(t, y, counts, heard); const a = A.at(), { rough, ...b } = B.at();
      if (JSON.stringify(a) !== JSON.stringify(b)) differ++; if (a.sure) full++; if (a.sure && !rough.sure) lost++; if (rough.sure && !a.sure) only++;
    }
  }
  check("full strength is what it is without the looser reading, in every field of every moment", differ === 0 && full > 5000, `${differ} of ${n} differ, ${full} at full strength`);
  check("...where that one holds the looser one does, and it holds at others too", lost === 0 && only > 1000, `${only} more`);
}
const long = (e, { v = 0.1, s = 12, rule = TRY, after = null } = {}) => { const g = createStanding(C, rule); let t = 0; const seen = []; for (const [sec, x, y] of [...(after ? [after] : []), [s, v, e]]) for (let k = 0; k < sec / STEP_S; k++) { g.step((t += STEP_S), [x, tells(y), -11], true, true); seen.push({ t, ...g.at() }); } return seen; };
{
  const { times } = TRY.rough, own = long(0.8 * C.show).at(-1), some = 0.65 * times * C.hide, between = long(some), over = long(1.3 * times * C.hide).at(-1), one = between.at(-1);
  const now = (s) => [isOfNow(s), isOfNow({ ...s, sure: s.rough?.sure })].join();
  check("a voice the network is sure of: full strength; one it is roughly sure of: only the looser reading; one it is not: neither", now(own) === "true,true" && now(one) === "false,true" && now(over) === "false,false", [own, one, over].map(now).join(" | "));
  check("...its value is that of the same averages", Math.abs(one.rough.value - 0.1) < 1e-9 && one.value === null && one.rough.heardS === 0 && one.heardS > 5);
  check("...and nothing of it is old: seconds of voice without a value count from the newest one of any strength", over.rough.heardS > 5 && over.rough.value === null);
  const F = long(some, { v: 0.12, after: [8, 0.1, 0.5 * C.show] }), k = F.findIndex((s) => s.t > 8 && !s.sure && s.rough.sure);
  const firstOf = (rough) => long(some, { rule: { ...TRY, rough } }).find((s) => s.rough.sure).t;
  check("a shortest stay: a rough value comes only when it has stood for so long", Math.abs(firstOf({ times, stayS: 1 }) - firstOf({ times }) - 1) < 0.05, `${firstOf({ times }).toFixed(2)} s, then ${firstOf({ times, stayS: 1 }).toFixed(2)} s`);
  const after = (slower) => long(some, { v: 0.2, s: 2, rule: { ...TRY, rough: { times, slower } }, after: [8, 0.1, 0.5 * C.show] }).at(-1).rough.value; check("slower averages follow later", after(4) < after(1) - 0.005, `${after(1).toFixed(3)}, ${after(4).toFixed(3)}`);
  check("from full strength to rough without a step: the marker goes on from where it stood", k > 0 && Math.abs(F[k].rough.value - F[k - 1].value) < 1e-3 && F.at(-1).rough.value !== F.at(-1).value, k);
}

// ---- the row
const REF = { menMedian: 0, womenMedian: 0.145, men: { q10: -0.05, q90: 0.05 }, women: { q10: 0.09, q90: 0.2 }, readers: { men: 1, women: 1 } };
const snapOf = (o = {}) => ({ reader: "net", ref: REF, t: 20, clock: 0, u: 0.2, sure: false, quietS: 0, missedS: 0, goneS: 4, heardS: 4, softS: 0, voicedS: 15, voice: true, verdict: null, heldAt: -Infinity, narrowband: null, ...o, rough: { u: 1.1, sure: true, goneS: 0, heardS: 0, softS: 0, ...o.rough } });
const flags = { voiced: true, holding: false, quiet: false, noPitch: false }, stateOf = (o, f) => netRowState({ snap: snapOf(o), ...flags, ...f });
{
  const table = [
    ["only the looser reading has a value of now", {}, {}, "rough"], ["the other one has it", { sure: true, goneS: 0 }, {}, "live"], ["...and for half a second after it, at its own place", { goneS: 0.4 }, {}, "live"],
    ["half a second after the last rough one", { rough: { sure: false, goneS: 0.5 } }, {}, "rough"], ["then for a moment as in a gap", { rough: { sure: false, goneS: 0.7, heardS: 0.2 } }, {}, "holding"], ["a second of voice without any: the words", { rough: { sure: false, goneS: 1.6, heardS: 1.1 } }, {}, "unclear"],
    ["a held note goes first", { verdict: "sustained" }, {}, "sustained"], ["...and what it alone has told gives none", { heldAt: 20 }, {}, "holding"], ["phone quality goes first", { narrowband: { on: true } }, {}, "narrowband"],
    ["somebody else's voice", {}, { noPitch: "quieter" }, "holding"], ["creak without a pitch", {}, { noPitch: true, quiet: true }, "rough"], ["no voice", {}, { quiet: true, voiced: false }, "idle"], ["...the values are held", {}, { quiet: true, voiced: false, holding: true }, "holding"],
    ["never a value of any strength, much voice", { u: null, voicedS: 9, heardS: 9, rough: { u: null, sure: false, goneS: Infinity, heardS: 9 } }, {}, "unread"],
  ];
  for (const [name, o, f, want] of table) { const got = stateOf(o, f); check(`${name}: ${want}`, got === want, got); }
  const old = (s) => { const o = { ...s }; delete o.rough; return o; }; check("a worker without rough values: as before", netRowState({ snap: old(snapOf()), ...flags }) === "unclear" && netRowState({ snap: old(snapOf({ goneS: 0 })), ...flags }) === "live");
  const row = (o, f = {}) => { const snap = snapOf(o); return cueRowStates({ pitchVoiced: true, pitchHolding: false, pitchLevel: 200, snap, workerStatus: "ready", ...f }).resonance; };
  check("the strip says the same", row() === "rough" && row({ sure: true, goneS: 0 }) === "live");
}
{
  const s = snapOf(), at = (state, o) => rowValue("resonance", { snap: snapOf(o) }, state);
  check("the marker: rough at the rough value, pale as a held one; at full strength at the full one", at("rough") === 1.1 && dotOpacity("rough") === dotOpacity("holding") && dotOpacity("rough") < 1 && at("live", { goneS: 0.3 }) === 0.2);
  check("...dimmed it does not go back to an older place", ["holding", "unclear", "sustained"].every((q) => at(q) === 1.1) && valueOf({ u: 0.4 }, "holding") === 0.4);
  const say = (start, state = "rough", snap = s, said = 1) => resonanceHeader(state, snap, start, 0, said), full = "brighter than your start", ROUGH = "rough reading";
  check("words: the same with a start and without one, whatever lies on which side of it", [null, 0.1, 1.1, 2].every((start) => [-1, 0, 1].every((said) => say(start, "rough", s, said) === ROUGH)), say(0.5));
  check("...held after a rough one still so, after a full one as before", say(0.5, "holding", snapOf({ rough: { sure: false, goneS: 1 } })) === ROUGH && say(0.1, "holding", snapOf({ goneS: 1, rough: { u: 0.2, sure: false, goneS: 1 } })) === full && say(0.1, "live", snapOf({ goneS: 0 })) === full);
  const some = (goneS, more = 0) => snapOf({ goneS: goneS + more, rough: { sure: !more, goneS: more } }), { unreadS } = NET_ROW, after = (goneS, state, more) => say(0.1, state, some(goneS, more));
  check("...not for a moment that is over at once: only after a second of it, and in the pause after it as before that", after(unreadS - 0.04, "rough") === full && after(unreadS, "rough") === ROUGH && after(unreadS - 0.04, "holding", 3) === full && after(unreadS, "holding", 3) === ROUGH && say(null, "rough", snapOf({ u: null, goneS: Infinity })) === ROUGH);
  const read = (state, snap, start = 0.1) => cueSummary("resonance", { state, snap, start, said: 1, vtlnRef: REF });
  check("read aloud a rough value has no place, not in its first second either", [s, some(0.6)].every((v) => [null, 0.1].every((start) => read("rough", v, start) === "Resonance (approximate): rough reading.")), read("rough", some(0.6)));
  check("...held it is the last reading; a full one has its place as before", read("holding", some(0.2, 3)) === "Resonance (approximate, last reading): rough reading." && read("live", snapOf({ goneS: 0 })) === "Resonance (approximate): inside the typical men's band, brighter than your start." && read("holding", snapOf({ goneS: 1, rough: { u: 0.2, sure: false, goneS: 1 } })) === "Resonance (approximate, last reading): inside the typical men's band, brighter than your start.", read("holding", some(0.2, 3)));
  check("does the marker stand at a rough value? Not in the half second in which a full one still stands", atRough(s, "rough") && atRough(some(0.2, 3), "holding") && atRough(s, "unclear") && !atRough(some(0.3), "live") && !atRough(snapOf({ goneS: 1, rough: { goneS: 1 } }), "holding") && !atRough({ u: 0.4 }, "holding"));
}
{ // the line, through the page's own hooks: 2 s at full strength, 2 s roughly, 1 s of a held note, .2 s in which nothing newer than that note counts, 2 s of nothing readable
  clock.reset(); const trace = createResonanceTrace({ windowMs: Infinity }), startMark = createStartMark(), resonanceRef = { current: null }; let tell = null, state = null;
  const Page = () => { const shown = useShownVoice({ ...state, resonanceRef, resonanceStatus: "ready" }); useResonanceTraceFeed({ trace, resonanceRef, subscribeResonance: (fn) => { tell = fn; return () => { tell = null; }; }, resonanceStatus: "ready", pitchVoiced: true, pitchHolding: shown.hold, quiet: shown.quiet, noPitch: shown.noPitch, voice: shown.voice, direction: "feminine", startMark }); };
  state = { voiced: true, holding: false, pitchVoiced: true, pitchHolding: false, pitch: 200, pitchLevel: 200, intensity: -26, voiceHeard: true }; render(Page); await new Promise((r) => later(r, 0));
  for (let i = 1; i <= 175; i++) { // 25 values a second
    const t = i * 0.04, full = t <= 2, note = t > 4 && t <= 5, some = t <= 5.2, past = t > 5; resonanceRef.current = snapOf({ t, quietS: past ? t - 4.9 : 0, heldAt: past ? 5 : -Infinity, sure: full, goneS: full ? 0 : t - 2, u: full ? 0.2 : 0.2, verdict: note ? "sustained" : null, rough: { sure: some, u: full ? 0.2 : 0.9, goneS: some ? 0 : t - 5.2 } });
    clock.run(40 * i, () => render(Page)); tell(); if (i % 5 === 0) render(Page);
  }
  const kept = createLastMinuteLines(() => clock.now()); kept.addPitch([{ time: 1, pitch: 200 }]); kept.addResonance(trace.points, trace.meta()); const later1 = kept.lines().resonance.filter((p) => p.x !== null);
  unmount(); const P = trace.points.filter((p) => p.x !== null), pale = P.filter((p) => p.opacity < 1);
  const early = startMark.ready(6960), late = startMark.ready(7040); startMark.set(0.9, "net", 6960); check("a start is of the values at full strength alone: none is heard after them, and it lies at theirs", early && !late && Math.abs(startMark.value("net") - 0.2) < 1e-9, `${startMark.value("net")}`);
  check("...and the same in the last minute after Mic off", later1.length === P.length && later1.every((p, i) => p.opacity === P[i].opacity && p.x === P[i].x));
  check("the line goes on, pale, at the rough values; nothing of the held note, nothing where neither reads", P.length === 100 && pale.length === 50 && pale.every((p) => p.opacity === dotOpacity("rough") && p.value === 0.9) && P.filter((p) => p.opacity === 1).every((p) => p.value === 0.2), `${P.length} points, ${pale.length} pale`);
}
{ // the row as it is opened: another tab, the other layout, while the voice is read roughly
  clock.reset(); const startMark = createStartMark(); for (let t = 0; t <= 4000; t += 40) startMark.hear(1, REF, t); startMark.set(1, "net", 4000);
  const resonanceRef = { current: snapOf({ t: 10, u: 1, goneS: 6, rough: { sure: true, u: 2, goneS: 0 } }) }, line = { pitchLevel: 200, pitch: 200, voiced: true, holding: false, quiet: false, noPitch: false }, seen = [];
  const Page = () => { const { resonance: r } = useCueRows({ direction: "feminine", pitchVoiced: true, pitchHolding: false, quiet: false, line, resonanceRef, resonanceStatus: "ready", startMark, streak: true }); seen.push([r.state, r.words, r.value, r.held, r.setStart?.disabled, r.startX != null, r.trail.at(-1) ?? null]); };
  const all = () => [...new Set(seen.splice(0).map((s) => JSON.stringify(s)))].join(" ");
  render(Page); const first = all(); clock.run(1000, () => render(Page)); const then = all();
  check("the row is right from its first picture on, not only from the first tick: rough, no start to set", first === JSON.stringify(["rough", "rough reading", 2, true, true, true, null]), first);
  check("...and its streak takes rough values in", then.endsWith(",2]"), then); unmount();
}
{ // the button and the streak: 10 s at full strength, 6 s roughly, a pause, 3 s at full strength again, a pause
  clock.reset(); const startMark = createStartMark(), resonanceRef = { current: null }; let line = null, row = null, trail = null;
  const Page = () => { ({ resonance: row } = useCueRows({ direction: "feminine", pitchVoiced: line.voiced, pitchHolding: line.holding, quiet: line.quiet, line, resonanceRef, resonanceStatus: "ready", startMark, streak: true })); trail = [...new Set(row.trail)].join(); };
  const run = (from, to, kind) => { for (let t = from + 0.04; t <= to + 1e-9; t += 0.04) { // full strength reads 1, roughly 2
    const voice = kind !== "pause", full = kind === "full"; if (full) startMark.hear(1, REF, 1000 * t); if (voice) last[kind] = t;
    line = { pitchLevel: 200, pitch: voice ? 200 : null, voiced: voice, holding: !voice, quiet: !voice, noPitch: false };
    resonanceRef.current = snapOf({ t, u: 1, sure: full, goneS: t - last.full, quietS: voice ? 0 : t - Math.max(last.full, last.rough), voice, rough: last.rough > last.full ? { u: 2, sure: voice, goneS: t - last.rough } : { u: 1, sure: full, goneS: t - last.full } }); clock.run(1000 * t, () => render(Page)); render(Page); }
  return [row.state, row.setStart.disabled, trail].join(" "); };
  const last = { full: 0, rough: -1 }, first = run(0, 10, "full"), roughly = run(10, 13, "rough"), held = run(13, 14, "pause"), more = run(14, 16, "rough"), again = run(16, 19, "full"), pause = run(19, 20, "pause");
  check("\"Set start\" is grey beside a rough value and while that is held, though a full one is less than 5 s old; at full strength and in a pause after it as before", [first, roughly, held, again, pause].map((v) => v.split(" ").slice(0, 2).join()).join(" ") === "live,false rough,true holding,true live,false holding,false" && startMark.ready(13000) && startMark.ready(14000), [first, roughly, held, again, pause].join(" | "));
  check("the streak behind a pale marker has values of either strength, behind one at full strength only those", [first, roughly, held, more, again, pause].map((v) => v.split(" ")[2]).join(" ") === "1 1,2 1,2 1,2 1 1", [first, roughly, held, more, again, pause].join(" | ")); unmount();
}
done();
