// ResonanceTrace.jsx — scrolling canvas of the resonance cue (last 15 s),
// the Dashboard graph's "Resonance" view (2026-12-13).
//
// It draws what the cue strip's resonance thumb showed at each 4 Hz tick and new reading
// (resonanceTraceModel.js): the line where the thumb was, dimmed where the
// thumb was dimmed, gaps where it showed none. Behind it, on the same axis as
// the meter (darker at the bottom, brighter at the top): the typical men's and
// women's bands as soft fills, the direction's target as the pitch graph's
// dashed band, and the session start as a dashed line. Neutral colours only:
// like the meter, resonance is never judged.
//
// Canvas plumbing as in PitchTrace.jsx (main-thread rules,
// measurements/main-thread-cpu-2026-10-08.md): geometry once per size, the
// DPR compared per draw, the static layer cached, redraws scheduled by
// traceRedrawScheduler.js (an animation-frame loop capped at ~60 Hz while
// points with a position arrive, ~100 ms redraws otherwise).
//
// `row` (LineMeterRows.jsx): without frame and background, the plot placed by
// row.pad, the bands running on to the meter at its right (whose labels name
// them), "brighter" / "start" / "darker" in the left gutter; redrawn together
// with the pitch row's graph (row.redraw).

import { useRef, useEffect } from "react";
import { COLORS, PITCH_TRACE_SECONDS } from "../utils/constants";
import { timeLabelAlign } from "./pitchLine";
import { drawResonanceLine } from "./resonanceLine";
import { createTraceRedrawScheduler } from "./traceRedrawScheduler";

// The meter's band fills (neutral-400), lighter than the meter's 24 % / 13 %:
// across the whole plot the men's band at 24 % outweighed the line.
const MEN_FILL = "rgba(163, 163, 163, 0.14)";
const WOMEN_FILL = "rgba(163, 163, 163, 0.08)";
const START_STROKE = "rgba(196, 181, 253, 0.55)"; // neutralTrace, dimmed
const START_TEXT = "rgba(196, 181, 253, 0.8)"; // 7:1; the line's 0.55 is 3.8:1
const WORD_PX = 11;
const PAD = { left: 48, right: 28, top: 8, bottom: 24, run: 0 };

