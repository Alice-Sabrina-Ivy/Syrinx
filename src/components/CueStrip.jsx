// CueStrip.jsx — the Dashboard's "two meters" layout (utils/layoutSetting.js;
// the other one, a line that runs into its meter, is LineMeterRows.jsx; what
// both show comes from useCueRows.js, the meter's drawing from cueParts.jsx).
// The Dashboard's graded cues: Pitch and Resonance · approx.
// as TWIN VERTICAL COLUMNS side by side (the owner's "Twin columns" pick,
// 2026-10-25; one horizontal row per cue — Design A "cue strip", 2026-10-07 —
// until then). Each column is a meter with low / darker at the bottom and
// high / brighter at the top, the typical men's and women's ranges as soft
// bands up the column, the target as an outlined band, a thumb for the
// current value that slides, a short streak for the recent trail, and the
// value + status beside it. The third cue (Clarity · approx., CPP; "Vocal
// weight" until 2026-10-11) is HIDDEN since 2026-10-11 (user decision): the
// clarity study failed (measurements/clarity-cue-2026-10-08.md), so the strip
// shows no clarity or weight cue until a measure passes its test, and the CPP
// pipeline behind it is retired
// (measurements/vocal-weight-pipeline-retire-2026-10-11.md). Answers "how do I
// come across" and "what to change" at a glance; replaces the Perceived-voice
// bar, the F2 readout and the stats row.
//
// Geometry along each meter (pitch on the log scale, resonance on its u
// axis), the direction highlight, colours, the trails, the cue states, the
// status words and the screen-reader summaries are pure (cueStripModel.js,
// unit-tested) and unchanged by the column layout — only the orientation and
// the styling changed. This file only lays them out: one inline SVG per
// column in pixel units (the column measures its own box) for the track,
// bands, labels, start ring and trail; the thumb is an HTML element over the
// SVG moved with a 200 ms CSS transform transition (composited — an SVG
// element's transition re-ran style + paint on the main thread every display
// frame, measurements/main-thread-cpu-2026-10-08.md); columns are memoised
// and re-rendered by one 250 ms tick (4 Hz; no canvas, no animation loop) and
// when a new resonance reading comes (2026-12-15). Each column
// exposes data-cue / data-state / data-dot / data-hollow / data-trail /
// data-value / data-target-low|high for the smoke test, and is a labelled
// group with a screen-reader summary refreshed once a second.
//
// Only the pitch thumb is coloured on / off target (the F0 readout's rule),
// and off target it is also hollow and the column says "↑ higher" / "↓ lower"
// (not colour alone; below the masculine target it is neutral and filled,
// "deeper than typical men"); resonance stays neutral (lavender, never judged) and
// shows the direction as an outline only — its absolute position is
// approximate across microphones and rooms
// (measurements/resonance-cue-production-path-2026-10-07.md §8); its words
// say how far you moved from where you started.
// Review fixes: measurements/cue-strip-review-fixes-2026-10-07.md.
//
// Sizes: every box has a fixed reserved size (nothing moves while speaking):
// phones (portrait) give each meter clamp(150px, 74dvh − 285px, 270px), so the
// trace and both columns fit the first screen from 448 × 890 down to
// 360 × 690 and the first screen ends cleanly above the heard-as dome's
// sentence (with the trace at 26dvh the panel's top sits a fixed 4 px above
// the dock until the 270 px cap; at 448 × 890 the panel title and the top of
// the arc show — 2026-10-26 review: with a 232 px cap the dock cut through
// the sentence's first line); short landscape (phones held sideways, below
// lg — a desktop window both lg and short keeps the desktop sizes, its
// column scrolling) lets the meters fill the height beside the trace;
// desktop (lg) a taller meter, clamp(180px, 100dvh − 620px, 300px), so the
// strip and the heard-as dome under it fit the right-hand column without
// scrolling from 1280 × 800 up (280 px at 1440 × 900); under 800 px tall
// (deskshort, with the heard-as panel in its row layout) clamp(100px,
// 100dvh − 528px, 300px), which fills the column exactly from 1024 px wide
// and 628 px tall up (129 px at 1366 × 657, 240 px at 1366 × 768; the floor
// was 120 px until the 2026-10-26 twin-columns review: a 1366 × 768 laptop
// with a bookmarks bar shows ~620 px, and the column scrolled). The meter's
// own geometry (track width, label and number sizes) follows its measured
// width in four tiers.

