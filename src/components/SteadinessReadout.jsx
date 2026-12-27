// SteadinessReadout.jsx — "Steadiness ±0.4 st" next to the F0 readout.
//
// Shows how steadily the voice held pitch over the last ~1 s: the
// spread (standard deviation) of the detected pitch in semitones, from
// src/audio/steadiness.js via useAudioPipeline (`steadiness`,
// `steadinessHeld`). Deliberately neutral: no colour judgement (it is
// not a pass/fail and not gendered), "—" when there is not enough
// voiced sound in the window or the window spans a jump the trim
// refuses (dim styling for a held value exists but the post-voice hold
// is off by default — HOLD_SEC 0). A small info button
// opens a one-paragraph explainer (tap-friendly; also a hover title).

import { formatSteadiness } from "../audio/steadiness";
import { useInfoPopover } from "./useInfoPopover";

const EXPLAINER =
  "How steadily your pitch held over the last second: the spread " +
  "(standard deviation) of your pitch, in semitones. Smaller means " +
  "steadier; 1 semitone is the step between neighbouring piano keys. " +
  "Vibrato and slides count as movement. Shows — until there is " +
  "about half a second of voiced sound, and during a jump to a new " +
  "note or register (until the new note fills most of the second). " +
  "Differences under about 0.1 st are within measurement noise.";

export function SteadinessReadout({
  value,
  held = false,
  variant = "stat", // "stat" (column) | "inline" (Pitch tab) | "compact" (cue strip)
  beside = false, // compact: from lg the name stands beside the value, not above it
}) {
  // Outside tap / Escape / focus leaving close it; one explainer at a time.
  const { open, toggle, wrapRef, buttonRef, tipId, onBlur } = useInfoPopover();
  const text = formatSteadiness(value);

  // No reading: a neutral-400 "—" at full opacity (7:1 on the strip; it was
  // neutral-300 at 40 % opacity, ~3:1, and its unit ~1.6:1 — 2026-10-26
  // review); the unit neutral-400 (it was neutral-500, 3.9:1 at 11-12 px).
  const dim = text !== null && held ? "opacity-50" : "";
  const shown = text === null ? <span className="text-neutral-400">—</span> : text === "<0.1" ? "under 0.1" : `±${text}`;
  const unit = <span className="text-xs text-neutral-400 ml-0.5" data-steadiness-unit="">st</span>;
  // In the cue strip the value and its unit keep the width of the widest text
  // ("under 0.1 st"), so the F0 number beside it and the "i" after it never shift
  // (2026-10-19), and stand at the right of that space, so "st" stays put when
  // the number gives way to "—" at a pause.
  const valueNode = variant === "compact" ? (
    <span className="tabular-nums text-neutral-300 inline-grid">
      <span aria-hidden="true" className="invisible col-start-1 row-start-1">under 0.1{unit}</span>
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
  // Anchored to the side the readout sits on so it stays on screen at
  // phone width: the dashboard column is at the left, the Pitch-tab
  // readout ends its row. The cue strip ("compact") shows it as a card fixed
  // in the middle of the viewport, like the strip's other info popovers
  // (2026-10-07 review: opening upward it was clipped and invisible).
  // whitespace-normal: the strip's header row is nowrap.
  const popover = open && (
    <div
      id={tipId}
      role="note"
      tabIndex={-1}
      className={`outline-none ${variant === "compact"
        ? "fixed z-40 inset-x-4 top-1/2 -translate-y-1/2 mx-auto max-w-md max-h-[80dvh] overflow-y-auto whitespace-normal break-words rounded-lg border border-neutral-600 bg-neutral-900 px-3 py-2 text-left text-xs lg:text-sm leading-relaxed font-normal text-neutral-200 shadow-2xl shadow-black/70 normal-case tracking-normal"
        : `absolute z-20 bottom-full mb-2 ${variant === "stat" ? "left-0" : "right-0"} w-60 max-w-[calc(100vw-2rem)] whitespace-normal break-words rounded-lg border border-neutral-700 bg-neutral-900/95 px-3 py-2 text-left text-xs leading-relaxed font-normal text-neutral-300 shadow-lg normal-case tracking-normal`}`}
    >
      {EXPLAINER}
    </div>
  );

  // The Dashboard's two layouts: the name, small, and "±0.4 st ⓘ"; one phrase
  // for screen readers (review N-8).
  if (variant === "compact") {
    return (
      <span ref={wrapRef} className="inline-flex items-center" data-steadiness="" onBlur={onBlur}>
        <span className="sr-only">{text === null ? "Steadiness: not available" : text === "<0.1" ? "Steadiness under ±0.1 semitones" : `Steadiness ±${text} semitones`}</span>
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
      <span ref={wrapRef} className="relative inline-flex items-baseline gap-1.5" onBlur={onBlur}>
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
    <div ref={wrapRef} className="relative text-center" onBlur={onBlur}>
      <span className="text-[10px] leading-tight text-neutral-500 uppercase tracking-wider inline-flex items-center">
        Steadiness
        {infoButton}
      </span>
      <span className={`block text-sm leading-tight font-light transition-opacity duration-300 ${dim}`}>{valueNode}</span>
      {popover}
    </div>
  );
}
