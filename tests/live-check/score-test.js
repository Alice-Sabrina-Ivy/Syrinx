// score-test.js — the scores of the exam (scripts/live-check/): made-up pages that show the known pitch right, halved, late, too long or not at all must
// get the marks they have earned. No browser; scripts/live-check/selftest.mjs does the same with the real page.
//
//   node tests/live-check/score-test.js
import { mark, markdown, table, lateness } from "../../scripts/live-check/marks.mjs";
import { PITCH_AXIS } from "../../src/utils/pitchAxis.js";
import { afterSwitch, afterVoice, drawnLine, falseLine, graphAxes, hzAxis, isGrey, judge, numberOf, offChart, runs, scorePart, share, shiftOf, swings, together, whenHeard } from "../../scripts/live-check/score.mjs";

let passed = 0, failed = 0;
function check(name, cond, detail = "") {
  if (cond) { passed++; console.log(`  ✓ ${name}`); } else { failed++; console.log(`  ✗ ${name}${detail === "" ? "" : `  (${detail})`}`); }
}
const near = (a, b, d) => a !== null && Math.abs(a - b) <= d;

// ---- a scene: a room, a deep voice (glide), a light voice of the same person, silence
const RATE = 8000, N = 2400, truth = Array.from({ length: N }, (_, i) => { const s = i / 100; return s < 2 ? 0 : s < 10 ? 100 * 2 ** (0.3 * Math.sin(s)) : s < 10.3 ? 0 : s < 18 ? 220 : 0; });
const scene = {
  id: "made-up", rate: RATE, seconds: 24, sex: "M", goal: "feminine", truth, kind: truth.map(() => 0), other: truth.map(() => 0),
  parts: [{ name: "room", a: 0, b: 2, sound: "room" }, { name: "deep", a: 2, b: 10, voice: "deep", person: "x", sex: "M", tag: "plain" }, { name: "room", a: 10, b: 10.3, sound: "room" }, { name: "light", a: 10.3, b: 18, voice: "light", person: "x", sex: "M", tag: "switch" }, { name: "silence", a: 18, b: 24, sound: "room" }],
};
let seed = 1; const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5, wav = Int16Array.from({ length: RATE * 24 }, (_, i) => random() * (truth[Math.floor((100 * i) / RATE)] ? 20000 : 40));
const PLAYED = 5000, DELAY = 30, ms = (s) => PLAYED + DELAY + 1000 * s; // page time at which second s of the scene has reached the page

// ---- a page: hz(s) = what it draws for second s of the scene (null: nothing), late ms after it was heard; number(s) likewise, in time of the scene
const Y = (hz, log) => (log ? 200 - (190 * Math.log2(hz / 50)) / 3 : 200 - (190 * (hz - 50)) / 350), X = (t) => 600 + t / 25;
function page({ hz, lateMs = 100, log = true, number = hz, resonance = () => null, dome = () => null, lose = 0, color = "#4ade80", alpha = () => 1, tip = () => null }) {
  const labels = [["now", X(0), 215], ["-5s", X(-5000), 215], ["-10s", X(-10000), 215], ["-15s", X(-15000) + 9, 215], ...[50, 100, 200, 400].map((h) => [String(h), 20, Y(h, log)])], end = ms(27), chunks = [], sound = [], full = [], ends = [], dom = [];
  const lost = Math.round((lose * RATE) / 1000), from = 12 * RATE; // `lose` ms of the scene vanish at 12 s
  const heardWav = lost ? Int16Array.from([...wav.slice(0, from), ...wav.slice(from + lost)]) : wav, step = RATE / 40;
  for (let k = step; k <= heardWav.length; k += step) chunks.push([PLAYED + DELAY + (1000 * k) / RATE + (k % 7) * 3, k / RATE, step]);
  for (let at = 0; at + RATE < heardWav.length; at += 4 * RATE) sound.push({ at, x: [...heardWav.slice(at, at + RATE / 2)] });
  const points = []; for (let t = ms(0); t < end; t += 25) { const s = (t - ms(0) - lateMs) / 1000, v = s >= 0 ? hz(s) : null; points.push([t, v, alpha(s)]); }
  const lines = (t) => { const o = []; let p = null; for (const [at, v, a] of points) { if (at > t || at < t - 15000) continue; if (v === null) { p = null; continue; } if (!p || p.a !== a) { const last = p?.p.slice(-3, -1); o.push(p = { c: 0, a, p: last ? [...last, 1] : [] }); } p.p.push(X(at - t), Y(v, log), p.p.length ? 0 : 1); } return o.filter((l) => l.p.length > 3); };
  for (let t = ms(0) + 2500; t <= end; t += 2500) full.push({ t, lines: lines(t), labels, clip: [0, 10, 600, 190], w: 620, h: 220 });
  for (let t = ms(0); t < end; t += 50) { const L = lines(t).at(-1)?.p, s = (t - ms(0)) / 1000, stood = tip(s); ends.push(stood ? [t, X(-20), Y(stood, log), 1, 0] : L ? [t, L.at(-3), L.at(-2), 1, 0] : [t, null]); const v = number(s), u = resonance(s); dom.push({ t, status: v ? "voiced" : "waiting", pitch: { text: v ? `${Math.round(v)} Hz on target ±0.3st i` : "— Hz ±1.0st i", ta: 1, a: v ? 1 : 0, y: v ? Y(v, true) : null, word: v ? "on target" : "" }, resonance: { value: u, y: u === null ? null : 300 - 50 * u, a: u === null ? 0 : 1, start: null, text: "" }, dome: dome(s), model: "ready" }); }
  const band = [[85, Y(85, true)], [155, Y(155, true)], [165, Y(165, true)], [255, Y(255, true)]];
  return { data: { played: PLAYED, chunks, sound, full: { pitch: full, resonance: [] }, ends: { pitch: ends, resonance: [] }, colors: [color], dom, axes: [{ t: 0, pts: band }], says: [], errors: [], workers: [] }, left: { workers: [], tracks: 0, contexts: 0 }, notes: [], load: 50, asked: { localhost: 3 }, hosts: {} };
}
const T = (s) => truth[Math.floor(s * 100 + 1e-6)] || null;
const lineOf = (r) => drawnLine(r.data.full.pitch, r.data.colors), heardOf = (r) => whenHeard(r.data, wav, RATE), at = (r, late = 100) => { const { heard } = heardOf(r); return (i) => heard(i / 100) + late; }, score = (r, k) => scorePart(scene, lineOf(r), at(r), scene.parts[k]);

