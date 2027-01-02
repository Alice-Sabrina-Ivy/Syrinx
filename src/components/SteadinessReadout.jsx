// SteadinessReadout.jsx — "Steadiness ±3 Hz" next to the F0 readout.
//
// Shows how much the pitch wandered over the last ~1 s: the spread
// (standard deviation) of the detected pitch in whole Hz, from
// src/audio/steadiness.js via useAudioPipeline (`steadinessHz`,
// `steadinessHeld`); in semitones until 2026-12-30 (user decision: no
// semitones here). Deliberately neutral: no colour judgement (it is
// not a pass/fail and not gendered), "—" when there is not enough
// voiced sound in the window or the window spans a jump the trim
// refuses (dim styling for a held value exists but the post-voice hold
// is off by default — HOLD_SEC 0). A small info button
// opens a one-paragraph explainer (tap-friendly; also a hover title).

import { formatSteadiness } from "../audio/steadiness";
import { useInfoPopover } from "./useInfoPopover";

// "Mostly" is about two thirds of the time (one standard deviation), in talk
// and in song. A jump of up to 6 semitones is a large number, not "—". The
// measuring error is ~0.1 semitone: 0.6 Hz at 100 Hz, 1.2 at 200, 1.7 at 300,
// so 1 Hz says nothing in any voice, 2 Hz only in a high one: at 90 Hz they
// are the step from a steady note (±1) to a wobbly one (±3).
// \u00a0: no line ends between a number and its unit.
const EXPLAINER =
  "How much your pitch wandered in the last second. ±3\u00a0Hz means it mostly " +
  "stayed within 3\u00a0Hz above or below its middle. On a held note, smaller is " +
  "steadier. When you talk, the number is larger, because a voice goes up and " +
  "down in speech. That is normal, not a fault. A wobble that sounds just as " +
  "big gives a bigger number in a high voice than in a low one. A difference " +
  "of 1\u00a0Hz, or 2 in a high voice, means nothing. You see\u00a0— when there is too " +
  "little voice, or right after a big jump.";

export function SteadinessReadout({
  hz, // null = no reading
  held = false,
  variant = "stat", // "stat" (column) | "inline" (Pitch tab) | "compact" (cue strip)
  beside = false, // compact: from lg the name stands beside the value, not above it
}) {
  // Outside tap / Escape / focus leaving close it; one explainer at a time.
  const { open, toggle, wrapRef, buttonRef, tipId, onBlur } = useInfoPopover();
  const text = formatSteadiness(hz);

  // No reading: a neutral-400 "—" at full opacity (7:1 on the strip; it was
  // neutral-300 at 40 % opacity, ~3:1, and its unit ~1.6:1 — 2026-10-26
  // review); the unit neutral-400 (it was neutral-500, 3.9:1 at 11-12 px).
  const dim = text !== null && held ? "opacity-50" : "";
  const shown = text ?? <span className="text-neutral-400">—</span>;
  const unit = <span className="text-xs text-neutral-400 ml-0.5" data-steadiness-unit="">Hz</span>;
  // In a row with others the value and its unit keep the width of the widest
  // text ("under 1 Hz"), so the F0 number beside it and the "i" after it never
  // shift (2026-10-19; on the Pitch tab too since 2026-12-30: in speech whole Hz
  // go from one digit to two and back all the time), and stand at the right of
  // that space, so "Hz" stays put when the number gives way to "—" at a pause.
  const valueNode = variant !== "stat" ? (
    <span className="tabular-nums text-neutral-300 inline-grid whitespace-nowrap">
      <span aria-hidden="true" className="invisible col-start-1 row-start-1">under 1{unit}</span>
      <span className="col-start-1 row-start-1 justify-self-end">{shown}{unit}</span>
    </span>
  ) : (
    <span className="tabular-nums text-neutral-300">
      {shown}
      {unit}
    </span>
  );
  // Hit area: 44 px in the cue strip (before:-inset-[16px] around the 12 px
  // inside the 1 px border: the ::before is placed from the padding box), 28 px
  // elsewhere. z-10 in the strip (as its InfoToggle): at 360 px the hit area
  // reaches ~4 px into the resonance column, whose meter box (a later
  // positioned sibling) otherwise took those taps (2026-10-26 review).
  const infoButton = (
    <button
      ref={buttonRef}
      type="button"
      onClick={toggle}
      aria-expanded={open}
      aria-controls={tipId}
      aria-label="What does steadiness measure?"
      title={EXPLAINER}
      className={`relative ml-1 shrink-0 inline-flex items-center justify-center w-3.5 h-3.5 rounded-full border border-neutral-500 text-[9px] leading-none text-neutral-400 hover:text-neutral-200 hover:border-neutral-300 transition-colors cursor-pointer align-middle before:absolute ${variant === "compact" ? "z-10 before:-inset-[16px]" : "before:-inset-2"} before:content-['']`}
    >
      i
    </button>
  );
  // A card fixed in the middle of the viewport, like the strip's other info
  // popovers (2026-10-07 review: opening upward it was clipped and invisible;
  // on the Pitch tab it did so until 2026-12-30, and at 320 px its left side
  // and first lines were cut off). whitespace-normal: the strip's header row
  // is nowrap.
  const popover = open && (
    <div
      id={tipId}
      role="note"
      tabIndex={-1}
      className="outline-none fixed z-40 inset-x-4 top-1/2 -translate-y-1/2 mx-auto max-w-md max-h-[80dvh] overflow-y-auto whitespace-normal break-words rounded-lg border border-neutral-600 bg-neutral-900 px-3 py-2 text-left text-xs lg:text-sm leading-relaxed font-normal text-neutral-200 shadow-2xl shadow-black/70 normal-case tracking-normal"
    >
      {EXPLAINER}
    </div>
  );

  // The Dashboard's two layouts: the name, small, and "±3 Hz ⓘ"; one phrase
  // for screen readers (review N-8).
  if (variant === "compact") {
    return (
      <span ref={wrapRef} className="inline-flex items-center" data-steadiness="" onBlur={onBlur}>
        <span className="sr-only">{text === null ? "Steadiness: not available" : `Steadiness ${text.replace("±", "plus or minus ")} hertz`}</span>
        <span className={`text-[11px] leading-none inline-flex flex-col gap-0.5 ${beside ? "items-end lg:flex-row lg:items-baseline lg:gap-1.5" : "items-start"}`} title="Steadiness (last ~1 s)" aria-hidden="true">
          <span className="text-[10px] lg:text-[11px] text-neutral-400">steadiness</span>
          <span className={`transition-opacity duration-300 ${dim}`}>{valueNode}</span>
        </span>
        {infoButton}
        {popover}
      </span>
    );
  }

  if (variant === "inline") {
    return (
      <span ref={wrapRef} className="inline-flex items-baseline gap-1.5" onBlur={onBlur}>
        <span className={`inline-flex items-baseline gap-1.5 transition-opacity duration-300 ${dim}`}>
          <span className="text-[11px] text-neutral-500 uppercase tracking-wider">Steadiness</span>
          <span className="text-lg font-light">{valueNode}</span>
        </span>
        {infoButton}
        {popover}
      </span>
    );
  }

  return (
    <div ref={wrapRef} className="text-center" onBlur={onBlur}>
      <span className="text-[10px] leading-tight text-neutral-500 uppercase tracking-wider inline-flex items-center">
        Steadiness
        {infoButton}
      </span>
      <span className={`block text-sm leading-tight font-light transition-opacity duration-300 ${dim}`}>{valueNode}</span>
      {popover}
    </div>
  );
}
