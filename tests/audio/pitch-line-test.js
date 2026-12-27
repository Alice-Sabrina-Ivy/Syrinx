// pitch-line-test.js — what the graphs draw, on a canvas that only records:
// the live pitch line (src/components/pitchLine.js, and the REAL PitchTrace.jsx
// around it), History's pitch graph and the start line of the resonance graph
// (measurements/pitch-line-2026-12-21.md). Readings are solid; a held stretch
// is a half-strength link between two readings, never a solid flat line, and
// nothing that was drawn is taken back.
//
//   node tests/audio/pitch-line-test.js
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { DOT_ROOM, LINE_WIDTH, dotPoint, drawPitchGrid, drawPitchLine, LINK_ALPHA } from "../../src/components/pitchLine.js";
import { PITCH_AXIS, PITCH_AXIS_EXTENDED, PITCH_SCALES } from "../../src/utils/pitchAxis.js";
import { COLORS } from "../../src/utils/constants.js";
import { OTHER_WIDTH } from "../../src/components/pitchLine.js";
import { drawLastMinute } from "../../src/components/lastMinuteGraph.js";

let passed = 0, failed = 0;
function check(name, cond, detail = "") {
  if (cond) { passed++; console.log(`  ✓ ${name}`); } else { failed++; console.log(`  ✗ ${name}${detail ? `  (${detail})` : ""}`); }
}
const near = (a, b, e = 0.02) => Math.abs(a - b) <= e;

// ---- a 2D context that records strokes, fills and texts with their state
// (like a canvas it draws nothing for a path of one point)
function recorder() {
  let subs = [], arcs = [], stack = [], box = null;
  const log = { strokes: [], fills: [], rects: [], texts: [], images: 0 };
  const c = {
    log, globalAlpha: 1, lineWidth: 1, lineCap: "butt", lineJoin: "miter", strokeStyle: "", fillStyle: "", font: "",
    beginPath() { subs = []; arcs = []; }, moveTo(x, y) { subs.push([[x, y]]); }, lineTo(x, y) { subs.at(-1).push([x, y]); },
    arc(x, y, r) { arcs.push({ x, y, r }); }, rect(x, y, w, h) { box = { x, y, w, h }; }, clip() { this.clipped = box; }, clipped: null, setLineDash(d) { this.dash = d; }, clearRect() {},
    stroke() { log.strokes.push({ subs: subs.filter((s) => s.length > 1).map((s) => s.slice()), clip: this.clipped, color: this.strokeStyle, alpha: this.globalAlpha, width: this.lineWidth, cap: this.lineCap, dash: this.dash ?? [] }); },
    fill() { for (const a of arcs) log.fills.push({ ...a, clip: this.clipped, color: this.fillStyle, alpha: this.globalAlpha }); },
    fillRect(x, y, w, h) { log.rects.push({ x, y, w, h, color: this.fillStyle }); },
    fillText(t, x, y) { log.texts.push({ t, x, y, color: this.fillStyle, font: this.font, align: this.textAlign, base: this.textBaseline }); },
    measureText: (t) => ({ width: 6 * t.length }), createRadialGradient: () => ({ addColorStop() {} }), drawImage() { log.images++; },
    save() { stack.push([this.globalAlpha, this.lineWidth, this.lineCap, this.clipped]); }, restore() { [this.globalAlpha, this.lineWidth, this.lineCap, this.clipped] = stack.pop(); },
  };
  return c;
}
// Points from a list, 25 ms apart from t = 0: 120 = a reading, "h" = held, null = gap, { other: 120 } = not the user's (ownVoice.js).
function points(list) {
  let value = null;
  return list.map((v, i) => {
    const time = i * 25;
    if (v === null) return { time, pitch: null, voiced: false };
    if (v === "h") return { time, pitch: value, voiced: true, held: true };
    if (v.other) return { time, pitch: v.other, voiced: true, own: false };
    value = v;
    return { time, pitch: v, voiced: true };
  });
}
function draw(list, { end = null, colorAt = () => "A", dpr = 1 } = {}) {
  const c = recorder(), data = Array.isArray(list[0]) ? list[0] : points(list);
  // y back in Hz, rounded: the strokes read as [ms, Hz].
  drawPitchLine(c, { data, end: end && { ...end, frac: PITCH_AXIS.frac(end.pitch) }, x: (t) => t, y: (f) => Math.round(PITCH_AXIS.hz(f) * 1e6) / 1e6, pointAt: (i) => ({ frac: PITCH_AXIS.frac(data[i].pitch), color: colorAt(i) }), dpr });
  return { c, solid: c.log.strokes.filter((s) => s.alpha === 1), links: c.log.strokes.filter((s) => s.alpha !== 1) };
}
const flat = (strokes) => strokes.flatMap((s) => s.subs);
const str = (subs) => JSON.stringify(subs);

