// The practice dock (2026-10-25, approved board "Recording on any tab"):
// one bar pinned to the bottom of EVERY tab while listening — record /
// stop & save with the timer, the session note, and Mic off. Replaces the
// Dashboard's session row and the old voice-status + Stop Listening bar.
// Presentational only: the recording itself stays in CombinedDashboard
// (always mounted while listening), which renders this into App's dock slot.
import { useEffect, useRef, useState } from "react";
import { formatElapsed } from "../utils/formatElapsed";
import { savedWords } from "../utils/siteData";

// The voice status (laid out at the widest one's width so the dock's
// buttons don't slide as the voice comes and goes).
const NO_SOUND_TEXT = "No sound from the mic"; // for seconds now (audio/soundWatch.js)
const VOICE_STATUS_TEXTS = ["Voice detected", "Listening...", "Waiting for voice...", "Voice heard, no clear pitch", "Quieter voice, not counted", NO_SOUND_TEXT];

function VoiceDot({ pitchVoiced, pitchHolding, noPitch, noSound }) {
  // Three stacked dots cross-fading by opacity (composited) instead of one
  // dot transitioning colour + shadow, which ran on the main thread every
  // display frame (measurements/main-thread-cpu-2026-10-08.md).
  return (
    <div className="relative w-2 h-2 shrink-0" data-voice-status={noSound ? "nosound" : noPitch === "quieter" ? "quieter" : noPitch ? "nopitch" : pitchVoiced ? "voiced" : pitchHolding ? "holding" : "waiting"}>
      <div className={`absolute inset-0 hc-dot-voice rounded-full bg-green-400 shadow-[0_0_6px_rgba(74,222,128,0.5)] transition-opacity duration-300 ${pitchVoiced ? "opacity-100" : "opacity-0"}`} />
      <div className={`absolute inset-0 hc-dot-hold rounded-full bg-yellow-400/60 transition-opacity duration-300 ${!pitchVoiced && (pitchHolding || noPitch) ? "opacity-100" : "opacity-0"}`} />
      <div className={`absolute inset-0 hc-dot-none rounded-full bg-neutral-600 transition-opacity duration-300 ${!pitchVoiced && !pitchHolding && !noPitch ? "opacity-100" : "opacity-0"}`} />
    </div>
  );
}

function MicOffIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4" aria-hidden="true">
      <path d="M7.5 2a2.5 2.5 0 0 0-2.5 2.5v4a2.5 2.5 0 0 0 5 0v-4A2.5 2.5 0 0 0 7.5 2z" opacity="0.5" />
      <path fillRule="evenodd" d="M3.5 7.5a.5.5 0 0 1 .5.5 3.5 3.5 0 1 0 7 0 .5.5 0 0 1 1 0 4.5 4.5 0 0 1-4 4.473V14.5h2a.5.5 0 0 1 0 1h-5a.5.5 0 0 1 0-1h2v-2.027A4.5 4.5 0 0 1 3 8a.5.5 0 0 1 .5-.5z" clipRule="evenodd" opacity="0.5" />
      <path d="M1.646 1.646a.5.5 0 0 1 .708 0l12 12a.5.5 0 0 1-.708.708l-12-12a.5.5 0 0 1 0-.708z" />
    </svg>
  );
}

function PencilIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className="w-5 h-5" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 3.5l3 3L7 16H4v-3l9.5-9.5z" />
    </svg>
  );
}

// 16 px (text-base) below lg, text-sm at lg (iOS Safari
// zooms the page into a smaller focused field).
const NOTES_INPUT_CLASS =
  "w-full min-w-0 bg-neutral-800/60 border border-neutral-700 rounded-lg px-3 py-2 text-neutral-300 placeholder:text-neutral-600 focus:outline-none focus:border-neutral-500";

