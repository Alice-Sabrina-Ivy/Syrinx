// resonanceTraceModel.js — the last 15 s of what the cue strip's resonance
// thumb showed, for the Dashboard's resonance graph (ResonanceTrace.jsx).
//
// useResonanceTraceFeed pushes one point per 4 Hz tick and per new reading
// with the resonance column's state and value; a point's position and opacity are the thumb's own (axisPos with
// the vtln clamp, dotOpacity), so the graph and the meter never disagree: no
// thumb (idle, warming, narrowband, paused …) = a gap, a dimmed thumb
// (holding / settling / sustained) = a dimmed line. The strip also sets the
// meta the graph draws behind the line — the typical bands, the direction's
// target outline and the start — as fractions of the resonance axis
// (0 = darker end, 1 = brighter end).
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

export function createResonanceTrace({ windowMs = RESONANCE_TRACE_MS } = {}) {
  const points = [];
  const net = []; // test branch: the learned readout's line { time, x, opacity }
  const listeners = new Set();
  let lastVisible = -Infinity;
  let meta = { bands: null, highlight: null, startX: null };
  const notify = () => { for (const fn of listeners) fn(); };
  return {
    points,
    net,
    windowMs,
    /** One tick: the resonance column's state, value (u), clamp, at time (ms, page clock). */
    push({ time, state, value, clamp = 0 }) {
      const opacity = dotOpacity(state);
      const pos = opacity !== null && value != null ? axisPos("resonance", value, { clamp }) : null;
      points.push(pos ? { time, x: pos.x, beyond: pos.beyond, opacity } : { time, x: null, beyond: 0, opacity: null });
      while (points.length && points[0].time < time - windowMs) points.shift();
      if (pos) lastVisible = time;
      if (time - lastVisible <= windowMs) notify();
    },
    /** One value of the learned readout (u), opacity null = no line. */
    pushNet({ time, value, opacity }) {
      const pos = opacity !== null && value != null ? axisPos("resonance", value, { clamp: 0 }) : null;
      net.push({ time, x: pos ? pos.x : null, opacity });
      while (net.length && net[0].time < time - windowMs) net.shift();
      if (pos) lastVisible = time;
      if (time - lastVisible <= windowMs) notify();
    },
    /** bands: { men, women: { x0, x1, xm } } | null; highlight: { x0, x1 } | null; startX: number | null. */
    setMeta(next) {
      const changed = next.bands !== meta.bands || next.highlight !== meta.highlight || next.startX !== meta.startX;
      meta = { bands: next.bands ?? null, highlight: next.highlight ?? null, startX: next.startX ?? null };
      if (changed) notify();
    },
    meta: () => meta,
    subscribe(fn) { listeners.add(fn); return () => { listeners.delete(fn); }; },
    clear() { points.length = 0; net.length = 0; lastVisible = -Infinity; notify(); },
  };
}