console.log("the line");
{
  const { solid, links } = draw([120, 122, 125]);
  check("readings: one solid line through every reading", solid.length === 1 && str(flat(solid)) === "[[[0,120],[25,122],[50,125]]]" && links.length === 0, str(solid));
  check("... 2.5 px, round", solid[0].width === LINE_WIDTH && solid[0].cap === "round" && draw([120, 122], { dpr: 3 }).solid[0].width === 7.5);
}
{
  const { solid, links, c } = draw([120, 118, "h", "h", "h", 130, 132]);
  check("a hold between readings: the solid line stops at the last reading and starts at the next",
    str(flat(solid)) === "[[[0,120],[25,118]],[[125,130],[150,132]]]", str(flat(solid)));
  check("... one link between those two readings, not along the held value", str(flat(links)) === "[[[25,118],[125,130]]]", str(flat(links)));
  check("... half strength, the line's width and colour, no caps", links[0].alpha === 0.5 && links[0].width === LINE_WIDTH && links[0].color === "A" && links[0].cap === "butt");
  check("... and the context is left as it was", c.globalAlpha === 1);
}
{
  const a = draw([120, 118, "h", "h", null, null]);
  check("the voice stops: the hold after the last reading is not drawn", a.links.length === 0 && str(flat(a.solid)) === "[[[0,120],[25,118]]]");
  const b = draw([null, "h", "h", 130, 132]);
  check("a hold with no reading before it is not drawn", b.links.length === 0 && str(flat(b.solid)) === "[[[75,130],[100,132]]]", str(b.c.log.strokes));
  const c = draw([120, 118, null, null, 130, 132]);
  check("a pause stays a gap", c.links.length === 0 && flat(c.solid).length === 2);
  const d = draw([110, 111, "h", null, 225, 226]);
  check("a register change (the hook's gap entry) is never joined", d.links.length === 0 && flat(d.solid).length === 2);
}
{
  const { solid, links } = draw([120, "h", 122, "h", 124, null]);
  check("single readings between holds are dots, joined", flat(solid).length === 3 && flat(solid).every((s) => s.length === 2 && near(s[0][0], s[1][0]) && s[1][0] !== s[0][0]) && flat(links).length === 2, str(flat(solid)));
  check("one stroke for all runs of a colour, one for the links", solid.length === 1 && links.length === 1);
}
{
  const cols = ["A", "A", "B", "B", "B", "B", "B"];
  const { solid } = draw([120, 121, 122, 123], { colorAt: (i) => cols[i] });
  check("a colour change joins at its point, in the old colour up to it", solid.length === 2 && str(solid[0].subs) === "[[[0,120],[25,121],[50,122]]]" && str(solid[1].subs) === "[[[50,122],[75,123]]]" && solid[1].color === "B", str(solid));
  const { links } = draw([120, 121, "h", "h", 122, 123], { colorAt: (i) => (i > 1 ? "B" : "A") });
  check("a link has the colour of the reading it leaves", links.length === 1 && links[0].color === "A");
  const two = draw([120, "h", 122, 123, "h", 124, 125], { colorAt: (i) => (i > 1 ? COLORS.neutralTrace : COLORS.inTarget) });
  check("links of two colours, the context left as it was",
    str(two.links.map((l) => [l.color, l.alpha])) === str([[COLORS.inTarget, LINK_ALPHA], [COLORS.neutralTrace, LINK_ALPHA]]) && two.c.globalAlpha === 1, str(two.links));
}
{
  const drawn = (list) => { const { c } = draw(list); return str(flat(c.log.strokes).map((s) => s.map(([x, y]) => [Math.round(x), y]))); };
  check("a reading on its own is no line: not drawn", drawn([null, 120, null]) === "[]" && drawn([120, "h", "h", null]) === "[]" && drawn([null, 120, null, 130, 131]) === "[[[75,130],[100,131]]]");
  check("... it is drawn where a link meets it", drawn([null, 120, "h", 130, "h", null]) === "[[[25,120],[25,120]],[[75,130],[75,130]],[[25,120],[75,130]]]", drawn([null, 120, "h", 130, "h", null]));
}
{
  const o = (hz) => ({ other: hz }), list = [120, 121, o(180), o(181), o(182), null, o(190), o(191), 122, 123], { c } = draw(list);
  const [grey, own] = c.log.strokes;
  check("a voice that is not the user's: its own thin grey line, in one stroke under theirs", c.log.strokes.length === 2 && grey.color === COLORS.otherVoice && grey.width === OTHER_WIDTH && grey.alpha === 1 && str(grey.subs) === "[[[50,180],[75,181],[100,182]],[[150,190],[175,191]]]", str(c.log.strokes));
  check("... never joined to the user's, whose line looks as before", own.color === "A" && own.width === LINE_WIDTH && str(own.subs) === "[[[0,120],[25,121]],[[200,122],[225,123]]]", str(own));
  check("... no link leads over it", draw([120, 121, "h", o(180), o(181), "h", 122, 123]).links.length === 0);
  check("... and the dot stays with the user", dotPoint(points([120, 121, 122, 123, 124, o(180), o(181), o(182), o(183), o(184)]), null, 230)?.pitch === 124 && dotPoint(points([o(180), o(181), o(182), o(183), o(184)]), null, 110) === null);
}
console.log("\noff the chart (50 to 400 Hz)");
{
  const drawn = (list, o) => str(flat(draw(list, o).c.log.strokes).map((s) => s.map(([x, y]) => [Math.round(x), y])));
  check("the line runs on over an edge to the reading there (the charts' clip cuts it) and comes back from the last one outside",
    drawn([60, 45, 44, 43, 55, 56]) === "[[[0,60],[25,45]],[[75,43],[100,55],[125,56]]]" && drawn([380, 420, 430, 440, 390]) === "[[[0,380],[25,420]],[[75,440],[100,390]]]", drawn([60, 45, 44, 43, 55, 56]));
  check("nothing at all between readings past the same edge, however close: no line along it", [[49.9, 49.9, 49.9, 49.9], [30, 40, 48], [400.1, 400.2, 401], [500, 700, 450]].every((l) => drawn(l) === "[]"));
  check("the ends themselves are on the chart", drawn([50, 50, 50]) === "[[[0,50],[25,50],[50,50]]]" && drawn([400, 400]) === "[[[0,400],[25,400]]]");
  check("one step from under the chart to over it crosses the whole chart", drawn([45, 420]) === "[[[0,45],[25,420]]]" && drawn([700, 30]) === "[[[0,700],[25,30]]]");
  check("one reading on the chart between two outside: up to it and away again", drawn([40, 60, 40]) === "[[[0,40],[25,60],[50,40]]]");
  const links = (list) => str(flat(draw(list).links));
  check("a link over held points is cut the same way, and none leads along an edge", links([60, 61, "h", "h", 45, 44]) === "[[[25,61],[100,45]]]" && links([46, 45, "h", "h", 44, 43]) === "[]" && links([45, 44, "h", 420, 430]) === "[[[25,44],[75,420]]]" && drawn([45, "h", 44, "h", 43]) === "[]");
  check("no dot is left where a link leaves the chart, the one on the chart stays", flat(draw([60, "h", 45, "h", 44, null]).solid).length === 1);
  const o = (hz) => ({ other: hz }), grey = draw([o(60), o(45), o(44), o(43), o(55), o(56)]).c.log.strokes;
  check("a voice that is not the user's too", grey.length === 1 && str(grey[0].subs) === "[[[0,60],[25,45]],[[75,43],[100,55],[125,56]]]", str(grey));
  const end = { time: 70, pitch: 45, joins: true };
  check("the coming reading outside: the line leaves with it; both outside: nothing", str(flat(draw([60, 58], { end }).solid)) === "[[[0,60],[25,58],[70,45]]]" && drawn([45, 44], { end }) === "[]" && links([60, 58, "h"]) === "[]" && str(flat(draw([60, 58, "h"], { end }).links)) === "[[[25,58],[70,45]]]");
  const cols = draw([60, 45, 44, 43, 60, 61], { colorAt: (i) => "AABBAA"[i] }).solid;
  check("a change of colour outside the chart: the line comes back in the colour of the last reading there", cols.map((s) => s.color).join() === "A,B,A" && str(cols.map((s) => s.subs)) === "[[[[0,60],[25,45]]],[[[75,43],[100,60]]],[[[100,60],[125,61]]]]", str(cols));
}
console.log("\nthe end at \"now\"");
{
  const hold = [120, 118, "h", "h"];
  check("a hold still running: the line stops at the last reading", str(flat(draw(hold).c.log.strokes)) === "[[[0,120],[25,118]]]");
  const end = { time: 95, pitch: 126, joins: true };
  check("the next reading is already certain: the link goes to it", str(flat(draw(hold, { end }).links)) === "[[[25,118],[95,126]]]");
  const s = draw([120, 118], { end });
  check("no hold: the solid line goes on to it", s.links.length === 0 && str(flat(s.solid)) === "[[[0,120],[25,118],[95,126]]]");
  const j = draw([120, 118], { end: { ...end, pitch: 240, joins: false } });
  check("an octave away: not joined", str(flat(j.solid)) === "[[[0,120],[25,118]]]");
  const g = draw([120, null], { end: { ...end, joins: false } });
  check("after a gap: not joined", !str(g.c.log.strokes).includes("95"));

  const P = points([121, 122, 120, 118, "h", "h"]), next = { ...end, time: 145 };
  check("dot: on the last reading while a value is held", (({ time, pitch, index }) => time === 75 && pitch === 118 && index === 3)(dotPoint(P, null, 130)));
  check("dot: on the coming reading, unless that one is an octave away", dotPoint(P, next, 130).time === 145 && dotPoint(P, next, 130).pitch === 126 && dotPoint(P, { ...next, joins: false }, 130).time === 75);
  const four = [120, 120, 120, 120];
  check("dot: stays on a reading for 500 ms", dotPoint(points([...four, null]), null, 475)?.pitch === 120 && dotPoint(points([...four, null]), null, 575) === null && dotPoint(points([...four, ...Array(16).fill("h")]), null, 575) === null);
  check("dot: none without a pitch", dotPoint(points([null, null]), null, 30) === null && dotPoint([], null, 30) === null);
  // The voice at 280, a stray mark at 140 (half of it) after a gap, then the voice again.
  const stray = (n, more = []) => dotPoint(points([280, 280, 280, 280, null, ...Array(n).fill(140), ...more]), null, 25 * (5 + n + more.length));
  check("dot: a mark shorter than 75 ms does not pull it away, a longer piece takes it", [1, 2, 3].every((n) => stray(n).pitch === 280 && stray(n).index === 3) && stray(4).pitch === 140);
  check("... and on the way back it waits as long", stray(2, [null, 281, 282, 283]).pitch === 280 && stray(2, [null, 281, 282, 283, 284]).pitch === 284);
  check("dot: a first word has it after 75 ms", dotPoint(points([null, 200, 201, 202]), null, 80) === null && dotPoint(points([null, 200, 201, 202, 203]), null, 105).pitch === 203);
}

