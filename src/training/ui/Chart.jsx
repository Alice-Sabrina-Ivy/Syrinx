// Chart.jsx — takes beside each other, each from its first sound on, and where their middles lie, at the right end. What plays has a dot on its line.
import { useEffect, useRef } from "react";
import { createPitchAxis } from "../../utils/pitchAxis.js";
import { player } from "../player.js";
import { SHELL } from "../text.js";
import { eachFrame } from "./frames.js";
import { stepOf } from "../pitchStep.js";
import { ends, gridOf, middleHz, pieces, spread } from "./lines.js";
import { useSize } from "./useSize.js";
import { useStore } from "./useStore.js";

const SPECK_S = 0.0625; // less is no line
const path = (points, x, y) => points.map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)} ${y(p.hz).toFixed(1)}`).join("");
const smooth = (piece) => piece.map((p, i) => ({ t: p.t, hz: middleHz(piece.slice(Math.max(0, i - 2), i + 3)) }));

/**
 * lines: [{ name (player.js), kind: "usual" | "example" | "try", pts, from, to, long: a middle line already }], the first one lowest;
 * marks: [{ kind, hz, text }] at the right; level: marks also cross the chart; places: [{ from, to }] of the first line, shaded; times: seconds below;
 * label: the whole of it in words; onSeek(t): a tap or the arrow keys, seekLabel
 */
export function Chart({ lines, marks = [], level = false, places = [], placeText, times = null, label, onSeek, seekLabel }) {
  const [box, { w, h, rem }] = useSize(), playing = useStore(player), cursor = useRef(null), on = lines.find((l) => l.name === playing.playing), known = lines.flatMap((l) => l.pts.map((p) => p.hz));
  const axis = createPitchAxis(ends(known.length ? known : marks.map((m) => m.hz), marks.map((m) => m.hz))), top = 1.9 * rem, bottom = h - (times ? 1.9 : 0.8) * rem, y = (hz) => bottom - axis.frac(hz) * (bottom - top);
  // one's own sign stands a little to the left of another one that it would cover
  const own = marks.find((m) => m.kind === "try"), beside = own && marks.some((m) => m !== own && Math.abs(y(m.hz) - y(own.hz)) < 0.95 * rem) ? 0.8 * rem : 0;
  const left = 2.4 * rem, right = w - (marks.length ? Math.max(...marks.map((m) => m.text.length)) * 0.44 * rem + 1.9 * rem + beside : 0.8 * rem);
  const span = Math.max(1, ...lines.map((l) => l.to - l.from)), x = (l) => (t) => left + 0.3 * rem + ((t - l.from) / span) * (right - left - 0.6 * rem), ready = w > 0 && h > 0;
  const inside = (pts) => pts.filter((p) => p.hz >= axis.low && p.hz <= axis.high), names = spread(marks.map((m) => y(m.hz)), 1.25 * rem, top, bottom), first = lines[0];
  useEffect(() => {
    const c = cursor.current; if (!c || !on || !ready) return undefined;
    const pts = inside(on.pts), px = x(on);
    return eachFrame(() => {
      const t = playing.from + (performance.now() - playing.startedAt) / 1000; let i = pts.findIndex((p) => p.t >= t); if (i < 0) i = pts.length - 1;
      if (i < 0) return;
      const at = Math.min(on.to, Math.max(on.from, t)), near = pts[i] && Math.abs(pts[i].t - at) < (on.long ? 1 : 0.12);
      c.firstChild.style.transform = `translateX(${px(at).toFixed(1)}px)`; c.lastChild.style.transform = `translate(${px(at).toFixed(1)}px, ${y(pts[i].hz).toFixed(1)}px)`; c.lastChild.style.opacity = near ? 1 : 0;
    });
  });
  return (
    <div className="tr-chart" ref={box}>
      {ready && (
        <svg width={w} height={h} role="img" aria-label={label} data-playing={on?.kind}>
          {places.map((p) => <g key={p.from}><rect className="tr-place" x={x(first)(p.from)} y={top} width={Math.max(4, x(first)(p.to) - x(first)(p.from))} height={bottom - top} rx={0.35 * rem} /></g>)}
          {placeText && places.slice(0, 1).map((p) => <text key="w" className="tr-place-t" y={1.15 * rem} x={Math.min(right - placeText.length * 0.42 * rem, Math.max(left, x(first)(p.from)))}>{placeText}</text>)}
          <text className="tr-axis" x={left - 0.5 * rem} y={1.05 * rem} dy="0.33em" textAnchor="end">{SHELL.unit}</text>
          {gridOf(axis, y, 2.6 * rem).map((hz) => <g key={hz}><path className="tr-grid" d={`M${left} ${Math.round(y(hz)) + 0.5}H${right}`} /><text className="tr-axis" x={left - 0.5 * rem} y={y(hz)} dy="0.33em" textAnchor="end">{hz}</text></g>)}
          {times?.map((t) => <text key={t} className="tr-axis" x={x(first)(first.from + t)} y={h - 0.55 * rem} textAnchor="middle">{SHELL.seconds(t)}</text>)}
          {level && marks.map((m) => <path key={m.kind} className="tr-level" data-kind={m.kind} d={`M${left} ${y(m.hz).toFixed(1)}H${right}`} />)}
          {lines.map((l) => <path key={l.name} className="tr-line" data-kind={l.kind} data-long={l.long || undefined} data-off={(on && on !== l) || undefined} d={(l.long ? pieces(inside(l.pts), { hole: 1.6 }) : pieces(inside(l.pts), { least: SPECK_S / stepOf(l.pts) }).map(smooth)).map((piece) => path(piece, x(l), y)).join("")} />)}
          {marks.map((m, i) => {
            const cx = right + 0.55 * rem + (m === own ? 0 : beside), cy = y(m.hz);
            return (
              <g key={m.kind} className="tr-mark" data-kind={m.kind}>
                {m.kind === "usual" ? <circle cx={cx} cy={cy} r={0.3 * rem} /> : m.kind === "example" ? <circle cx={cx} cy={cy} r={0.36 * rem} /> : <rect x={cx - 0.32 * rem} y={cy - 0.5 * rem} width={0.64 * rem} height={rem} rx={0.32 * rem} />}
                <text x={right + 1.3 * rem + beside} y={names[i]} dy="0.33em">{m.text}</text>
              </g>
            );
          })}
          {on && <g ref={cursor} className="tr-cursor" data-kind={on.kind}><path d={`M0 ${top}V${bottom}`} data-long={on.long || undefined} /><circle r={0.36 * rem} style={{ opacity: 0 }} /></g>}
        </svg>
      )}
      {onSeek && ready && ( /* a tap for the finger; the same place for the keyboard */
        <>
          <button type="button" className="tr-seek" tabIndex={-1} aria-hidden="true" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(), at = first.from + ((e.clientX - r.left - left - 0.3 * rem) / (right - left - 0.6 * rem)) * span; onSeek(Math.min(first.to - 0.3, Math.max(first.from, at))); }} />
          <input type="range" className="tr-seek-keys" min={0} max={Math.floor(first.to - first.from)} step={1} defaultValue={0} aria-label={seekLabel} onKeyUp={(e) => { if (/Arrow|Home|End|Page/.test(e.key)) onSeek(first.from + Number(e.currentTarget.value)); }} />
        </>
      )}
    </div>
  );
}
