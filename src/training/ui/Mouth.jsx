// Mouth.jsx — the mouth from the side, saying "ee" (brighter) or "oh" (darker). It moves there once when the screen comes and again on a tap, never while
// somebody speaks. The only file that knows the drawing (mouth.js, made and checked outside this repository; its colours come with it).
import { useEffect, useRef, useState } from "react";
import { CSS, move } from "./mouth.js";

/** shape: "ee" | "oh"; words: what stands in the picture, by the keys of mouth.js; alt: the picture in a sentence; again: what a tap does; children: below it */
export function Mouth({ shape, words, alt, again, children }) {
  const svg = useRef(null), [times, setTimes] = useState(0);
  useEffect(() => move(svg.current, shape, { id: "tr-mouth", words, hold: times ? 300 : 1000 }), [shape, words, times]);
  return (
    <figure className="tr-mouth">
      <style>{CSS}</style>
      <div>
        <svg ref={svg} viewBox="0 0 320 230" role="img" aria-label={alt} />
        <button type="button" aria-label={again} onClick={() => setTimes(times + 1)} data-training-mouth={shape} />
      </div>
      <figcaption>{children}</figcaption>
    </figure>
  );
}
