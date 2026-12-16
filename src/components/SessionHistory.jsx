// SessionHistory.jsx — Past sessions list with expandable cards + detail traces
//
// Targets come from each session's own direction log (the training
// direction(s) in effect while it was recorded — utils/trainingDirection.js),
// so a session is always judged against what the user was aiming for then,
// on the pitch LEVEL (utils/pitchLevel.js), as live. Sessions recorded
// before directions existed have no log: their traces are drawn neutrally
// with no band, and their stored time-in-range figures are shown in a
// neutral colour, labelled with the fixed range they were computed
// against — never judged as on or off target. F2 has no target (neutral).

import { useState, useEffect, useRef, useMemo } from "react";
import db from "../db";
import { EXCURSION_SEMI } from "../audio/pitchPaintGate";
import { isLiveSession } from "../utils/sessionRepair";
import {
  PITCH_DISPLAY_RANGE,
  F2_DISPLAY_RANGE,
  COLORS,
  statusColor,
} from "../utils/constants";
import {
  directionAt,
  directionSequence,
  directionLabel,
  pitchTargetFor,
  pitchStatusForRule,
  bandForDisplay,
  formatOnTarget,
  formatTarget,
} from "../utils/trainingDirection";
import { pitchLevels } from "../utils/pitchLevel";
import { formatElapsed } from "../utils/formatElapsed";

// The fixed ranges sessions recorded before training directions existed
// were scored against (their stored pctTimeIn* figures) — labels only.
const LEGACY_PITCH_RANGE_LABEL = "165–255 Hz";
const LEGACY_F2_RANGE_LABEL = "≥ 1400 Hz";

function hasDirectionLog(session) {
  return Array.isArray(session.directionLog) && session.directionLog.length > 0;
}

// "More feminine", "More feminine → Just exploring → More feminine" (the
// log in order, returns included), or null (legacy).
function goalText(session) {
  if (!hasDirectionLog(session)) return null;
  return directionSequence(session.directionLog).map(directionLabel).join(" → ");
}

// Label for the pitch figure: "Pitch on target (165–255 Hz)" for a
// single-direction session (on target = the band, since 2026-10-19),
// "Pitch on target" when it changed, the fixed range for legacy sessions.
// Rows saved before 2026-10-19 (no pitchTargetRule) keep their saved
// figure, which counted past the band in the direction of travel as on
// target, so their label keeps the old wording ("≥ 165 Hz").
function pitchStatLabel(session) {
  if (!hasDirectionLog(session)) return `Pitch in ${LEGACY_PITCH_RANGE_LABEL}`;
  const seq = directionSequence(session.directionLog);
  const t = seq.length === 1 ? pitchTargetFor(seq[0]) : null;
  if (!t) return "Pitch on target";
  return `Pitch on target (${session.pitchTargetRule === "band" ? formatTarget(t) : formatOnTarget(t)})`;
}

// Colour of a percentage: judged only for sessions with a direction log;
// legacy figures are neutral (they were computed against the old
// feminising range and are not re-interpreted).
function pctClass(session, v) {
  if (!hasDirectionLog(session)) return "text-neutral-300";
  return v >= 50 ? "text-green-400" : "text-red-400";
}

// "of 57% of voiced time" when only part of the session had a target
// (e.g. part of it was "Just exploring"); null otherwise.
function coverageNote(session) {
  const c = session.pctVoicedWithPitchTarget;
  return c != null && c < 100 ? `over the ${c}% of voiced time with a target` : null;
}