import { memo, useId, useMemo, useRef } from "react";
import { SteadinessReadout } from "./SteadinessReadout";
import { axisPos, dotOpacity, numberClass } from "./cueStripModel";
import { bandLabels, meterGeometry } from "./cueMeterGeometry";
import { CaptionText, CueHnr, CueInfo, Fixed, MeterLabels, MeterStart, MeterThumb, MeterTrack, PitchWord, SetStart } from "./cueParts";
import { usePitchScale } from "./pitchScale";
import { LG, useBoxSize, useMedia } from "./useMedia";
import { useCueRows } from "./useCueRows";

const STREAK_OPACITY = 0.55; // the streak at the thumb (the mockup's tail: 0.6 -> 0); behind a rough value's thumb as pale as that

// The axis end words (module constants: stable props for the memoised
// columns): [bottom, top].
const ENDS = { pitch: ["lower", "higher"], resonance: ["darker", "brighter"] };

// Memoised: every prop is a primitive or a stable object (CueStrip memoises
// bands, highlights, the info and the pitch value block; a trail array is
// replaced only when it changes), so a column re-renders only when its own
// inputs change (main-thread pass 2026-10-08).
const CueColumn = memo(function CueColumn({ cue, title, titleNote, info, side, sideClass = "", state, value, beyond, trail, color, hollow, bands, dashed, highlight, startX, setStart = null, ends, roomy, srText }) {
  const titleId = useId();
  const streakId = useId();
  const areaRef = useRef(null);
  const { w, h } = useBoxSize(areaRef);
  const G = useMemo(() => (w > 0 && h > 0 ? meterGeometry(w, h, roomy) : null), [w, h, roomy]);
  const labels = useMemo(() => (G ? bandLabels(G, bands, highlight) : []), [G, bands, highlight]);
  const showDot = dotOpacity(state), axes = usePitchScale().meters;
  const dotPos = showDot !== null && value !== null && value !== undefined ? axisPos(cue, value, { clamp: beyond, axes }) : null;
  // The streak's span: from the thumb (or, with no thumb, the newest value)
  // over every recent value; a = where the thumb sits in it (0 top, 1 bottom).
  // (<= 15 values: computed each render.)
  const streak = (() => {
    if (!G) return null;
    const ys = trail.map((v) => axisPos(cue, v, { axes })).filter(Boolean).map((p) => G.y(p.x));
    if (!ys.length) return null;
    const anchor = dotPos ? G.y(dotPos.x) : ys[ys.length - 1];
    const y0 = Math.min(anchor, ...ys), y1 = Math.max(anchor, ...ys);
    return y1 - y0 >= 3 ? { y0, y1, a: (anchor - y0) / (y1 - y0), strength: STREAK_OPACITY * (state === "rough" ? showDot : 1) } : null;
  })();
  // The value block beside the meter: one fixed top (it never follows the
  // thumb), so nothing in it moves while speaking.
  const sideTop = G ? Math.max(0, Math.round(h / 2 - (G.numFs + 40) / 2)) : 0;
  return (
    <div
      className="relative flex flex-col gap-1.5 max-lg:shortland:gap-1 min-w-0 min-h-0"
      role="group"
      aria-labelledby={titleId}
      data-cue={cue}
      data-state={state}
      data-dot={dotPos ? "1" : "0"}
      data-hollow={dotPos && hollow ? "1" : "0"}
      data-trail={trail.length}
      data-value={value === null || value === undefined ? "" : String(Math.round(value * 1000) / 1000)}
      {...(highlight ? { "data-target-low": String(Math.round(highlight.low * 1000) / 1000), "data-target-high": String(Math.round(highlight.high * 1000) / 1000) } : {})}
      style={G ? { "--cue-num": `${G.numFs}px`, "--cue-sub": `${G.subFs}px`, "--cue-res": `${G.resFs}px` } : undefined}
    >
      <div className="flex items-center h-[22px] text-xs min-[400px]:text-[13px] lg:text-sm leading-[22px] whitespace-nowrap">
        {/* The title and its "i" never shrink, so the "i" stays put. */}
        <span className="shrink-0 text-neutral-300 font-medium" id={titleId} data-cue-title="">
          {title}{titleNote && <span className="font-normal text-neutral-400"> · {titleNote}</span>}
        </span>
        <CueInfo cue={cue} info={info} />
      </div>
      <span className="sr-only" data-cue-sr="">{srText}</span>
      <div
        ref={areaRef}
        className="relative h-[clamp(150px,calc(74dvh-285px),270px)] lg:h-[clamp(180px,calc(100dvh-620px),300px)] deskshort:h-[clamp(100px,calc(100dvh-528px),300px)] max-lg:shortland:h-auto max-lg:shortland:flex-1 max-lg:shortland:min-h-0"
        data-cue-meter=""
      >
        {/* pointer-events-none: the SVG is decoration; its visible overflow
            should never take a tap meant for a control beside it. */}
        {G && (
          <svg width={G.svgW} height={h} className="absolute left-0 top-0 block overflow-visible pointer-events-none" aria-hidden="true">
            <text x={G.trackCx} y={G.fs} textAnchor="middle" fontSize={G.fs} className="fill-neutral-400" data-cue-end="top">{ends[1]}</text>
            <MeterTrack G={G} bands={bands} dashed={dashed} highlight={highlight} />
            <MeterLabels G={G} labels={labels} judged={cue === "pitch"} />
            <MeterStart G={G} startX={startX} dotPos={dotPos} color={color} r={roomy ? 6 : 5} />
            {/* The streak (the mockup's tail): ONE narrow rounded bar behind
                the thumb over the span of the recent values (the trail), in
                the thumb's colour, strongest at the thumb and fading to
                nothing away from it — both ways when the voice went above and
                below (2026-10-26 review: one mark per value read as rungs or
                scale ticks inside the column). */}
            {streak && (
              <>
                <defs>
                  <linearGradient id={streakId} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={streak.y0} y2={streak.y1}>
                    <stop offset="0" stopColor={color} stopOpacity={streak.a > 0.001 ? 0 : streak.strength} />
                    <stop offset={streak.a} stopColor={color} stopOpacity={streak.strength} />
                    <stop offset="1" stopColor={color} stopOpacity={streak.a < 0.999 ? 0 : streak.strength} />
                  </linearGradient>
                </defs>
                <rect data-cue-streak={streak.a.toFixed(3)} x={G.trackCx - G.streakW / 2} y={streak.y0} width={G.streakW} height={streak.y1 - streak.y0}
                  rx={G.streakW / 2} fill={`url(#${streakId})`} />
              </>
            )}
            <text x={G.trackCx} y={h - 2} textAnchor="middle" fontSize={G.fs} className="fill-neutral-400" data-cue-end="bottom">{ends[0]}</text>
          </svg>
        )}
        {G && dotPos && <MeterThumb G={G} dotPos={dotPos} color={color} hollow={hollow} opacity={showDot} />}
        {G && (
          <div className="absolute right-0 min-w-0" style={{ left: G.svgW + 6, top: sideTop }}>
            {/* A text value (resonance) starts level with the middle of the
                pitch number beside it and wraps downwards. */}
            {typeof side === "string"
              ? <div className={`text-[length:var(--cue-res)] leading-snug font-medium break-words hyphens-auto ${sideClass}`}
                  style={{ paddingTop: Math.max(0, Math.round((G.numFs - G.resFs * 1.375) / 2)) }} data-cue-value="">{side}</div>
              : side}
          </div>
        )}
        {G && setStart && <SetStart {...setStart} className="!absolute right-0 bottom-0" />}
      </div>
    </div>
  );
});

