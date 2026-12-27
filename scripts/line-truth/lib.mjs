// lib.mjs — the line on the chart from the points of session.mjs, in the form scripts/live-check/score.mjs reads a page's canvas in: { nodes, at(t), low, high }. Pure.
import { offChart, PITCH_AXIS } from "../../src/utils/pitchAxis.js";

export const st = (a, b) => 12 * Math.log2(a / b);
export const quantile = (v, q) => { if (!v.length) return NaN; const s = [...v].sort((a, b) => a - b), i = q * (s.length - 1), k = Math.floor(i); return s[k] === s[Math.ceil(i)] ? s[k] : s[k] + (s[Math.ceil(i)] - s[k]) * (i - k); };
export const median = (v) => quantile(v, 0.5);

/** How a version strokes its points. new: this branch (src/components/pitchLine.js); live: main at cfbce00e, which joins the held values like readings and has an even scale. */
export const STYLES = {
  new: { ...PITCH_AXIS, low: 50, high: 400, links: true },
  live: { low: 75, high: 400, frac: (hz) => (hz - 75) / 325, hz: (f) => 75 + 325 * f, links: false },
};

/** points: [[ms, Hz or 0, kind], ...] in time order -> the strokes: [{ a: strength, grey, p: [[ms, Hz], ...] }] */
export function strokes(points, style) {
  const out = []; let run = null, joinable = null, others = null; // joinable: the reading a link may start from
  const crosses = (a, b) => { const x = offChart(style.frac(a)), y = offChart(style.frac(b)); return x === 0 || x !== y; };
  const close = () => { if (run && (run.p.length > 1 || run.linked)) { if (run.p.length === 1) run.p.push([run.p[0][0] + 0.01, run.p[0][1]]); out.push(run); } run = null; };
  for (const [t, hz, kind] of points) {
    if (style.links && kind === 3) { if (others) others.p.push([t, hz]); else out.push(others = { a: 1, grey: true, p: [[t, hz]] }); } else others = null;
    const reading = hz > 0 && (kind === 1 || (!style.links && kind === 2));
    if (!reading) { close(); if (kind !== 2) joinable = null; continue; }
    if (run) { if (crosses(run.p.at(-1)[1], hz)) run.p.push([t, hz]); else { close(); run = { a: 1, grey: false, p: [[t, hz]] }; } } else {
      const linked = !!joinable && style.links;
      if (linked && crosses(joinable[1], hz)) out.push({ a: 0.5, grey: false, p: [joinable, [t, hz]] });
      run = { a: 1, grey: false, linked, p: [[t, hz]] };
    }
    joinable = [t, hz];
  }
  close(); return out;
}

const STEP = 5, CAP = 12.5; // ms: score.mjs's cells, half a hop past an end
/** The line as score.mjs's drawnLine() gives it. */
export function lineOf(points, style) {
  const S = strokes(points, style), end = (points.at(-1)?.[0] ?? 0) + 100, n = Math.ceil(end / STEP) + 2, hz = new Float32Array(n).fill(NaN), a = new Float32Array(n), core = new Uint8Array(n), grey = new Uint8Array(n), nodes = [];
  for (const s of S) for (let q = 1; q < s.p.length; q++) {
    const [ta, ha] = s.p[q - 1], [tb, hb] = s.p[q]; nodes.push([ta, ha, s.grey ? 0 : s.a], [tb, hb, s.grey ? 0 : s.a]);
    const fa = style.frac(ha), fb = style.frac(hb);
    for (let k = Math.max(0, Math.ceil((ta - CAP) / STEP)); k * STEP <= tb + CAP && k < n; k++) {
      const t = k * STEP, x = tb > ta ? Math.max(0, Math.min(1, (t - ta) / (tb - ta))) : 0, f = fa + x * (fb - fa), solid = t >= ta && t <= tb ? 1 : 0; if (f < 0 || f > 1) continue;
      if (Number.isNaN(hz[k]) || solid > core[k] || (solid === core[k] && s.a > a[k])) { hz[k] = style.hz(f); a[k] = s.a; core[k] = solid; grey[k] = Number(s.grey); }
    }
  }
  nodes.sort((p, q) => p[0] - q[0]);
  return { nodes, strokes: S, low: style.low, high: style.high, at: (t) => { const k = Math.round(t / STEP); return k >= 0 && k < n && !Number.isNaN(hz[k]) ? { hz: hz[k], a: a[k], grey: !!grey[k] } : null; } };
}