export function PracticeDock({
  recording,
  stopping,
  elapsed,
  notes,
  onNotesChange,
  onRecord,
  onStopAndSave,
  onMicOff,
  pitchVoiced,
  pitchHolding,
  noPitch = false,
  noSound = false,
  recordError,
}) {
  // Phone: the note lives in a small popover above the dock.
  const [noteOpen, setNoteOpen] = useState(false);
  const noteButtonRef = useRef(null);
  const noteInputRef = useRef(null);
  useEffect(() => {
    if (!noteOpen) return;
    noteInputRef.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") { e.preventDefault(); setNoteOpen(false); noteButtonRef.current?.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [noteOpen]);

  const statusText = noSound ? NO_SOUND_TEXT : noPitch === "quieter" ? "Quieter voice, not counted" : noPitch ? "Voice heard, no clear pitch" : pitchVoiced ? "Voice detected" : pitchHolding ? "Listening..." : "Waiting for voice...";
  const hasNote = notes.trim().length > 0;
  const time = formatElapsed(elapsed);

  return (
    <div className="relative flex-shrink-0 mt-1.5 pt-1.5 shortland:mt-1 shortland:pt-1 border-t border-neutral-800/80" data-practice-dock="" data-recording={recording ? "1" : "0"}>
      {noteOpen && (
        <div className="sm:hidden absolute bottom-full left-0 right-0 mb-2 rounded-xl border border-neutral-700 bg-neutral-900 p-3 shadow-xl" data-dock-note-popover="">
          <div className="flex items-center justify-between mb-2">
            <label htmlFor="dock-note-phone" className="text-xs text-neutral-400">Session note</label>
            <button
              type="button"
              onClick={() => { setNoteOpen(false); noteButtonRef.current?.focus(); }}
              className="min-w-[44px] min-h-[44px] -my-3 -mr-2 flex items-center justify-center text-neutral-400 hover:text-neutral-200 cursor-pointer"
              aria-label="Close note"
            >
              ✕
            </button>
          </div>
          <input
            id="dock-note-phone"
            ref={noteInputRef}
            type="text"
            placeholder="Session notes..."
            aria-label="Session notes"
            value={notes}
            onChange={(e) => onNotesChange(e.target.value)}
            className={`${NOTES_INPUT_CLASS} text-base`}
          />
        </div>
      )}

      {/* Widths in rem: with larger letters it is laid out as on a narrower phone, and where that is not enough it takes two rows, at 200 % three,
          so no button lies over its neighbour (scripts/dock-widths.mjs). A second row is dear: Voice Shaper's sentence to read stands above it. */}
      <div className="flex flex-wrap items-center justify-end gap-2 w-full">
        {/* Voice status: words from sm (aria-hidden), one screen-reader copy at every width */}
        <div className="flex items-center gap-2 shrink-0" data-dock-voice="">
          <VoiceDot pitchVoiced={pitchVoiced} pitchHolding={pitchHolding} noPitch={noPitch} noSound={noSound} />
          {!noSound && <span className="sr-only">{statusText}</span>}
          <span className="sr-only" role="status">{noSound ? statusText : ""}</span>
          <span className="hidden sm:inline-grid text-[11px] text-neutral-400" aria-hidden="true">
            {VOICE_STATUS_TEXTS.map((t) => <span key={t} className="invisible col-start-1 row-start-1 whitespace-nowrap">{t}</span>)}
            <span className="col-start-1 row-start-1 whitespace-nowrap">{statusText}</span>
          </span>
        </div>

        {recording ? (
          <button
            type="button"
            onClick={onStopAndSave}
            aria-disabled={stopping || undefined} // not disabled: that would drop the keyboard's focus (a second press does nothing, stopRecording)
            data-dock-record=""
            className="flex-auto sm:flex-none min-w-0 min-h-[44px] flex flex-wrap items-center gap-2 max-[28.5rem]:gap-1.5 px-3 max-[28.5rem]:px-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer border bg-red-500/15 text-red-400 border-red-500/30 hover:bg-red-500/25 aria-disabled:opacity-60 aria-disabled:cursor-wait"
          >
            <span className="hc-dot w-2.5 h-2.5 rounded-full bg-red-400 motion-safe:animate-pulse shrink-0" aria-hidden="true" />
            <span className={`text-xs font-semibold tracking-wide ${stopping ? "max-[27.9375rem]:sr-only" : ""}`}>REC</span> {/* ("Saving…" is longer than "Stop") */}
            <span className="tabular-nums font-mono text-neutral-200" data-dock-timer="">{time}</span>
            <span className="w-px h-5 bg-red-500/30 shrink-0" aria-hidden="true" />
            <span className="hc-dot w-2.5 h-2.5 rounded-[2px] bg-red-400 shrink-0" aria-hidden="true" />
            {/* Below 448 px wide "Stop" (the board's narrow layout, 400 px until
                2027-01-01: on most phones "St…" stood there); the rest stays in the
                accessible name and in innerText (sr-only). */}
            <span className="min-w-0 truncate whitespace-nowrap text-neutral-100">
              {stopping ? "Saving…" : <>Stop<span className="max-[27.9375rem]:sr-only"> &amp; save</span></>}
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onRecord}
            data-dock-record=""
            className="flex-1 sm:flex-none min-w-min min-h-[44px] flex items-center justify-center sm:justify-start gap-2 px-1.5 sm:px-4 rounded-xl text-sm font-medium transition-colors cursor-pointer border bg-neutral-800/60 text-neutral-200 border-neutral-700 hover:bg-neutral-700/60"
          >
            <span className="hc-dot w-2.5 h-2.5 rounded-full bg-red-400 shrink-0" aria-hidden="true" />
            <span className="leading-tight text-left sm:whitespace-nowrap">Record session</span>
          </button>
        )}

        {/* Note: a button + popover on phones, the field inline from sm */}
        <button
          type="button"
          ref={noteButtonRef}
          onClick={() => setNoteOpen((o) => !o)}
          aria-expanded={noteOpen}
          aria-label={hasNote ? "Session note (has a note)" : "Session note"}
          data-dock-note-button=""
          className="sm:hidden relative shrink-0 w-11 h-11 flex items-center justify-center rounded-xl border border-neutral-700 bg-neutral-800/60 text-neutral-300 hover:bg-neutral-700/60 cursor-pointer"
        >
          <PencilIcon />
          {hasNote && <span className="absolute top-1 right-1 w-2 h-2 hc-dot rounded-full bg-violet-400" aria-hidden="true" />}
        </button>
        <div className="hidden sm:block flex-1 min-w-0">
          <input
            type="text"
            placeholder="Session notes..."
            aria-label="Session notes"
            value={notes}
            onChange={(e) => onNotesChange(e.target.value)}
            className={`${NOTES_INPUT_CLASS} text-base lg:text-sm`}
          />
        </div>

        <button
          type="button"
          onClick={onMicOff}
          data-dock-mic-off=""
          className="shrink-0 min-h-[44px] flex items-center gap-1.5 px-3 sm:px-4 rounded-xl border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-sm transition-colors cursor-pointer"
        >
          <MicOffIcon />
          {/* icon-only below 400 px wide; with larger letters only where the words have no room, which is sooner while a session is recorded;
              they stay the accessible name ("Turn Mic off", user decision 2026-10-26; "Mic off" before) */}
          <span className={`whitespace-nowrap ${recording ? "max-[24.9375rem]:sr-only" : "max-[399px]:sr-only max-[22.375rem]:sr-only"}`}>Turn Mic off</span>
        </button>
      </div>
      {recordError && (
        <p role="alert" className="text-xs text-red-400 text-center mt-2">{recordError}</p>
      )}
    </div>
  );
}

// "Session saved · 3:12" (endLost, soundLost: "without its ...") after Stop & save or Mic
// off ends a recording, or (stopped) why one ended without being saved.
// Rendered by App (it outlives CombinedDashboard on Mic off).
const STOPPED = {
  all: "Recording stopped: all data was deleted in another tab.",
  session: "Recording stopped: its session was deleted.",
};
// Saving failed. The repair at the next start (sessionRepair.js) has the frames in the database, not what was only in memory (lost: "end", "sound", "note").
const notSavedNow = (lost) => `The recording couldn't be saved now; it will be saved${lost.length ? `, without its ${lost.join(", ").replace(/, (\w+)$/, " and $1")},` : ""} the next time you open this page.`;
export function SavedToast({ durationSeconds, endLost = false, soundLost = false, stopped = null, lost = [], covered = false, onShow, onClose }) {
  useEffect(() => {
    // What another tab has done is told while that one is in front: the 8 s
    // begin when this one is looked at and no sheet lies over it (covered).
    if (covered) return undefined;
    let t = null;
    const seen = () => { if (!document.hidden) t ??= setTimeout(onClose, 8000); };
    seen();
    document.addEventListener("visibilitychange", seen);
    return () => { clearTimeout(t); document.removeEventListener("visibilitychange", seen); };
  }, [onClose, covered]);
  return (
    <div
      role="status"
      aria-live="polite"
      data-saved-toast=""
      className="fixed left-1/2 -translate-x-1/2 bottom-24 z-40 w-[min(92vw,440px)] flex items-center gap-3 pl-4 pr-1 py-1 rounded-xl border border-neutral-700 bg-neutral-800 shadow-xl text-sm text-neutral-100"
    >
      {!stopped && <span aria-hidden="true" className="text-neutral-300">✓</span>}
      <span className="flex-1 min-w-0 font-medium">{stopped === "unsaved" ? notSavedNow(lost) : stopped ? STOPPED[stopped] : <>{savedWords({ endLost, soundLost })} · {formatElapsed(Math.round(durationSeconds || 0))}</>}</span>
      {onShow && !stopped && (
        <button type="button" onClick={onShow} className="min-h-[44px] px-2 text-violet-300 hover:text-violet-200 font-medium cursor-pointer whitespace-nowrap">
          Show session
        </button>
      )}
      <button type="button" onClick={onClose} aria-label="Dismiss" className="min-w-[44px] min-h-[44px] flex items-center justify-center text-neutral-400 hover:text-neutral-200 cursor-pointer">
        ✕
      </button>
    </div>
  );
}
