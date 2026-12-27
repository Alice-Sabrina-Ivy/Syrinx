// hear.js — Voice Shaper's controller (voice-preview/controller.js: its worker, WORLD, the rendering, unchanged) driven for several versions of one
// recording, kept side by side. rebuild: the recording taken apart and put together unchanged. The versions go through the same vocoder, so the rebuild and
// not the raw recording is what they are compared with; else the vocoder's own sound gives the changed one away.
//
//   createHear({ wanted: [{ st, pct }], createController }) -> { subscribe, getState, record, stop, recordAgain, readyInMs, setWanted, dispose }
//   state { phase (the controller's), seconds (while recording), stage ("model" | ... while a noise-reduced analysis runs), rearming (Record waits),
//     analysis (the worker's own words about the recording: median, limits, noise), original, rebuild ({ pcm, rate } | null),
//     versions ({ [versionKey(st, pct)]: { st, pct, pcm, rate } }), failed ([versionKey]: could not be made, not asked for again) }

export const versionKey = (st, pct) => `${st}/${pct}`;

export function createHear({ wanted, createController }) {
  const ctl = createController(), listeners = new Set();
  let want = [...wanted], rebuild = null, asked = null; // asked: the key of the version that is being made
  let state = { phase: "loading", seconds: null, stage: null, rearming: false, analysis: null, original: null, rebuild: null, versions: {}, failed: [] };

  function emit(patch) {
    state = { ...state, ...patch };
    for (const fn of listeners) fn(state);
  }

  /** Ask for every version that is not there yet; the controller keeps one waiting, so each answer asks again. */
  function requestMissing(s) {
    if (s.phase !== "preview" || s.rendering || s.reanalysing) return;
    const next = want.find(({ st, pct }) => (st !== 0 || pct !== 0) && !state.versions[versionKey(st, pct)] && !state.failed.includes(versionKey(st, pct)));
    if (!next) return;
    asked = versionKey(next.st, next.pct);
    ctl.render(next.st, next.pct);
  }

  const unsub = ctl.subscribe((s) => {
    const patch = { phase: s.phase, seconds: s.level ? s.level.seconds : s.phase === "recording" ? 0 : null, stage: s.analysingStage, rearming: !!s.rearming };
    if (s.analysis !== state.analysis) { // a new recording, or none: the old versions go
      patch.analysis = s.analysis;
      patch.versions = {}; patch.failed = []; asked = null;
      patch.original = s.analysis && s.original ? { pcm: s.original, rate: s.analysis.captureRate > 96000 ? s.analysis.rate : s.analysis.captureRate } : null;
    }
    // the rebuild comes with the analysis (and again after a noise-reduction re-analysis)
    if (s.rebuild !== rebuild) {
      rebuild = s.rebuild;
      patch.rebuild = s.analysis && s.rebuild ? { pcm: s.rebuild, rate: s.analysis.rate } : null;
    }
    const versions = patch.versions ?? state.versions, p = s.preview, key = p && versionKey(p.st, p.pct);
    if (p && !versions[key]) patch.versions = { ...versions, [key]: { st: p.st, pct: p.pct, pcm: p.pcm, rate: p.rate } };
    if (asked && s.phase === "preview" && !s.rendering && !s.reanalysing) {
      if (!(patch.versions ?? versions)[asked]) patch.failed = [...state.failed, asked];
      asked = null;
    }
    emit(patch);
    requestMissing(s);
  });

  return {
    subscribe(fn) { listeners.add(fn); fn(state); return () => listeners.delete(fn); },
    getState: () => state,
    readyInMs: () => ctl.readyInMs(),
    record: () => ctl.record(),
    stop: () => ctl.stop(),
    /** A new recording: from a preview or an error the worker starts fresh (Voice Shaper's Record again). */
    recordAgain() {
      const { phase } = ctl.getState();
      return phase === "preview" || phase === "error" || phase === "memory" ? ctl.recordAgain() : ctl.record();
    },
    setWanted(next) { want = [...next]; requestMissing(ctl.getState()); },
    dispose() { unsub(); listeners.clear(); ctl.dispose(); },
  };
}
