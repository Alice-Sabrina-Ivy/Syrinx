// pitchLine.js — what the pitch charts draw: the grid (live trace and History)
// and the live line. Plain canvas calls, so tests/audio/pitch-line-test.js can
// drive them with a recording context.
//
// The line (2026-12-21, measurements/pitch-line-2026-12-21.md): solid through
// the readings, joined at about half strength where the detector heard no
// pitch for a moment. The hook bridges such moments with the last value for up
// to 400 ms (pitchGate.js PITCH_HOLD_MAX_MS) and marks those points `held`
// (audio/heldMark.js). A held value is a guess: drawn as a solid flat line, as
// before, it looked like a held note and ended in a cliff. Now a link runs from
// the last reading to the next one, in the line's own width and colour, so a
// short dropout neither tears the line nor adds a note nobody sang.
//
// Only readings are ever drawn towards "now": while a value is held, the line
// and its dot stop at the last reading, and the link appears with the next one.
// So nothing that was drawn is taken back when the voice has stopped, or
// swings when it returns somewhere else.
//
// A pitch outside the scale is not drawn at the scale's end, where it is not
// (user decision 2026-12-23): the line runs on towards it, the charts clip it at
// the edge, and it comes back where the voice does. Between two readings past
// the same edge nothing is drawn at all, so a voice close under the lowest
// line does not leave a sliver along it.

import { COLORS, PITCH_TRACE_SECONDS } from "../utils/constants.js";
import { offChart, PITCH_AXIS, pitchGridLabels } from "../utils/pitchAxis.js";

export const LINE_WIDTH = 2.5;
// A link's strength: 3.2 to 3.5:1 against the plot and the target band.
export const LINK_ALPHA = 0.5;

// own: false = a voice much quieter than the user's (audio/ownVoice.js): drawn,
// but not as theirs.
const isReading = (pt) => pt.voiced && pt.pitch !== null && !pt.held && pt.own !== false;
/** Their line: thinner and grey, no links, no dot. */
export const OTHER_WIDTH = 1.25;

/** In a row (LineMeterRows.jsx) the oldest time label starts at the plot's
 *  edge, clear of the lowest word beside it. */
export const timeLabelAlign = (sec, row) => (row && sec === PITCH_TRACE_SECONDS ? "left" : "center");
/** How far the glow of "now"'s dot reaches: its room right of the plot, in CSS px. */
export const DOT_ROOM = 10;

/** Grid lines and their labels, right-aligned `labelGap` left of the plot.
 *  Everything in canvas pixels; `font` is the label size. */
export function drawPitchGrid(c, { axis = PITCH_AXIS, left, right, top, bottom, font, labelGap }) {
  const labels = pitchGridLabels(bottom - top, font, axis);
  c.textAlign = "right";
  c.textBaseline = "middle";
  c.font = `${font}px system-ui`;
  c.strokeStyle = COLORS.grid;
  c.fillStyle = COLORS.gridLabel;
  c.lineWidth = 1;
  for (const hz of axis.grid) {
    const y = bottom - axis.frac(hz) * (bottom - top);
    c.beginPath();
    c.moveTo(left, y);
    c.lineTo(right, y);
    c.stroke();
    if (labels.includes(hz)) c.fillText(`${hz}`, left - labelGap, y);
  }
}

/** Whether the line between two places on the axis is drawn: not if both are off the same edge. */
export const crossesChart = (a, b) => offChart(a) === 0 || offChart(a) !== offChart(b);

/** The stretches that are somebody else's (own: false), never joined to the user's line. */
function drawOthers(ctx, { data, x, y, pointAt, dpr }) {
  let any = false, open = false, lastFrac = 0;
  for (let i = 0; i < data.length; i++) {
    const pt = data[i];
    if (pt.own !== false || !pt.voiced || pt.pitch === null) { open = false; continue; }
    if (!any) { any = true; ctx.beginPath(); ctx.strokeStyle = COLORS.otherVoice; ctx.lineWidth = OTHER_WIDTH * dpr; }
    const { frac } = pointAt(i), px = x(pt.time), py = y(frac);
    if (open && crossesChart(lastFrac, frac)) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    open = true; lastFrac = frac;
  }
  if (any) ctx.stroke();
}

