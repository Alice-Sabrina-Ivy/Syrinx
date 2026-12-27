// sessionRepair.js — Start-up repair for sessions that never finalized.
//
// Only the dashboard's finalize writes endedAt + summary stats, so a
// recording cut off by tab close, a crash, or a mobile tab discard stays
// in IndexedDB with endedAt == null and no stats forever (frames are
// flushed every ~1 s, so the data itself is mostly there). Once per app
// instance, rebuild those rows from their frames. Frames whose session is
// gone are removed later in the visit (removeLostFramesOnce).
//
// Never touches a recording that may still be live:
//   - this tab: only sessions that STARTED before this module loaded are
//     candidates, and every recording in this tab starts after that;
//   - another open tab: each recording holds a Web Lock for its session
//     id (holdRecordingLock below); sessions whose lock is held are
//     skipped. Locks are released automatically when the owning tab
//     closes or crashes, which is exactly when repair becomes correct.
//     (Browsers without navigator.locks fall back to the start-time rule
//     alone.)

import db from "../db";
import { readFrames, removeLostFrames } from "./sessionFrames";
import { computeSummaryStats, framesEndMs } from "./sessionStats";

const APP_STARTED_AT = Date.now();
const LOCK_PREFIX = "syrinx-recording-";

// Sessions recording in THIS tab right now (History labels only these
// "recording…"; an unfinalized row that isn't live — interrupted, or
// imported mid-recording — shows no duration until repaired).
const liveSessionIds = new Set();
export function isLiveSession(sessionId) {
  return liveSessionIds.has(sessionId);
}

// Hold the "recording in progress" lock for a session. Returns a release
// function (idempotent; safe to call before the lock is even granted).
export function holdRecordingLock(sessionId) {
  liveSessionIds.add(sessionId);
  let releaseLock = () => {};
  const release = () => {
    liveSessionIds.delete(sessionId);
    releaseLock();
  };
  if (typeof navigator === "undefined" || !navigator.locks?.request) return release;
  const held = new Promise((resolve) => { releaseLock = resolve; });
  navigator.locks
    .request(LOCK_PREFIX + sessionId, () => held)
    .catch(() => { /* locks unavailable (e.g. opaque origin) — best effort */ });
  return release;
}

let repairPromise = null;

// Idempotent per app instance (StrictMode double-invokes mount effects).
// Resolves to the number of sessions repaired; never rejects.
export function repairInterruptedSessions() {
  if (!repairPromise) {
    repairPromise = run().catch((err) => {
      console.warn("Session repair skipped:", err);
      return 0;
    });
  }
  return repairPromise;
}

// -> isRecording(session id), in any tab, as of now
async function recordingNow() {
  let heldLocks = new Set();
  try {
    const snapshot = await navigator.locks?.query?.();
    heldLocks = new Set((snapshot?.held ?? []).map((l) => l.name));
  } catch { /* no Web Locks — start-time rule only */ }
  return (id) => heldLocks.has(LOCK_PREFIX + id);
}

async function run() {
  const isRecording = await recordingNow();
  const candidates = await db.sessions
    .filter((s) => s.endedAt == null && typeof s.startedAt === "number" && s.startedAt < APP_STARTED_AT)
    .toArray();
  let repaired = 0;
  for (const session of candidates) {
    if (isRecording(session.id)) continue;
    const frames = await readFrames(db, session.id);
    const lastMs = framesEndMs(frames);
    await db.sessions.update(session.id, {
      endedAt: session.startedAt + lastMs,
      durationSeconds: Math.round(lastMs / 1000),
      ...computeSummaryStats(frames, { directionLog: session.directionLog }),
    });
    repaired++;
  }
  return repaired;
}

let lookedForLost = false;

// When a recording has begun, or the page goes into the background; never
// while somebody may be waiting for a recording to start: the browser goes over
// what was deleted before (sessions, by the hour) at every look, which took 3
// to 4 s with 1,000,000 deleted frames. A recording under way keeps its frames
// in memory meanwhile. Never rejects.
export async function removeLostFramesOnce() {
  if (lookedForLost) return;
  lookedForLost = true;
  try {
    await removeLostFrames(db, await recordingNow());
  } catch (err) {
    console.warn("Frames without a session stay for now:", err);
  }
}