console.log("\nevery sequence");
{
  let seed = 7; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  let bad = 0, missing = 0, heldSolid = 0, links = 0, unjoined = 0, steps = 0, takenBack = 0, alone = 0;
  for (let n = 0; n < 400; n++) {
    let f = 150; const list = Array.from({ length: 60 }, () => { const r = rnd(); f *= 1 + 0.05 * (rnd() - 0.5); return r < 0.15 ? null : r < 0.45 ? "h" : f; });
    let v = null; for (let i = 0; i < list.length; i++) { if (list[i] === "h" && v === null) list[i] = null; if (typeof list[i] === "number") v = list[i]; }
    const P = points(list), d = draw([P], { colorAt: (i) => "AB"[Math.floor(i / 9) % 2] });
    const on = new Set(flat(d.solid).flat().map(([x]) => Math.floor(x + 1e-6)));
    if (!flat(d.c.log.strokes).flat(2).every(Number.isFinite)) bad++;
    const reading = (t) => { const p = P[t / 25]; return p?.voiced && !p.held; };
    const reaches = (i, by) => { do i += by; while (P[i]?.held); return reading(i * 25); }; // a reading there, over held points at most
    P.forEach((p, i) => { if (p.held && on.has(p.time)) heldSolid++; if (!reading(p.time)) return;
      if (reaches(i, 1) || reaches(i, -1)) { if (!on.has(p.time)) missing++; } else { alone++; if (on.has(p.time)) missing++; } });
    for (const [[x0], [x1]] of flat(d.links)) { links++; if (!reading(x0) || !reading(x1) || P.slice(x0 / 25 + 1, x1 / 25).some((p) => !p.held)) unjoined++; }
    // Point by point, as it grows live: what was drawn once stays.
    if (n < 40) { let before = new Set(); for (let k = 1; k <= P.length; k++) {
      const now = new Set(draw([P.slice(0, k)]).c.log.strokes.flatMap((s) => s.subs.flatMap((q) => q.slice(1).map((b, i) => (b[0] - q[i][0] > 1 ? str([s.alpha, q[i], b]) : null))).filter(Boolean))); // a dot may grow into a line
      steps++; for (const x of before) if (!now.has(x)) takenBack++; before = now; } }
  }
  check(`nothing that was drawn is taken back or moved (${steps} steps of a growing line)`, takenBack === 0 && steps === 2400, `${takenBack}`);
  check(`every reading with a neighbour is drawn, one on its own is not (${alone}), no held value is solid`, missing === 0 && heldSolid === 0 && bad === 0 && alone > 200, `${missing} missing, ${heldSolid} held solid, ${bad} not finite`);
  check(`every link joins two readings over nothing but held points (${links} links)`, unjoined === 0 && links > 2000, `${unjoined}`);
}

