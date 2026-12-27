// cueParts.jsx — what the Dashboard's two layouts share of a cue's drawing:
// the vertical meter (track, typical bands, target outline, start ring,
// thumb), the "i" toggle and the fixed-width number. Used by CueStrip.jsx
// (two meters side by side) and LineMeterRows.jsx (a line that runs into its
// meter). G = the meter's geometry (cueMeterGeometry.js); positions along it
// are axis fractions (cueStripModel.js axisPos).

import { useId } from "react";
import { useInfoPopover } from "./useInfoPopover";
import { DEEP_WORD, DEEP_WORD_SHORT, SET_START } from "./cueStripModel";
import { statusTextClass } from "../utils/constants";
import { hzToNote, NOTE_NAMES } from "../utils/pitchUtils";

export const HALO = "#141414"; // the strip's background: rings the thumb, fills a hollow one
const TRACK_STROKE = "#333333";

// A number that keeps one width whatever it shows ("—" or digits): the widest
// text is laid out invisibly in the same grid cell, right-aligned, so nothing
// beside it shifts as the voice comes and goes (2026-10-19).
export const Fixed = ({ widest, left = false, children, ...rest }) => (
  <span className={`inline-grid whitespace-nowrap tabular-nums ${left ? "justify-items-start" : "justify-items-end"}`} {...rest}>
    {widest.map((t) => <span key={t} aria-hidden="true" className="invisible col-start-1 row-start-1">{t}</span>)}
    <span className="col-start-1 row-start-1">{children}</span>
  </span>
);

/** The line under the cues: what the number is, once there is one. */
export const CaptionText = ({ everVoiced }) => (everVoiced
  ? <>Pitch number: a 1.5 s average<span className="max-[399px]:hidden">&nbsp;· bands: typical adults</span></>
  : "Start speaking to move the markers");

/** "last 1.5 s" beside a number while it is one: a held number is older, a dash none. Its room stays. */
export const LevelSpan = ({ level, state, className = "" }) => (
  <span className={`text-xs ${className} ${state === "live" && level != null ? "" : "invisible"}`} data-cue-span=""> · last 1.5 s</span>
);

/** The caption's HNR: bright while there is a voice, then dim like the other readings. */
export const CueHnr = ({ hnr, live }) => (
  <span className="shrink-0" data-cue-hnr="">
    <Fixed widest={["HNR -00 dB"]}>HNR <span className={live ? "text-neutral-200" : ""}>{hnr != null ? `${Math.round(hnr)} dB` : "—"}</span></Fixed>
  </span>
);

// The room of a note's name: which of the five sharps is widest depends on the font.
const WIDEST_NOTES = NOTE_NAMES.filter((n) => n.endsWith("#")).map((n) => `${n}0`);
export const NoteName = ({ hz, held, className = "" }) => (
  <span className={`shrink-0 ${held ? "text-neutral-400" : "text-purple-400"} ${className}`} data-cue-note="">
    <Fixed left widest={WIDEST_NOTES}>{hz != null ? hzToNote(hz)?.name : ""}</Fixed>
  </span>
);

// Small "i" toggle with a popover. The popover is a card fixed in the middle
// of the viewport (≤ 80 % of its height, scrolls inside): anchored to its
// column it ran off the bottom of short screens (360 × 690, 890 × 360
// landscape). whitespace-normal: the header row the toggle sits in is
// nowrap. The hit area is 44 px (the ::before overhang, from the padding box:
// 12 px inside the 1 px border + 2 x 16 px; 14 + 2 x 15 at lg), z-10 so the meter box
// (a later positioned sibling) does not cover its lower rows (2026-10-26
// review: taps there landed on the meter and did nothing).
const INFO_POPOVER_CLASS =
  "fixed z-40 inset-x-4 top-1/2 -translate-y-1/2 mx-auto max-w-md max-h-[80dvh] overflow-y-auto whitespace-normal break-words " +
  "rounded-lg border border-neutral-600 bg-neutral-900 px-3 py-2 text-left text-xs lg:text-sm leading-relaxed font-normal normal-case " +
  "tracking-normal text-neutral-200 shadow-2xl shadow-black/70 space-y-1.5 outline-none";