// The recording in progress (practice dock): a card at the top of the
// list; the session itself joins the list when it is stopped and saved.
function RecordingNowCard({ startedAt }) {
  // Sampled at 4 Hz like the dock's timer (same startedAt), so the card
  // and the dock show the same m:ss; an unchanged value doesn't re-render.
  const [secs, setSecs] = useState(() => Math.max(0, Math.floor((Date.now() - startedAt) / 1000)));
  useEffect(() => {
    const at = (t) => Math.max(0, Math.floor((t - startedAt) / 1000));
    const t = setInterval(() => setSecs(at(Date.now())), 250);
    return () => clearInterval(t);
  }, [startedAt]);
  return (
    <div className="flex items-start gap-3 rounded-xl border border-dashed border-red-500/40 bg-red-500/5 px-4 py-3" data-recording-now="">
      <span className="mt-1.5 w-2.5 h-2.5 rounded-full bg-red-400 shrink-0" aria-hidden="true" />
      <div>
        <p className="text-neutral-100 font-medium">Recording now · <span className="tabular-nums">{formatElapsed(secs)}</span></p>
        <p className="text-sm text-neutral-400">It appears in this list when you stop and save.</p>
      </div>
    </div>
  );
}

export function SessionHistory({ liveRecording = null, openSessionId = null } = {}) {
  const [allSessions, setSessions] = useState([]);
  // The session the saved toast's "Show session" asked for starts open.
  const [expandedId, setExpandedId] = useState(openSessionId);
  // Already on History when "Show session" is pressed: open it now
  // (state adjusted during render, not in an effect).
  const [openedFor, setOpenedFor] = useState(openSessionId);
  if (openSessionId !== openedFor) {
    setOpenedFor(openSessionId);
    if (openSessionId != null) setExpandedId(openSessionId);
  }
  useEffect(() => {
    if (openSessionId == null) return;
    requestAnimationFrame(() => {
      document.querySelector(`[data-session-id="${openSessionId}"]`)?.scrollIntoView({ block: "nearest" });
    });
  }, [openSessionId]);
  const liveId = liveRecording?.sessionId ?? null;
  const sessions = liveId == null ? allSessions : allSessions.filter((s) => s.id !== liveId);
  const [loading, setLoading] = useState(true);
  // IndexedDB can be unavailable (site data blocked, some private modes):
  // without a catch the query rejected silently and the list showed
  // "Loading sessions..." forever.
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      db.sessions
        .orderBy("startedAt")
        .reverse()
        .toArray()
        .then((all) => {
          if (!cancelled) {
            setSessions(all);
            setError(null);
            setLoading(false);
          }
        })
        .catch((err) => {
          console.error("Failed to load sessions:", err);
          if (!cancelled) {
            setError("Session storage unavailable");
            setLoading(false);
          }
        });
    };
    load();
    // A session can finalize asynchronously (flush → recorder stop →
    // stats → sessions.update) while this list is mounted — e.g. the
    // start-up repair of interrupted sessions — so the initial query can
    // show it without duration/stats. Re-query when a finalize announces
    // completion.
    window.addEventListener("syrinx:session-finalized", load);
    // Delete-all / import in the settings overlay (which renders OVER
    // this still-mounted list) — without this the list kept showing
    // deleted sessions and missed imported ones.
    window.addEventListener("syrinx:data-changed", load);
    return () => {
      cancelled = true;
      window.removeEventListener("syrinx:session-finalized", load);
      window.removeEventListener("syrinx:data-changed", load);
    };
  }, []);

  async function deleteSession(id) {
    // If this is the dashboard's in-progress recording (History is
    // reachable mid-recording), stop it first — otherwise its flush
    // interval keeps writing frames against the deleted id.
    window.dispatchEvent(new CustomEvent("syrinx:abort-recording", { detail: { sessionId: id } }));
    await db.frames.where("sessionId").equals(id).delete();
    await db.sessions.delete(id);
    setSessions((prev) => prev.filter((s) => s.id !== id));
    if (expandedId === id) setExpandedId(null);
  }

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-neutral-500 animate-pulse">Loading sessions...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 mb-1">{error}</p>
          <p className="text-neutral-600 text-sm">
            Your browser is blocking site storage, so sessions can&apos;t be saved or shown.
          </p>
        </div>
      </div>
    );
  }

  const liveCard = liveRecording && <RecordingNowCard startedAt={liveRecording.startedAt} />;

  if (sessions.length === 0) {
    return (
      <div className="flex-1 flex flex-col px-2 pb-4">
        {liveCard && <div className="max-w-2xl w-full mx-auto">{liveCard}</div>}
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-neutral-400 mb-1">No sessions recorded yet</p>
            <p className="text-neutral-600 text-sm">
              Start listening, then press &quot;Record session&quot; at the bottom of the screen
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-2 pb-4">
      <div className="max-w-2xl mx-auto space-y-3">
        {liveCard}
        {sessions.map((session) => (
          <SessionCard
            key={session.id}
            session={session}
            expanded={expandedId === session.id}
            onToggle={() =>
              setExpandedId(expandedId === session.id ? null : session.id)
            }
            onDelete={() => deleteSession(session.id)}
          />
        ))}
      </div>
    </div>
  );
}

