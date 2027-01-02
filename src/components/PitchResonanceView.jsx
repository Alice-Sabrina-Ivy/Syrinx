// PitchResonanceView.jsx — the "Pitch & Resonance" tab (2026-12-13; the
// "Pitch" tab before): the pitch graph (PitchTrace) with the number, the word,
// the note and the steadiness under it (PitchReadout) and the resonance graph (ResonanceTrace, the last 15 s
// of the resonance cue) with its words, each behind a switch. Both on: they share the
// screen, pitch the taller one; one on: it takes the whole tab. The last graph that is on cannot be
// switched off. The choice is kept in localStorage (site data blocked: kept
// for the page visit only). Beside the switches: the last minute of the
// microphone as a file (saveLastMinute null: nothing to save).

import { useState } from "react";
import { PitchReadout } from "./PitchReadout";
import { PitchTrace } from "./PitchTrace";
import { ResonanceTrace } from "./ResonanceTrace";
import { SaveLastMinute } from "./SaveLastMinute";
import { SetStart } from "./cueParts";
import { useCueRows } from "./useCueRows";
import { pitchTargetFor } from "../utils/trainingDirection";

const KEY = "syrinx_graphs";
const GRAPHS = [
  { id: "pitch", label: "Pitch" },
  { id: "resonance", label: "Resonance" },
];

function loadShown() {
  try {
    const v = localStorage.getItem(KEY);
    if (v) {
      const ids = v.split(",");
      const shown = { pitch: ids.includes("pitch"), resonance: ids.includes("resonance") };
      if (shown.pitch || shown.resonance) return shown;
    }
  } catch { /* site data blocked */ }
  return { pitch: true, resonance: true };
}
function saveShown(shown) {
  try { localStorage.setItem(KEY, GRAPHS.filter((g) => shown[g.id]).map((g) => g.id).join(",")); } catch { /* site data blocked */ }
}

/** The words of the Dashboard's resonance row, and its button. */
function ResonanceReadout(props) {
  const { resonance } = useCueRows(props);
  return (
    <div className="mt-1 h-8 shrink-0 flex items-center justify-center gap-3" data-resonance-readout={resonance.state}>
      <span className={`text-[13px] sm:text-base font-medium ${resonance.held ? "text-neutral-400" : "text-neutral-200"}`} data-resonance-words="">{resonance.words}</span>
      {resonance.setStart && <SetStart {...resonance.setStart} />}
    </div>
  );
}

export function PitchResonanceView({
  resonanceTrace, saveLastMinute = null, direction,
  resonanceRef, subscribeResonance, resonanceStatus, startMark, following,
  pitchTraceRef, pitchTipRef, subscribeTrace, traceNow, voiced, holding, quiet, noPitch = false, line, steadiness, steadinessHz, steadinessHeld,
}) {
  const [shown, setShown] = useState(loadShown);
  const both = shown.pitch && shown.resonance;
  const toggle = (id) => {
    const next = { ...shown, [id]: !shown[id] };
    if (!next.pitch && !next.resonance) return; // one graph always stays
    setShown(next);
    saveShown(next);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 gap-2" data-graphs-view="">
      <div className="flex flex-wrap items-center justify-center gap-x-3 min-[400px]:gap-x-5 shrink-0">
        <div role="group" aria-label="Graphs shown" className="flex gap-3 min-[400px]:gap-4" data-graph-switches="">
          {GRAPHS.map(({ id, label }) => {
            const on = shown[id];
            const locked = on && !both;
            return (
              <button
                key={id}
                type="button"
                role="switch"
                aria-checked={on}
                aria-disabled={locked || undefined}
                title={locked ? "At least one graph stays on" : undefined}
                onClick={() => toggle(id)}
                data-graph-switch={id}
                className={`flex items-center gap-2 h-11 px-1 text-sm ${on ? "text-neutral-100" : "text-neutral-400"} ${locked ? "cursor-default" : "cursor-pointer"}`}
              >
                <span
                  aria-hidden="true"
                  className={`hc-switch relative w-10 h-5 shrink-0 rounded-full transition-colors ${on ? (locked ? "bg-purple-600/60" : "bg-purple-600") : "bg-neutral-700"}`}
                >
                  <span className={`hc-switch-thumb absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform ${on ? "translate-x-5" : ""}`} />
                </span>
                {label}
              </button>
            );
          })}
        </div>
        <SaveLastMinute onSave={saveLastMinute} />
      </div>
      {shown.pitch && (
        <div className={`flex flex-col basis-0 ${both ? "grow-[3] min-h-[220px]" : "grow min-h-[240px]"}`} data-graph="pitch">
          <div className="flex-1 min-h-0">
            <PitchTrace pitchTraceRef={pitchTraceRef} pitchTipRef={pitchTipRef} subscribeTrace={subscribeTrace} traceNow={traceNow}
              voiced={line.voiced} holding={line.holding} pitchLevel={line.pitchLevel} target={pitchTargetFor(direction)} />
          </div>
          <PitchReadout {...line} direction={direction} steadiness={steadiness} steadinessHz={steadinessHz} steadinessHeld={steadinessHeld} />
        </div>
      )}
      {shown.resonance && (
        <div className={`flex flex-col basis-0 ${both ? "grow-[2] min-h-[170px]" : "grow min-h-[240px]"}`} data-graph="resonance">
          <div className="flex-1 min-h-0"><ResonanceTrace trace={resonanceTrace} /></div>
          <ResonanceReadout direction={direction} pitchVoiced={voiced} pitchHolding={holding} quiet={quiet} noPitch={noPitch}
            resonanceRef={resonanceRef} subscribeResonance={subscribeResonance} resonanceStatus={resonanceStatus} startMark={startMark} following={following} />
        </div>
      )}
    </div>
  );
}
