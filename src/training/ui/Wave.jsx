// Wave.jsx — the answer to a voice while there is nothing to look at: what is heard runs from the middle outwards. One's own is violet, the page's green
// and hollow. Only transforms, on the elements themselves, without a render.
import { useEffect, useRef } from "react";
import { calm, eachFrame } from "./frames.js";

const SIDE = 18, STEP_MS = 34, REST = 0.055;
const taper = (d) => 0.16 + 0.84 * Math.cos((Math.PI / 2) * (d / (SIDE + 1))) ** 1.3;

/** who: "you" | "hear" | "none"; level: () -> 0 to 1, now */
export function Wave({ who = "none", level = null, small = false }) {
  const ref = useRef(null), read = useRef(level);
  useEffect(() => { read.current = level; });
  useEffect(() => {
    const bars = [...ref.current.children];
    if (who === "none") { for (const b of bars) b.style.transform = `scaleY(${REST})`; return undefined; }
    const past = new Array(SIDE + 2).fill(0), still = calm();
    let now = 0, moved = performance.now();
    return eachFrame((t) => {
      const v = read.current?.() ?? 0;
      now += (v - now) * (v > now ? 0.45 : 0.16);
      while (t - moved > STEP_MS) { moved += STEP_MS; past.pop(); past.unshift(now); }
      const part = Math.max(0, (t - moved) / STEP_MS);
      for (let i = 0; i < bars.length; i++) {
        const d = Math.abs(i - SIDE), h = still ? now : d === 0 ? now : past[d] + (past[d - 1] - past[d]) * part;
        bars[i].style.transform = `scaleY(${Math.max(REST, h * taper(d)).toFixed(3)})`;
      }
    });
  }, [who]);
  return <div className="tr-wave" ref={ref} data-who={who} data-small={small || undefined} aria-hidden="true">{Array.from({ length: 2 * SIDE + 1 }, (_, i) => <i key={i} />)}</div>;
}
