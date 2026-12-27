// PitchReadout.jsx — the pitch number under the graph of the Pitch & Resonance
// tab: the same number, colour and word as in the Dashboard's pitch row
// (cueStripModel.js pitchReadout), with the note and the steadiness. Every
// part keeps its room, so nothing moves as the voice comes and goes.

import { SteadinessReadout } from "./SteadinessReadout";
import { Fixed, LevelSpan, NoteName, PitchWord } from "./cueParts";
import { numberClass, pitchReadout } from "./cueStripModel";
import { hzToNote } from "../utils/pitchUtils";

// The note's cents are shown only while the voice holds it: the pitch of the
// last second spreads (standard deviation, the steadiness reading) less than a
// quarter semitone, so 95 % of it lies within the half semitone that belongs
// to the note named. In speech the cents were a number that changed five times
// a second and said nothing (measurements/pitch-line-2026-12-21.md §4).
const STEADY_NOTE_ST = 0.25;

export function PitchReadout({ voiced, holding, quiet = !voiced, noPitch, pitch, pitchLevel, direction, steadiness, steadinessHeld }) {
  const r = pitchReadout({ voiced, holding, quiet, noPitch, pitchLevel, pitch, direction });
  const cents = pitchLevel != null ? hzToNote(pitchLevel)?.cents : null;
  const steady = !r.held && cents != null && steadiness != null && steadiness < STEADY_NOTE_ST;
  return (
    <div className="mt-2 shrink-0 flex flex-wrap items-baseline justify-center gap-x-4 gap-y-0.5" data-pitch-readout={r.state}>
      <span className={`text-3xl font-light whitespace-nowrap ${numberClass(r)}`} data-pitch-number="">
        <Fixed widest={["000"]}>{pitchLevel != null ? Math.round(pitchLevel) : "—"}</Fixed>
        <span className="text-base text-neutral-400 ml-1">Hz</span>
        <LevelSpan {...r} className="text-neutral-400 ml-0.5" />
      </span>
      <span className="inline-flex items-baseline">
        <NoteName hz={pitchLevel} held={r.held} className="text-lg font-medium" />
        <span className={`text-xs text-neutral-400 ml-1 inline-block min-w-[4ch] tabular-nums ${steady ? "" : "invisible"}`} data-cents="">
          {cents >= 0 ? "+" : ""}
          {cents}¢
        </span>
      </span>
      <PitchWord {...r} className="w-[13em] text-[13px] sm:text-base" />
      <SteadinessReadout value={steadiness} held={steadinessHeld} variant="inline" />
    </div>
  );
}
