// PitchTrace.jsx — Scrolling canvas pitch trace (last 15 seconds)
// With a target (the user's training direction): band drawn, and the line
// green where the pitch LEVEL (utils/pitchLevel.js: median of the last 1.5 s)
// and the point itself are inside the band, else neutral
// (trainingDirection.js pitchLineStatus): the bands are ranges of average
// speaking pitch, so a peak or a dip alone judges nothing.
// With no target ("Just exploring" / not chosen yet): no band, neutral
// line. Gaps during silence; where the detector heard no pitch for a moment
// the readings are joined at half strength (pitchLine.js). The vertical axis
// is logarithmic (utils/pitchAxis.js); a pitch outside it leaves the chart
// (pitchLine.js), and there is no dot for it.
// `row` (LineMeterRows.jsx): the graph without its frame and background, its
// plot placed by row.pad and its lines running on to the meter at its right,
// redrawn together with the other row's graph (row.redraw).
// `judge` false (the guided exercises' glide cards): the band is drawn, but
// the line stays neutral: nothing is judged while the voice glides through it.

import { useRef, useEffect } from "react";
import {
  PITCH_TRACE_SECONDS,
  COLORS,
  statusColor,
} from "../utils/constants";
import { pitchLineStatus, bandForDisplay } from "../utils/trainingDirection";
import { offChart } from "../utils/pitchAxis";
import { pitchLevelAt } from "../utils/pitchLevel";
import { EXCURSION_SEMI } from "../audio/pitchPaintGate";
import { DIAG_ENABLED, noteTraceDraw } from "../diag/diag";
import { DOT_ROOM, dotPoint, drawPitchGrid, drawPitchLine, LINE_WIDTH, timeLabelAlign } from "./pitchLine";
import { usePitchScale } from "./pitchScale";
import { createTraceRedrawScheduler } from "./traceRedrawScheduler";

