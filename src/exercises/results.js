// results.js — what a lesson measures and saves (pure; tests/exercises/results-test.js).
// docs/guided-exercises-design.md §8.
//
// "Count on your target" (P6): the frames the hook hands the exercise frame tap
// (exercises/bridge.js — the same frame a session recording stores) while a measuring
// card is on screen, stamped with the time they arrived. The result uses the session
// statistics' own rule and functions (utils/sessionStats.js): isCounted says which frames
// count (not what the page hides, nor somebody else's voice; a held note does), the
// figures come from one pitch detector, the one with the most of them, and the pitch LEVEL
// (running 1.5 s median, utils/pitchLevel.js) is judged against the band; only the band
// counts as on target. Reported: the median level, the share of those frames whose level
// is in the band (null with no band), for a more masculine goal the share below it
// ("deep": neither on nor off target, utils/trainingDirection.js), and the voiced time
// (25 ms per counted frame). Under MIN_VOICED_S nothing is reported.
//
// Saved rows (Dexie `exerciseResults`, one per lesson run that reached its result card):
//   { exerciseId, startedAt, endedAt, direction, sessionId (the session recording at the
//     time, or null), feel ("easy" | "effort" | "strained" | null), results ({} or numbers) }
// No audio is ever saved.

import { computeSummaryStats, detectorOf, isCounted } from "../utils/sessionStats.js";
import { pitchLevels } from "../utils/pitchLevel.js";
import { pitchStatus, pitchTargetFor, isTrainingDirection } from "../utils/trainingDirection.js";
import { classifyImportResult, exerciseResultKey } from "../utils/exportFormat.js";

export const MIN_VOICED_S = 3;
const FRAME_S = 0.025;

export const FEELS = Object.freeze(["easy", "effort", "strained"]);

/** Collects frames with their arrival time: of each what the session statistics' rule reads. */
export function createFrameLog() {
  let rows = [], counted = 0;
  return {
    push(frame, atMs) {
      const row = { timestampMs: atMs, voiced: !!frame?.voiced, f0: frame?.f0 ?? null, voiceGate: frame?.voiceGate, detector: frame?.detector };
      rows.push(row);
      if (isCounted(row)) counted++;
    },
    clear() { rows = []; counted = 0; },
    get length() { return rows.length; },
    voicedSeconds: () => counted * FRAME_S,
    /** Frames in the session-statistics shape. */
    frames: () => [...rows],
  };
}

function median(values) {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/**
 * The "Count on your target" result from the frames of every measuring card (createFrameLog),
 * in time order. null when there is less than MIN_VOICED_S of voice.
 * { levelHz, inBandPct (null with no band), deepPct (0 but for a more masculine goal), voicedS }.
 */
export function countResult(frames, direction) {
  const counted = frames.filter(isCounted);
  const voicedS = counted.length * FRAME_S;
  if (voicedS < MIN_VOICED_S) return null;
  const target = isTrainingDirection(direction) ? pitchTargetFor(direction) : null;
  const stats = computeSummaryStats(frames, { directionLog: target ? [{ atMs: 0, direction }] : null });
  const ordered = counted.filter((f) => detectorOf(f) === stats.detector).sort((a, b) => a.timestampMs - b.timestampMs);
  const levels = pitchLevels(ordered, (f) => f.timestampMs, (f) => f.f0).filter((v) => v != null);
  const levelHz = median(levels);
  const deep = levels.filter((v) => pitchStatus(v, target) === "deep").length;
  return {
    levelHz: levelHz == null ? null : Math.round(levelHz * 10) / 10,
    inBandPct: stats.pctTimeInPitchTarget,
    deepPct: deep ? Math.min(100 - stats.pctTimeInPitchTarget, Math.round((100 * deep) / levels.length)) : 0,
    voicedS: Math.round(voicedS * 10) / 10,
  };
}

/** A row for the `exerciseResults` table. */
export function resultRow({ exerciseId, startedAt, endedAt, direction = null, sessionId = null, feel = null, results = {} }) {
  return {
    exerciseId,
    startedAt,
    endedAt,
    direction: isTrainingDirection(direction) ? direction : null,
    sessionId: Number.isFinite(sessionId) ? sessionId : null,
    feel: FEELS.includes(feel) ? feel : null,
    results: results ?? {},
  };
}

/** Is this a row the import may add? (the import's own rule, utils/exportFormat.js) */
export const isImportableResult = (row) => classifyImportResult(row, new Set()) !== "rejected";

/** The identity of a result across devices and backups (an import skips rows already here). */
export const resultKey = exerciseResultKey;
