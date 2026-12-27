// line-meter-test.js — the Dashboard's "line + meter" layout
// (src/components/LineMeterRows.jsx, measurements/line-meter-layout-2026-12-21.md):
// a value stands at the same height in a row's line and in its meter, both
// rows share one time axis, the band labels keep clear of "now", the words
// and links keep their contrast on the row's own background, the two graphs
// redraw as one, and the layout choice is kept.
//
//   node tests/audio/line-meter-test.js

import { readFileSync } from "node:fs";
import { COLORS, CUE_AXES, EXTENDED_AXES, LINE_AXES, PITCH_DISPLAY_RANGE } from "../../src/utils/constants.js";
import { PITCH_AXIS } from "../../src/utils/pitchAxis.js";
import { axisPos, bandsFor, cueResonanceRef, highlightFor } from "../../src/components/cueStripModel.js";
import { bandLabels, lineMeterGeometry, lineMeterPad, OVERHANG } from "../../src/components/cueMeterGeometry.js";
import { DOT_ROOM, LINK_ALPHA } from "../../src/components/pitchLine.js";
import { createRedrawGroup } from "../../src/components/traceRedrawScheduler.js";
import { LAYOUT_DEFAULT, LAYOUT_KEY, LAYOUTS, loadLayout, saveLayout } from "../../src/utils/layoutSetting.js";

let passed = 0, failed = 0;
function check(name, cond, detail = "") {
  if (cond) { passed++; console.log(`  PASS  ${name}`); } else { failed++; console.log(`  FAIL  ${name}${detail ? `  (${detail})` : ""}`); }
}
const json = (p) => JSON.parse(readFileSync(new URL(`../../public/resonance-lab/${p}`, import.meta.url), "utf8"));
const ref = cueResonanceRef(json("reference.json").vtln, json("cue-bands.json"));
const DIRECTIONS = ["feminine", "masculine", "androgynous", "exploring"];
const PADS = { phone: lineMeterPad(false), desktop: lineMeterPad(true) };
// The graph's box at 890 x 360, 1366 x 657, 360 x 690 … 1920 x 1080.
const HEIGHTS = [140, 170, 182, 195, 243, 340, 385];

console.log("one scale");
{
  const hz = [50, 61, 85, 120, 155, 165, 255, 320, 400];
  check("the pitch meter stands on the line's axis, to the last bit", hz.every((f) => Math.abs(axisPos("pitch", f, { axes: LINE_AXES }).x - PITCH_AXIS.frac(f)) < 1e-12)
    && LINE_AXES.pitch.min === PITCH_DISPLAY_RANGE.low && LINE_AXES.pitch.max === PITCH_DISPLAY_RANGE.high);
  check("the resonance meter keeps the axis the graph draws on", LINE_AXES.resonance === CUE_AXES.resonance);
  check("the other layout's pitch meter keeps its own", axisPos("pitch", 320).x === 1 && axisPos("pitch", 320, { axes: LINE_AXES }).x < 1);
  // Beyond an end the marker is pinned there with a chevron (MeterThumb), at the end itself it has none.
  const beyond = (axes, ...hz) => hz.map((f) => { const p = axisPos("pitch", f, { axes }); return `${p.x}${"v ^"[p.beyond + 1]}`; }).join();
  check("a level beyond a meter's scale: a chevron at that end, in both layouts and both ranges",
    beyond(LINE_AXES, 45, 50, 400, 420) === "0v,0 ,1 ,1^" && beyond(CUE_AXES, 45, 50, 320, 330) === "0v,0 ,1 ,1^" && beyond(EXTENDED_AXES, 29, 30, EXTENDED_AXES.pitch.max, 900) === "0v,0 ,1 ,1^", [beyond(LINE_AXES, 45, 50, 400, 420), beyond(CUE_AXES, 45, 50, 320, 330)].join(" / "));
  // The canvas maps a fraction to `bottom - f * (bottom - top)` with the plot at pad.top … h - pad.bottom (PitchTrace, ResonanceTrace).
  const canvasY = (h, pad, f) => (h - pad.bottom) - f * ((h - pad.bottom) - pad.top);
  let worst = 0, inside = true;
  for (const pad of Object.values(PADS)) for (const h of HEIGHTS) {
    const G = lineMeterGeometry(h, pad);
    for (let f = 0; f <= 1; f += 0.05) worst = Math.max(worst, Math.abs(G.y(f) - canvasY(h, pad, f)));
    inside &&= G.trackTop >= 1 && G.trackBot <= h - 4 && G.y(1) - G.thumbH / 2 >= G.trackTop && G.y(0) + G.thumbH / 2 <= G.trackBot
      && G.trackX + G.trackW + OVERHANG <= pad.right;
  }
  check(`line and meter: the same height for every value (worst ${worst.toExponential(1)} px)`, worst < 1e-9);
  check("track and thumb stay inside the graph's box at both ends", inside);
  const src = ["PitchTrace", "ResonanceTrace"].map((n) => readFileSync(new URL(`../../src/components/${n}.jsx`, import.meta.url), "utf8"));
  check("both graphs take their plot from the row's one pad", src.every((s) => /const pad = row\?\.pad \?\? PAD;/.test(s)
    && /plotTop: pad\.top \* dpr/.test(s) && /plotBottom: h - pad\.bottom \* dpr/.test(s) && /plotLeft: pad\.left \* dpr/.test(s) && /plotRight: w - pad\.right \* dpr/.test(s)));
}