// The page clock (what the trace used before traceNow existed; the
// fixed-input render check passes no traceNow).
const pageNow = () => performance.timeOrigin + performance.now();
const HOP_MS = 25; // between two points
// Room for the Y-axis labels on the left and "now" on the right.
const PAD = { left: 48, right: 28, top: 8, bottom: 24, run: 0 };
export function PitchTrace({
  pitchTraceRef,
  // The next point, when it is already certain (audio/earlyTip.js): drawn
  // between the newest point and "now" until the real one replaces it.
  pitchTipRef = null,
  subscribeTrace = null,
  // The clock the points are stamped on (useAudioPipeline traceNow: the
  // page clock shifted onto the DSP worker's — they differ after a phone
  // has slept, audio/traceClock.js).
  traceNow = pageNow,
  voiced,
  holding,
  pitchLevel = null,
  target = null,
  row = null,
  judge = true,
}) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  // Read by the rAF loop each frame, so a change of direction or of the pitch
  // range mid-session repaints on the next frame without tearing the
  // loop down. Synced post-render (refs must not be written during render).
  const targetRef = useRef(target);
  const { axis } = usePitchScale();
  const axisRef = useRef(axis);
  // Redraw request of the drawing effect (such a change repaints at
  // once even if no data is arriving).
  const redrawRef = useRef(null);
  useEffect(() => { targetRef.current = target; axisRef.current = axis; redrawRef.current?.(); }, [target, axis]);
  const judgeRef = useRef(judge);
  useEffect(() => { judgeRef.current = judge; redrawRef.current?.(); }, [judge]);
  // Whether the readouts show a pitch now (the same props as the cue strip's
  // Pitch meter): the glow dot at "now" is drawn only then. The hook clears
  // the level at once when the paint gate holds back an octave jump or the
  // voice gate hides a frame, while the last painted point is still < 500 ms
  // old — the glow then showed a live pitch beside "— Hz" for 0.2–0.45 s
  // (2026-10-26 review, measurements/twin-columns-review-2026-10-26.md).
  const showsPitchRef = useRef(false);
  useEffect(() => { showsPitchRef.current = (voiced || holding) && pitchLevel != null; }, [voiced, holding, pitchLevel]);

  // Sizing + drawing in one effect (main-thread pass 2026-10-08,
  // measurements/main-thread-cpu-2026-10-08.md). The backing store follows
  // the container (ResizeObserver) and the device pixel ratio, compared with
  // the measured one on every draw (a property read, no layout): dragging the
  // window between monitors can change devicePixelRatio WITHOUT firing
  // ResizeObserver, and a DPR-only change under Chrome's emulation fires no
  // event at all (no resize, resolution media query or device-pixel-box
  // observation; review of 3297f9f, §3 F2) — no layout read per frame. What
  // does not move with time (background, grid, labels, target band) is drawn
  // once into an offscreen canvas and copied each frame; the plot geometry is
  // computed once per size, not per point (canvas.width is a DOM read). With `subscribeTrace` (the hook's
  // append notification) the redraw is scheduled by traceRedrawScheduler.js:
  // while data arrives an animation-frame loop capped at ~60 Hz (at most one
  // draw per 15 ms of frame timestamp: every 60 Hz frame; a stalled feed
  // keeps scrolling), ~100 ms redraws once data has stopped for 1 s
  // (measurements/phone-cpu-2026-10-12.md §4, §7: adopted over one draw per
  // appended point for smoother scrolling on 40 ms-buffer phones). Without a
  // notifier, an uncapped rAF loop.
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return undefined;
    const ctx = canvas.getContext("2d");
    let animId;
    let lastTargetAttr = null;
    // Diag only: paint latency + redraw cadence (noteTraceDraw).
    let diagLastNow = null, diagLastPointTime = -Infinity;
    // frameTs / skipped: the frame timestamp the redraw scheduler's gate
    // compared and the frame callbacks since the previous draw that drew
    // nothing (undefined without the scheduler).
    const diagNote = (now, data, plotCssW, frameTs, skipped) => {
      let newest = null;
      for (let i = data.length - 1; i >= 0; i--) {
        if (data[i].voiced && data[i].pitch !== null) { newest = data[i].time; break; }
      }
      const fresh = newest !== null && newest > diagLastPointTime ? newest : null;
      if (fresh !== null) diagLastPointTime = fresh;
      const step = diagLastNow === null ? null : ((now - diagLastNow) * plotCssW) / (PITCH_TRACE_SECONDS * 1000);
      diagLastNow = now;
      const frameEpoch = typeof frameTs === "number" ? performance.timeOrigin + frameTs + (traceNow() - pageNow()) : null;
      noteTraceDraw(traceNow(), fresh, step, frameEpoch, typeof skipped === "number" ? skipped : null);
    };
    // Height (on one axis) and pitch level per trace point, taken once — the level is the
    // hook's own (pt.level, the one the readouts have; from the points before
    // it where a point has none) — so a point's colour never changes as it
    // scrolls, except with the target. Points are objects the hook appends and
    // trims.
    const looks = new WeakMap();
    const lookAt = (data, i, target, axis) => {
      const pt = data[i];
      let look = looks.get(pt);
      if (look === undefined) {
        look = { axis: null, frac: 0, level: pt.level === undefined ? pitchLevelAt(data, pt.time, undefined, i) : pt.level, target: undefined, color: null };
        looks.set(pt, look);
      }
      if (look.axis !== axis) {
        look.axis = axis;
        look.frac = axis.frac(pt.pitch);
      }
      if (look.target !== target) {
        look.target = target;
        look.color = statusColor(pitchLineStatus(look.level, pt.pitch, target, "band"));
      }
      return look;
    };

    const traceMs = PITCH_TRACE_SECONDS * 1000;
    const pad = row?.pad ?? PAD;

    // Geometry of the current backing store; null = measure on next draw.
    let geo = null;
    // Static layer (background, grid, labels, band), keyed by size, range and band.
    const staticCanvas = document.createElement("canvas");
    const sctx = staticCanvas.getContext("2d");
    let staticKey = null, staticAxis = null;

    function measure() {
      const dpr = window.devicePixelRatio || 1;
      const rect = container.getBoundingClientRect();
      const bw = Math.round(rect.width * dpr), bh = Math.round(rect.height * dpr);
      if (bw > 0 && bh > 0 && (canvas.width !== bw || canvas.height !== bh)) {
        canvas.width = bw;
        canvas.height = bh;
      }
      const w = canvas.width, h = canvas.height;
      geo = {
        dpr, w, h,
        plotLeft: pad.left * dpr,
        plotRight: w - pad.right * dpr,
        plotTop: pad.top * dpr,
        plotBottom: h - pad.bottom * dpr,
        lineRight: w - (pad.right - pad.run) * dpr, // where the grid and the band end
      };
    }

    function fracToY(frac) {
      return geo.plotBottom - frac * (geo.plotBottom - geo.plotTop);
    }
    function timeToX(t, now) {
      const age = now - t;
      const frac = 1 - age / traceMs;
      return geo.plotLeft + frac * (geo.plotRight - geo.plotLeft);
    }

    function drawStatic(axis, band) {
      const { dpr, w, h, plotLeft, plotTop, plotBottom, lineRight } = geo;
      staticCanvas.width = w;
      staticCanvas.height = h;
      const c = sctx;
      c.clearRect(0, 0, w, h);

      // Background
      if (!row) {
        c.fillStyle = "rgba(10, 10, 10, 0.95)";
        c.fillRect(0, 0, w, h);
      }

      // Grid lines + labels
      drawPitchGrid(c, { axis, left: plotLeft, right: lineRight, top: plotTop, bottom: plotBottom, font: 11 * dpr, labelGap: 6 * dpr });

      // Time labels (their x does not depend on the clock)
      c.textBaseline = "top";
      for (let sec = 0; sec <= PITCH_TRACE_SECONDS; sec += 5) {
        const x = timeToX(-sec * 1000, 0);
        if (x < plotLeft - 5 * dpr) continue;
        c.fillStyle = COLORS.gridLabel;
        c.textAlign = timeLabelAlign(sec, row);
        c.fillText(sec === 0 ? "now" : `-${sec}s`, x, plotBottom + 4 * dpr);
      }

      if (band) {
        const bandTop = fracToY(axis.frac(band.high));
        const bandBottom = fracToY(axis.frac(band.low));
        c.fillStyle = COLORS.targetBand;
        c.fillRect(plotLeft, bandTop, lineRight - plotLeft, bandBottom - bandTop);

        // Target band borders
        c.strokeStyle = COLORS.targetBandBorder;
        c.lineWidth = 1;
        c.setLineDash([4 * dpr, 4 * dpr]);
        c.beginPath();
        c.moveTo(plotLeft, bandTop);
        c.lineTo(lineRight, bandTop);
        c.moveTo(plotLeft, bandBottom);
        c.lineTo(lineRight, bandBottom);
        c.stroke();
        c.setLineDash([]);
      }
    }

    function draw(frameTs, skipped) {
      if (!geo || geo.dpr !== (window.devicePixelRatio || 1)) measure();
      const { dpr, w, h, plotLeft, plotRight, plotTop, plotBottom } = geo;
      const now = Math.round(traceNow());

      // Target band (none without a training-direction target)
      const target = targetRef.current, axis = axisRef.current;
      const band = bandForDisplay(target, axis);
      // The drawn target, mirrored to the DOM for assistive tech / checks
      // (written only when it changes).
      const targetAttr = band ? `${band.low}-${band.high}` : "none";
      if (targetAttr !== lastTargetAttr) {
        lastTargetAttr = targetAttr;
        canvas.dataset.target = targetAttr;
        canvas.setAttribute("aria-label", band
          ? `Pitch trace, target ${band.low} to ${band.high} Hz`
          : "Pitch trace, no target range");
      }
      const key = `${w}x${h}@${dpr}:${targetAttr}`;
      if (key !== staticKey || axis !== staticAxis) {
        if (axis !== staticAxis) canvas.dataset.range = `${axis.low}-${axis.high}`;
        staticKey = key;
        staticAxis = axis;
        drawStatic(axis, band);
      }

      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(staticCanvas, 0, 0);

      // Pitch trace line
      const data = pitchTraceRef.current;
      if (data.length < 2) {
        if (DIAG_ENABLED) diagNote(now, data, (plotRight - plotLeft) / dpr, frameTs, skipped);
        return;
      }

      // Clip the trace to the plot rectangle and half a line's width round it,
      // so that a pitch at an end of the scale is drawn whole; one beyond it
      // is cut off here.
      const half = (LINE_WIDTH / 2) * dpr;
      ctx.save();
      ctx.beginPath();
      ctx.rect(plotLeft, plotTop - half, plotRight - plotLeft + half, plotBottom - plotTop + 2 * half);
      ctx.clip();

      const judged = judgeRef.current ? target : null;
      // The tip: only the one that belongs to the newest point. It joins the
      // line unless the real point would start a new segment.
      const last = data[data.length - 1];
      const tip = pitchTipRef?.current?.after === last.time ? pitchTipRef.current : null;
      const end = tip && {
        time: Math.max(tip.after, Math.min(now, tip.after + HOP_MS)),
        pitch: tip.pitch,
        frac: axis.frac(tip.pitch),
        joins: last.voiced && last.pitch !== null && Math.abs(12 * Math.log2(tip.pitch / last.pitch)) < EXCURSION_SEMI,
      };
      drawPitchLine(ctx, { data, end, x: (t) => timeToX(t, now), y: fracToY, pointAt: (i) => lookAt(data, i, judged, axis), dpr });
      ctx.restore(); // end plot-rect clip

      // Current position glow dot: outside the clip, so it is whole at the
      // ends of the scale too. None for a pitch beyond them.
      const dot = showsPitchRef.current ? dotPoint(data, end, now) : null, dotFrac = dot && axis.frac(dot.pitch);
      if (dot && offChart(dotFrac) === 0) {
        const x = timeToX(dot.time, now);
        const y = fracToY(dotFrac);
        const { color } = lookAt(data, dot.index, judged, axis);

        ctx.beginPath();
        ctx.arc(x, y, 5 * dpr, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();

        // Glow
        ctx.beginPath();
        ctx.arc(x, y, DOT_ROOM * dpr, 0, Math.PI * 2);
        const grad = ctx.createRadialGradient(x, y, 2 * dpr, x, y, DOT_ROOM * dpr);
        grad.addColorStop(0, color);
        grad.addColorStop(1, "transparent");
        ctx.fillStyle = grad;
        ctx.fill();
      }

      if (DIAG_ENABLED) diagNote(now, data, (plotRight - plotLeft) / dpr, frameTs, skipped);
    }

    function loop() {
      draw();
      animId = requestAnimationFrame(loop);
    }
    const scheduler = subscribeTrace ? row?.redraw.join(draw) ?? createTraceRedrawScheduler({ draw }) : null;
    redrawRef.current = scheduler ? scheduler.request : null;
    const unsubscribe = scheduler ? subscribeTrace(scheduler.notify) : null;

    // Container size changes: re-measure on the next draw (a DPR change is
    // caught by draw() itself).
    const invalidate = () => { geo = null; scheduler?.request(); };
    const observer = new ResizeObserver(invalidate);
    observer.observe(container);

    if (scheduler) scheduler.request();
    else loop();
    return () => {
      cancelAnimationFrame(animId);
      scheduler?.stop();
      unsubscribe?.();
      redrawRef.current = null;
      observer.disconnect();
    };
  }, [pitchTraceRef, pitchTipRef, subscribeTrace, traceNow, row]);

  return (
    <div ref={containerRef} className={`relative h-full min-h-0 ${row ? "" : "rounded-xl overflow-hidden border border-neutral-800"}`}>
      <canvas ref={canvasRef} role="img" aria-label="Pitch trace" className="absolute inset-0 w-full h-full" />
    </div>
  );
}
