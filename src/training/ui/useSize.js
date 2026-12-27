import { useEffect, useRef, useState } from "react";

/** The measured size of an element in px, and one rem: drawings are made in real px, so that their words are as large as all others. -> [ref, { w, h, rem }] */
export function useSize() {
  const ref = useRef(null), [size, setSize] = useState({ w: 0, h: 0, rem: 16 });
  useEffect(() => {
    const seen = new ResizeObserver(([{ contentRect: r }]) => setSize({ w: Math.round(r.width), h: Math.round(r.height), rem: parseFloat(getComputedStyle(document.documentElement).fontSize) || 16 }));
    seen.observe(ref.current);
    return () => seen.disconnect();
  }, []);
  return [ref, size];
}
