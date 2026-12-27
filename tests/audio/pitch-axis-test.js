// pitch-axis-test.js — the pitch charts' logarithmic axis (src/utils/pitchAxis.js)
// and the readability of what stands beside it
// (measurements/pitch-line-2026-12-21.md).
//
//   node tests/audio/pitch-axis-test.js
import { readFileSync } from "node:fs";
import { offChart, PITCH_AXIS, PITCH_AXIS_EXTENDED, PITCH_SCALES, createPitchAxis, extendedAxis, pitchGridLabels } from "../../src/utils/pitchAxis.js";
import { COLORS, CUE_AXES, EXTENDED_AXES, LINE_AXES, PITCH_AXIS_RANGE_EXTENDED, PITCH_DISPLAY_RANGE, PITCH_LINE_CEILING_HZ } from "../../src/utils/constants.js";
import { axisPos } from "../../src/components/cueStripModel.js";
import { LINK_ALPHA } from "../../src/components/pitchLine.js";

let passed = 0, failed = 0;
function check(name, cond, detail = "") {
  if (cond) { passed++; console.log(`  ✓ ${name}`); } else { failed++; console.log(`  ✗ ${name}${detail ? `  (${detail})` : ""}`); }
}
const near = (a, b, e = 1e-12) => Math.abs(a - b) <= e;

console.log("the axis");
{
  const { frac, hz } = PITCH_AXIS;
  check("ends = the reported range, 50 at the bottom, 400 at the top",
    PITCH_AXIS.low === PITCH_DISPLAY_RANGE.low && PITCH_AXIS.high === PITCH_DISPLAY_RANGE.high && frac(50) === 0 && near(frac(400), 1));
  check("50-75 Hz, rarely used, takes 8 % of the height (a fifth on an even scale)", near(frac(75), 0.08) && near(frac(Math.sqrt(50 * 75)), 0.04));
  const semi = [75, 90, 140, 210, 330].map((f) => frac(f * 2 ** (1 / 12)) - frac(f));
  check("above it a semitone is as tall everywhere, and taller than before", semi.every((s) => near(s, semi[0])) && semi[0] > 1 / 36, semi.join(" "));
  const fine = Array.from({ length: 351 }, (_, i) => frac(50 + i));
  check("no jump and no step back at 75 Hz", fine.every((v, i) => i === 0 || (v > fine[i - 1] && v - fine[i - 1] < 0.011)));
  check("hz() is the way back", [50, 61.7, 74.9, 75, 118, 255, 400].every((f) => near(hz(frac(f)), f, 1e-9)));
  check("values outside fall outside: under and over the chart, the ends themselves on it", [45, 49.99, 50, 400, 400.01, 700].map((f) => offChart(frac(f))).join() === "-1,-1,0,0,1,1" && frac(400) === 1);
}

