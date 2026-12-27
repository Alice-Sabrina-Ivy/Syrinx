// db.js — Dexie IndexedDB setup for Syrinx
// Schema: settings, sessions, frames, exerciseResults
//
// v2 had a vocalWeightCalibration table for persisted CPP baselines,
// added during the 2026-05-12 Stage C iteration and then removed in
// the same-day course correction (zero-interaction adaptive σ window
// makes cross-session persistence unnecessary). The v2 migration is
// retained as a no-op-then-drop so dev users who tested the Stage C
// branch get the v2 table cleanly removed on next session start
// rather than getting a Dexie version-conflict error.

import "./utils/channelGuard";
import Dexie from "dexie";

const db = new Dexie("syrinx");

db.version(1).stores({
  // User settings (single row for now; multi-profile in future)
  // Row shape: { id: "default", displayName, goalPreset,
  //   targetF0Low, targetF0High, targetF2Low, targetF2High,
  //   targetSpectralTiltMax, recordAudio, trainingDirection (the last
  //   answer to the direction question, 2026-10-07), createdAt, updatedAt }
  settings: "id",

  // Sessions — practice sessions with summary stats
  // Row shape: { id (auto), startedAt, endedAt, durationSeconds,
  //   sessionType, audioBlob (optional),
  //   avgF0, avgF1, avgF2, avgF3, medianF0, medianF2,
  //   avgSpectralTilt, avgHnr,
  //   pctTimeInPitchTarget, pctTimeInResonanceTarget,
  //   pctVoicedWithPitchTarget, directionLog: [{ atMs, direction }]
  //   (2026-10-07, non-indexed; see utils/sessionStats.js),
  //   pitchTargetRule ("band" on rows saved since 2026-10-19: on target =
  //   inside the band; absent on older rows, which counted past the band
  //   in the direction of travel as on target; non-indexed),
  //   pitchRangeLow, pitchRangeHigh, pitchStdev,
  //   voicedDurationSeconds, detector (the pitch detector the figures come
  //   from, utils/sessionStats.js; absent on rows before 2026-12-21 = "ac";
  //   averages over sessions must not mix detectors), figuresFrom ("shown"
  //   on rows saved since 2026-12-24: moments the page hid are in no
  //   figure; absent = they are), notes }
  sessions: "++id, startedAt, sessionType",

  // Per-frame metrics (raw time series linked to sessions)
  // Row shape: { id (auto), sessionId, timestampMs,
  //   voiced, f0, f1, f2, f3, intensity, spectralTilt, hnr, painted,
  //   voiceGate?, detector? (f0's; absent = "ac") }
  frames: "++id, sessionId, timestampMs",

  // Results of the guided exercises of October to December 2026, one row per
  // lesson run (src/training/store.js; Training writes none yet). Export,
  // import and "Delete all data" include them:
  // Row shape: { id (auto), exerciseId ("P6", …), startedAt, endedAt,
  //   direction, sessionId (the session recording at the time, or null),
  //   feel ("easy" | "effort" | "strained" | null),
  //   results ({} or the lesson's numbers, e.g. { levelHz, inBandPct, voicedS }) }
  // No audio.
  exerciseResults: "++id, sessionId, exerciseId, startedAt",
});

// v2: drops the short-lived vocalWeightCalibration table introduced
// then removed within the 2026-05-12 Stage C iteration. Dexie requires
// monotonic version numbers; bumping to v2 with `null` for that table
// removes it cleanly on databases that have it. Databases still on v1
// (the typical case — Stage C wasn't released to main) simply skip
// past this migration since the table never existed there.
db.version(2).stores({
  vocalWeightCalibration: null,
});

export default db;
