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

import { useRef, useEffect } from "react";
import { COLORS, PITCH_TRACE_SECONDS } from "../utils/constants";
import { createTraceRedrawScheduler } from "./traceRedrawScheduler";

// The meter's band fills (neutral-400), lighter than the meter's 24 % / 13 %:
// across the whole plot the men's band at 24 % outweighed the line.
const MEN_FILL = "rgba(163, 163, 163, 0.14)";
const WOMEN_FILL = "rgba(163, 163, 163, 0.08)";
const START_STROKE = "rgba(196, 181, 253, 0.55)"; // neutralTrace, dimmed
export const NET_STROKE = "#fbbf24"; // test branch: the learned readout's line
// A pause longer than this between ticks (a throttled background tab) breaks
// the line instead of joining across it.
const MAX_JOIN_MS = 600;

export function ResonanceTrace({ trace }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container || !trace) return undefined;
    const ctx = canvas.getContext("2d");
    const traceMs = PITCH_TRACE_SECONDS * 1000;
    const pad = { left: 48, right: 28, top: 8, bottom: 24 };
    let geo = null;
    const staticCanvas = document.createElement("canvas");
    const sctx = staticCanvas.getContext("2d");
    let staticKey = null;

    function measure() {
      const dpr = window.devicePixelRatio || 1;
      const rect = container.getBoundingClientRect();
      const bw = Math.round(rect.width * dpr), bh = Math.round(rect.height * dpr);
      if (bw > 0 && bh > 0 && (canvas.width !== bw || canvas.height !== bh)) {
        canvas.width = bw;
        canvas.height = bh;
      }
      const w = canvas.width, h = canvas.height;
      geo = { dpr, w, h, plotLeft: pad.left * dpr, plotRight: w - pad.right * dpr, plotTop: pad.top * dpr, plotBottom: h - pad.bottom * dpr };
    }
    // Axis fraction (0 darker … 1 brighter) -> y.
    const fracToY = (f) => geo.plotBottom - f * (geo.plotBottom - geo.plotTop);
    const timeToX = (t, now) => geo.plotLeft + (1 - (now - t) / traceMs) * (geo.plotRight - geo.plotLeft);

    function drawStatic(meta) {
      const { dpr, w, h, plotLeft, plotRight, plotTop, plotBottom } = geo;
      staticCanvas.width = w;
      staticCanvas.height = h;
      const c = sctx;
      c.clearRect(0, 0, w, h);
      c.fillStyle = "rgba(10, 10, 10, 0.95)";
      c.fillRect(0, 0, w, h);

      const { bands, highlight } = meta;
      const fillBand = (b, style) => {
        const y0 = fracToY(b.x1), y1 = fracToY(b.x0);
        c.fillStyle = style;
        c.fillRect(plotLeft, y0, plotRight - plotLeft, y1 - y0);
      };
      if (bands) {
        fillBand(bands.men, MEN_FILL);
        fillBand(bands.women, WOMEN_FILL);
      }
      if (highlight) {
        const top = fracToY(highlight.x1), bottom = fracToY(highlight.x0);
        c.fillStyle = COLORS.targetBand;
        c.fillRect(plotLeft, top, plotRight - plotLeft, bottom - top);
        c.strokeStyle = COLORS.targetBandBorder;
        c.lineWidth = 1;
        c.setLineDash([4 * dpr, 4 * dpr]);
        c.beginPath();
        c.moveTo(plotLeft, top); c.lineTo(plotRight, top);
        c.moveTo(plotLeft, bottom); c.lineTo(plotRight, bottom);
        c.stroke();
        c.setLineDash([]);
      }

      // Left gutter: the bands' names at their typical speaker; the ends'
      // words in the plot's corners.
      c.font = `${11 * dpr}px system-ui`;
      c.fillStyle = COLORS.gridLabel;
      c.textAlign = "right";
      c.textBaseline = "middle";
      if (bands) {
        c.fillText("women", plotLeft - 6 * dpr, fracToY(bands.women.xm));
        c.fillText("men", plotLeft - 6 * dpr, fracToY(bands.men.xm));
      }
      c.textAlign = "left";
      c.textBaseline = "top";
      c.fillText("brighter", plotLeft + 6 * dpr, plotTop + 3 * dpr);
      c.textBaseline = "bottom";
      c.fillText("darker", plotLeft + 6 * dpr, plotBottom - 3 * dpr);

      c.textAlign = "center";
      c.textBaseline = "top";
      for (let sec = 0; sec <= PITCH_TRACE_SECONDS; sec += 5) {
        const x = timeToX(-sec * 1000, 0);
        if (x < plotLeft - 5 * dpr) continue;
        c.fillText(sec === 0 ? "now" : `-${sec}s`, x, plotBottom + 4 * dpr);
      }
    }

    function draw() {
      if (!geo || geo.dpr !== (window.devicePixelRatio || 1)) measure();
      const { dpr, w, h, plotLeft, plotRight, plotTop, plotBottom } = geo;
      const now = performance.now();
      const meta = trace.meta();
      const key = `${w}x${h}@${dpr}:${JSON.stringify(meta.bands)}:${JSON.stringify(meta.highlight)}`;
      if (key !== staticKey) {
        staticKey = key;
        drawStatic(meta);
      }
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(staticCanvas, 0, 0);

      ctx.save();
      ctx.beginPath();
      ctx.rect(plotLeft, plotTop, plotRight - plotLeft, plotBottom - plotTop);
      ctx.clip();

      // Start: where the header's "brighter / darker than your start" counts from.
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
        ctx.fillStyle = START_STROKE;
        ctx.textAlign = "left";
        ctx.textBaseline = "bottom";
        ctx.fillText("start", plotLeft + 70 * dpr, y - 2 * dpr);
      }

      const line = (pts, color) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5 * dpr;
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        // Each step takes the newer point's opacity (the thumb's at that tick);
        // a run of steps with one opacity is one path, so dimmed runs do not
        // bead where round caps overlap.
        let prev = null, runAlpha = null;
        const endRun = () => { if (runAlpha !== null) { ctx.globalAlpha = runAlpha; ctx.stroke(); runAlpha = null; } };
        for (let i = 0; i < pts.length; i++) {
          const p = pts[i];
          if (p.x === null) { endRun(); prev = null; continue; }
          const x = timeToX(p.time, now), y = fracToY(p.x);
          if (prev && p.time - prev.time <= MAX_JOIN_MS) {
            if (runAlpha !== p.opacity) {
              endRun();
              ctx.beginPath();
              ctx.moveTo(timeToX(prev.time, now), fracToY(prev.x));
              runAlpha = p.opacity;
            }
            ctx.lineTo(x, y);
          } else {
            endRun();
          }
          prev = p;
        }
        endRun();
        ctx.globalAlpha = 1;

        // The thumb now: a dot at the newest point while it is fresh.
        const last = pts[pts.length - 1];
        if (last && last.x !== null && now - last.time < 500) {
          const x = timeToX(last.time, now), y = fracToY(last.x);
          ctx.globalAlpha = last.opacity;
          ctx.beginPath();
          ctx.arc(x, y, 5 * dpr, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      };
      line(trace.points, COLORS.neutralTrace);
      line(trace.net, NET_STROKE); // test branch: the learned readout
      ctx.restore();
    }

    const scheduler = createTraceRedrawScheduler({ draw });
    const unsubscribe = trace.subscribe(scheduler.notify);
    const observer = new ResizeObserver(() => { geo = null; scheduler.request(); });
    observer.observe(container);
    scheduler.request();
    return () => {
      scheduler.stop();
      unsubscribe();
      observer.disconnect();
    };
  }, [trace]);

  return (
    <div ref={containerRef} className="relative h-full min-h-0 rounded-xl overflow-hidden border border-neutral-800">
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
