// LivePitch.jsx — the pitch of a turn while it is spoken: the line grows under the voice, the newest moment glows. Drawn on a canvas, without a render.
import { useEffect, useRef } from "react";
import { PITCH_AXIS_RANGE } from "../../utils/constants.js";
import { createPitchAxis } from "../../utils/pitchAxis.js";
import { SHELL } from "../text.js";
import { calm, eachFrame } from "./frames.js";
import { gridOf, pieces } from "./lines.js";
import { useSize } from "./useSize.js";

const SPAN_S = 9, axis = createPitchAxis(PITCH_AXIS_RANGE);

/** turn: contract.js Turn, or null (an empty chart); label: what it shows, for a screen reader */
export function LivePitch({ turn, label }) {
  const [box, { w, h, rem }] = useSize(), canvas = useRef(null);
  useEffect(() => {
    if (!w || !h) return undefined;
    const c = canvas.current, g = c.getContext("2d"), dpr = window.devicePixelRatio || 1, css = getComputedStyle(c), color = css.color, faint = css.borderTopColor, words = css.outlineColor;
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); g.scale(dpr, dpr);
    const left = 2.4 * rem, right = w - 1.1 * rem, top = 1.9 * rem, bottom = h - 0.8 * rem, y = (hz) => bottom - axis.frac(hz) * (bottom - top), grid = gridOf(axis, y, 2.2 * rem);
    const head = right - 0.8 * rem, pxPerS = (head - left) / SPAN_S, still = calm();
    let state = null, changed = 0, glow = 0;
    function draw(now) {
      const next = turn?.getState();
      if (next !== state) { state = next; changed = now; }
      g.clearRect(0, 0, w, h);
      g.font = `${0.8 * rem}px system-ui, sans-serif`; g.textAlign = "right"; g.textBaseline = "middle"; g.lineWidth = 1;
      g.fillStyle = words; g.fillText(SHELL.unit, left - 0.5 * rem, 1.05 * rem);
      for (const hz of grid) { g.strokeStyle = faint; g.beginPath(); g.moveTo(left, Math.round(y(hz)) + 0.5); g.lineTo(right, Math.round(y(hz)) + 0.5); g.stroke(); g.fillStyle = words; g.fillText(hz, left - 0.5 * rem, y(hz)); }
      if (!state) return;
      const t = state.seconds + (state.phase === "over" ? 0 : Math.min(0.1, (now - changed) / 1000)); // between two posts the line goes on
      const first = still ? SPAN_S * Math.floor(t / SPAN_S) : Math.max(0, t - SPAN_S), x = (s) => left + (s - first) * pxPerS;
      g.save(); g.beginPath(); g.rect(left, 0, right - left, h); g.clip();
      g.strokeStyle = color; g.lineWidth = 0.17 * rem; g.lineCap = g.lineJoin = "round";
      let from = state.pts.length; while (from > 0 && state.pts[from - 1].t >= first - 0.1) from--;
      for (const piece of pieces(state.pts.slice(from))) { g.beginPath(); for (const p of piece) { if (axis.frac(p.hz) < 0 || axis.frac(p.hz) > 1) g.moveTo(x(p.t), y(p.hz)); else g.lineTo(x(p.t), y(p.hz)); } g.stroke(); }
      const tip = state.point; glow += ((tip ? 1 : 0) - glow) * 0.25;
      if (tip && axis.frac(tip.hz) >= 0 && axis.frac(tip.hz) <= 1) {
        for (const [r, a] of [[0.75, 0.16], [0.5, 0.25], [0.28, 1]]) { g.globalAlpha = a * glow; g.fillStyle = color; g.beginPath(); g.arc(x(tip.t), y(tip.hz), r * rem, 0, 2 * Math.PI); g.fill(); }
        g.globalAlpha = 1;
      }
      g.restore();
    }
    if (!turn) { draw(0); return undefined; }
    return eachFrame(draw);
  }, [turn, w, h, rem]);
  return <div className="tr-live" ref={box} role="img" aria-label={label}><canvas ref={canvas} /></div>;
}