console.log("\ngrid");
{
  const c = recorder();
  drawPitchGrid(c, { left: 48, right: 600, top: 8, bottom: 208, font: 11, labelGap: 6 });
  check("a line and a label at every grid value", c.log.strokes.length === 7 && c.log.texts.map((t) => t.t).join() === PITCH_AXIS.grid.join());
  check("... at the axis's height", c.log.texts.every((t) => near(t.y, 208 - 200 * PITCH_AXIS.frac(+t.t), 1e-9)) && near(c.log.texts[0].y, 208, 1e-9) && near(c.log.texts[6].y, 8, 1e-9));
  const x = recorder(), X = PITCH_AXIS_EXTENDED;
  drawPitchGrid(x, { axis: X, left: 48, right: 600, top: 8, bottom: 308, font: 11, labelGap: 6 });
  check("extended: its own lines, from 30 Hz at the bottom to the ceiling at the top", x.log.strokes.length === X.grid.length && x.log.texts.map((t) => t.t).join() === X.grid.join() && near(x.log.texts[0].y, 308, 1e-9) && near(x.log.texts.at(-1).y, 8, 1e-9));
}

// ---- the real components: bundled for Node with a one-render React. History's
// drawing function is not exported; the bundle hands it out as it is.
console.log("\nPitchTrace.jsx");
const mock = `export const M = { refs: [], effects: [], scale: null };
export const createContext = (v) => ({ v }); export const useContext = (c) => M.scale ?? c.v;
export const useRef = (v) => { const r = { current: v }; M.refs.push(r); return r; };
export const useEffect = (f) => { M.effects.push(f); };
export const useState = (v) => [typeof v === "function" ? v() : v, () => {}];
export const useCallback = (f) => f; export const useMemo = (f) => f(); export const useId = () => "id"; export const useLayoutEffect = useEffect;`;
const [out] = await build({
  configFile: false, publicDir: false, logLevel: "silent",
  root: fileURLToPath(new URL("../..", import.meta.url)),
  plugins: [{ name: "one-render-react", enforce: "pre", resolveId: (id) => (id === "react" ? "\0mock" : id === "../db" ? "\0db" : null), load: (id) => (id === "\0mock" ? mock : id === "\0db" ? "export default {};" : null),
    transform: (code, id) => (id.endsWith("/SessionHistory.jsx") ? `${code}\nexport { drawStaticPitchTrace, pctClass };` : null) }],
  esbuild: { jsx: "automatic" },
  build: { write: false, minify: false, lib: { entry: { t: "virtual-entry" }, formats: ["es"] }, rollupOptions: { plugins: [{
    name: "entry", resolveId: (id) => (id.endsWith("virtual-entry") ? "\0entry" : null),
    load: (id) => (id === "\0entry" ? `export { PitchTrace } from "/src/components/PitchTrace.jsx"; export { ResonanceTrace } from "/src/components/ResonanceTrace.jsx"; export { drawStaticPitchTrace, pctClass } from "/src/components/SessionHistory.jsx"; export { M } from "react";` : null),
  }] } },
});
let frame = null, dpr = 1;
globalThis.window = { get devicePixelRatio() { return dpr; }, location: { search: "" }, addEventListener() {} };
globalThis.requestAnimationFrame = (f) => { frame = f; return 1; };
globalThis.cancelAnimationFrame = () => { frame = null; };
globalThis.ResizeObserver = class { constructor(f) { this.f = f; ResizeObserver.last = this; } observe() {} disconnect() {} };
const canvas = () => { const ctx = recorder(); return { width: 0, height: 0, dataset: {}, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, getContext: () => ctx, ctx }; };
let offscreen = null;
globalThis.document = { createElement: () => (offscreen = canvas()), addEventListener() {} };
const { PitchTrace, ResonanceTrace, drawStaticPitchTrace, pctClass, M } = await import(`data:text/javascript;base64,${Buffer.from(out.output[0].code).toString("base64")}`);

