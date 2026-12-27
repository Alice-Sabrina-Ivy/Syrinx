// resonanceTraceModel.js — the last 15 s of what the cue strip's resonance
// thumb showed, for the Dashboard's resonance graph (ResonanceTrace.jsx).
//
// useResonanceTraceFeed pushes one point per 4 Hz tick and per new reading
// with the resonance column's state and value; a point's position and opacity are the thumb's own (axisPos with
// the vtln clamp, dotOpacity), so the graph and the meter never disagree: no
// thumb (warming, narrowband, paused …) = a gap, a dimmed thumb (settling /
// sustained) = a dimmed line. Without a voice, or where the network cannot read
// it, there is no point at all: the line ends, or goes on where it was after a
// consonant. The strip also sets the
// meta the graph draws behind the line — the typical bands, the direction's
// target outline and the start — as fractions of the resonance axis
// (0 = darker end, 1 = brighter end). Two readers can draw the line, each with
// a scale of its own (audio/resonanceReader.js): `reader` in the meta says whose
// the points and the bands are, and a change of it starts an empty graph.
//
// Time is the page clock (performance.now()), which ResonanceTrace draws
// with: one context, so no clock offset (cf. audio/traceClock.js).
//
// Listeners hear about a push only while a visible point is inside the
// window, so a Dashboard with nothing to show runs no animation-frame loop
// (traceRedrawScheduler.js falls back to ~100 ms redraws).

import { PITCH_TRACE_SECONDS } from "../utils/constants.js";
import { axisPos, dotOpacity } from "./cueStripModel.js";

export const RESONANCE_TRACE_MS = PITCH_TRACE_SECONDS * 1000;
/**
 * The network's line: a move of so many steps (of its own scale) or more within withinMs is another voice, no movement of one: the line ends before it
 * and begins after it (resonanceLine.js), as the pitch line does at a change of register. measurements/resonance-row-prereg-2026-12-22.md, 4
 */
export const APART = Object.freeze({ steps: 0.4, withinMs: 120 });
/** The newest point of the list has moved so far: no stroke to it, nor to those on the way. (A point is one object, here and in the last minute.) */
export function setApart(points, { steps, withinMs } = APART) {
  const p = points.at(-1);
  for (let j = points.length - 2; j >= 0 && points[j].x !== null && !points[j + 1].apart && p.time - points[j].time <= withinMs; j--) {
    if (Math.abs(p.value - points[j].value) >= steps) { for (let k = j + 1; k < points.length; k++) points[k].apart = true; return; }
  }
}

/**
 * The network's points wait while the row shows no value, up to waitMs, and are drawn where they belong once it does: the row hears of a voice from the
 * page's state, a little later than the values come. In a whisper the page now and then hears none, and the row shows nothing: then the graph does not
 * either. null: they do not wait. measurements/next-page-2026-12-24.md
 */
export const ROW_WAIT_MS = 400;
export function createRowGate(waitMs = ROW_WAIT_MS) {
  let waiting = [];
  /** shown: does the row show a value? points: { time, ... } that have come -> those to draw now */
  return (shown, now, points) => {
    if (waitMs === null) return points;
    waiting.push(...points);
    if (!shown) { waiting = waiting.filter((p) => p.time > now - waitMs); return []; }
    const out = waiting; waiting = [];
    return out;
  };
}

export function createResonanceTrace({ windowMs = RESONANCE_TRACE_MS } = {}) {
  const points = [];
  const listeners = new Set();
  let lastVisible = -Infinity;
  let meta = { reader: "earlier", bands: null, highlight: null, startX: null };
  const notify = () => { for (const fn of listeners) fn(); };
  return {
    points,
    windowMs,
    /** One tick: the resonance column's state, value (u), clamp, at time (ms, page clock). */
    push({ time, voiced = true, state, value, clamp = 0 }) {
      const opacity = dotOpacity(state);
      const pos = voiced && opacity !== null && value != null ? axisPos("resonance", value, { clamp }) : null;
      if (voiced) points.push(pos ? { time, x: pos.x, beyond: pos.beyond, opacity, value } : { time, x: null, beyond: 0, opacity: null });
      if (voiced && pos && meta.reader === "net") setApart(points);
      while (points.length && points[0].time < time - windowMs) points.shift();
      if (pos) lastVisible = time;
      if (time - lastVisible <= windowMs) notify();
    },
    /** bands: { men, women: { x0, x1, xm } } | null; highlight: { x0, x1 } | null; startX: number | null. */
    setMeta(next) {
      const reader = next.reader ?? "earlier";
      if (reader !== meta.reader) { points.length = 0; lastVisible = -Infinity; }
      const changed = reader !== meta.reader || next.bands !== meta.bands || next.highlight !== meta.highlight || next.startX !== meta.startX;
      meta = { reader, bands: next.bands ?? null, highlight: next.highlight ?? null, startX: next.startX ?? null };
      if (changed) notify();
    },
    meta: () => meta,
    /** Whether a point with a position is still inside the window. */
    visibleAt: (now) => now - lastVisible <= windowMs,
    subscribe(fn) { listeners.add(fn); return () => { listeners.delete(fn); }; },
    clear() { points.length = 0; lastVisible = -Infinity; notify(); },
  };
}
