// useResonanceTraceFeed.js — fills the resonance graph's buffer
// (resonanceTraceModel.js) for the Pitch & Resonance tab, 2026-12-13.
//
// It runs in App, so the graph has the last 15 s whichever tab is open. Each
// 250 ms tick is the cue strip's own (CueStrip.jsx): the resonance row's hold
// (K4, createVoiceHoldRef), then cueRowStates, then the row's value (the
// worker's u) and the vtln clamp — so the graph draws what the Dashboard's
// resonance thumb shows. A new reading adds a point between ticks, with the
// last tick's hold, as the strip shows it at once too (2026-12-15). (It keeps its own hold instance; the two holds get
// the same inputs and can differ by at most a tick at an edge.) Meta: the
// typical bands, the direction's target outline and the shown start, as
// fractions of the resonance axis. No React state: nothing re-renders.

import { useEffect, useRef } from "react";
import {
  TRAIL_EVERY_MS,
  axisPos,
  bandsFor,
  createVoiceHoldRef,
  cueResonanceRef,
  cueRowStates,
  highlightFor,
  resonanceClamp,
  rowValue,
  shownStart,
} from "./cueStripModel";
import { loadReference, REF_RETRY_MS, REF_RETRY_MAX_MS } from "./resonanceReference";

export function useResonanceTraceFeed({ trace, resonanceRef, subscribeResonance = null, resonanceStatus, pitchVoiced, pitchHolding, pitchLevel, intensity, direction }) {
  const latest = useRef(null);
  useEffect(() => { latest.current = { pitchVoiced, pitchHolding, pitchLevel, intensity, resonanceStatus, direction }; });
  const refHolder = useRef(null);

  // The reference: as the strip loads it (retried on a status change and,
  // while the worker is ready, on a backing-off timer).
  useEffect(() => {
    if (refHolder.current) return undefined;
    let alive = true;
    let timer = null;
    let wait = REF_RETRY_MS;
    const attempt = () => {
      loadReference().then((r) => {
        if (!alive) return;
        if (r) { refHolder.current = r.reference?.vtln ? cueResonanceRef(r.reference.vtln, r.cueBands) : null; return; }
        if (latest.current?.resonanceStatus !== "ready") return;
        timer = setTimeout(attempt, wait);
        wait = Math.min(wait * 2, REF_RETRY_MAX_MS);
      });
    };
    attempt();
    return () => { alive = false; clearTimeout(timer); };
  }, [resonanceStatus]);

  useEffect(() => {
    if (!trace) return undefined;
    const hold = createVoiceHoldRef();
    let bandsKey = null, bands = null;
    let hlKey = null, hlRef = null, highlight = null;
    let resonanceHold = false;
    const point = (tick) => {
      const p = latest.current;
      if (!p) return;
      const ref = refHolder.current;
      const snap = resonanceRef?.current ?? null;
      if (tick) resonanceHold = hold.tick({ pitchVoiced: p.pitchVoiced, pitchHolding: p.pitchHolding, pitchLevel: p.pitchLevel, intensity: p.intensity, snap, workerStatus: p.resonanceStatus, hasRef: !!ref }, performance.now());
      const inputs = { ...p, snap, workerStatus: p.resonanceStatus, resonanceHold };
      const state = cueRowStates({ ...inputs, hasRef: !!ref }).resonance;
      trace.push({ time: performance.now(), state, value: rowValue("resonance", inputs), clamp: resonanceClamp(snap) });
      if (bandsKey !== ref) { bandsKey = ref; bands = ref ? bandsFor("resonance", ref) : null; }
      const hk = `${p.direction}`;
      if (hlKey !== hk || hlRef !== ref) { hlKey = hk; hlRef = ref; highlight = ref ? highlightFor("resonance", p.direction, ref) : null; }
      const start = state !== "narrowband" ? shownStart(snap) : null;
      trace.setMeta({ bands, highlight, startX: start != null ? axisPos("resonance", start)?.x ?? null : null });
    };
    const id = setInterval(() => point(true), TRAIL_EVERY_MS);
    const unsubscribe = subscribeResonance?.(() => point(false));
    return () => { clearInterval(id); unsubscribe?.(); };
  }, [trace, resonanceRef, subscribeResonance]);
}