function mount(props, { w = 700, h = 300, scale = null } = {}) {
  M.refs = []; M.effects = []; M.scale = scale;
  const el = PitchTrace({ voiced: true, holding: false, pitchLevel: 120, traceNow: () => 5000, ...props });
  const cv = canvas(), size = { w, h };
  M.refs[0].current = cv; M.refs[1].current = { getBoundingClientRect: () => ({ width: size.w, height: size.h }) };
  M.scale = null;
  const [, , targetRef, axisRef] = M.refs, stop = M.effects.map((f) => f());
  const step = () => { const s = cv.ctx.log; for (const k of ["strokes", "fills", "rects", "texts"]) s[k] = []; const f = frame; frame = null; f(performance.now()); return s; };
  return { el, cv, size, step, targetRef, axisRef, still: offscreen, stop: () => stop.forEach((f) => typeof f === "function" && f()) };
}
const at = (list, t0 = 4000) => points(list).map((p) => ({ ...p, time: p.time + t0 }));
{
  const target = { low: 85, high: 155 }, tip = { current: null };
  const trace = { current: at([...Array(20).fill(120), "h", "h", "h", 130, 131, 132, "h", "h"], 4300) };
  const m = mount({ pitchTraceRef: trace, pitchTipRef: tip, target });
  const first = { strokes: m.cv.ctx.log.strokes.slice() }; // drawn at mount (no scheduler: a plain frame loop)
  const Y = (hz) => 276 - 268 * PITCH_AXIS.frac(hz);
  const labels = m.still.ctx.log.texts.map((t) => t.t);
  check("the still layer: grid labels, time labels", labels.join() === "50,75,100,150,200,300,400,now,-5s,-10s,-15s", labels.join());
  const band = m.still.ctx.log.rects.find((r) => r.color === COLORS.targetBand);
  check("the target band on the axis", near(band.y, Y(155)) && near(band.y + band.h, Y(85)) && band.x === 48 && band.w === 624);
  const solid = first.strokes.filter((s) => s.alpha === 1), links = first.strokes.filter((s) => s.alpha !== 1);
  check("readings solid at their height, one link", flat(solid)[0].every(([, y]) => near(y, Y(120))) && flat(links).length === 1 && near(flat(links)[0][0][1], Y(120)) && near(flat(links)[0][1][1], Y(130)), str(flat(links)));
  check("on target: green", solid[0].color === COLORS.inTarget && links[0].color === COLORS.inTarget);
  const steps = m.still.ctx.log.texts.length, s1 = m.step();
  check("the still layer is drawn once", m.still.ctx.log.texts.length === steps && m.cv.ctx.log.images >= 2);
  const last = trace.current.at(-1).time, X = (t) => 672 - 624 * (5000 - t) / 15000;
  check("a held end: line and dot stop at the last reading", s1.fills.length === 2 && s1.fills.every((f) => f.alpha === 1 && near(f.y, Y(132)) && near(f.x, X(last - 50)))
    && near(Math.max(...flat(s1.strokes).flat().map(([x]) => x)), X(last - 50)), str(s1.fills));
  const half = LINE_WIDTH / 2;
  check("the line is clipped to the plot and half its width, the dot is not", s1.strokes.every((e) => str(e.clip) === str({ x: 48, y: 8 - half, w: 624 + half, h: 268 + 2 * half })) && s1.fills.every((e) => e.clip === null) && m.cv.ctx.clipped === null);
  tip.current = { pitch: 140, after: last };
  const s2 = m.step(), l2 = flat(s2.strokes.filter((s) => s.alpha !== 1)).at(-1);
  check("the early tip: link and dot go to the coming reading", near(l2[1][1], Y(140)) && s2.fills.every((f) => near(f.y, Y(140)) && near(f.x, X(last + 25))), str(l2));
  tip.current = { pitch: 140, after: last - 25 };
  check("a tip of an older point is ignored", m.step().fills.every((f) => near(f.y, Y(132))));
  tip.current = null;
  for (const [w, h, d] of [[326, 150, 2], [414, 230, 3], [1100, 640, 1]]) {
    m.size.w = w; m.size.h = h; dpr = d; ResizeObserver.last.f();
    const s = m.step(), y = (hz) => (h - 24) * d - (h - 32) * d * PITCH_AXIS.frac(hz), pts = flat(s.strokes).flat();
    check(`${w} x ${h} at ${d}x: redrawn to size, everything inside the plot`, m.cv.width === w * d && m.still.width === w * d && near(pts[0][1], y(120), 0.1) && pts.every(([px]) => px >= 48 * d && px <= (w - 28) * d));
  }
  dpr = 2; // another monitor: the pixel ratio changes, no resize is reported
  m.step();
  check("a new pixel ratio alone is followed on the next draw", m.cv.width === 2200 && m.cv.height === 1280 && m.still.width === 2200);
  dpr = 1;
  m.targetRef.current = { low: 165, high: 255 };
  const s3 = m.step();
  check("another goal: the whole line and the band follow at once", s3.strokes.length > 0 && s3.strokes.every((s) => s.color === COLORS.neutralTrace)
    && near(m.still.ctx.log.rects.filter((r) => r.color === COLORS.targetBand).at(-1).y, 616 - 608 * PITCH_AXIS.frac(255)));
  m.stop();
}
{
  // At the ends of the scale the dot is whole, and it never leaves the scale.
  const dotAt = (hz) => { const m = mount({ pitchTraceRef: { current: at([hz, hz, hz, hz], 4900) }, pitchLevel: hz }), f = m.cv.ctx.log.fills.slice(); m.stop(); return f; };
  const ends = [[50, 276], [400, 8]].map(([hz, y]) => { const f = dotAt(hz); return f.length === 2 && f.every((e) => e.clip === null && near(e.y, y)) && f[1].r === DOT_ROOM; });
  check("the dot at 50 and 400 Hz is whole", ends.every(Boolean), ends.join());
  check("a value outside has none, not even beside the chart", [30, 40, 49.9, 400.1, 500, 700].every((hz) => dotAt(hz).length === 0));
  const tip = mount({ pitchTraceRef: { current: at([60, 58, 56, 54], 4900) }, pitchTipRef: { current: { pitch: 48, after: 4975 } }, pitchLevel: 56 });
  check("nor has a coming reading outside: the line has left, the dot goes at once", tip.cv.ctx.log.fills.length === 0 && flat(tip.cv.ctx.log.strokes)[0].length === 5);
  tip.stop();
}
// What a canvas shows of the strokes: the parts inside their clip, as [x, y] pairs.
const seen = (strokes) => strokes.flatMap((s) => s.subs.flatMap((sub) => sub.slice(1).map((b, i) => {
  const a = sub[i], { x, y, w, h } = s.clip; let t0 = 0, t1 = 1;
  for (const [p, d, lo, hi] of [[a[0], b[0] - a[0], x, x + w], [a[1], b[1] - a[1], y, y + h]]) {
    if (d === 0) { if (p < lo || p > hi) return null; continue; }
    const q = [(lo - p) / d, (hi - p) / d].sort((m, n) => m - n); t0 = Math.max(t0, q[0]); t1 = Math.min(t1, q[1]);
  }
  return t0 < t1 ? [t0, t1].map((t) => [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]) : null;
}))).filter(Boolean);
{
  // Creaky voice below the scale and a call above it: the line leaves the chart and comes back.
  const T = (t) => 48 + (624 * (15000 - (5000 - t))) / 15000, Y = (hz) => 276 - 268 * PITCH_AXIS.frac(hz), half = LINE_WIDTH / 2;
  for (const [name, list, edge] of [["creak at 30 to 50 Hz", [62, 48, 40, 32, 30, 45, 55, 56], 276], ["a call over 400 Hz", [380, 410, 480, 600, 700, 450, 390, 380], 8]]) {
    const m = mount({ pitchTraceRef: { current: at(list, 4800) }, pitchLevel: 40 }), s = seen(m.cv.ctx.log.strokes), off = edge > 100 ? 1 : -1;
    check(`${name}: the line ends at the edge, a gap, and it begins there again`, s.length === 3 && near(s[0][0][1], Y(list[0])) && near(s[0][1][1], edge + off * half, 0.05) && near(s[1][0][1], edge + off * half, 0.05) && near(s[1][1][1], Y(list[6]))
      && s[0][1][0] < T(4825) && s[1][0][0] > T(4925), str(s));
    check("... nothing of it runs along the edge, nothing lies outside the plot and half the line's width", s.every(([a, b]) => Math.abs(a[1] - b[1]) > half / 2 || (Math.abs(a[1] - edge) > half && Math.abs(b[1] - edge) > half)) && s.flat().every(([, y]) => y >= 8 - half - 1e-6 && y <= 276 + half + 1e-6), str(s));
    const w = mount({ pitchTraceRef: { current: at(list, 4800) }, pitchLevel: 40 }, { scale: PITCH_SCALES.extended }), X = PITCH_AXIS_EXTENDED;
    if (edge > 100 || X.high > 400) check("... in the extended range it is one whole line", str(flat(w.cv.ctx.log.strokes).map((q) => q.length)) === "[8]" && flat(w.cv.ctx.log.strokes)[0].every(([, y], i) => near(y, 276 - 268 * X.frac(list[i]))) && w.cv.dataset.range === `30-${X.high}` && w.cv.ctx.log.fills.length === 2);
    m.stop(); w.stop();
  }
}
{
  // The switch while the graph runs: line, grid, band and dot follow on the next draw, and back, with nothing left over.
  const m = mount({ pitchTraceRef: { current: at([...Array(8).fill(120), ...Array(8).fill(45)], 4600) }, pitchLevel: 45, target: { low: 85, high: 155 } }), X = PITCH_AXIS_EXTENDED;
  const look = () => { m.still.ctx.log.texts = []; m.still.ctx.log.rects = []; const s = m.step(); return { n: flat(s.strokes).flat().length, y: flat(s.strokes)[0][0][1], dots: s.fills.length, labels: m.still.ctx.log.texts.map((t) => t.t).filter((t) => /^\d+$/.test(t)).join(), band: m.still.ctx.log.rects.find((r) => r.color === COLORS.targetBand)?.y, range: m.cv.dataset.range }; };
  const before = { ...look(), labels: PITCH_AXIS.grid.join() };
  m.axisRef.current = X;
  const on = look();
  check("the extended range on a running graph: line, dot, grid and band at once", before.n === 9 && before.dots === 0 && before.range === "50-400" && on.n === 17 && on.dots === 2 && near(on.y, 276 - 268 * X.frac(120)) && on.labels === X.grid.join() && near(on.band, 276 - 268 * X.frac(155)) && on.range === `30-${X.high}`, str([before, on]));
  check("... drawn once, not on every frame", look().labels === "");
  m.axisRef.current = PITCH_AXIS;
  const back = look();
  check("... and back", back.n === 9 && back.dots === 0 && back.y === before.y && back.labels === before.labels && back.range === "50-400", str(back));
  m.stop();
}
{
  // A link whose first reading has left the window still starts from it.
  const m = mount({ pitchTraceRef: { current: at([120, ...Array(14).fill("h"), 130, 131], 5000 - 15200) } });
  const [[a, b]] = flat(m.cv.ctx.log.strokes.filter((s) => s.alpha !== 1));
  check("a link half off the left edge keeps its slope", a[0] < 48 && b[0] > 48 && a[1] !== b[1], str([a, b]));
  m.stop();
}

