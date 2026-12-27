// frames.js — draw(now) on the screen's own frames, at most about 60 a second. -> stop
const LEAST_MS = 15;

export function eachFrame(draw) {
  let id = 0, last = -Infinity;
  const on = (now) => { if (now - last >= LEAST_MS) { last = now; draw(now); } id = requestAnimationFrame(on); };
  id = requestAnimationFrame(on);
  return () => cancelAnimationFrame(id);
}
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