console.log("where the sound was");
{
  const H = heardOf(page({ hz: T })); check("second s of the scene is found in the page's time", near(H.heard(7), ms(7), 1) && H.lostMs === 0, `${H.heard(7)} for ${ms(7)}`);
  const L = heardOf(page({ hz: T, lose: 250 })); check("250 ms of lost sound are noticed", near(L.lostMs, 250, 1), L.lostMs); check("... and what comes after them is placed right", near(L.heard(17), ms(17) - 250, 1), L.heard(17) - ms(17));
}
console.log("axes");
{
  const lin = hzAxis([50, 100, 200, 400].map((h) => [h, 500 - h])), log = hzAxis([50, 100, 200, 400].map((h) => [h, 500 - 50 * Math.log2(h)]));
  check("even steps in Hz", !lin.log && near(lin.hz(350), 150, 0.01)); check("even steps in semitones", log.log && near(log.hz(500 - 50 * Math.log2(150)), 150, 0.01));
  const own = hzAxis([50, 100, 200, 400].map((h) => [h, 300 - 280 * PITCH_AXIS.frac(h)])); check("the app's own, squeezed under 75 Hz: read there too, and past its ends", [44, 50, 62, 75, 130, 400, 430].every((h) => near(own.hz(300 - 280 * PITCH_AXIS.frac(h)), h, 0.01)));
  const A = graphAxes([["now", 600, 0], ["-5s", 400, 0], ["-10s", 200, 0], ["-15s", 12, 0]]); check("time, though the oldest mark was moved inward", near(A.time(300), -7500, 1), A.time(300));
}
console.log("one moment");
for (const [shown, is, kind, want] of [[100, 100, 0, "right"], [109, 100, 0, "right"], [111, 100, 0, "other"], [118, 100, 2, "right"], [50, 100, 0, "half"], [200, 100, 0, "double"], [null, 100, 0, "none"], [50, 40, 2, "other"], [48, 40, 2, "right"], [42, 80, 2, "half"], [100, 50, 3, "double"]]) check(`${shown} for ${is} Hz, kind ${kind}: ${want}`, judge(shown, is, kind) === want, judge(shown, is, kind));
check("a colour without a hue is grey, a line colour is not", isGrey("#9e9e9e") && isGrey("rgb(120, 122, 121)") && !isGrey("#4ade80") && !isGrey("#c4b5fd"));

