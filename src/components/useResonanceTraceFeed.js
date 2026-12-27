// useResonanceTraceFeed.js — fills the resonance graph's buffer
// (resonanceTraceModel.js) for the Pitch & Resonance tab, 2026-12-13.
//
// It runs in App, so the graph has the last 15 s whichever tab is open. Every
// 250 ms and with each new reading it adds the row's value (the worker's u)
// and state, as the Dashboard's resonance thumb shows them, while there is a
// voice, with a pitch or without (useShownVoice.js: creak must not tear the
// line): the line ends with it, and the thumb alone keeps the last value for a
// while (2026-12-22; before, a dim line ran on through the pause). Meta: the
// typical bands, the direction's target outline and the start, as
// fractions of the resonance axis. No React state: nothing re-renders.
//
// The trained network's values (snap.reader "net") come 25 times a second with
// the moment they are of: each is a point of its own there (audio/lineFeed.js),
// while its worker hears a voice of the user's and can read it; the 4 Hz tick
// adds none.

import { useEffect, useRef } from "react";
import {
  TRAIL_EVERY_MS,
  axisPos,
  bandsFor,
  cueResonanceRef,
  cueRowStates,
  dotOpacity,
  highlightFor,
  resonanceClamp,
  rowValue,
  shownResonance,
} from "./cueStripModel";
import { createPlacedFeed } from "../audio/lineFeed";
import { createRowGate, ROW_WAIT_MS } from "./resonanceTraceModel";
import { isOfNow } from "../resonance-net/asOfNow";
import { anyValue } from "../resonance-net/rowState";
import { loadReference, REF_RETRY_MS, REF_RETRY_MAX_MS } from "./resonanceReference";

export function useResonanceTraceFeed({ trace, resonanceRef, subscribeResonance = null, resonanceStatus, pitchVoiced, pitchHolding, voice = pitchVoiced, quiet = !voice, noPitch = false, following = false, direction, startMark, waitMs = ROW_WAIT_MS }) {
  const latest = useRef(null);
  useEffect(() => { latest.current = { pitchVoiced, pitchHolding, voice, quiet, noPitch, following, resonanceStatus, direction }; });
  const refHolder = useRef(null);

  // The microphone is off: the next session starts with an empty graph, as the pitch graph does, and with a start of its own.
  useEffect(() => { if (resonanceStatus === "idle") { startMark.reset(); trace?.clear(); } }, [trace, resonanceStatus, startMark]);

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
    let bandsKey = null, bands = null;
    let hlKey = null, hlRef = null, highlight = null;
    let place = createPlacedFeed(), gate = createRowGate(waitMs), placed = null; // placed: the network's newest value on the line
    const point = () => {
      const p = latest.current;
      if (!p) return;
      const snap = resonanceRef?.current ?? null, reader = snap?.reader ?? "earlier";
      const ref = reader === "net" ? snap.ref : refHolder.current;
      const inputs = { ...p, snap, workerStatus: p.resonanceStatus };
      const state = shownResonance(cueRowStates({ ...inputs, hasRef: !!ref }).resonance, inputs);
      if (bandsKey !== ref) { bandsKey = ref; bands = ref ? bandsFor("resonance", ref) : null; }
      const hk = `${p.direction}`;
      if (hlKey !== hk || hlRef !== ref) { hlKey = hk; hlRef = ref; highlight = ref ? highlightFor("resonance", p.direction, ref) : null; }
      const start = state !== "narrowband" ? startMark.value(reader) : null;
      trace.setMeta({ reader, bands, highlight, startX: start != null ? axisPos("resonance", start)?.x ?? null : null });
      const now = performance.now(), value = rowValue("resonance", inputs, state);
      if (reader !== "net") { trace.push({ time: now, voiced: p.voice, state, value, clamp: resonanceClamp(snap) }); placed = null; return; }
      if (placed === null || snap.t < placed) { place = createPlacedFeed(); gate = createRowGate(waitMs); } // it takes over, or a new session
      if (snap.t === placed) return;
      placed = snap.t;
      // The row's state follows the page's flags, which come a little later than the values: here only what dims the line or ends it, and whether there is one.
      const mine = p.noPitch !== "quieter", first = state === "sustained" || state === "narrowband", read = isOfNow(snap) && mine, any = anyValue(snap), rough = !read && !first && mine && isOfNow({ ...snap, sure: any.sure }) && !(snap.t - snap.quietS <= snap.heldAt); // (rowState.js)
      const dim = first ? state : rough ? "rough" : "live";
      const points = place(snap.t, now, snap.clock ?? null, { voiced: snap.voice && (read || rough), state: dim, value: read ? snap.u : any.u });
      for (const { time, value: v } of gate(state === "narrowband" || dotOpacity(state) !== null, now, points)) trace.push({ time, ...v });
      if (read) startMark.hear(snap.u, ref, 1000 * snap.t);
    };
    const id = setInterval(point, TRAIL_EVERY_MS);
    const unsubscribe = subscribeResonance?.(point);
    return () => { clearInterval(id); unsubscribe?.(); };
  }, [trace, resonanceRef, subscribeResonance, startMark, waitMs]);
}
