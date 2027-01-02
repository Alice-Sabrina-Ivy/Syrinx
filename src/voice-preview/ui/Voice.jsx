// Voice.jsx — the two answers to a voice while it is heard: the wave, which runs from the middle outwards, and the ring around the microphone's sign. Only
// transforms, on the elements themselves, without a render. (Training's Wave.jsx and TurnBar.jsx.)
import { useEffect, useRef } from "react";

const SIDE = 18, STEP_MS = 34, LEAST_MS = 15, REST = 0.055;
const taper = (d) => 0.16 + 0.84 * Math.cos((Math.PI / 2) * (d / (SIDE + 1))) ** 1.3;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** draw(now) on the screen's own frames, at most about 60 a second. -> stop */
function eachFrame(draw) {
  let id = 0, last = -Infinity;
  const on = (now) => { if (now - last >= LEAST_MS) { last = now; draw(now); } id = requestAnimationFrame(on); };
  id = requestAnimationFrame(on);
  return () => cancelAnimationFrame(id);
}

/** level: () -> 0 to 1, now; null: nobody listens */
export function Wave({ level }) {
  const ref = useRef(null);
  useEffect(() => {
    const bars = [...ref.current.children];
    if (!level) { for (const b of bars) b.style.transform = `scaleY(${REST})`; return undefined; }
    const past = new Array(SIDE + 2).fill(0), still = calm();
    let now = 0, moved = performance.now();
    return eachFrame((t) => {
      now += (level() - now) * 0.35;
      for (; t - moved >= STEP_MS; moved += STEP_MS) { past.pop(); past.unshift(now); if (t - moved > 1000) moved = t; }
      bars.forEach((b, i) => { const d = Math.abs(i - SIDE); b.style.transform = `scaleY(${Math.max(REST, (still ? now : d ? past[d] : now) * taper(d)).toFixed(3)})`; });
    });
  }, [level]);
  return <div className="vs-wave" ref={ref} data-who={level ? "you" : "none"} aria-hidden="true">{Array.from({ length: 2 * SIDE + 1 }, (_, i) => <i key={i} />)}</div>;
}

export function Halo({ level }) {
  const ref = useRef(null);
  useEffect(() => { const halo = ref.current; let now = 0; return level ? eachFrame(() => { now += (level() - now) * 0.3; halo.style.transform = `scale(${(1 + 0.4 * now).toFixed(3)})`; }) : undefined; }, [level]);
  return <i className="vs-halo" ref={ref} aria-hidden="true" />;
}