console.log("\nHistory's pitch graph");
{
  const history = (frames, { w = 400, h = 112, d = 1, log = null, axis } = {}) => {
    const cv = canvas(); cv.width = w * d; cv.height = h * d;
    drawStaticPitchTrace(cv, frames.map((f, i) => ({ timestampMs: i * 25, voiced: true, ...f })), d, log, "band", axis);
    const l = cv.ctx.log, label = (hz) => l.texts.find((t) => t.t === `${hz}`)?.y, line = l.strokes.filter((s) => s.width === 1.5 * d && s.subs.length);
    return { l, label, line, ys: line.flatMap((s) => s.subs.flat()).map(([, y]) => y) };
  };
  const steady = (hz, extra = {}) => Array.from({ length: 20 }, () => ({ f0: hz, painted: true, ...extra }));
  for (const d of [1, 3]) {
    const off = PITCH_AXIS.grid.filter((hz) => hz !== 75).filter((hz) => { const g = history(steady(hz), { d }); return !(g.ys.length === 20 && g.ys.every((y) => near(y, g.label(hz), 1e-9))); });
    check(`a line at 50, 100, 150 ... 400 Hz lies on the label of that value (${d}x)`, off.length === 0, off.join());
  }
  const old = history(steady(100, { painted: undefined }));
  check("a session without the painted flag too", old.ys.length === 20 && old.ys.every((y) => near(y, old.label(100), 1e-9)));
  for (const [name, hz, by, out, edge] of [["under 50 Hz", 62, 50, 46, 92], ["over 400 Hz", 380, 400, 460, 6]]) {
    const list = [...steady(hz), ...steady(out), ...steady(hz)], g = history(list), s = seen(g.line), across = s.filter(([a, b]) => a[1] !== b[1]);
    check(`a pitch ${name} leaves the chart and comes back, the line inside the clip`, g.ys.length === 42 && g.line.every((l) => str(l.clip) === str({ x: 42, y: 5.25, w: 346, h: 87.5 })) && near(g.label(by), edge, 1e-9)
      && across.length === 2 && s.every(([a, b]) => a[1] !== b[1] || Math.abs(a[1] - edge) > 2) && near(across[0][1][1], edge + (edge > 50 ? 0.75 : -0.75), 0.05) && near(across[1][0][1], across[0][1][1], 0.05), str(across));
    check("... a session that never comes onto the chart has no line, not even close beside it", history(steady(by === 50 ? 49.9 : 400.1)).line.length === 0 && history([...steady(30), ...steady(48)]).line.length === 0);
    const w = history(list, { axis: PITCH_AXIS_EXTENDED });
    if (by === 50 || PITCH_AXIS_EXTENDED.high > 400) check("... in the extended range it is one whole line", w.ys.length === 60 && w.ys.every((y) => y > 6 && y < 92) && near(w.label(100), 92 - 86 * PITCH_AXIS_EXTENDED.frac(100), 1e-9) && w.label(30) === 92);
  }
  const band = history(steady(120), { log: [{ atMs: 0, direction: "masculine" }] }), rect = band.l.rects.find((q) => q.color === COLORS.targetBand);
  check("the target band on the same axis", near(band.label(100) - rect.y, 86 * (PITCH_AXIS.frac(155) - PITCH_AXIS.frac(100)), 1e-9) && near(rect.y + rect.h - band.label(100), 86 * (PITCH_AXIS.frac(100) - PITCH_AXIS.frac(85)), 1e-9), str(rect));
  const gaps = history([...steady(110), { f0: 220, painted: false }, { f0: null, voiced: false }, ...steady(110), ...steady(230)]);
  check("suppressed and unvoiced frames and an octave step break the line, as before", gaps.line.flatMap((s) => s.subs).length === 3);
  const held = (ms) => history([...steady(110), ...steady(112)].map((f, i) => ({ ...f, timestampMs: i * 25 + (i < 20 ? 0 : ms) }))).line.flatMap((s) => s.subs).map((s) => s.length).join();
  check("no sound for more than 0.3 s breaks it too, a short stutter does not", held(400) === "20,20" && held(200) === "40", `${held(400)} | ${held(200)}`);
  const colour = (hz, direction) => history(steady(hz), { log: [{ atMs: 0, direction }] }).line.map((s) => s.color).join();
  check("green in the target, neutral outside it, never red",
    [colour(120, "masculine"), colour(72, "masculine"), colour(200, "masculine"), colour(72, "feminine")].join() === [COLORS.inTarget, COLORS.neutralTrace, COLORS.neutralTrace, COLORS.neutralTrace].join());
  const figure = (direction, pct, rule = "band") => pctClass({ directionLog: [{ atMs: 0, direction }], pitchTargetRule: rule }, pct).match(/green|red|neutral/)[0];
  check("a deep voice's low on-target figure is not red either", [figure("masculine", 20), figure("masculine", 60), figure("feminine", 20), figure("masculine", 20, null)].join() === "neutral,green,red,red");
}