console.log("the line");
for (const log of [true, false]) { const o = score(page({ hz: T, log }), 1); check(`right on ${log ? "a logarithmic" : "a linear"} scale: all right`, share(o, "right") > 98.5 && o.jumps === 0 && o.holes === 0, JSON.stringify(o)); }
{
  const h = score(page({ hz: (s) => (T(s) ? T(s) / 2 : null) }), 3); check("halved: an octave low, never right", share(h, "half") > 98.5 && h.right === 0, JSON.stringify(h));
  const d = score(page({ hz: (s) => (T(s) ? T(s) * 1.7 : null) }), 1); check("1.7 times: elsewhere; and over 150 Hz in a deep voice", share(d, "other") > 98.5 && d.over / d.overN > 0.5, JSON.stringify(d));
  const n = score(page({ hz: () => null }), 1); check("nothing drawn: nothing", share(n, "none") === 100, JSON.stringify(n));
  const S = { ...scene, truth: scene.truth.map((t) => t / 2) }, low = (k) => { const r = page({ hz: (s) => (T(s) ? (k * T(s)) / 2 : null) }); return scorePart(S, lineOf(r), at(r), scene.parts[1]); }, under = S.truth.slice(200, 1000).filter((t) => t < 50).length;
  const gone = low(1), wrong = low(2);
  check("a voice that goes under the chart and comes back: the line leaves it, no moment there counts and none is a hole", under > 100 && gone.right >= gone.n - 2 && gone.holes === 0 && near(gone.n, wrong.n - under, 20), JSON.stringify([under, wrong.n, gone]));
  check("... drawn an octave high there it is wrong", wrong.double > 0.98 * wrong.n, JSON.stringify(wrong));
  check("outside: under 55 and over 364 Hz of 50 to 400", [54, 56, 363, 365].map((t) => offChart(t, { low: 50, high: 400 })).join() === "true,false,false,true");
  const g = score(page({ hz: T, color: "#8a8a8a" }), 1); check("a grey line is not the user's", share(g, "none") === 100);
  const drops = score(page({ hz: (s) => (T(s) && s % 2 < 0.2 ? T(s) / 2 : T(s)) }), 3); check("a dip every 2 s: 3 drops", drops.drops === 3 && near(share(drops, "half"), 8, 2.5), JSON.stringify(drops));
  const gaps = score(page({ hz: (s) => (s % 1 < 0.2 ? null : T(s)) }), 3); check("a hole of 0.2 s every second", near(share(gaps, "none"), 20, 3) && gaps.holes >= 7 && gaps.holes <= 8, JSON.stringify(gaps));
  const links = score(page({ hz: T, alpha: (s) => (s % 1 < 0.2 ? 0.5 : 1) }), 3); check("the same holes with a faint link over them: drawn, but counted as faint and as holes", links.none <= 3 && near((100 * links.faint) / links.n, 20, 5) && links.holes >= 7, JSON.stringify(links));
}
{
  const late = (l) => { const r = page({ hz: T, lateMs: l }); return shiftOf(scene, lineOf(r), heardOf(r).heard, [scene.parts[1]]); }; for (const l of [0, 120, 500]) check(`a line ${l} ms late is found to be`, near(late(l), l, 15), late(l));
  const s = page({ hz: () => 120 }), f = falseLine(scene, lineOf(s), at(s), scene.parts[4]); check("120 Hz all the time: a line through the silence", f.s > 5.7 && f.on / f.s > 0.97, JSON.stringify(f));
}
console.log("number, marker, words");
check("the number is the one before Hz, never the steadiness", numberOf("114 Hz ↓ lower Steadiness plus or minus 12 hertz") === 114 && numberOf("— Hz Steadiness plus or minus 12 hertz steadiness ±12Hz i") === null && numberOf(null) === null);
{
  const r = page({ hz: T, number: (s) => (s > 6 && s < 7 ? 2 * T(s) : T(s)), lateMs: 0 }), L = together(r.data, lineOf(r)), a = runs(L.filter((l) => l.t > ms(2) && l.t < ms(10)), (l) => l.end !== null && l.number !== null && Math.abs(12 * Math.log2(l.end / l.number)) > 1);
  check("a number an octave off for one second: apart for one second, once", near(a.s, 1, 0.12) && a.n === 1, JSON.stringify(a)); check("the marker's place gives its pitch", L.filter((l) => l.marker !== null && l.number !== null).every((l) => Math.abs(12 * Math.log2(l.marker / l.number)) < 0.2));
}
check("turns there and back", swings([0, 0.2, 0, 0.3, 0.1]) === 0 && swings([0, 1, 0, 1]) === 2, `${swings([0, 0.2, 0, 0.3, 0.1])}, ${swings([0, 1, 0, 1])}`);
const follow = (o) => { const r = page({ hz: T, ...o }), H = heardOf(r).heard; return [r, afterSwitch(scene, lineOf(r), H, (i) => H(i / 100) + 100, together(r.data, lineOf(r)), scene.parts[1], scene.parts[3])]; };
{
  const [, a] = follow({ number: (s) => (s > 10.3 && s < 10.8 ? 100 : T(s)), dome: (s) => (s < 13.3 ? "man" : "split"), resonance: (s) => (s < 11.3 ? 0 : 1) });
  check("number right 0.5 s after the change", near(a.number, 0.5, 0.06), a.number); check("line right at once", a.line <= 0.03, a.line); check("resonance halfway after 1 s", near(a.half, 1, 0.06), a.half); check("the old guess stands for 3 s", near(a.dome, 3, 0.06), a.dome);
  const [r, never] = follow({ number: (s) => (s > 2 ? 100 : null) }); check("a number that stays with the old voice: never right", never.number === Infinity); check("no guess before the change: nothing to follow", never.dome === null && never.half === null);
  const [, w0] = follow({ hz: T, tip: (s) => (s > 10 && s < 10.6 ? 100 : null) }); check("a tip that stands at the old pitch for 0.3 s: told, though the line 2 s later was right all along", near(w0.tip, 0.3, 0.06) && w0.line <= 0.03, `${w0.tip}, ${w0.line}`);
  const v = afterVoice(scene, heardOf(r).heard, together(r.data, lineOf(r)), r.data, lineOf(r), scene.parts[3], 24); check("... and it stays through the silence", v.number > 5.5, v.number);
  const dim = { ...r.data, dom: r.data.dom.map((d) => ({ ...d, pitch: { ...d.pitch, word: "last heard" } })) }, w = afterVoice(scene, heardOf(r).heard, together(dim, lineOf(r)), dim, lineOf(r), scene.parts[3], 24); check("a number the page calls \"last heard\" stands, but not at full strength", w.number < 0.1 && w.numberAny > 5.5, `${w.number} ${w.numberAny}`);
}
console.log("the table");
{
  const line = (rows, what) => rows.find((r) => r.what.startsWith(what)), of = (r, o = {}) => table([mark(scene, r, wav, 100)], { late: 100, ...o });
  const good = page({ hz: T, number: T }), g = of(good), b = of(page({ hz: (s) => (T(s) ? T(s) / 2 : 120), number: () => 100 })); check("lateness needs a glide", lateness(scene, good.data, wav) === null);
  check("the right page meets the goals for the ordinary voice", ["right, ordinary deep", "right, ordinary light", "an octave low, ordinary", "line drawn in a silent room", "number right within 0.5"].every((w) => line(g, w).pass === true), markdown(g, []));
  check("the wrong one meets none of them", ["right, ordinary deep", "right, ordinary light", "an octave low, ordinary", "line drawn in a silent room", "number right within 0.5"].every((w) => line(b, w).pass === false));
  check("what was not played has no mark", line(g, "right, real creak, doubled").pass === null && line(g, "line drawn in music").pass === null);
  const h = of({ ...good, left: { workers: ["pitch-worker"], tracks: 0, contexts: 0 } }, { asked: { localhost: 3, "huggingface.co": 1, "example.org": 2 } }); check("another host and a worker left are told", line(h, "other hosts").pass === false && line(h, "other hosts").list[0] === "example.org" && line(h, "workers, microphone").pass === false && line(g, "other hosts").pass === true);
  const c = of(good, { cpu: { main: 120 }, base: { name: "before", cpu: { main: 100 } } }); check("main thread 20 % over the page before: fail", line(c, "main thread").pass === false && line(of(good, { cpu: { main: 110 }, base: { name: "before", cpu: { main: 100 } } }), "main thread").pass === true);
  const turned = { ...scene, kind: truth.map((v, i) => (i < 1000 && v ? 4 : 0)), parts: scene.parts.map((p) => (p.voice ? { ...p, tag: "turn", voice: p.voice === "deep" ? "creak" : p.voice } : p)) }, tt = (r) => table([mark(turned, r, wav, 100)], { late: 100 }), t1 = tt(good), t2 = tt(page({ hz: (s) => (T(s) ? T(s) / 2 : null), number: () => 100 }));
  check("a voice that turns has rows of its own, and counts in no other", ["right, deep and doubled", "an octave low, deep and doubled", "right, light voice", "number right within 0.5 s of a turn"].every((w) => line(t1, w).pass === true && line(t2, w).pass === false) && ["right, ordinary light", "right, simulated creak, doubled", "number right within 0.5 s"].every((w) => t1.find((x) => x.what === w || (w.startsWith("right") && x.what.startsWith(w))).pass === null) && !line(g, "right, deep and doubled"), markdown(t1, []));
  check("the table counts them", /\d+ of \d+ goals met\./.test(markdown(g, ["# x"])));
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
