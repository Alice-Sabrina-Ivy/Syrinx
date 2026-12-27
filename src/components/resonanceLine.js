// resonanceLine.js — how a resonance line is drawn: live (ResonanceTrace.jsx)
// and of the last minute (LastMinute.jsx).

// A pause longer than this between ticks (a throttled background tab) breaks
// the line instead of joining across it.
const MAX_JOIN_MS = 600;

/** points: { time, x (axis fraction, null = none), opacity, apart (no stroke to it: resonanceTraceModel.js) } in time order; x(time) / y(frac) -> canvas pixels. */
export function drawResonanceLine(ctx, points, color, { x, y, dpr }) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5 * dpr;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  // Each step takes the newer point's opacity (the thumb's at that tick);
  // a run of steps with one opacity is one path, so dimmed runs do not
  // bead where round caps overlap.
  let prev = null, runAlpha = null;
  const endRun = () => { if (runAlpha !== null) { ctx.globalAlpha = runAlpha; ctx.stroke(); runAlpha = null; } };
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    if (p.x === null) { endRun(); prev = null; continue; }
    if (prev && !p.apart && p.time - prev.time <= MAX_JOIN_MS) {
      if (runAlpha !== p.opacity) {
        endRun();
        ctx.beginPath();
        ctx.moveTo(x(prev.time), y(prev.x));
        runAlpha = p.opacity;
      }
      ctx.lineTo(x(p.time), y(p.x));
    } else {
      endRun();
    }
    prev = p;
  }
  endRun();
  ctx.globalAlpha = 1;
}
