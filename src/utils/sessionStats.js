// sessionStats.js — Summary statistics for a recorded session's frames.
// Shared by the dashboard's finalize path and the start-up repair of
// sessions that never got finalized (tab close / crash / mobile discard),
// so both write identical stat definitions. Pure — runnable in Node.

import { directionAt, pitchTargetFor, pitchStatus, isOnTarget } from "./trainingDirection.js";
import { pitchLevels } from "./pitchLevel.js";
import { AC } from "../audio/pitchPost.js";

// Linear-interpolated percentile of an ascending-sorted numeric array.
function percentileSorted(sorted, p) {
  if (!sorted.length) return null;
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.min(lo + 1, sorted.length - 1);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

// Pitch Range percentiles. A raw min/max over every recorded voiced
// frame reads ~50–400 Hz (the autocorrelation detector's range; 75–400 until 2026-12-16) on almost any
// session, because a handful of stray octave excursions always land in
// the recorded f0. p5..p95 is the range the voice actually spent its
// time in.
export const PITCH_RANGE_LOW_PCT = 0.05;
export const PITCH_RANGE_HIGH_PCT = 0.95;

/** The pitch detector a frame's f0 comes from (frames without the field: "ac", the only one before 2026-12-21). */
export const detectorOf = (f) => f.detector ?? AC;

/** Does the frame count? It has a pitch, and the page did not hide it (`voiceGate`: the voice filter heard no voice, or it was the room's own tone).
 *  Without a decision it counts. Somebody else's voice is not `voiced` here. measurements/session-figures-prereg-2026-12-24.md
 *  "held": a long note that stood though the filter heard no voice (audio/heldLine.js): it counts, for the pitch and the voiced duration. The formants and the tilt of a
 *  hum mean nothing, and its HNR is far over that of speech: an average with it could not be compared with older sessions'. Those are of the other frames. */
export const isCounted = (f) => f.voiced && f.f0 != null && f.voiceGate !== "hidden";

/** The pitch level at every frame, from its own detector's values alone. */
export function levelsByDetector(frames) {
  const of = new Map([...new Set(frames.map(detectorOf))].map((d) =>
    [d, pitchLevels(frames, (f) => f.timestampMs ?? 0, (f) => (isCounted(f) && detectorOf(f) === d ? f.f0 : null))]));
  return frames.map((f, i) => of.get(detectorOf(f))[i]);
}

/** How long a session is, in ms: as long as its frames go, not until somebody ended it: a microphone that was lost stops the count. (A computer that
 *  slept does so too, unless a frame still comes after it wakes: then the sleep is counted in.) */
export const framesEndMs = (frames) => frames.reduce((ms, f) => Math.max(ms, f.timestampMs ?? 0), 0);

// Compute summary statistics from the recorded frames that count (isCounted).
// Rows saved before 2026-12-24 have no `figuresFrom`: hidden moments count in
// their figures.
//
// Time on target (pctTimeInPitchTarget) is the share of voiced frames
// whose pitch LEVEL (utils/pitchLevel.js: running 1.5 s median — the
// targets are ranges of average speaking pitch, so single frames would
// mostly measure intonation) is on target — inside the band; a level past
// it in either direction is not (band-only since 2026-10-19, user
// decision; `pitchTargetRule: "band"` marks rows computed this way — rows
// saved before then counted "past the band in the direction of travel" as
// on target and keep their saved figures, no migration) — for the
// training direction in effect at that
// frame (`directionLog`: [{ atMs, direction }] on the frames' timestampMs
// clock — see utils/trainingDirection.js). Frames recorded while "Just
// exploring" have no target and don't count either way;
// pctVoicedWithPitchTarget says what share of the voiced time had one.
// With no direction log at all (sessions recorded before directions
// existed) both are null rather than assumed. There is no resonance (F2)
// target any more (pctTimeInResonanceTarget is null; older rows keep
// theirs).
//
// Two pitch detectors differ in what they call voice and in their errors, so
// no figure mixes them: all but the voiced duration come from the detector
// with the most voiced frames, named in `detector`; detectorPct is its share
// of the voiced frames (100: the only one; null: no voice).
export function computeSummaryStats(frames, { directionLog = null } = {}) {
  const allVoiced = frames.filter(isCounted);
  const counts = new Map([[AC, 0]]);
  for (const f of allVoiced) counts.set(detectorOf(f), (counts.get(detectorOf(f)) ?? 0) + 1);
  const detector = [...counts].reduce((a, b) => (b[1] > a[1] ? b : a))[0];
  const voicedFrames = allVoiced.filter((f) => detectorOf(f) === detector);
  const f0Values = voicedFrames.map((f) => f.f0), heard = voicedFrames.filter((f) => f.voiceGate !== "held");
  const f2Values = heard.filter((f) => f.f2 !== null).map((f) => f.f2);
  const f1Values = heard.filter((f) => f.f1 !== null).map((f) => f.f1);
  const f3Values = heard.filter((f) => f.f3 !== null).map((f) => f.f3);
  const tiltValues = heard.filter((f) => f.spectralTilt !== null).map((f) => f.spectralTilt);
  const hnrValues = heard.filter((f) => f.hnr !== null).map((f) => f.hnr);

  const avg = (arr) => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null;
  const med = (arr) => {
    if (!arr.length) return null;
    const sorted = [...arr].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  };
  const stdev = (arr) => {
    if (arr.length < 2) return null;
    const mean = avg(arr);
    const variance = arr.reduce((sum, v) => sum + (v - mean) ** 2, 0) / (arr.length - 1);
    return Math.sqrt(variance);
  };

  // Time on target (per frame's pitch level, against that frame's direction).
  const hasLog = Array.isArray(directionLog) && directionLog.length > 0;
  let pitchWithTarget = 0, pitchOnTarget = 0;
  if (hasLog && voicedFrames.length > 0) {
    const ordered = [...voicedFrames].sort((a, b) => (a.timestampMs ?? 0) - (b.timestampMs ?? 0));
    const levels = pitchLevels(ordered, (f) => f.timestampMs ?? 0, (f) => f.f0);
    ordered.forEach((f, i) => {
      const st = pitchStatus(levels[i], pitchTargetFor(directionAt(directionLog, f.timestampMs ?? 0)));
      if (st !== null) { pitchWithTarget++; if (isOnTarget(st)) pitchOnTarget++; }
    });
  }

  // Estimate voiced duration. DSP analysis runs once per chunk arrival
  // (default chunkMs = 25), not once per WINDOW_MS — so frames are ~25 ms
  // apart in steady state. The earlier 50 ms constant double-counted.
  const frameDurationMs = 25;
  const voicedDurationSeconds = Math.round((allVoiced.length * frameDurationMs) / 1000);

  // Typed-array sort is numeric and avoids Math.min(...arr)-style spread
  // (engine arg-count limits on long sessions: 60+ minutes of voiced
  // frames at ~40 fps = >100K values).
  const f0Sorted = Float64Array.from(f0Values).sort();

  return {
    avgF0: avg(f0Values),
    medianF0: med(f0Values),
    avgF1: avg(f1Values),
    avgF2: avg(f2Values),
    medianF2: med(f2Values),
    avgF3: avg(f3Values),
    avgSpectralTilt: avg(tiltValues),
    avgHnr: avg(hnrValues),
    pitchRangeLow: percentileSorted(f0Sorted, PITCH_RANGE_LOW_PCT),
    pitchRangeHigh: percentileSorted(f0Sorted, PITCH_RANGE_HIGH_PCT),
    pitchStdev: stdev(f0Values),
    pctTimeInPitchTarget: pitchWithTarget
      ? Math.round((pitchOnTarget / pitchWithTarget) * 100)
      : null,
    pctVoicedWithPitchTarget: hasLog && voicedFrames.length > 0
      ? Math.round((pitchWithTarget / voicedFrames.length) * 100)
      : null,
    pitchTargetRule: hasLog ? "band" : null,
    pctTimeInResonanceTarget: null,
    voicedDurationSeconds,
    figuresFrom: "shown",
    detector,
    detectorPct: allVoiced.length === 0 ? null
      : voicedFrames.length === allVoiced.length ? 100
      : Math.min(99, Math.round((100 * voicedFrames.length) / allVoiced.length)),
  };
}
