// Mouth.jsx — the mouth from the side, for "ee" (brighter) and "oh" (darker). An empty frame until the new drawing is there; the old ones are not used.
import { SHELL } from "../text.js";

/** shape: "ee" | "oh"; label: the caption, which also says what is to be seen. The dashed outline is the tongue at rest. */
export function Mouth({ shape, label }) {
  return (
    <figure className="tr-mouth" data-shape={shape}>
      <div />
      <figcaption>{label} <span className="tr-key">{SHELL.resting}</span></figcaption>
    </figure>
  );
}