export function ResonanceTrace({ trace, row = null }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container || !trace) return undefined;
    const ctx = canvas.getContext("2d");
    const traceMs = PITCH_TRACE_SECONDS * 1000;
    const pad = row?.pad ?? PAD;
    let geo = null;
    const staticCanvas = document.createElement("canvas");
    const sctx = staticCanvas.getContext("2d");
    let drawn = null; // what the static layer shows
    let empty = false; // the last draw had no line
    let news = true; // a new point or meta since the last draw
    let drawnAt = -Infinity;

    function measure() {
      const dpr = window.devicePixelRatio || 1;
      const rect = container.getBoundingClientRect();
      const bw = Math.round(rect.width * dpr), bh = Math.round(rect.height * dpr);
      if (bw > 0 && bh > 0 && (canvas.width !== bw || canvas.height !== bh)) {
        canvas.width = bw;
        canvas.height = bh;
      }
      const w = canvas.width, h = canvas.height;
      geo = { dpr, w, h, plotLeft: pad.left * dpr, plotRight: w - pad.right * dpr, plotTop: pad.top * dpr, plotBottom: h - pad.bottom * dpr, lineRight: w - (pad.right - pad.run) * dpr };
    }
    // Axis fraction (0 darker … 1 brighter) -> y.
    const fracToY = (f) => geo.plotBottom - f * (geo.plotBottom - geo.plotTop);
    const timeToX = (t, now) => geo.plotLeft + (1 - (now - t) / traceMs) * (geo.plotRight - geo.plotLeft);

    function drawStatic(meta) {
      const { dpr, w, h, plotLeft, plotTop, plotBottom, lineRight } = geo;
      staticCanvas.width = w;
      staticCanvas.height = h;
      const c = sctx;
      c.clearRect(0, 0, w, h);
      if (!row) {
        c.fillStyle = "rgba(10, 10, 10, 0.95)";
        c.fillRect(0, 0, w, h);
      }

      const { bands, highlight } = meta;
      const fillBand = (b, style) => {
        const y0 = fracToY(b.x1), y1 = fracToY(b.x0);
        c.fillStyle = style;
        c.fillRect(plotLeft, y0, lineRight - plotLeft, y1 - y0);
      };
      if (bands) {
        fillBand(bands.men, MEN_FILL);
        fillBand(bands.women, WOMEN_FILL);
      }
      if (highlight) {
        const top = fracToY(highlight.x1), bottom = fracToY(highlight.x0);
        c.fillStyle = highlight.style.fill;
        c.fillRect(plotLeft, top, lineRight - plotLeft, bottom - top);
        c.strokeStyle = highlight.style.stroke;
        c.lineWidth = 1;
        c.setLineDash([4 * dpr, 4 * dpr]);
        c.beginPath();
        c.moveTo(plotLeft, top); c.lineTo(lineRight, top);
        c.moveTo(plotLeft, bottom); c.lineTo(lineRight, bottom);
        c.stroke();
        c.setLineDash([]);
      }

      // Left gutter: the ends' words, and the bands' names at their typical
      // speaker (in a row the meter has those). Never in the plot, where the
      // line and the start's would run through them (2026-12-22).
      c.font = `${WORD_PX * dpr}px system-ui`;
      c.fillStyle = COLORS.gridLabel;
      c.textAlign = "right";
      c.textBaseline = "middle";
      const line = (WORD_PX + 2) * dpr, high = row ? plotTop : plotTop + line / 2, low = row ? plotBottom : plotBottom - line / 2;
      c.fillText("brighter", plotLeft - 6 * dpr, high);
      c.fillText("darker", plotLeft - 6 * dpr, low);
      if (!row && bands && low - high >= 3 * line) {
        const women = Math.max(high + line, Math.min(low - 2 * line, fracToY(bands.women.xm)));
        c.fillText("women", plotLeft - 6 * dpr, women);
        c.fillText("men", plotLeft - 6 * dpr, Math.max(women + line, Math.min(low - line, fracToY(bands.men.xm))));
      }

      c.textBaseline = "top";
      for (let sec = 0; sec <= PITCH_TRACE_SECONDS; sec += 5) {
        const x = timeToX(-sec * 1000, 0);
        if (x < plotLeft - 5 * dpr) continue;
        c.textAlign = timeLabelAlign(sec, row);
        c.fillText(sec === 0 ? "now" : `-${sec}s`, x, plotBottom + 4 * dpr);
      }
    }

    function draw() {
      if (!geo || geo.dpr !== (window.devicePixelRatio || 1)) measure();
      const { dpr, w, h, plotLeft, plotRight, plotTop, plotBottom } = geo;
      const now = performance.now();
      const meta = trace.meta();
      // (bands and highlight are replaced only when they change: useResonanceTraceFeed.js)
      const same = drawn !== null && drawn.geo === geo && drawn.meta.bands === meta.bands && drawn.meta.highlight === meta.highlight;
      const nothing = !trace.visibleAt(now);
      // Beside the pitch graph a frame often comes for that one's data: with
      // no news here, wait until the line has moved by a pixel (none: until
      // there is one).
      const moved = ((now - drawnAt) / traceMs) * (plotRight - plotLeft);
      if (row && same && !news && (empty ? nothing : moved < 1)) return;
      if (!same) drawStatic(meta);
      drawn = { geo, meta };
      empty = nothing;
      news = false;
      drawnAt = now;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(staticCanvas, 0, 0);

      // Start: where the header's "brighter / darker than your start" counts
      // from. Its name stands at the line's right end, outside the plot, where
      // no word or line can meet it (2026-12-21).
      if (meta.startX != null) {
        const y = fracToY(meta.startX);
        ctx.strokeStyle = START_STROKE;
        ctx.lineWidth = 1.5 * dpr;
        ctx.setLineDash([6 * dpr, 4 * dpr]);
        ctx.beginPath();
        ctx.moveTo(plotLeft, y); ctx.lineTo(plotRight, y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = `${10 * dpr}px system-ui`;
        ctx.fillStyle = START_TEXT;
        ctx.textBaseline = "middle";
        if (row) {
          ctx.textAlign = "right";
          const apart = (WORD_PX + 2) * dpr; // clear of "brighter" and "darker"
          ctx.fillText("start", plotLeft - 6 * dpr, Math.max(plotTop + apart, Math.min(plotBottom - apart, y)));
        } else {
          ctx.textAlign = "left";
          ctx.fillText("start", plotRight + 6 * dpr, Math.min(y, plotBottom - 4 * dpr));
        }
      }

      ctx.save();
      ctx.beginPath();
      const half = 1.5 * dpr; // a line at an end of the scale keeps its full width
      ctx.rect(plotLeft, plotTop - half, plotRight - plotLeft + half, plotBottom - plotTop + 2 * half);
      ctx.clip();

      drawResonanceLine(ctx, trace.points, COLORS.neutralTrace, { x: (t) => timeToX(t, now), y: fracToY, dpr });
      ctx.restore();

      // The thumb now: a dot at the newest point while it is fresh. Outside
      // the clip, so it is whole at the ends of the scale too.
      const last = trace.points.at(-1);
      if (last && last.x !== null && now - last.time < 500) {
        const x = timeToX(last.time, now), y = fracToY(last.x);
        ctx.globalAlpha = last.opacity;
        ctx.beginPath();
        ctx.arc(x, y, 5 * dpr, 0, Math.PI * 2);
        ctx.fillStyle = COLORS.neutralTrace;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }

    const scheduler = row?.redraw.join(draw) ?? createTraceRedrawScheduler({ draw });
    const unsubscribe = trace.subscribe(() => { news = true; scheduler.notify(); });
    const observer = new ResizeObserver(() => { geo = null; scheduler.request(); });
    observer.observe(container);
    scheduler.request();
    return () => {
      scheduler.stop();
      unsubscribe();
      observer.disconnect();
    };
  }, [trace, row]);

  return (
    <div ref={containerRef} className={`relative h-full min-h-0 ${row ? "" : "rounded-xl overflow-hidden border border-neutral-800"}`}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Resonance over the last 15 seconds, darker at the bottom, brighter at the top"
        className="absolute inset-0 w-full h-full"
        data-resonance-trace=""
      />
    </div>
  );
}