console.log("\nthe extended range");
{
  const X = PITCH_AXIS_EXTENDED, { frac, hz } = X;
  check("30 Hz at the bottom, the line's ceiling at the top, exactly", X.low === 30 && X.high === PITCH_LINE_CEILING_HZ && frac(30) === 0 && frac(X.high) === 1);
  const kernel = +readFileSync(new URL("../../scripts/net-kernel/path.h", import.meta.url), "utf8").match(/^#define CEILING ([\d.]+)/m)[1];
  check(`its top is the kernel's ceiling (${kernel} Hz, scripts/net-kernel/path.h)`, PITCH_LINE_CEILING_HZ === kernel, `${PITCH_LINE_CEILING_HZ}: set PITCH_LINE_CEILING_HZ in constants.js`);
  check("the strip under 75 Hz a little taller than the normal one, 75-400 Hz most of the height", near(frac(75), 0.12) && frac(75) > PITCH_AXIS.frac(75) && frac(400) - frac(75) > 0.6, `${frac(75)} ${frac(400) - frac(75)}`);
  const semi = [75, 90, 210, 330, 550].map((f) => frac(f * 2 ** (1 / 12)) - frac(f));
  check("above it a semitone is as tall everywhere", semi.every((s) => near(s, semi[0])), semi.join(" "));
  check("rising everywhere, hz() is the way back", Array.from({ length: X.high - 30 }, (_, i) => frac(31 + i) - frac(30 + i)).every((d) => d > 0) && [30, 41, 74.9, 75, 255, 400, X.high].every((f) => near(hz(frac(f)), f, 1e-9)));
  const S = PITCH_SCALES;
  check("one pair of scales: charts, the meter at the end of a line and the meter alone",
    S.normal.axis === PITCH_AXIS && S.normal.line === LINE_AXES && S.normal.meters === CUE_AXES && S.extended.axis === X && S.extended.line === EXTENDED_AXES && S.extended.meters === EXTENDED_AXES);
  check("the extended meters stand on the charts' axis, to the last bit", [30, 41, 61, 75, 120, 255, 400, X.high].every((f) => axisPos("pitch", f, { axes: EXTENDED_AXES }).x === frac(f)) && EXTENDED_AXES.resonance === CUE_AXES.resonance);
}

console.log("\nthe pitch meter can share it");
{
  const { min, max, squeeze, ticks } = CUE_AXES.pitch;
  const meter = createPitchAxis({ low: min, high: max, squeeze });
  check("the meter's own positions, to the last bit", [min, 61, 85, 120, 155, 165, 255, max, ...ticks].every((f) => meter.frac(f) === axisPos("pitch", f).x));
}

console.log("\ngrid");
{
  check("50, 75, 100, 150, 200, 300, 400", PITCH_AXIS.grid.join() === "50,75,100,150,200,300,400");
  check("extended: 30, the same lines, 500, 600, 700", PITCH_AXIS_EXTENDED.grid.join() === "30,50,75,100,150,200,300,400,500,600,700", PITCH_AXIS_EXTENDED.grid.join());
  check("inside the axis", [PITCH_AXIS, PITCH_AXIS_EXTENDED].every((A) => A.grid.every((f) => f >= A.low && f <= A.high) && A.labels.flat().every((f) => A.grid.includes(f))));
  // Plot heights in CSS px: History 86 (10 px labels), the smallest phone trace 118, desktop 580.
  for (const [h, font] of [[86, 10], [118, 11], [580, 11]]) {
    const ys = pitchGridLabels(h, font).map((f) => PITCH_AXIS.frac(f) * h);
    const n = h < 150 ? 6 : 7;
    check(`plot ${h} px: ${n} labels${n === 6 ? " (without 75)" : ""}, none touching`, ys.length === n && pitchGridLabels(h, font).includes(75) === (n === 7) && ys.every((y, i) => i === 0 || y - ys[i - 1] >= font), ys.map((y) => y.toFixed(1)).join(" "));
  }
  const low = pitchGridLabels(60, 11);
  check("a very low plot keeps the octaves", low.join() === "50,100,200,400");
  check("the same on every pixel ratio", pitchGridLabels(86 * 3, 10 * 3).length === 6 && pitchGridLabels(60 * 3, 11 * 3).length === 4);
  // Extended, every plot height: the digits (0.73 of the label size tall) keep at least 1.5 px between them.
  const X = PITCH_AXIS_EXTENDED, bad = [], from = {}, names = (h, font) => pitchGridLabels(h, font, X).join();
  for (let h = 60; h <= 900; h++) for (const font of [10, 11]) {
    const L = pitchGridLabels(h, font, X), ys = L.map((f) => X.frac(f) * h);
    if (ys.some((y, i) => i > 0 && y - ys[i - 1] < 0.73 * font + 1.5) || L[0] !== 30 || L.at(-1) < 600) bad.push(`${h}/${font}: ${L}`);
    if (font === 11) from[L.length] ??= h;
  }
  check(`extended, 60 to 900 px: none touching, 30 and the top named (${Object.entries(from).map(([n, h]) => `${n} labels from ${h} px`).join(", ")})`, bad.length === 0, bad.slice(0, 3).join("; "));
  // The plots of the page (CSS px): 145 = the lowest live graph (360 x 690, "Two meters").
  const missing = Array.from({ length: 756 }, (_, i) => 145 + i).filter((h) => { const L = pitchGridLabels(h, 11, X); return ![400, 500, 600].every((f) => L.includes(f)); });
  check("400, 500 and 600 are named on every live graph, from the lowest one up", missing.length === 0, missing.slice(0, 5).join());
  check("... 700 too from 165 px, everything from 190 px", names(165, 11) === "30,75,100,150,200,300,400,500,600,700" && names(190, 11) === X.grid.join() && names(145, 11) === "30,75,100,150,200,300,400,500,600", `${names(165, 11)} / ${names(190, 11)} / ${names(145, 11)}`);
  check("... History (86 px): every other hundred", names(86, 10) === "30,100,200,300,500,700", names(86, 10));
  check("a lower ceiling keeps its place in the list", extendedAxis({ ...PITCH_AXIS_RANGE_EXTENDED, high: 600 }).grid.join() === "30,50,75,100,150,200,300,400,500,600");
}

console.log("\ncontrast (WCAG: 4.5:1 for small text, 3:1 for graphics)");
{
  const rgba = (s) => { if (s[0] === "#") return { c: [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), a: 1 }; const v = s.match(/[\d.]+/g).map(Number); return { c: v.slice(0, 3), a: v[3] ?? 1 }; };
  const over = (top, under) => { const { c, a } = rgba(top); return c.map((v, i) => v * a + under[i] * (1 - a)); };
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (text, bg) => { const a = lum(over(text, bg)), b = lum(bg); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
  const src = readFileSync(new URL("../../src/components/ResonanceTrace.jsx", import.meta.url), "utf8");
  const colour = (name) => src.match(new RegExp(`${name} = "(rgba[^"]+)"`))[1];
  const plot = [10, 10, 10];
  const r0 = ratio(COLORS.gridLabel, plot);
  check("grid, time and band labels", r0 >= 4.5, r0.toFixed(2));
  const onBand = over(COLORS.targetBand, over(colour("MEN_FILL"), plot));
  const r1 = ratio(COLORS.gridLabel, onBand);
  check("\"darker\" on the men's band with the target on it", r1 >= 4.5, r1.toFixed(2));
  const r2 = ratio(colour("START_TEXT"), plot);
  check("\"start\"", r2 >= 4.5, r2.toFixed(2));
  // The half-strength links of the pitch line, on the plot and on the target band.
  const faded = (color) => `rgba(${rgba(color).c.join()}, ${LINK_ALPHA})`;
  const links = [COLORS.inTarget, COLORS.neutralTrace].map((c) => [plot, over(COLORS.targetBand, plot)].map((bg) => ratio(faded(c), bg)));
  const said = links.map((l) => l.map((v) => v.toFixed(2)).join(" / ")).join(", ");
  check(`links on target, elsewhere (plot / band): ${said}`, links.flat().every((v) => v >= 3));
  check("... about as strong in every colour, and half of the solid line or less", Math.max(...links.flat()) / Math.min(...links.flat()) < 1.15
    && [COLORS.inTarget, COLORS.neutralTrace].every((c, i) => ratio(c, plot) >= 2 * links[i][0]), said);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
