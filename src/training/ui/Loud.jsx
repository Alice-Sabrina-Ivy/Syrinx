// Loud.jsx — a talk as bars, how loud it was from moment to moment: where the pitch was not to change, a line of it would say "look here". What plays has a
// cursor; a tap plays from there.
import { useEffect, useRef } from "react";
import { player } from "../player.js";
import { SHELL } from "../text.js";
import { eachFrame } from "./frames.js";
import { loudness } from "./lines.js";
import { Seek } from "./Seek.jsx";
import { useSize } from "./useSize.js";
import { useStore } from "./useStore.js";

const LEAST = 0.04;

/** sound, from, to: of the take; name (player.js); times: [s] below it; label: it in words; seekLabel, onSeek(t): seconds of the sound */
export function Loud({ sound, from, to, name, times, label, seekLabel, onSeek }) {
  const [box, { w, h, rem }] = useSize(), playing = useStore(player), cursor = useRef(null), on = playing.playing === name, ready = w > 0 && h > 0;
  const left = rem, width = w - 2 * rem, seconds = to - from, each = 0.4 * rem, n = Math.max(1, Math.floor(width / each)), level = loudness(sound), middle = (h - 1.4 * rem) / 2, half = middle - 0.9 * rem, x = (s) => left + (s / seconds) * width;
  const bars = Array.from({ length: n }, (_, i) => { const a = from + (i / n) * seconds, part = Math.max(1, Math.round(seconds / n / 0.04)); return Math.max(LEAST, ...Array.from({ length: part }, (_, k) => level(a + 0.04 * k))); });
  useEffect(() => {
    if (!on || !ready) return undefined;
    return eachFrame(() => { const s = playing.from - from + (performance.now() - playing.startedAt) / 1000; cursor.current.style.transform = `translateX(${(left + (Math.min(seconds, Math.max(0, s)) / seconds) * width).toFixed(1)}px)`; });
  });
  return (
    <div className="tr-chart" ref={box}>
      {ready && (
        <svg width={w} height={h} role="img" aria-label={label} data-playing={on ? "try" : undefined}>
          {bars.map((v, i) => <rect key={i} className="tr-bar" x={left + i * each} y={middle - half * v} width={0.55 * each} height={2 * half * v} rx={0.27 * each} />)}
          {times.map((t) => <text key={t} className="tr-axis" x={x(t)} y={h - 0.55 * rem} textAnchor={t ? "middle" : "start"}>{SHELL.seconds(t)}</text>)}
          {on && <g ref={cursor} className="tr-cursor" data-kind="try"><path d={`M0 ${0.6 * rem}V${2 * middle - 0.6 * rem}`} data-long="" /></g>}
        </svg>
      )}
      {ready && <Seek left={left} width={width} seconds={seconds} label={seekLabel} onSeek={(s) => onSeek(from + s)} />}
    </div>
  );
}
