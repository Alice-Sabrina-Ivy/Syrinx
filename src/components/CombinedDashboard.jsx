// CombinedDashboard.jsx — Default practice view. Two layouts (Settings >
// Practice display, utils/layoutSetting.js): "line + meter" (LineMeterRows.jsx:
// pitch and resonance each a 15 s line that runs into its meter, the heard-as
// panel beside them at lg and below them on phones), and "two meters", which
// the rest of this comment describes (Design A "cue strip",
// 2026-10-07): the 15 s pitch trace with the cue strip directly under it —
// Pitch and Resonance · approx. as twin vertical meters side by side with
// typical-speaker bands, a thumb and a trail (CueStrip.jsx; one horizontal
// row each until 2026-10-25; the Clarity cue is hidden since 2026-10-11,
// measurements/clarity-cue-2026-10-08.md) — then the
// "Likely heard as · Experimental" panel (HeardAsPanel.jsx; on by default
// since 2026-10-25, switched off only in Settings) and one
// session row. Replaced the Perceived-voice bar, the F2 readout and the
// stats row (F0 + steadiness live in the pitch row, HNR in the strip
// caption). Handles session recording: buffers frames and writes to
// IndexedDB every ~1s (no cue values are recorded).
//
// Layout: phones (portrait) stack trace / strip / panel, the trace sized
// clamp(150px, 26dvh, 240px) and each meter clamp(150px, 74dvh − 285px,
// 270px) (CueStrip.jsx) so the trace and both columns fit the first screen
// at 448 × 890 (Pixel 8 Pro) down to 360 × 690, the heard-as dome following
// below it (its sentence never cut by the dock); short landscape (≤ 480 px
// tall, ≥ 640 px wide, below lg) puts trace and strip side by side, filling
// the scroll area's height, the panel below in its row layout; desktop (lg)
// puts the trace left and a 38 % column (420–540 px: strip + panel) right,
// the strip drawn larger there (read at arm's length) — under 800 px tall
// with the panel in its row layout and lower meters, so the column never
// scrolls from 1366 × 657 up.
//
// The pitch target follows the user's training direction
// (utils/trainingDirection.js) and judges the pitch LEVEL (running 1.5 s
// median), not single frames; with no target ("Just exploring") readouts
// are neutral. The strip shows each direction as the same soft highlight
// (only pitch is judged). A recorded session keeps a log of the
// direction(s) in effect so its on-target stats are measured against the
// right target even if it changed mid-session.
//
// App keeps this component mounted for the whole time the pipeline runs
// (so a recording survives switching to the Pitch / History tabs) and
// passes active=false while another tab is showing: it then renders
// nothing — the canvases unmount, so no rAF loops run hidden, and they
// remount + size themselves fresh from the live refs when shown again —
// while the recording state, timer, and flush interval keep running.

import { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { PracticeDock } from "./PracticeDock";
import { PitchTrace } from "./PitchTrace";
import { CueStrip } from "./CueStrip";
import { LineMeterRows } from "./LineMeterRows";
import { HeardAsPanel } from "./HeardAsPanel";
import { LG, useMedia } from "./useMedia";
import { HEARD_AS_DEFAULT } from "../utils/heardAsSetting";
import { pitchTargetFor, appendDirection } from "../utils/trainingDirection";
import { computeSummaryStats, framesEndMs } from "../utils/sessionStats";
import { holdRecordingLock, removeLostFramesOnce } from "../utils/sessionRepair";
import { addFrames, databaseFirst, removeSession } from "../utils/sessionFrames";
import { notStarted } from "../utils/siteData";
import { onDeleteAll } from "../utils/deleteAll";
import db from "../db";

const FRAME_FLUSH_INTERVAL = 1000; // Flush buffered frames every 1s
const DB_WAIT_MS = 10000; // the database has not answered for so long: say that nothing is recorded
const RECORDER_STOP_MS = 2000; // no longer than this for a recorder's last piece
const AUDIO_BITS = 48000; // speech needs no more than this: about 10 MB per 30 minutes (the browser would take 128,000)

export function CombinedDashboard({
  active = true,
  voiced,
  holding,
  // The pitch display's voiced flag (= voiced unless the voice gate hides the
  // pitch) and the page's hold (useShownVoice.js, with quiet, noPitch and the
  // values): the resonance cue and the panel read them.
  pitchVoiced = voiced,
  pitchHolding = holding,
  quiet,
  pitchLevel = null,
  line, // the pitch display's own of these, for the dock and the HNR too: it goes on in held notes that the voice detector no longer hears (audio/heldLine.js)
  steadinessHz,
  steadinessHeld,
  hnr,
  modelStatus,
  modelProgress,
  pitchTraceRef,
  pitchTipRef = null,
  subscribeTrace = null,
  traceNow = undefined,
  genderStateRef,
  resonanceRef,
  resonanceWarpRef, // the "Likely heard as" panel's
  subscribeResonance = null,
  startMark,
  noPitch = false,
  noSound = false, // no sound comes from the microphone (audio/soundWatch.js)
  // Which readings are still mostly of another voice (useCatchingUp.js).
  catchingUp = null,
  unreadVoiceRef = null,
  resonanceStatus,
  heardAsRef,
  pitchOnlyRef,
  audioClockRef,
  heardAsEnabled = HEARD_AS_DEFAULT,
  direction = null,
  // "rows" (line + meter) | "meters" (utils/layoutSetting.js); the first draws
  // the Pitch & Resonance tab's resonance graph too.
  layout = "meters",
  resonanceTrace = null,
  sessionRef,
  frameCallbackRef,
  streamRef,
  // The practice dock (record / note / Mic off) is portalled into App's
  // dock slot on every tab while listening — also while inactive.
  dockSlot = null,
  onMicOff,
  // { sessionId, startedAt } while recording, null otherwise (History's
  // "Recording now" card).
  onRecordingChange,
  // { sessionId, durationSeconds, endLost, soundLost } after a recording is finalized
  // (the saved toast; also after Mic off ends a recording).
  onSessionSaved,
  // Why a recording ended without being saved (PracticeDock.jsx): "all" /
  // "session" (it was deleted, not by a press in this tab), or "unsaved" and
  // what of it is lost.
  onRecordingStopped,
}) {
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [notes, setNotes] = useState("");
  // Shown under the session controls when a recording can't start.
  const [recordError, setRecordError] = useState(null);
  const timerRef = useRef(null);
  const startTimeRef = useRef(null);

  // Session recording state
  const sessionIdRef = useRef(null);
  const frameBufferRef = useRef([]);
  const flushIntervalRef = useRef(null);
  const recordingStartRef = useRef(null);
  const writingRef = useRef(null); // the writes of frames under way; it never rejects
  const savingRef = useRef(null); // { sessionId, deleted, done } while Stop & save or Mic off works; done: a promise

  // Training direction(s) in effect during the recording:
  // [{ atMs, direction }] on the frames' timestampMs clock.
  const directionLogRef = useRef([]);
  const directionRef = useRef(direction);

  // Audio recording state
  const mediaRecorderRef = useRef(null);
  const soundWantedRef = useRef(false); // "Keep audio" was on when the recording began, whether or not a recorder runs
  const audioChunksRef = useRef([]);
  const recorderStoppedRef = useRef(null); // a promise: its stop event has come

  // Releases the "recording in progress" Web Lock for the current session
  // (see sessionRepair.js — another tab's start-up repair skips sessions
  // whose lock is held, so a live recording is never "repaired").
  const releaseLockRef = useRef(null);

  // Re-entry guard for startRecording: `recording` state only flips
  // after the awaited db.sessions.add resolves, so a double-click (or a
  // slow IndexedDB open) could otherwise run startRecording twice —
  // orphaning the first session row and leaking its timer + flush
  // intervals (the refs get overwritten by the second call).
  const startingRef = useRef(false);
  const giveUpStartRef = useRef(null); // while a start waits for the database

  // Same guard for stopRecording: `recording` stays true (button still
  // reads "Stop & save") for the whole async finalize — a frames
  // read-back that takes hundreds of ms on a long session. A second
  // click would otherwise run stopRecording again: its finalize returns
  // early, it clears the notes before the first finalize has written
  // them, and a third click could start a new recording mid-finalize.
  // `stopping` mirrors the ref for rendering (button disabled, "Saving…").
  const stoppingRef = useRef(false);
  const [stopping, setStopping] = useState(false);

  // False once the dashboard unmounts (pipeline stopped / errored).
  // startRecording awaits IndexedDB twice before it installs the intervals
  // and the MediaRecorder; an unmount during those awaits finds nothing to
  // finalize yet, so startRecording must notice and back out itself —
  // otherwise it leaks the intervals + its frame callback and may start a
  // MediaRecorder on the already-stopped stream.
  const mountedRef = useRef(false);
  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  // Layout switches the strip / panel need in JS (the rest is CSS).
  const wide = useMedia(LG);
  const shortLandscape = useMedia("(max-height: 480px) and (min-width: 640px)");

  const onRecordingStoppedRef = useRef(onRecordingStopped);
  useEffect(() => { onRecordingStoppedRef.current = onRecordingStopped; });
  // The session of the recording under way is deleted: it ends, and nothing
  // of it stays in memory.
  const dropRecording = useCallback(() => {
    sessionIdRef.current = null;
    frameBufferRef.current = [];
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    if (flushIntervalRef.current) { clearInterval(flushIntervalRef.current); flushIntervalRef.current = null; }
    if (frameCallbackRef) frameCallbackRef.current = null;
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.ondataavailable = null; // its last piece too
      try { mediaRecorderRef.current.stop(); } catch { /* it has stopped */ }
    }
    mediaRecorderRef.current = null;
    audioChunksRef.current = [];
    recordingStartRef.current = null;
    releaseLockRef.current?.();
    releaseLockRef.current = null;
    setRecording(false);
    setElapsed(0);
    setNotes(""); // the session they annotated is gone
  }, [frameCallbackRef]);

  // Flush buffered frames to IndexedDB
  const flushFrames = useCallback(() => {
    const buffer = frameBufferRef.current, sessionId = sessionIdRef.current;
    if (buffer.length === 0) return;
    frameBufferRef.current = [];
    const saving = () => savingRef.current?.sessionId === sessionId && !savingRef.current.deleted;
    const write = async () => {
      try {
        // ATOMIC (sessionFrames.js): on any failure nothing persists, which
        // is what makes the re-queue below safe.
        if (await addFrames(db, sessionId, buffer) || sessionIdRef.current !== sessionId) return;
        dropRecording();
        onRecordingStoppedRef.current?.("session");
      } catch (err) {
        // Put the frames back at the head of the buffer (frames appended
        // during the await stay behind them, preserving order) so a
        // transient failure retries on the next flush instead of silently
        // dropping a second of session data. Not when their session has been
        // deleted meanwhile: the next recording would write them.
        if (sessionIdRef.current === sessionId || saving()) frameBufferRef.current = buffer.concat(frameBufferRef.current);
        console.error("Failed to write frames to IndexedDB:", err);
      }
    };
    writingRef.current = Promise.all([writingRef.current, write()]);
  }, [dropRecording]);

  // Start recording
  const startRecording = useCallback(async () => {
    if (startingRef.current || stoppingRef.current || sessionIdRef.current !== null) return;
    startingRef.current = true;
    setRecordError(null);
    let drop = () => {};
    try {
      const now = Date.now();
      recordingStartRef.current = now;

      // Frames are kept from the press on. They get their session once its
      // row exists: a slow database (a busy PC, right after the browser's
      // start) takes seconds, and what was said meanwhile belongs to it.
      let id;
      const take = (frame) => {
        frameBufferRef.current.push({
          sessionId: id,
          timestampMs: Date.now() - now,
          voiced: frame.voiced,
          f0: frame.f0,
          // Live-trace paint decision (non-indexed field: no Dexie schema
          // bump). SessionHistory draws its trace from painted frames.
          painted: frame.painted,
          // The voice gate's decision ("voice" | "hidden" | "novoice";
          // non-indexed, absent without a decision). Hidden frames are in
          // no figure of the session (utils/sessionStats.js isCounted).
          ...(frame.voiceGate ? { voiceGate: frame.voiceGate } : {}),
          ...(frame.detector ? { detector: frame.detector } : {}), // f0's; absent = "ac"
          f1: frame.f1,
          f2: frame.f2,
          f3: frame.f3,
          intensity: frame.intensity,
          spectralTilt: frame.spectralTilt,
          hnr: frame.hnr,
        });
      };
      frameCallbackRef.current = take;
      drop = () => {
        if (frameCallbackRef.current === take) frameCallbackRef.current = null;
        frameBufferRef.current = frameBufferRef.current.filter((f) => f.sessionId !== undefined);
      };

      let late = false;
      giveUpStartRef.current = () => { late = true; };
      const row = databaseFirst(async () => {
        // Read the audio-recording preference fresh at start time. The
        // toggle lives in the DataManagement overlay, which renders OVER
        // this still-mounted component — a value cached at mount goes
        // stale the moment the user flips the toggle, and the stale-ON
        // direction would keep recording mic audio against the user's
        // expressed setting.
        const settings = await db.settings.get("default");
        if (!mountedRef.current || late) return null;

        // Create session in DB
        directionLogRef.current = appendDirection([], 0, directionRef.current);
        const made = await db.sessions.add({
          startedAt: now,
          sessionType: "freeform",
          notes: "",
          directionLog: directionLogRef.current,
        });
        if (mountedRef.current && !late) return { made, recordAudio: !!settings?.recordAudio };
        // Unmounted, or given up, while the row was being created: nothing
        // will ever finalize it, so remove it instead of leaving an empty
        // session.
        db.sessions.delete(made).catch((err) => console.error("Failed to remove abandoned session:", err));
        return null;
      });
      const answer = await Promise.race([row, new Promise((_, reject) => {
        setTimeout(() => { late = true; reject(new Error(`no answer from the database for ${DB_WAIT_MS} ms`)); }, DB_WAIT_MS);
      })]);
      if (answer === null) { drop(); return; }
      const { recordAudio } = answer;
      id = answer.made;
      for (const f of frameBufferRef.current) f.sessionId ??= id;
      sessionIdRef.current = id;
      releaseLockRef.current = holdRecordingLock(id);
      // A direction change while the row was being created found no
      // session id to log against — catch it up now.
      const caughtUp = appendDirection(directionLogRef.current, Date.now() - now, directionRef.current);
      if (caughtUp !== directionLogRef.current) {
        directionLogRef.current = caughtUp;
        db.sessions.update(id, { directionLog: caughtUp })
          .catch((err) => console.error("Failed to record direction change:", err));
      }

      // Flush interval
      flushIntervalRef.current = setInterval(flushFrames, FRAME_FLUSH_INTERVAL);

      // Start audio recording if enabled
      soundWantedRef.current = recordAudio;
      if (recordAudio && streamRef?.current) {
        try {
          // First supported container wins; Safari supports neither webm
          // variant (it records audio/mp4), and an unsupported explicit
          // mimeType makes the constructor throw — in that case fall
          // through to letting the browser pick its default.
          const mimeType = [
            "audio/webm;codecs=opus",
            "audio/webm",
            "audio/mp4",
          ].find((t) => MediaRecorder.isTypeSupported(t));
          const recorder = new MediaRecorder(
            streamRef.current,
            { ...(mimeType && { mimeType }), audioBitsPerSecond: AUDIO_BITS },
          );
          audioChunksRef.current = [];
          recorder.ondataavailable = (e) => {
            if (e.data.size > 0) audioChunksRef.current.push(e.data);
          };
          recorderStoppedRef.current = new Promise((resolve) => { recorder.onstop = resolve; });
          recorder.start(1000); // 1s timeslices
          mediaRecorderRef.current = recorder;
        } catch (err) {
          console.error("Audio recording failed to start:", err);
        }
      }

      // Timer
      // Counted from the session's own startedAt — the same clock as
      // History's "Recording now" card and the saved duration — and
      // sampled at 4 Hz (an unchanged value doesn't re-render) so the two
      // displays never sit a second apart.
      setElapsed(0);
      startTimeRef.current = recordingStartRef.current ?? Date.now();
      timerRef.current = setInterval(() => {
        setElapsed(Math.max(0, Math.floor((Date.now() - startTimeRef.current) / 1000)));
      }, 250);
      setRecording(true);
      removeLostFramesOnce();
    } catch (err) {
      // Only the database above can reject, or not answer, and until it has
      // there is nothing but the frames to give up: say so instead of an
      // unhandled rejection and a button that does nothing.
      drop();
      console.error("Failed to start recording:", err);
      if (mountedRef.current) {
        setRecordError(notStarted());
      }
    } finally {
      startingRef.current = false;
      giveUpStartRef.current = null;
    }
  }, [frameCallbackRef, flushFrames, streamRef]);

  // notesRef tracks the latest notes value so the unmount cleanup can
  // finalize a session with the up-to-date text without depending on the
  // closure-captured value (which would re-run the effect on every keystroke).
  // Updated post-render via useEffect — React forbids mutating refs during
  // render (concurrent renders may abandon the render entirely).
  const notesRef = useRef(notes);
  useEffect(() => { notesRef.current = notes; });

  // DB-only finalization (no React state writes). Used by both stopRecording
  // (button click) and the unmount cleanup, so an abandoned session — user
  // navigates away or stops the audio pipeline mid-record — still gets
  // endedAt + summary stats written. Sets sessionIdRef.current = null up
  // front so concurrent calls (button + unmount race) deduplicate.
  // Resolves true only for the call that actually finalized; never rejects.
  const onSessionSavedRef = useRef(onSessionSaved);
  useEffect(() => { onSessionSavedRef.current = onSessionSaved; });
  const saveRecording = useCallback(async (saving) => {
    const { sessionId } = saving;
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    if (flushIntervalRef.current) { clearInterval(flushIntervalRef.current); flushIntervalRef.current = null; }
    frameCallbackRef.current = null;

    // Flush any remaining buffered frames before reading them back for stats,
    // with those of a write that fails right now.
    await writingRef.current;
    const buffered = frameBufferRef.current;
    if (buffered.length > 0) {
      frameBufferRef.current = [];
      try { await addFrames(db, sessionId, buffered); }
      catch (err) { saving.endLost = true; console.error("Failed to flush frames:", err); }
    }

    // Stop audio recording and capture the blob.
    //
    // Two paths arrive here:
    //   1. Stop & save button (practice dock) — recorder is still active, we call stop()
    //      and await onstop. The browser flushes any pending data via a
    //      final dataavailable event before firing onstop.
    //   2. Audio pipeline torn down first (Mic off, status→error
    //      unmount) — useAudioPipeline.stop() ends the mic
    //      tracks and the recorder becomes "inactive" by itself (stop()
    //      would throw InvalidStateError). Its last piece may still be on
    //      its way: it comes before the stop event, so both paths wait for
    //      that one.
    //
    // Earlier code gated blob assembly on state !== "inactive", which
    // meant path 2 lost its audio: recorder was already inactive, the
    // entire if-block was skipped, audioChunksRef discarded.
    let audioBlob = null;
    if (mediaRecorderRef.current) {
      const mimeType = mediaRecorderRef.current.mimeType || "audio/webm";
      if (mediaRecorderRef.current.state !== "inactive") {
        try {
          mediaRecorderRef.current.stop();
        } catch (err) {
          console.error("Failed to stop MediaRecorder:", err);
        }
      }
      await Promise.race([recorderStoppedRef.current, new Promise((resolve) => setTimeout(resolve, RECORDER_STOP_MS))]);
      if (audioChunksRef.current.length > 0) {
        audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
      }
      mediaRecorderRef.current = null;
      audioChunksRef.current = [];
    }

    const allFrames = await db.frames.where("sessionId").equals(sessionId).toArray();
    const lengthMs = framesEndMs(allFrames);
    const durationSeconds = Math.round(lengthMs / 1000);
    const directionLog = directionLogRef.current;
    const summary = computeSummaryStats(allFrames, { directionLog });

    const kept = await db.sessions.update(sessionId, {
      endedAt: recordingStartRef.current + lengthMs,
      durationSeconds,
      notes: notesRef.current,
      audioBlob,
      directionLog,
      ...summary,
    });

    recordingStartRef.current = null;
    releaseLockRef.current?.();
    releaseLockRef.current = null;

    // Announce completion so a SessionHistory that loaded DURING the
    // async finalize re-queries and picks up the endedAt + stats it read
    // too early.
    window.dispatchEvent(new CustomEvent("syrinx:session-finalized"));
    if (kept && !saving.deleted) onSessionSavedRef.current?.({ sessionId, durationSeconds, endLost: saving.endLost, soundLost: soundWantedRef.current && !audioBlob });
    else if (!saving.deleted) onRecordingStoppedRef.current?.("session"); // in another tab: nobody has said so yet
  }, [frameCallbackRef]);
  const finalizeRecordingDb = useCallback(async () => {
    const sessionId = sessionIdRef.current;
    if (!sessionId) return false;
    sessionIdRef.current = null;
    const saving = savingRef.current = { sessionId, deleted: false }, sound = soundWantedRef.current;
    try {
      await (saving.done = databaseFirst(() => saveRecording(saving)));
      return true;
    } catch (err) {
      // Its row and its frames stay in the database: the repair at the page's
      // next start (sessionRepair.js) saves it from them, once nobody holds
      // its lock. The sound, the note and frames not yet written were only here.
      console.error("Failed to save the recording:", err);
      releaseLockRef.current?.();
      releaseLockRef.current = null;
      if (!saving.deleted) onRecordingStoppedRef.current?.("unsaved", [saving.endLost && "end", sound && "sound", notesRef.current.trim() && "note"].filter(Boolean));
      return false;
    } finally { savingRef.current = null; }
  }, [saveRecording]);

  // Stop recording + compute summary stats (button-click path).
  const stopRecording = useCallback(async () => {
    if (stoppingRef.current) return;
    stoppingRef.current = true;
    setStopping(true);
    try {
      // The notes now live on the finalized session row — clear the
      // input so they don't carry into the next session. Only after a
      // successful finalize by THIS call: on failure the text stays put.
      if (await finalizeRecordingDb()) setNotes("");
    } finally {
      // finalize tore the recording down (intervals, frame callback)
      // before anything could throw — never leave the button on
      // "Stop & save" for a recording that no longer exists.
      stoppingRef.current = false;
      if (mountedRef.current) {
        setStopping(false);
        setRecording(false);
      }
    }
  }, [finalizeRecordingDb]);

  // Stash the latest finalize fn in a ref so the unmount cleanup can call
  // it without re-subscribing the cleanup useEffect on every render.
  // Updated post-render — see notesRef above for why mutating during
  // render is unsafe.
  const finalizeRef = useRef(finalizeRecordingDb);
  useEffect(() => { finalizeRef.current = finalizeRecordingDb; });

  // Direction changes (settings panel, mid-session): log them against the
  // in-progress recording and persist the log right away, so a session
  // that never finalizes (tab close) is repaired with the right targets.
  useEffect(() => {
    directionRef.current = direction;
    const sessionId = sessionIdRef.current;
    if (sessionId === null || recordingStartRef.current === null) return;
    const next = appendDirection(directionLogRef.current, Date.now() - recordingStartRef.current, direction);
    if (next === directionLogRef.current) return;
    directionLogRef.current = next;
    db.sessions.update(sessionId, { directionLog: next })
      .catch((err) => console.error("Failed to record direction change:", err));
  }, [direction]);

  // Tell App when a recording starts / ends (History's "Recording now"
  // card); null again on unmount (Mic off finalizes the recording).
  const onRecordingChangeRef = useRef(onRecordingChange);
  useEffect(() => { onRecordingChangeRef.current = onRecordingChange; });
  useEffect(() => {
    onRecordingChangeRef.current?.(recording && sessionIdRef.current !== null
      ? { sessionId: sessionIdRef.current, startedAt: recordingStartRef.current }
      : null);
  }, [recording]);
  useEffect(() => () => onRecordingChangeRef.current?.(null), []);
  // (sessionRef too, or the Voice Shaper tab stays silent after a recording that ended with Mic off)
  useEffect(() => () => { if (sessionRef) sessionRef.current = { recording: false, elapsed: 0, notes: "" }; }, [sessionRef]);

  // Keep sessionRef in sync
  useEffect(() => {
    if (sessionRef) {
      sessionRef.current = { recording, elapsed, notes };
    }
  }, [recording, elapsed, notes, sessionRef]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (flushIntervalRef.current) clearInterval(flushIntervalRef.current);
      if (frameCallbackRef) frameCallbackRef.current = null;
      // Fire-and-forget: finalize any in-progress recording so the DB row
      // gets endedAt + stats. Tab-close may not flush IndexedDB, but
      // tab-switch / stop-listening keeps the page alive long enough.
      finalizeRef.current?.();
    };
  }, [frameCallbackRef]);

  // "Delete all data" (utils/deleteAll.js), here or in another tab, aborts —
  // not finalizes — any in-progress recording, also one that is just
  // starting or being saved, and takes a note that waits for the next one.
  // Deleting the in-progress session itself from History (reachable
  // mid-recording now that tab switches don't end it) sends its id; other
  // sessions' deletes leave the recording alone. Only a tab in which nobody
  // pressed anything has to say that its recording is over.
  useEffect(() => {
    const deleted = (which, elsewhere) => {
      const saving = savingRef.current, is = (id) => id != null && (which === "all" || id === which);
      const saves = is(saving?.sessionId) && !saving.deleted, records = is(sessionIdRef.current);
      if (saves) saving.deleted = true;
      if (records) {
        // Its row is gone, unless it was made just after the deletion.
        if (which === "all") removeSession(db, sessionIdRef.current).catch((err) => console.error("Failed to remove a deleted session:", err));
        dropRecording();
      }
      if (elsewhere && (records || saves)) onRecordingStoppedRef.current?.("all");
    };
    const one = (e) => deleted(e.detail.sessionId, false);
    window.addEventListener("syrinx:abort-recording", one);
    const offAll = onDeleteAll(({ elsewhere }) => {
      giveUpStartRef.current?.();
      setNotes("");
      deleted("all", elsewhere);
    });
    const off = () => { window.removeEventListener("syrinx:abort-recording", one); offAll(); };
    // Mic off takes the dashboard away while its recording is still being
    // saved: until that is done it hears of a deletion as before.
    return () => {
      const saving = savingRef.current;
      if (saving) saving.done.then(off, off);
      else off();
    };
  }, [dropRecording]);

  // Page going away (tab close, navigation) or into the background (where
  // mobile browsers may discard it without another event): flush the
  // buffered frames, best-effort, so the start-up repair
  // (sessionRepair.js) has them. Deliberately NOT a finalize — a mobile
  // tab switch fires visibilitychange→hidden and is not the end of the
  // session.
  useEffect(() => {
    const flushIfRecording = () => {
      if (sessionIdRef.current !== null) flushFrames();
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flushIfRecording();
    };
    window.addEventListener("pagehide", flushIfRecording);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", flushIfRecording);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [flushFrames]);

  // null = no target (exploring / not chosen): neutral readout.
  const pitchTarget = pitchTargetFor(direction);

  // The dock shows on every tab (portalled into App's slot).
  const dock = dockSlot && createPortal(
    <PracticeDock
      recording={recording}
      stopping={stopping}
      elapsed={elapsed}
      notes={notes}
      onNotesChange={setNotes}
      onRecord={startRecording}
      onStopAndSave={stopRecording}
      onMicOff={onMicOff}
      pitchVoiced={line.voiced}
      pitchHolding={line.holding}
      noPitch={line.noPitch}
      noSound={noSound}
      recordError={recordError}
    />,
    dockSlot,
  );

  // Another tab is showing: stay mounted (recording continues), render
  // only the dock. After all hooks — the hook order must not change.
  if (!active) return dock || null;

  const heardAs = (
    <HeardAsPanel
      enabled={heardAsEnabled}
      modelStatus={modelStatus}
      modelProgress={modelProgress}
      heardAsRef={heardAsRef}
      pitchOnlyRef={pitchOnlyRef}
      audioClockRef={audioClockRef}
      genderStateRef={genderStateRef}
      resonanceRef={resonanceWarpRef}
      catchingUp={catchingUp?.heardAs}
      unreadVoiceRef={unreadVoiceRef}
      pitchLevel={pitchLevel}
      noPitch={noPitch}
    />
  );

  if (layout === "rows") {
    return (
      <div className="flex-1 flex flex-col w-full lg:min-h-0 gap-2" data-dashboard="">
        {/* Heights. Portrait phones: both graphs and the caption fit the first
            screen, whose end falls on no line of the heard-as panel below: just
            under the dome's key where the screen is tall enough, else just
            under the panel's title (so it is seen that there is more). 184 px =
            header, tabs, dock and their gaps. Short landscape: side by side,
            filling the scroll area. lg: they fill the height, the panel in the
            column at the right. */}
        <LineMeterRows
          className={`lg:flex-1 max-lg:shortland:h-[calc(100dvh-176px)] max-lg:shortland:min-h-[180px] ${heardAsEnabled
            ? "max-lg:h-[clamp(380px,calc(100dvh-220px),640px)] max-lg:[@media(min-height:836px)]:h-[clamp(430px,calc(100dvh-410px),640px)]"
            : "max-lg:h-[clamp(380px,calc(100dvh-192px),900px)]"}`}
          direction={direction}
          pitchVoiced={pitchVoiced}
          pitchHolding={pitchHolding}
          quiet={quiet}
          line={line}
          target={pitchTarget}
          steadinessHz={steadinessHz}
          steadinessHeld={steadinessHeld}
          hnr={hnr}
          pitchTraceRef={pitchTraceRef}
          pitchTipRef={pitchTipRef}
          subscribeTrace={subscribeTrace}
          traceNow={traceNow}
          resonanceTrace={resonanceTrace}
          resonanceRef={resonanceRef}
          subscribeResonance={subscribeResonance}
          startMark={startMark}
          noPitch={noPitch}
          following={catchingUp?.resonance}
          resonanceStatus={resonanceStatus}
          panel={wide && heardAsEnabled ? heardAs : null}
          shortLandscape={shortLandscape && !wide}
        />
        {!wide && heardAs}
        {dock}
      </div>
    );
  }

  return (
    // min-h-0 only at lg: below lg the parent scrolls, and these must not
    // shrink below their content.
    <div className="flex-1 flex flex-col w-full max-w-6xl lg:min-h-0 gap-2" data-dashboard="">
      {/* The short-landscape arrangement is for phones held sideways only
          (max-lg): a desktop window both lg and short (e.g. 1280 × 460) keeps
          the desktop layout, its right-hand column scrolling — with the
          short-landscape flex sizing the meters collapsed to 0 px there.
          Short landscape: trace and strip fill the scroll area's height
          (100dvh − 176 px: the header, the practice dock and its gaps, 1 px
          spare), so the meters use the whole first screen and the heard-as
          panel starts just below it, never sliced by the dock. */}
      <div className="flex flex-col gap-2 lg:flex-1 lg:flex-row lg:min-h-0 max-lg:shortland:flex-row max-lg:shortland:h-[calc(100dvh-176px)] max-lg:shortland:min-h-[180px]">
        {/* Pitch trace: the moment-to-moment pitch. phonefold (portrait
            phones ~921-963 px tall, src/index.css): taller than its 240 px
            cap, so the first screen ends just above the heard-as dome's
            sentence instead of through it (the panel's top sits 478 px below
            the trace's top, the sentence 129.5 px into the panel, the fold
            73 px above the viewport's bottom). */}
        <div
          className="h-[clamp(150px,26dvh,240px)] phonefold:h-[calc(100dvh-678px)] shrink-0 lg:h-auto lg:flex-1 lg:min-h-0 max-lg:shortland:h-auto max-lg:shortland:flex-1 max-lg:shortland:min-h-0"
          data-pitch-trace-box=""
        >
          <PitchTrace
            pitchTraceRef={pitchTraceRef}
            pitchTipRef={pitchTipRef}
            subscribeTrace={subscribeTrace}
            traceNow={traceNow}
            voiced={line.voiced}
            holding={line.holding}
            pitchLevel={line.pitchLevel}
            target={pitchTarget}
          />
        </div>

        {/* Cue strip (+ the experimental panel on desktop) */}
        <div className="flex flex-col gap-2 lg:w-[clamp(420px,38%,540px)] lg:shrink-0 lg:overflow-y-auto max-lg:shortland:w-[52%] max-lg:shortland:shrink-0 max-lg:shortland:min-h-0" data-cue-column="">
          <CueStrip
            direction={direction}
            voiced={voiced}
            holding={holding}
            pitchVoiced={pitchVoiced}
            pitchHolding={pitchHolding}
            quiet={quiet}
            line={line}
            steadinessHz={steadinessHz}
            steadinessHeld={steadinessHeld}
            hnr={hnr}
            resonanceRef={resonanceRef}
            subscribeResonance={subscribeResonance}
            startMark={startMark}
            noPitch={noPitch}
            following={catchingUp?.resonance}
            resonanceStatus={resonanceStatus}
            shortLandscape={shortLandscape && !wide}
          />
          {wide && heardAs}
        </div>
      </div>

      {/* The experimental panel below the strip on phones */}
      {!wide && heardAs}

      {dock}
    </div>
  );
}