// What a column takes of its cue (useCueRows.js).
const cueProps = ({ info, state, value, beyond, trail, color, hollow, bands, highlight, srText }) =>
  ({ info, state, value, beyond, trail, color, hollow, bands, highlight, srText });

export function CueStrip({
  direction = null,
  voiced,
  holding,
  // The pitch display's voiced flags (the voice gate's mask): both columns
  // and the caption read these (cueRowStates; the resonance cue since
  // 2026-10-21). voiced / holding are only their defaults.
  pitchVoiced = voiced,
  pitchHolding = holding,
  quiet = !pitchVoiced,
  line, // the pitch cue's own (useCueRows.js)
  steadinessHz,
  steadinessHeld,
  hnr,
  resonanceRef,
  // The hook's resonance notifications (subscribeResonance): a new reading
  // shows on the next animation frame, not at the next 4 Hz tick.
  subscribeResonance = null,
  startMark,
  noPitch = false,
  following = false,
  resonanceStatus,
  shortLandscape = false,
}) {
  const roomy = useMedia(`${LG} and (min-height: 600px)`);
  const { everVoiced, pitch, resonance } = useCueRows({
    direction, pitchVoiced, pitchHolding, quiet, noPitch, line, resonanceRef, subscribeResonance, startMark, following, resonanceStatus, axes: usePitchScale().meters, streak: true,
  });
  // Beside the pitch meter: the number, the on / off-target word (a filled
  // dot on target, a hollow one off it — not colour alone; the line keeps
  // its height when empty) and the steadiness. Fixed widths and heights, so
  // the steadiness "i" never moves.
  const { word, status, color, hollow, held } = pitch, { pitchLevel } = line;
  const pitchSide = useMemo(() => (
    <div className="flex flex-col items-start gap-1" data-cue-value="">
      <span className={`text-[length:var(--cue-num)] leading-none font-light tracking-tight ${numberClass({ level: pitchLevel, held, status })}`} data-cue-f0="">
        {/* no voice: a short dash, not a bar the width of the number */}
        <Fixed widest={["000"]}>{pitchLevel != null ? Math.round(pitchLevel) : <span className="text-[0.6em] align-middle">—</span>}</Fixed>
        <span className="text-[11px] lg:text-xs tracking-normal text-neutral-400 ml-0.5">Hz</span>
      </span>
      <PitchWord word={word} status={status} color={color} hollow={hollow} className="w-full h-4 text-[length:var(--cue-sub)] leading-4" />
      <SteadinessReadout hz={steadinessHz} held={steadinessHeld} variant="compact" />
    </div>
  ), [pitchLevel, word, status, color, hollow, held, steadinessHz, steadinessHeld]);

  return (
    <div
      data-cue-strip=""
      className="w-full rounded-xl bg-neutral-900/60 border border-neutral-800 p-3 max-lg:shortland:p-2 max-lg:shortland:pt-2.5 flex flex-col gap-2 max-lg:shortland:flex-1 max-lg:shortland:min-h-0"
    >
      <div className="relative grid grid-cols-2 gap-x-3.5 max-lg:shortland:flex-1 max-lg:shortland:min-h-0">
        <span aria-hidden="true" className="absolute left-1/2 top-0.5 bottom-0.5 w-px -translate-x-1/2 bg-neutral-800" />
        <CueColumn
          cue="pitch"
          title="Pitch"
          {...cueProps(pitch)}
          side={pitchSide}
          ends={ENDS.pitch}
          roomy={roomy}
        />
        <CueColumn
          cue="resonance"
          title="Resonance"
          titleNote="approx."
          {...cueProps(resonance)}
          side={resonance.words}
          sideClass={resonance.held ? "text-neutral-400" : "text-neutral-200"}
          dashed
          startX={resonance.startX}
          setStart={resonance.setStart}
          ends={ENDS.resonance}
          roomy={roomy}
        />
      </div>
      {!shortLandscape && (
        <div className="flex items-start justify-between gap-2 h-4 text-[11px] lg:text-xs leading-4 text-neutral-400 whitespace-nowrap" data-cue-caption="">
          <span className="min-w-0 overflow-hidden text-ellipsis">
            <CaptionText everVoiced={everVoiced} />
          </span>
          <CueHnr hnr={hnr} live={!line.quiet} />
        </div>
      )}
    </div>
  );
}