console.log("\nlabels between line and meter");
{
  const bad = [];
  for (const axes of [LINE_AXES, EXTENDED_AXES]) for (const [tier, pad] of Object.entries(PADS)) for (const h of HEIGHTS) for (const cue of ["pitch", "resonance"]) for (const d of DIRECTIONS) {
    const G = lineMeterGeometry(h, pad), hl = highlightFor(cue, d, ref, axes), id = `${axes.pitch.min} Hz ${tier} ${h} ${cue} ${d}`;
    const labels = [...bandLabels(G, bandsFor(cue, ref, axes), hl, { short: true })].sort((a, b) => a.top - b.top);
    const bottom = (l) => l.top + l.lines.length * G.lh;
    if (labels.some((l, i) => i > 0 && l.top < bottom(labels[i - 1]))) bad.push(`${id} touch`);
    if (labels[0].top < G.trackTop - 0.5 || bottom(labels.at(-1)) > G.trackBot + 0.5) bad.push(`${id} outside`);
    if (labels.flatMap((l) => l.lines).filter((l) => l.strong).length !== (hl ? 1 : 0)) bad.push(`${id} target word`);
    // "women", the widest: about 0.56 em a letter where no canvas measures it
    if (G.labelW - 5 * G.fs * 0.62 < 5) bad.push(`${id} dot`);
  }
  check(`at every height, in every direction, in both ranges: apart, inside, "target" once, 5 px clear of the dot at "now"`, bad.length === 0, bad.slice(0, 5).join("; "));
  check("the dot has its room left of the labels' box", DOT_ROOM <= PADS.phone.run);
}

console.log("\ncontrast on the row's background");
{
  const parse = (s) => { if (s[0] === "#") return { c: [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), a: 1 }; const v = s.match(/[\d.]+/g).map(Number); return { c: v.slice(0, 3), a: v[3] ?? 1 }; };
  const over = (top, under) => { const { c, a } = parse(top); return c.map((v, i) => v * a + under[i] * (1 - a)); };
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (top, bg) => { const a = lum(over(top, bg)), b = lum(bg); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
  const row = over("rgba(23, 23, 23, 0.6)", [15, 15, 15]); // neutral-900 / 60 on the page
  const onBand = over(COLORS.targetBand, row);
  const label = Math.min(ratio(COLORS.gridLabel, row), ratio("#a3a3a3", onBand));
  check(`labels ${label.toFixed(2)}:1 (4.5)`, label >= 4.5);
  const links = [COLORS.inTarget, COLORS.neutralTrace].flatMap((c) => [row, onBand].map((bg) => ratio(`rgba(${parse(c).c.join()}, ${LINK_ALPHA})`, bg)));
  check(`the line's half-strength links ${Math.min(...links).toFixed(2)}:1 (3)`, Math.min(...links) >= 3);
}

console.log("\none redraw for both graphs");
{
  const made = [];
  const group = createRedrawGroup(({ draw }) => { const s = { draw, notified: 0, stopped: 0, notify: () => { s.notified++; }, request: () => {}, stop: () => { s.stopped++; } }; made.push(s); return s; });
  const drawn = [];
  const a = group.join((ts, skipped) => drawn.push(`a${ts}/${skipped}`)), b = group.join((ts) => drawn.push(`b${ts}`));
  a.notify(); b.notify();
  made[0].draw(7, 1);
  check("one scheduler; a frame draws both with its timestamp", made.length === 1 && made[0].notified === 2 && drawn.join() === "a7/1,b7", drawn.join());
  a.stop(); made[0].draw(8, 0);
  check("a graph that left is not drawn; the loop goes on for the other", drawn.join() === "a7/1,b7,b8" && made[0].stopped === 0);
  b.stop();
  const c = group.join(() => drawn.push("c"));
  check("the last one ends the loop, a new one starts another", made[0].stopped === 1 && made.length === 2);
  c.stop();
}

console.log("\nthe layout choice");
{
  const store = (init = {}) => { const m = { ...init }; return { m, getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }; };
  const blocked = () => { throw new Error("SecurityError"); };
  const s = store();
  check("nothing saved, an unknown name or blocked storage: the default", loadLayout(() => s) === LAYOUT_DEFAULT && loadLayout(() => store({ [LAYOUT_KEY]: "x" })) === LAYOUT_DEFAULT && loadLayout(blocked) === LAYOUT_DEFAULT);
  check("each choice comes back", LAYOUTS.every(({ id }) => { saveLayout(id, () => s); return loadLayout(() => s) === id; }));
  saveLayout("rows", blocked);
  check("blocked storage does not throw on saving", true);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
