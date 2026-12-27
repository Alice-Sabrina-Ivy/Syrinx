// useLastMinuteLines.js — keeps the last minute of both lines while listening,
// for LastMinute.jsx. Runs in App, whichever tab is open.
import { useEffect, useState } from "react";
import { createLastMinuteLines } from "./lastMinuteLines";

export function useLastMinuteLines({ on, pitchTraceRef, subscribeTrace, resonanceTrace, epoch }) {
  const [lines] = useState(() => createLastMinuteLines());
  useEffect(() => {
    lines.clear();
    if (!on) return undefined;
    const offPitch = subscribeTrace(() => lines.addPitch(pitchTraceRef.current));
    const offResonance = resonanceTrace.subscribe(() => lines.addResonance(resonanceTrace.points, resonanceTrace.meta()));
    return () => { offPitch(); offResonance(); };
  }, [on, lines, pitchTraceRef, subscribeTrace, resonanceTrace, epoch]);
  return lines;
}