console.log("\nthe last minute's pitch graph");
{
  const last = (list, axis) => { const cv = { ...canvas(), getBoundingClientRect: () => ({ width: 700, height: 400 }) }; drawLastMinute(cv, { pitch: points(list).map((p) => ({ ...p, time: p.time - 25 * list.length })), resonance: [] }, 10000, { low: 85, high: 155 }, null, axis); return cv.ctx.log; };
  const list = [...Array(9).fill(62), ...Array(9).fill(45), ...Array(9).fill(62), 200, 380, ...Array(9).fill(480), 380, 200], pitch = (l) => l.strokes.filter((s) => s.clip && s.width === LINE_WIDTH);
  const n = pitch(last(list, PITCH_AXIS)), s = seen(n), w = last(list, PITCH_AXIS_EXTENDED), y = (l, t) => l.texts.find((q) => q.t === `${t}`).y, low = y(last(list, PITCH_AXIS), 50), high = y(last(list, PITCH_AXIS), 400);
  check("under 50 and over 400 Hz the line is off the chart", str(flat(n).map((q) => q.length)) === "[10,13,3]" && s.every(([a, b]) => a[1] !== b[1] || (Math.abs(a[1] - low) > 3 && Math.abs(a[1] - high) > 3)), str(flat(n)));
  if (PITCH_AXIS_EXTENDED.high > 400) check("in the extended range it is one whole line on its own grid", flat(pitch(w)).flat().length === list.length && y(w, 30) === low && y(w, PITCH_AXIS_EXTENDED.high) === high);
}

