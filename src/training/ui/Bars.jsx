// Bars.jsx — "I hear you": the loudness of a turn, nothing else. Moved by transforms on the elements themselves, without a render.
import { useEffect, useRef } from "react";

const SHAPE = [0.35, 0.6, 0.85, 0.5, 0.72, 1, 0.55, 0.32];

/** turn: contract.js Turn */
export function Bars({ turn }) {
  const ref = useRef(null);
  useEffect(() => {
    const bars = [...ref.current.children];
    const draw = () => { const { level } = turn.getState(); bars.forEach((bar, i) => { bar.style.transform = `scaleY(${Math.max(0.1, level * SHAPE[i])})`; }); };
    draw();
    return turn.subscribe(draw);
  }, [turn]);
  return <span className="tr-bars" ref={ref} aria-hidden="true">{SHAPE.map((_, i) => <i key={i} />)}</span>;
}
