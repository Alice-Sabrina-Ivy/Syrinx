// LineMeterRows.jsx — the Dashboard's "line + meter" layout (2026-12-21,
// measurements/line-meter-layout-2026-12-21.md): pitch and resonance each get
// one card, a 15 s line whose scale runs straight into the vertical meter at
// its right end, with the number and the words in the card's header. "Two
// meters" (CueStrip.jsx under a separate pitch graph) is the other layout
// (utils/layoutSetting.js).
//
// Pitch is the big one (2026-12-22). From lg up it takes the whole height at
// the left; the resonance and the "Likely heard as" panel share the column at
// its right. Phones stack the two graphs, pitch the taller one; short
// landscape puts them side by side.
//
// One look answers both "how was it" and "how is it now": the line and the
// meter share the axis (pitchScale.js) and its two ends in pixels
// (cueMeterGeometry.js lineMeterPad), so a value sits at the same height in
// both. In the pitch row the line is each moment and the meter the ~1.5 s
// level the target judges (the caption says so: after a change of voice they
// stand apart until the level has followed); in the resonance row both are the
// same reading.
//
// Nothing moves when the voice starts, stops or switches: the header has a
// fixed height and every number and word a reserved place; the graph's box
// follows the window only. What the cues show, their states and words are
// useCueRows.js / cueStripModel.js, as in the other layout, and so are the
// data-cue hooks. Drawing: the two canvases redraw together on one scheduler
// (createRedrawGroup), the meter is an SVG that changes only with its values,
// and the thumb moves by a composited transform.

import { memo, useId, useMemo, useRef, useState } from "react";
import { PitchTrace } from "./PitchTrace";
import { ResonanceTrace } from "./ResonanceTrace";
import { SteadinessReadout } from "./SteadinessReadout";
import { axisPos, dotOpacity, numberClass } from "./cueStripModel";
import { bandLabels, lineMeterGeometry, lineMeterPad } from "./cueMeterGeometry";
import { CaptionText, CueHnr, CueInfo, Fixed, LevelSpan, MeterLabels, MeterStart, MeterThumb, MeterTrack, NoteName, PitchWord, SetStart } from "./cueParts";
import { usePitchScale } from "./pitchScale";
import { createRedrawGroup } from "./traceRedrawScheduler";
import { LG, useBoxSize, useMedia } from "./useMedia";
import { useCueRows } from "./useCueRows";

const PADS = { phone: lineMeterPad(false), desktop: lineMeterPad(true) };

// The meter over the graph's right end. Memoised: it changes with its values
// (at most a few times a second), not with the lines.
const RowMeter = memo(function RowMeter({ cue, h, pad, state, value, beyond, color, hollow, bands, highlight, startX }) {
  const G = useMemo(() => lineMeterGeometry(h, pad), [h, pad]);
  const labels = useMemo(() => bandLabels(G, bands, highlight, { short: true }), [G, bands, highlight]);
  const opacity = dotOpacity(state), axes = usePitchScale().line;
  const dotPos = opacity !== null && value != null ? axisPos(cue, value, { clamp: beyond, axes }) : null;
  return (
    <>
      <svg width={pad.right} height={h} className="absolute left-0 top-0 block overflow-visible" aria-hidden="true">
        <MeterTrack G={G} bands={bands} dashed={cue === "resonance"} highlight={highlight} />
        <MeterLabels G={G} labels={labels} judged={cue === "pitch"} lines={highlight ? [G.y(highlight.x0), G.y(highlight.x1)] : undefined} />
        <MeterStart G={G} startX={startX} dotPos={dotPos} color={color} r={5} />
      </svg>
      {dotPos && <MeterThumb G={G} dotPos={dotPos} color={color} hollow={hollow} opacity={opacity} />}
    </>
  );
});

function Row({ cue, title, note, data, pad, header, className, children }) {
  const titleId = useId();
  const boxRef = useRef(null);
  const { h } = useBoxSize(boxRef);
  const { state, value, highlight, hollow } = data;
  const shown = dotOpacity(state) !== null && value != null;
  const r3 = (v) => String(Math.round(v * 1000) / 1000);
  return (
    <div
      className={`flex flex-col min-w-0 rounded-xl bg-neutral-900/60 border border-neutral-800 ${className}`}
      role="group"
      aria-labelledby={titleId}
      data-cue={cue}
      data-state={state}
      data-dot={shown ? "1" : "0"}
      data-hollow={shown && hollow ? "1" : "0"}
      data-value={value == null ? "" : r3(value)}
      {...(highlight ? { "data-target-low": r3(highlight.low), "data-target-high": r3(highlight.high) } : {})}
    >
      {/* Below lg the header is lower than the buttons' 44 px hit areas: they reach down over the graph (and the last one
          to the left), not out of the scroll area ("Set start" is taller than the round ones: less upwards). */}
      <div className="flex items-center gap-2 min-[400px]:gap-2.5 lg:gap-3 h-9 lg:h-11 shrink-0 px-2.5 lg:px-3.5 whitespace-nowrap max-lg:[&_button]:before:-top-[11px] max-lg:[&_[data-cue-set-start]]:before:-top-[8px] max-lg:[&_button]:before:-bottom-[21px]" data-cue-header="">
        <span className="shrink-0 inline-flex items-center">
          <span className="text-[13px] lg:text-sm font-medium text-neutral-300" id={titleId} data-cue-title="">
            {/* Two narrow cards side by side (a desktop at 200 % zoom): the note goes under the title, so that the words beside it keep inside the header. */}
            {title}{note && <span className="font-normal text-neutral-400 max-[399px]:text-[11px] shortland:max-[749px]:block shortland:max-[749px]:text-[11px] shortland:max-[749px]:leading-[13px]"><span className="shortland:max-[749px]:hidden"> · </span>{note}</span>}
          </span>
          <CueInfo cue={cue} info={data.info} />
        </span>
        {header}
      </div>
      <span className="sr-only" data-cue-sr="">{data.srText}</span>
      <div ref={boxRef} className="relative flex-1 min-h-0" data-cue-graph="">
        <div className="absolute inset-0">{children}</div>
        <div className="absolute right-0 top-0 bottom-0 pointer-events-none" style={{ width: pad.right }} data-cue-meter="">
          {h > 0 && (
            <RowMeter cue={cue} h={h} pad={pad} state={state} value={value} beyond={data.beyond} color={data.color} hollow={hollow}
              bands={data.bands} highlight={highlight} startX={data.startX} />
          )}
        </div>
      </div>
    </div>
  );
}