/**
 * The live line. data: the hook's trace points in time order,
 * { time, pitch, voiced, held? }; pointAt(i) -> { frac, color } of point i
 * (frac: the axis's, beyond 0 … 1 for a pitch off the chart: the caller's clip
 * cuts the line at the edges); x(time) / y(frac) -> canvas pixels. end: { time,
 * frac, joins }, the reading the next frame will bring (audio/earlyTip.js), or null.
 */
export function drawPitchLine(ctx, { data, end = null, x, y, pointAt, dpr }) {
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  drawOthers(ctx, { data, x, y, pointAt, dpr });
  ctx.lineWidth = LINE_WIDTH * dpr;

  const links = []; // x0, y0, x1, y1, colour
  let path = null;  // colour of the path being built; one path holds every run of that colour
  const startRun = (px, py, color, alpha) => {
    if (color !== path) {
      if (path !== null) ctx.stroke();
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.globalAlpha = alpha;
      path = color;
    }
    ctx.moveTo(px, py);
  };

  // Plain numbers, no object per point: this runs 60 times a second.
  let run = 0;           // readings in the current solid run
  let linked = false;    // a link leads to that run
  let joinable = false;  // lastX … lastColor: a reading a link may start from
  let lastX = 0, lastY = 0, lastFrac = 0, lastColor = null;
  // A canvas drops lines of no length, so a run of one reading needs a dot. It
  // gets one where a link meets it; alone it would be a speck.
  const dot = () => { if (offChart(lastFrac) === 0) ctx.lineTo(lastX + 0.01, lastY); };
  const endRun = () => { if (run === 1 && linked) dot(); };
  const link = (px, py, frac) => {
    if (!crossesChart(lastFrac, frac)) return;
    if (run === 1 && !linked) { startRun(lastX, lastY, lastColor, 1); dot(); }
    links.push(lastX, lastY, px, py, lastColor);
  };

  let open = false; // the newest point belongs to the run
  for (let i = 0; i < data.length; i++) {
    const pt = data[i];
    if (!isReading(pt)) {
      if (open) endRun();
      open = false;
      if (!pt.held) joinable = false;
      continue;
    }
    const { frac, color } = pointAt(i), px = x(pt.time), py = y(frac);
    if (open) {
      const drawn = crossesChart(lastFrac, frac);
      if (drawn) ctx.lineTo(px, py);
      if (!drawn || color !== path) startRun(px, py, color, 1);
      run++;
    } else {
      if (joinable) link(px, py, frac);
      startRun(px, py, color, 1);
      linked = joinable;
      run = 1;
    }
    open = joinable = true; lastX = px; lastY = py; lastFrac = frac; lastColor = color;
  }
  if (joinable && end?.joins) {
    const px = x(end.time), py = y(end.frac);
    if (!open) link(px, py, end.frac);
    else { if (crossesChart(lastFrac, end.frac)) ctx.lineTo(px, py); run++; }
  }
  if (open) endRun();
  if (path !== null) ctx.stroke();

  if (links.length > 0) {
    ctx.lineCap = "butt";
    path = null;
    for (let i = 0; i < links.length; i += 5) {
      startRun(links[i], links[i + 1], links[i + 4], LINK_ALPHA);
      ctx.lineTo(links[i + 2], links[i + 3]);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

// A new piece of line gets the dot once it is this long: a stray mark of a few
// points (half the pitch, a click) does not pull it away from the voice.
export const DOT_AFTER_MS = 75;

/** The dot: on the reading the next frame will bring, else on the newest one,
 *  for `maxAgeMs`; on the piece before while a new one is still too short.
 *  -> { time, pitch, index } or null */
export function dotPoint(data, end, now, maxAgeMs = 500) {
  let last = true; // the piece the line ends with
  for (let i = data.length - 1; i >= 0 && now - data[i].time < maxAgeMs; i--) {
    if (!isReading(data[i])) { last &&= data[i].held === true; continue; }
    let from = i;
    while (from > 0 && data[from - 1].voiced && data[from - 1].pitch !== null && data[from - 1].own !== false) from--;
    if (data[i].time - data[from].time >= DOT_AFTER_MS) {
      const { time, pitch } = last && end?.joins ? end : data[i];
      return { time, pitch, index: i };
    }
    last = false;
    i = from;
  }
  return null;
}
