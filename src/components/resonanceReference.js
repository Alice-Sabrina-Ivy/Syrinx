// resonanceReference.js — the resonance reference the cue strip and the
// Pitch & Resonance tab's graph draw with (moved out of CueStrip.jsx
// 2026-12-13 so both share one fetch).

// The resonance lab's assets (one source of truth): fetched once. A failed
// fetch is not cached (it was cached as null until a page reload — 2026-10-19
// review S-2): the strip asks again when the resonance worker's status
// changes (it loads the same reference.json) and, while the worker is
// ready but the strip still has no reference, on a timer that backs off
// from 10 s to 80 s (review F2-2: a failure while the worker was already
// ready otherwise left the cue at "starting…" until a reload).
export const REF_RETRY_MS = 10000;
export const REF_RETRY_MAX_MS = 80000;
let refPromise = null;
export function loadReference() {
  if (!refPromise) {
    const get = (name) => fetch(`${import.meta.env.BASE_URL}resonance-lab/${name}`)
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
    const p = Promise.all([get("reference.json"), get("cue-bands.json")])
      .then(([reference, cueBands]) => (reference ? { reference, cueBands } : null));
    refPromise = p;
    p.then((r) => { if (!r && refPromise === p) refPromise = null; });
  }
  return refPromise;
}