console.log("\nthe start line of the resonance graph");
{
  const start = (startX, w, h, d) => {
    dpr = d; M.refs = []; M.effects = [];
    ResonanceTrace({ trace: { points: [], net: [], visibleAt: () => false, meta: () => ({ startX, bands: BANDS, highlight: null }), subscribe: () => () => {} } });
    const cv = canvas(); M.refs[0].current = cv; M.refs[1].current = { getBoundingClientRect: () => ({ width: w, height: h }) };
    const stop = M.effects.map((f) => f()); frame(0); stop.forEach((f) => f?.());
    const words = offscreen.ctx.log.texts.filter((t) => ["darker", "brighter", "women", "men"].includes(t.t));
    const [[a, b]] = cv.ctx.log.strokes[0].subs, name = cv.ctx.log.texts.find((t) => t.t === "start");
    return { words, a, b, name, left: 48 * d, right: (w - 28) * d, d, w, h };
  };
  const BANDS = { men: { x0: 0.22, x1: 0.42, xm: 0.31 }, women: { x0: 0.5, x1: 0.72, xm: 0.62 } };
  let met = 0, inside = 0, off = 0, n = 0;
  for (const [w, h, d] of [[326, 150, 3], [700, 300, 1], [700, 90, 1]]) for (let f = 0; f <= 1.0001; f += 0.01) {
    const s = start(f, w, h, d), at = s.words.map((q) => q.y).sort((p, q) => p - q); n++;
    if (!(s.words.length === 4 && s.words.every((q) => q.align === "right" && q.x < s.left && q.y >= 8 * d && q.y <= (h - 24) * d) && at.slice(1).every((y, i) => y - at[i] >= 12.9 * d))) met++;
    if (!(s.name.align === "left" && s.name.x > s.right)) inside++;
    if (!(s.a[0] === s.left && s.b[0] === s.right && near(s.a[1], (h - 24) * d - f * (h - 32) * d, 1e-6) && Math.abs(s.name.y - s.a[1]) <= 4 * d)) off++;
  }
  dpr = 1;
  check(`the four words stand beside the plot, none on another, so no line can run through them (${n} heights)`, met === 0 && n === 303, `${met}`);
  check("its name stands right of the plot, at the line's height, and the line runs over the whole width", inside === 0 && off === 0, `${inside} inside, ${off} off`);
}

console.log("\nthe resonance graph's dot");
{
  const dots = (x, opacity) => {
    M.refs = []; M.effects = [];
    const now = performance.now(), pts = [{ time: now - 300, x, opacity }, { time: now - 50, x, opacity }];
    ResonanceTrace({ trace: { points: pts, net: [], visibleAt: () => true, meta: () => ({ startX: null, bands: null, highlight: null }), subscribe: () => () => {} } });
    const cv = canvas(); M.refs[0].current = cv; M.refs[1].current = { getBoundingClientRect: () => ({ width: 700, height: 300 }) };
    const stop = M.effects.map((f) => f()); frame(0); stop.forEach((f) => f?.());
    return { fills: cv.ctx.log.fills, strokes: cv.ctx.log.strokes };
  };
  const ends = [[0, 276], [1, 8]].map(([x, y]) => { const { fills, strokes } = dots(x, 0.45); return fills.length === 1 && fills[0].clip === null && fills[0].y === y && fills[0].alpha === 0.45 && strokes.length === 1 && strokes[0].clip !== null; });
  check("whole at both ends of the scale, dimmed with the line; the line stays clipped", ends.every(Boolean), ends.join());
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
