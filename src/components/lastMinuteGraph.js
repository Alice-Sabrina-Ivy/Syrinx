// lastMinuteGraph.js — the two graphs of the last minute (LastMinute.jsx),
// drawn once: pitch and, under it, resonance, on one time axis.

import { drawPitchGrid, drawPitchLine } from "./pitchLine.js";
import { drawResonanceLine } from "./resonanceLine.js";
import { COLORS, statusColor } from "../utils/constants.js";
import { formatElapsed } from "../utils/formatElapsed.js";
import { PITCH_AXIS } from "../utils/pitchAxis.js";
import { bandForDisplay, pitchLineStatus } from "../utils/trainingDirection.js";

// The live pitch line stands this much behind its sound (against the file's own
// pitch: measurements/screens-2-2026-12-22.md).
const PITCH_LAG_MS = 120;
export const PAD = { left: 48, right: 46 }; // CSS px beside the plots, for the words there
const NAME = 22; // CSS px over each plot, for its name
const SPLIT = 0.62; // of the height: where the rule between the two stands
const GAP = { above: 10, below: NAME + 4, foot: 20 }; // CSS px from the rule to the plots, and under the lower one
/** Where the two plots stand in the box, for the cursor: it runs over them, not over their names. */
export const PLOTS = [
  { top: NAME, height: `calc(${100 * SPLIT}% - ${NAME + GAP.above}px)` },
  { top: `calc(${100 * SPLIT}% + ${GAP.below}px)`, bottom: GAP.foot },
];
const BAND_FILL = { men: "rgba(163, 163, 163, 0.14)", women: "rgba(163, 163, 163, 0.08)" };

/** pitch / resonance: createLastMinuteLines().lines(); ms: how long the sound is; bands: the resonance trace's; axis: the pitch charts' (pitchScale.js). */
export function drawLastMinute(canvas, { pitch, resonance }, ms, target, bands, axis = PITCH_AXIS) {
  const dpr = window.devicePixelRatio || 1, box = canvas.getBoundingClientRect(), ctx = canvas.getContext("2d");
  const w = canvas.width = Math.round(box.width * dpr), h = canvas.height = Math.round(box.height * dpr);
  const left = PAD.left * dpr, right = w - PAD.right * dpr, font = 11 * dpr;
  const x = (t) => right + (t / ms) * (right - left);
  const split = Math.round(SPLIT * h), top = NAME * dpr, bottom = split - GAP.above * dpr, rTop = split + GAP.below * dpr, rBottom = h - GAP.foot * dpr;
  const y = (f) => bottom - f * (bottom - top), ry = (f) => rBottom - f * (rBottom - rTop);
  const clipped = (t, b, run) => { ctx.save(); ctx.beginPath(); ctx.rect(left, t - 2 * dpr, right - left + 2 * dpr, b - t + 4 * dpr); ctx.clip(); run(); ctx.restore(); };

  // Two graphs, not one that goes on below the pitch: a name over each, a rule between them.
  ctx.fillStyle = COLORS.grid;
  ctx.fillRect(0, split, w, dpr);
  ctx.font = `600 ${12 * dpr}px system-ui`;
  ctx.fillStyle = "#d4d4d4";
  ctx.textBaseline = "top";
  ctx.fillText("Pitch (Hz)", 0, 2 * dpr);
  ctx.fillText("Resonance", 0, split + 6 * dpr);

  const band = bandForDisplay(target, axis);
  if (band) {
    const y1 = y(axis.frac(band.high));
    ctx.fillStyle = COLORS.targetBand;
    ctx.fillRect(left, y1, right - left, y(axis.frac(band.low)) - y1);
  }
  drawPitchGrid(ctx, { axis, left, right, top, bottom, font, labelGap: 6 * dpr });
  clipped(top, bottom, () => drawPitchLine(ctx, {
    data: pitch, x: (t) => x(t - PITCH_LAG_MS), y, dpr,
    pointAt: (i) => ({ frac: axis.frac(pitch[i].pitch), color: statusColor(pitchLineStatus(pitch[i].level ?? null, pitch[i].pitch, target, "band")) }),
  }));

  ctx.fillStyle = COLORS.gridLabel;
  ctx.fillText("brighter", left - 6 * dpr, rTop);
  ctx.fillText("darker", left - 6 * dpr, rBottom);
  ctx.textAlign = "left";
  for (const who of bands ? ["men", "women"] : []) {
    const b = bands[who];
    ctx.fillStyle = BAND_FILL[who];
    ctx.fillRect(left, ry(b.x1), right - left, ry(b.x0) - ry(b.x1));
    ctx.fillStyle = COLORS.gridLabel;
    ctx.fillText(who, right + 6 * dpr, ry(b.xm));
  }
  clipped(rTop, rBottom, () => drawResonanceLine(ctx, resonance, COLORS.neutralTrace, { x, y: ry, dpr }));

  ctx.fillStyle = COLORS.gridLabel;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  for (let s = 0; s * 1000 <= ms; s += ms > 30000 ? 10 : 5) ctx.fillText(formatElapsed(s), x(s * 1000 - ms), rBottom + 5 * dpr);
}