export function LineMeterRows({
  direction = null,
  pitchVoiced,
  pitchHolding,
  quiet,
  line, // the pitch cue's own (useCueRows.js)
  target,
  steadinessHz,
  steadinessHeld,
  hnr,
  pitchTraceRef,
  pitchTipRef,
  subscribeTrace,
  traceNow,
  resonanceTrace,
  resonanceRef,
  subscribeResonance = null,
  startMark,
  noPitch = false,
  following = false,
  resonanceStatus,
  // The "Likely heard as" panel, where it stands under the resonance graph (lg).
  panel = null,
  shortLandscape = false,
  className = "",
}) {
  const pad = useMedia(LG) ? PADS.desktop : PADS.phone;
  const [redraw] = useState(() => createRedrawGroup());
  const graph = useMemo(() => ({ pad, redraw }), [pad, redraw]);
  const { everVoiced, pitch, resonance } = useCueRows({
    direction, pitchVoiced, pitchHolding, quiet, noPitch, line, resonanceRef, subscribeResonance, startMark, following, resonanceStatus, axes: usePitchScale().line,
  });
  const { pitchLevel } = line, level = pitchLevel != null ? Math.round(pitchLevel) : null;

  return (
    <div className={`flex flex-col gap-2 min-w-0 min-h-0 ${className}`} data-cue-strip="" data-layout="rows">
      <div className="flex flex-col gap-2 flex-1 min-h-0 lg:flex-row shortland:flex-row">
        <Row
          className="basis-0 grow-[1.3] min-h-0 lg:grow shortland:grow"
          cue="pitch" title="Pitch" data={pitch} pad={pad}
          header={<>
            <span className={`shrink-0 text-[22px] lg:text-[28px] min-[1600px]:text-[34px] leading-none font-light tracking-tight ${numberClass(pitch)}`} data-cue-value="" data-cue-f0="">
              <Fixed widest={["000"]}>{level ?? <span className="text-[0.6em] align-middle">—</span>}</Fixed>
              <span className="text-[11px] lg:text-sm tracking-normal text-neutral-400 ml-1">Hz<LevelSpan level={pitch.value} state={pitch.state} className="max-lg:hidden" /></span>
            </span>
            <NoteName hz={pitchLevel} held={pitch.held} className="max-[399px]:hidden lg:shortland:max-[1179px]:hidden text-xs lg:text-sm" />
            <PitchWord {...pitch} className="flex-1 min-w-0 text-xs min-[400px]:text-[13px] lg:text-[15px] min-[1600px]:text-lg" />
            <span className="shrink-0 max-lg:[&_button]:before:-left-[21px] max-lg:[&_button]:before:-right-[11px]"><SteadinessReadout hz={steadinessHz} held={steadinessHeld} variant="compact" beside /></span>
          </>}
        >
          <PitchTrace
            pitchTraceRef={pitchTraceRef} pitchTipRef={pitchTipRef} subscribeTrace={subscribeTrace} traceNow={traceNow}
            voiced={line.voiced} holding={line.holding} pitchLevel={pitchLevel} target={target} row={graph}
          />
        </Row>
        <div className="basis-0 grow min-w-0 min-h-0 flex flex-col gap-2 lg:basis-[clamp(420px,38%,640px)] lg:grow-0 lg:shrink-0 lg:overflow-y-auto" data-side-column="">
          <Row
            className="basis-0 grow min-h-0 lg:min-h-[156px]"
            cue="resonance" title="Resonance" note="approx." data={resonance} pad={pad}
            // The longest words wrap inside the header's height on a narrow phone.
            header={<>
              <span className={`flex-1 min-w-0 whitespace-normal text-[13px] leading-[15px] lg:text-[15px] min-[1600px]:text-lg lg:leading-5 font-medium ${resonance.held ? "text-neutral-400" : "text-neutral-200"}`} data-cue-value="">{resonance.words}</span>
              {resonance.setStart && <SetStart {...resonance.setStart} />}
            </>}
          >
            <ResonanceTrace trace={resonanceTrace} row={graph} />
          </Row>
          {panel && <div className="shrink-0" data-heard-column="">{panel}</div>}
        </div>
      </div>
      {!shortLandscape && (
        <div className="flex items-center justify-between gap-2 h-4 shrink-0 px-1 text-[11px] lg:text-xs leading-4 text-neutral-400 whitespace-nowrap" data-cue-caption="">
          <span className="min-w-0 flex overflow-hidden">
            <CaptionText everVoiced={everVoiced} />
          </span>
          <CueHnr hnr={hnr} live={!line.quiet} />
        </div>
      )}
    </div>
  );
}
