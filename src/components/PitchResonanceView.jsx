// PitchResonanceView.jsx — the "Pitch & Resonance" tab (2026-12-13; the
// "Pitch" tab before): the pitch graph (PitchTrace with its Hz / note /
// steadiness readout) and the resonance graph (ResonanceTrace, the last 15 s
// of the resonance cue), each behind a switch. Both on: they share the
// screen; one on: it takes the whole tab. The last graph that is on cannot be
// switched off. The choice is kept in localStorage (site data blocked: kept
// for the page visit only).

import { useState } from "react";
import { PitchTrace } from "./PitchTrace";
import { ResonanceTrace } from "./ResonanceTrace";
import { NetControls } from "../resonance-net/NetControls";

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

export function PitchResonanceView({ resonanceTrace, net, ...pitchProps }) {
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
      <div role="group" aria-label="Graphs shown" className="flex justify-center gap-4 shrink-0" data-graph-switches="">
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
      {shown.pitch && (
        <div className={`flex-1 ${both ? "min-h-[200px]" : "min-h-[240px]"}`} data-graph="pitch">
          <PitchTrace {...pitchProps} />
        </div>
      )}
      {shown.resonance && net && <NetControls {...net} />}
      {shown.resonance && (
        <div className={`flex-1 ${both ? "min-h-[160px]" : "min-h-[240px]"}`} data-graph="resonance">
          <ResonanceTrace trace={resonanceTrace} />
        </div>
      )}
    </div>
  );
}