function InfoToggle({ label, children }) {
  const { open, toggle, wrapRef, buttonRef, tipId, onBlur } = useInfoPopover();
  return (
    <span ref={wrapRef} className="inline-flex" onBlur={onBlur}>
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-controls={tipId}
        aria-label={label}
        className="relative z-10 ml-1.5 inline-flex items-center justify-center w-3.5 h-3.5 lg:w-4 lg:h-4 rounded-full border border-neutral-500 text-[9px] lg:text-[10px] leading-none text-neutral-400 hover:text-neutral-200 hover:border-neutral-300 transition-colors cursor-pointer before:absolute before:-inset-[16px] lg:before:-inset-[15px] before:content-['']"
      >
        i
      </button>
      {open && (
        <div
          id={tipId}
          role="note"
          tabIndex={-1}
          data-cue-info=""
          className={INFO_POPOVER_CLASS}
        >
          {children}
        </div>
      )}
    </span>
  );
}

/** The "i" of a cue; info: { urgent, texts } (useCueRows.js). */
export const CueInfo = ({ cue, info }) => (
  <InfoToggle label={`About the ${cue} cue`}>
    {info.urgent && <p data-cue-narrowband-info="">{info.urgent}</p>}
    {info.texts.map((t) => <p key={t}>{t}</p>)}
  </InfoToggle>
);

/** Beside the resonance words: the voice heard now is the one to compare with (useCueRows.js setStart). */
export const SetStart = ({ disabled, run, className = "" }) => (
  <button type="button" disabled={disabled} onClick={run} data-cue-set-start=""
    className={`relative z-10 shrink-0 h-6 lg:h-7 px-2 rounded-md border border-neutral-600 bg-neutral-800 hover:bg-neutral-700 text-[11px] lg:text-xs font-medium whitespace-nowrap text-neutral-100 cursor-pointer disabled:cursor-default disabled:opacity-50 disabled:hover:bg-neutral-800 before:absolute before:-inset-x-1 before:-inset-y-[11px] lg:before:-inset-y-[9px] before:content-[''] ${className}`}>
    {SET_START}
  </button>
);

// On / off target in words with a filled / hollow dot: not colour alone. A
// held number's word has none and is dim like it.
// className gives it its width, and its height where an empty line would
// close up: under 13 em the longest word (about 12 em with its dot) gives way
// to its short form.
export const PitchWord = ({ word, status, color, hollow, className = "" }) => (
  <span className={`@container flex items-center gap-1 font-semibold whitespace-nowrap ${className} ${status ? statusTextClass(status) : "text-neutral-400"}`}>
    {word && (
      <>
        {status && <span aria-hidden="true" className="w-[7px] h-[7px] rounded-full box-border shrink-0 forced-color-adjust-none"
          style={hollow ? { border: `1.5px solid ${color}` } : { background: color }} />}
        <span data-cue-word="">
          {word === DEEP_WORD ? <><span className="@max-[13em]:hidden">{word}</span><span className="@min-[13em]:hidden">{DEEP_WORD_SHORT}</span></> : word}
        </span>
      </>
    )}
  </span>
);

const span = (G, b) => ({ y0: G.y(b.x1), y1: G.y(b.x0) });

/** SVG: the track with the typical bands and the target's outline. */
export function MeterTrack({ G, bands, dashed, highlight }) {
  const gradId = useId();
  const clipId = useId();
  const pill = { x: G.trackX, y: G.trackTop, width: G.trackW, height: G.trackBot - G.trackTop, rx: G.trackW / 2 };
  return (
    <>
      <defs>
        {/* darker at the bottom, lighter at the top (the "lower / darker"
            end is down) */}
        <linearGradient id={gradId} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#111111" />
          <stop offset="1" stopColor="#2c2c2c" />
        </linearGradient>
        <clipPath id={clipId}><rect {...pill} /></clipPath>
      </defs>
      <rect data-cue-track="" {...pill} fill={`url(#${gradId})`} stroke={TRACK_STROKE} strokeWidth="1" />
      {/* The bands as the mockup's soft fills (owner's "Twin columns"
          pick; 2026-10-26 review: drawn as outlined boxes with a median
          line they read as boxes stacked in a tube): neutral-400 at 24 %
          (pitch) or 13 % (the approximate resonance bands) across the
          track, clipped to its pill, no outline and no median line; one
          hairline at the men's band's lower edge, dashed on resonance.
          The fills are below 3:1 against the track by design (a soft
          band); the words beside them name each band. */}
      {bands && (
        <g clipPath={`url(#${clipId})`}>
          {["men", "women"].map((k) => {
            const b = bands[k];
            if (!b) return null;
            const { y0, y1 } = span(G, b);
            return (
              <g key={k} data-cue-band={k}>
                <rect x={G.trackX + 0.5} y={y0} width={G.trackW - 1} height={Math.max(1, y1 - y0)}
                  className={dashed ? "fill-neutral-400/13" : "fill-neutral-400/24"} />
                {k === "men" && (
                  <line x1={G.trackX + 0.5} x2={G.trackX + G.trackW - 0.5} y1={y1} y2={y1} className="stroke-neutral-300/60"
                    strokeWidth="1" strokeDasharray={dashed ? "3 2" : undefined} data-cue-band-edge="" />
                )}
              </g>
            );
          })}
        </g>
      )}
      {highlight && (() => {
        const { y0, y1 } = span(G, highlight);
        return (
          <rect
            data-cue-highlight=""
            x={G.trackX - 6}
            y={y0}
            width={G.trackW + 12}
            height={Math.max(1, y1 - y0)}
            rx={highlight.style.rx}
            fill={highlight.style.fill}
            stroke={highlight.style.stroke}
            strokeWidth={highlight.style.strokeWidth}
          />
        );
      })()}
    </>
  );
}