function SessionCard({ session, expanded, onToggle, onDelete }) {
  const formatDate = (ts) => {
    const d = new Date(ts);
    return d.toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  };

  const formatTime = (ts) => {
    const d = new Date(ts);
    return d.toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const formatDuration = (secs) => {
    if (secs == null) return "--:--";
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const fmtHz = (v) => (v != null ? `${Math.round(v)} Hz` : "--");
  const fmtPct = (v) => (v != null ? `${v}%` : "--");

  return (
    <div
      data-session-id={session.id}
      className={`rounded-xl border transition-colors ${
        expanded
          ? "border-neutral-600 bg-neutral-800/60"
          : "border-neutral-800 bg-neutral-900/60 hover:border-neutral-700"
      }`}
    >
      {/* Card header — always visible */}
      <button
        onClick={onToggle}
        aria-expanded={expanded}
        className="w-full text-left px-4 py-3 cursor-pointer"
      >
        <div className="flex items-center justify-between">
          <div>
            <span className="text-sm text-neutral-300">
              {formatDate(session.startedAt)}
            </span>
            <span className="text-neutral-600 mx-2">·</span>
            <span className="text-xs text-neutral-500">
              {formatTime(session.startedAt)}
            </span>
          </div>
          <span className="flex items-center gap-2 text-xs text-neutral-500">
            <span className="font-mono tabular-nums">
              {session.endedAt == null && isLiveSession(session.id)
                ? "recording…"
                : formatDuration(session.durationSeconds)}
            </span>
            {/* Open / closed sign (2026-11-02): the card opens on a tap. */}
            <svg viewBox="0 0 12 12" className={`w-3 h-3 ${expanded ? "rotate-180" : ""}`} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M2.5 4.5 6 8l3.5-3.5" /></svg>
          </span>
        </div>

        {/* Mini summary */}
        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5 text-xs">
          <span className="text-neutral-400">
            F0: <span className="text-neutral-300">{fmtHz(session.avgF0)}</span>
          </span>
          <span className="text-neutral-400">
            F2: <span className="text-neutral-300">{fmtHz(session.avgF2)}</span>
          </span>
          {session.pctTimeInPitchTarget != null && (
            <span className="text-neutral-400">
              {pitchStatLabel(session)}:{" "}
              <span className={pctClass(session, session.pctTimeInPitchTarget)}>
                {fmtPct(session.pctTimeInPitchTarget)}
              </span>
              {coverageNote(session) && (
                <span className="text-neutral-500"> {coverageNote(session)}</span>
              )}
            </span>
          )}
          {/* Legacy rows only: F2 has no target since 2026-10-07. */}
          {session.pctTimeInResonanceTarget != null && (
            <span className="text-neutral-400">
              F2 {LEGACY_F2_RANGE_LABEL}:{" "}
              <span className="text-neutral-300">{fmtPct(session.pctTimeInResonanceTarget)}</span>
            </span>
          )}
        </div>

        {goalText(session) && (
          <p className="text-[11px] text-neutral-500 mt-1">Goal: {goalText(session)}</p>
        )}

        {session.notes && (
          <p className="text-xs text-neutral-500 mt-1 truncate italic">
            {session.notes}
          </p>
        )}
      </button>

      {/* Expanded detail */}
      {expanded && (
        <div className="px-4 pb-4 border-t border-neutral-700/50">
          {/* Full stats breakdown */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-2 mt-3 text-xs">
            <Stat label="Avg F0" value={fmtHz(session.avgF0)} />
            <Stat label="Median F0" value={fmtHz(session.medianF0)} />
            <Stat label="Pitch Range" value={
              session.pitchRangeLow != null
                ? `${Math.round(session.pitchRangeLow)}–${Math.round(session.pitchRangeHigh)} Hz`
                : "--"
            } />
            <Stat label="Pitch Stdev" value={
              session.pitchStdev != null ? `${session.pitchStdev.toFixed(1)} Hz` : "--"
            } />
            <Stat label="Avg F2" value={fmtHz(session.avgF2)} />
            <Stat label="Median F2" value={fmtHz(session.medianF2)} />
            <Stat label="Avg Spectral Tilt" value={
              session.avgSpectralTilt != null
                ? `${session.avgSpectralTilt.toFixed(1)} dB`
                : "--"
            } />
            <Stat label="Avg HNR" value={
              session.avgHnr != null ? `${session.avgHnr.toFixed(1)} dB` : "--"
            } />
            <Stat label={pitchStatLabel(session)} value={
              session.pctTimeInPitchTarget != null && coverageNote(session)
                ? `${fmtPct(session.pctTimeInPitchTarget)} (${coverageNote(session)})`
                : fmtPct(session.pctTimeInPitchTarget)
            } />
            {session.pctTimeInResonanceTarget != null && (
              <Stat label={`F2 ${LEGACY_F2_RANGE_LABEL}`} value={fmtPct(session.pctTimeInResonanceTarget)} />
            )}
            <Stat label="Total Duration" value={formatDuration(session.durationSeconds)} />
            <Stat label="Voiced Duration" value={formatDuration(session.voicedDurationSeconds)} />
          </div>

          {session.notes && (
            <p className="text-xs text-neutral-400 mt-3 italic">{session.notes}</p>
          )}

          {/* Static traces */}
          <SessionTraces sessionId={session.id} directionLog={hasDirectionLog(session) ? session.directionLog : null} pitchTargetRule={session.pitchTargetRule} />

          {/* Audio playback */}
          {session.audioBlob && <AudioPlayer blob={session.audioBlob} />}

          {/* Delete button */}
          <div className="mt-3 flex justify-end">
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (confirm("Delete this session and all its data?")) {
                  onDelete();
                }
              }}
              className="text-xs text-red-400/60 hover:text-red-400 transition-colors cursor-pointer"
            >
              Delete session
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div>
      <span className="text-neutral-500">{label}</span>
      <span className="text-neutral-300 ml-1.5">{value}</span>
    </div>
  );
}

function AudioPlayer({ blob }) {
  const url = useMemo(() => URL.createObjectURL(blob), [blob]);

  useEffect(() => {
    return () => URL.revokeObjectURL(url);
  }, [url]);

  return (
    <div className="mt-3">
      <audio controls src={url} className="w-full h-8" />
    </div>
  );
}

// Static pitch + resonance traces for a completed session
function SessionTraces({ sessionId, directionLog, pitchTargetRule }) {
  const [frames, setFrames] = useState(null);
  const pitchCanvasRef = useRef(null);
  const resCanvasRef = useRef(null);
  const pitchContainerRef = useRef(null);
  const resContainerRef = useRef(null);
  // Re-draw on container resize (rotation, window resize) — the canvases
  // are CSS-stretched, so without this the bitmaps distort until the
  // card is collapsed and re-expanded. Keyed on the containers EXISTING:
  // they only render once frames have loaded, so a mount-time ([] deps)
  // effect ran while "Loading traces..." was showing, found both refs
  // null, and observed nothing.
  const [resizeTick, setResizeTick] = useState(0);
  const hasTraces = !!frames && frames.length > 0;
  useEffect(() => {
    if (!hasTraces) return;
    const obs = new ResizeObserver(() => setResizeTick((t) => t + 1));
    if (pitchContainerRef.current) obs.observe(pitchContainerRef.current);
    if (resContainerRef.current) obs.observe(resContainerRef.current);
    return () => obs.disconnect();
  }, [hasTraces]);

  const [framesError, setFramesError] = useState(false);
  useEffect(() => {
    db.frames
      .where("sessionId")
      .equals(sessionId)
      .sortBy("timestampMs")
      .then(setFrames)
      .catch((err) => {
        console.error("Failed to load session frames:", err);
        setFramesError(true);
      });
  }, [sessionId]);

  // Draw pitch trace
  useEffect(() => {
    if (!frames || frames.length === 0) return;
    const canvas = pitchCanvasRef.current;
    const container = pitchContainerRef.current;
    if (!canvas || !container) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = container.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;

    drawStaticPitchTrace(canvas, frames, dpr, directionLog, pitchTargetRule);
  }, [frames, resizeTick, directionLog, pitchTargetRule]);

  // Draw resonance trace
  useEffect(() => {
    if (!frames || frames.length === 0) return;
    const canvas = resCanvasRef.current;
    const container = resContainerRef.current;
    if (!canvas || !container) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = container.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;

    drawStaticResonanceTrace(canvas, frames, dpr);
  }, [frames, resizeTick]);

  if (framesError) {
    return (
      <p className="text-xs text-red-400/80 mt-3">Couldn&apos;t load traces (session storage unavailable)</p>
    );
  }

  if (!frames) {
    return (
      <p className="text-xs text-neutral-600 mt-3 animate-pulse">
        Loading traces...
      </p>
    );
  }

  if (frames.length === 0) {
    return (
      <p className="text-xs text-neutral-600 mt-3">No frame data recorded</p>
    );
  }

  return (
    <div className="mt-3 space-y-2">
      <div>
        <span className="text-[10px] text-neutral-500 uppercase tracking-wider">
          Pitch (F0)
        </span>
        <div
          ref={pitchContainerRef}
          className="relative h-28 rounded-lg overflow-hidden border border-neutral-800 mt-1"
        >
          <canvas
            ref={pitchCanvasRef}
            className="absolute inset-0 w-full h-full"
          />
        </div>
      </div>
      <div>
        <span className="text-[10px] text-neutral-500 uppercase tracking-wider">
          Second formant (F2) · depends on the vowel
        </span>
        <div
          ref={resContainerRef}
          className="relative h-28 rounded-lg overflow-hidden border border-neutral-800 mt-1"
        >
          <canvas
            ref={resCanvasRef}
            className="absolute inset-0 w-full h-full"
          />
        </div>
      </div>
    </div>
  );
}

// Target bands for a session: one rect per direction-log segment (a
// session whose direction changed shows each target where it applied).
// No log (legacy) or "Just exploring" segments draw nothing.
function drawTargetBands(ctx, log, targetFor, displayRange, totalMs, msToX, hzToY, plotLeft, plotRight, dpr) {
  if (!log) return;
  for (let i = 0; i < log.length; i++) {
    const band = bandForDisplay(targetFor(log[i].direction), displayRange);
    if (!band) continue;
    const x0 = Math.max(plotLeft, msToX(i === 0 ? 0 : log[i].atMs));
    const x1 = Math.min(plotRight, msToX(i + 1 < log.length ? log[i + 1].atMs : totalMs));
    if (x1 <= x0) continue;
    const top = hzToY(band.high);
    const bottom = hzToY(band.low);
    ctx.fillStyle = COLORS.targetBand;
    ctx.fillRect(x0, top, x1 - x0, bottom - top);
    ctx.strokeStyle = COLORS.targetBandBorder;
    ctx.lineWidth = 1;
    ctx.setLineDash([4 * dpr, 4 * dpr]);
    ctx.beginPath();
    ctx.moveTo(x0, top);
    ctx.lineTo(x1, top);
    ctx.moveTo(x0, bottom);
    ctx.lineTo(x1, bottom);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

// Line colour for a pitch level at a session time: that moment's target
// status under the session's own rule (band only since 2026-10-19; older
// rows keep their stored figure's rule), neutral without one.
function traceColor(log, atMs, level, rule) {
  return log ? statusColor(pitchStatusForRule(level, pitchTargetFor(directionAt(log, atMs)), rule)) : COLORS.neutralTrace;
}

function drawStaticPitchTrace(canvas, frames, dpr, log, rule) {
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;

  const displayLow = PITCH_DISPLAY_RANGE.low;
  const displayHigh = PITCH_DISPLAY_RANGE.high;

  const pad = { left: 42 * dpr, right: 12 * dpr, top: 6 * dpr, bottom: 20 * dpr };
  const plotLeft = pad.left;
  const plotRight = w - pad.right;
  const plotTop = pad.top;
  const plotBottom = h - pad.bottom;

  // Single-frame sessions land timestampMs=0 → divide-by-zero in msToX.
  // Floor to 1 so the lone point lands at the trace start instead of NaN.
  const totalMs = Math.max(1, frames[frames.length - 1].timestampMs);

  const hzToY = (hz) => {
    const frac = (hz - displayLow) / (displayHigh - displayLow);
    return plotBottom - frac * (plotBottom - plotTop);
  };
  const msToX = (ms) => plotLeft + (ms / totalMs) * (plotRight - plotLeft);

  // Background
  ctx.fillStyle = "rgba(10, 10, 10, 0.95)";
  ctx.fillRect(0, 0, w, h);

  // Grid
  const gridHz = [50, 100, 150, 200, 250, 300, 350, 400];
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  ctx.font = `${10 * dpr}px system-ui`;

  for (const hz of gridHz) {
    if (hz < displayLow || hz > displayHigh) continue;
    const y = hzToY(hz);
    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(plotLeft, y);
    ctx.lineTo(plotRight, y);
    ctx.stroke();
    ctx.fillStyle = COLORS.gridLabel;
    ctx.fillText(`${hz}`, plotLeft - 4 * dpr, y);
  }

  // Time labels
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  const totalSec = Math.ceil(totalMs / 1000);
  const stepSec = totalSec <= 30 ? 5 : totalSec <= 120 ? 15 : totalSec <= 300 ? 30 : 60;
  for (let sec = 0; sec <= totalSec; sec += stepSec) {
    const x = msToX(sec * 1000);
    if (x < plotLeft || x > plotRight) continue;
    ctx.fillStyle = COLORS.gridLabel;
    const label = sec < 60 ? `${sec}s` : `${Math.floor(sec / 60)}:${(sec % 60).toString().padStart(2, "0")}`;
    ctx.fillText(label, x, plotBottom + 3 * dpr);
  }

  // Target band(s)
  drawTargetBands(ctx, log, pitchTargetFor, PITCH_DISPLAY_RANGE, totalMs, msToX, hzToY, plotLeft, plotRight, dpr);

  // Pitch line. Clip to the plot rect: sessions recorded before the
  // 2026-06-10 detector-floor change can hold stored F0 below the 75 Hz
  // display floor of that time, which would otherwise paint under the chart here too.
  ctx.lineWidth = 1.5 * dpr;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.save();
  ctx.beginPath();
  ctx.rect(plotLeft, plotTop, plotRight - plotLeft, plotBottom - plotTop);
  ctx.clip();

  // Draw the live trace's voiced frames: frames recorded since 2026-10-03
  // carry the paint-gate decision (`painted`); a recorded-but-unpainted
  // frame (octave excursion the live gate suppressed) is a gap here too.
  // Frames the live trace bridged with the 400 ms pitch hold are recorded
  // voiced:false and are gaps here (a sizeable share of live-painted
  // hops on the private session recordings, 2026-10-04) — history is
  // not an exact replica.
  // Legacy frames (no field) draw as before. Stats keep using voiced/f0.
  // Pitch level per frame (running 1.5 s median of the voiced pitch), as
  // the live trace and the session's on-target figure judge it.
  const levels = pitchLevels(frames, (f) => f.timestampMs, (f) => (f.voiced && f.f0 != null ? f.f0 : null));

  let inSegment = false;
  let lastDrawnF0 = null;
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    if (!f.voiced || f.f0 == null || f.painted === false) {
      if (inSegment) { ctx.stroke(); inSegment = false; }
      lastDrawnF0 = null;
      continue;
    }
    const x = msToX(f.timestampMs);
    const y = hzToY(f.f0);
    const color = traceColor(log, f.timestampMs, levels[i], rule);
    // Octave-class step: start a new segment rather than stroking a
    // near-vertical connecting line (same rule as the live trace).
    if (inSegment && lastDrawnF0 !== null &&
        Math.abs(12 * Math.log2(f.f0 / lastDrawnF0)) >= EXCURSION_SEMI) {
      ctx.stroke();
      inSegment = false;
    }
    lastDrawnF0 = f.f0;

    if (!inSegment) {
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.moveTo(x, y);
      inSegment = true;
    } else {
      const prev = frames[i - 1];
      const prevColor = prev?.voiced && prev.f0 != null ? traceColor(log, prev.timestampMs, levels[i - 1], rule) : null;
      if (color !== prevColor) {
        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
  }
  if (inSegment) ctx.stroke();
  ctx.restore(); // end plot-rect clip
}

function drawStaticResonanceTrace(canvas, frames, dpr) {
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;

  const displayLow = F2_DISPLAY_RANGE.low;
  const displayHigh = F2_DISPLAY_RANGE.high;

  const pad = { left: 42 * dpr, right: 12 * dpr, top: 6 * dpr, bottom: 20 * dpr };
  const plotLeft = pad.left;
  const plotRight = w - pad.right;
  const plotTop = pad.top;
  const plotBottom = h - pad.bottom;

  // Single-frame sessions land timestampMs=0 → divide-by-zero in msToX.
  // Floor to 1 so the lone point lands at the trace start instead of NaN.
  const totalMs = Math.max(1, frames[frames.length - 1].timestampMs);

  const hzToY = (hz) => {
    const frac = (hz - displayLow) / (displayHigh - displayLow);
    return plotBottom - frac * (plotBottom - plotTop);
  };
  const msToX = (ms) => plotLeft + (ms / totalMs) * (plotRight - plotLeft);

  // Background
  ctx.fillStyle = "rgba(10, 10, 10, 0.95)";
  ctx.fillRect(0, 0, w, h);

  // Grid
  const gridHz = [1000, 1500, 2000, 2500, 3000, 3500];
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  ctx.font = `${10 * dpr}px system-ui`;

  for (const hz of gridHz) {
    if (hz < displayLow || hz > displayHigh) continue;
    const y = hzToY(hz);
    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(plotLeft, y);
    ctx.lineTo(plotRight, y);
    ctx.stroke();
    ctx.fillStyle = COLORS.gridLabel;
    ctx.fillText(`${hz}`, plotLeft - 4 * dpr, y);
  }

  // Time labels
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  const totalSec = Math.ceil(totalMs / 1000);
  const stepSec = totalSec <= 30 ? 5 : totalSec <= 120 ? 15 : totalSec <= 300 ? 30 : 60;
  for (let sec = 0; sec <= totalSec; sec += stepSec) {
    const x = msToX(sec * 1000);
    if (x < plotLeft || x > plotRight) continue;
    ctx.fillStyle = COLORS.gridLabel;
    const label = sec < 60 ? `${sec}s` : `${Math.floor(sec / 60)}:${(sec % 60).toString().padStart(2, "0")}`;
    ctx.fillText(label, x, plotBottom + 3 * dpr);
  }

  // F2 line (neutral: per-frame F2 is dominated by the vowel, so it has no
  // target in any direction)
  ctx.lineWidth = 1.5 * dpr;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  ctx.strokeStyle = COLORS.neutralTrace;
  let inSegment = false;
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    if (!f.voiced || f.f2 == null) {
      if (inSegment) { ctx.stroke(); inSegment = false; }
      continue;
    }
    const x = msToX(f.timestampMs);
    const y = hzToY(f.f2);
    if (!inSegment) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      inSegment = true;
    } else {
      ctx.lineTo(x, y);
    }
  }
  if (inSegment) ctx.stroke();
}