/** SVG: the bands' names, as cueMeterGeometry.js placed them. lines: the heights of a graph's lines that run on under them; they make way for the words. */
export function MeterLabels({ G, labels, judged, lines = [] }) {
  return labels.map((l) => (
    <text key={l.key} textAnchor="end" fontSize={G.fs} data-cue-label={l.key}
      {...(lines.some((y) => y > l.top - 1 && y < l.top + l.lines.length * G.lh) ? { stroke: HALO, strokeWidth: 4, strokeLinejoin: "round", paintOrder: "stroke" } : {})}>
      {l.lines.map((ln, i) => (
        <tspan key={i} x={G.labelW} y={l.top + i * G.lh + G.fs * 0.82}
          className={ln.strong ? `${judged ? "fill-green-400" : "fill-neutral-200"} cue-target-word` : "fill-neutral-400"} fontWeight={ln.strong ? 600 : undefined}>{ln.t}</tspan>
      ))}
    </text>
  ));
}

/** SVG: where the session started (startX), joined to the thumb; the mark beside the track is seen while the thumb covers the ring. */
export function MeterStart({ G, startX, dotPos, color, r }) {
  if (startX === null || startX === undefined) return null;
  const edge = G.trackCx + G.thumbW / 2 + 2; // the thumb's dark rim
  return (
    <>
      <path d={`M ${edge} 0 l 4.5 -3.5 v 7 z`} className="fill-neutral-300" style={{ transform: `translateY(${G.y(startX)}px)` }} data-cue-start-mark="" />
      {dotPos && (
        <line x1={G.trackCx} x2={G.trackCx} y1={G.y(startX)} y2={G.y(dotPos.x)} stroke={color} strokeOpacity={0.55} strokeWidth="2" data-cue-change="" />
      )}
      <circle cx={G.trackCx} cy={0} r={r} fill="none" className="stroke-neutral-300" strokeWidth="1.25"
        style={{ transform: `translateY(${G.y(startX)}px)` }} data-cue-start="" />
    </>
  );
}

// The thumb: an HTML element over the SVG so its 200 ms transform transition
// runs on the compositor — an SVG element's transition runs on the main thread
// at the display rate (measurements/main-thread-cpu-2026-10-08.md). Hollow = a
// 1.5 px ring (off target). A chevron inside it when the value is pinned at an
// end of the scale. Its colours are inline backgrounds, kept as authored under
// Windows high contrast (forced-color-adjust: none), where they would otherwise
// be flattened to the page colour. No transition under prefers-reduced-motion:
// the thumb jumps.
export function MeterThumb({ G, dotPos, color, hollow, opacity }) {
  return (
    <span
      data-cue-dot-mark=""
      aria-hidden="true"
      className="absolute left-0 top-0 flex items-center justify-center rounded-full box-border pointer-events-none forced-color-adjust-none motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out"
      style={{
        width: G.thumbW,
        height: G.thumbH,
        background: hollow ? HALO : color,
        border: hollow ? `1.5px solid ${color}` : "none",
        boxShadow: `0 0 0 2px ${HALO}`,
        opacity,
        transform: `translate(${G.trackCx - G.thumbW / 2}px, ${G.y(dotPos.x) - G.thumbH / 2}px)`,
        willChange: "transform",
      }}
    >
      {dotPos.beyond !== 0 && (
        <svg width="10" height="6" viewBox="0 0 10 6" data-cue-dot="" className="block">
          <path d={dotPos.beyond > 0 ? "M 1.5 5 L 5 1.5 L 8.5 5" : "M 1.5 1 L 5 4.5 L 8.5 1"} fill="none"
            stroke={hollow ? color : HALO} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </span>
  );
}
