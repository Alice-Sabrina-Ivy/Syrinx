import { Component, useState, useRef, useEffect, useCallback, lazy, Suspense } from "react";
import { useAudioPipeline } from "./audio/useAudioPipeline";
import { PitchResonanceView } from "./components/PitchResonanceView";
import { createResonanceTrace } from "./components/resonanceTraceModel";
import { createStartMark } from "./components/startMark";
import { useResonanceTraceFeed } from "./components/useResonanceTraceFeed";
import { LastMinute } from "./components/LastMinute";
import { useLastMinuteLines } from "./components/useLastMinuteLines";
import { useCatchingUp } from "./components/useCatchingUp";
import { useShownVoice } from "./components/useShownVoice";
import { CombinedDashboard } from "./components/CombinedDashboard";
import { SessionHistory } from "./components/SessionHistory";
import { SavedToast } from "./components/PracticeDock";
import { DataManagement } from "./components/DataManagement";
import { MicHelp, MicNotice } from "./components/MicNotice";
import { SaveLastMinute } from "./components/SaveLastMinute";
import { DirectionPrompt } from "./components/DirectionPrompt";
import { PitchScale } from "./components/pitchScale";
import { DIAG_ENABLED } from "./diag/diag";
import { removeLostFramesOnce, repairInterruptedSessions } from "./utils/sessionRepair";
import { createFocusMover } from "./utils/takeFocus";
import { createSavedGoal } from "./utils/savedGoal";
import {
  loadTrainingDirection,
  saveTrainingDirection,
} from "./utils/trainingDirection";
import { loadHeardAsEnabled, saveHeardAsEnabled, HEARD_AS_DEFAULT } from "./utils/heardAsSetting";
import { loadVoiceGateEnabled, saveVoiceGateEnabled, VOICE_GATE_DEFAULT } from "./utils/voiceGateSetting";
import { loadLabEnabled, saveLabEnabled } from "./utils/labSetting";
import { PITCH_SCALES } from "./utils/pitchAxis";
import { loadExtendedPitchRange, saveExtendedPitchRange } from "./utils/pitchRangeSetting";
import { loadLayout, saveLayout, LAYOUT_DEFAULT } from "./utils/layoutSetting";
import { loadReader, saveReader, READER_DEFAULT } from "./utils/pitchReaderSetting";
import { loadResonanceReader, saveResonanceReader, RESONANCE_READER_DEFAULT } from "./utils/resonanceReaderSetting";
import { joinOtherTabs, onDeleteAll } from "./utils/deleteAll";
import { withdrawResonanceLab } from "./resonance-lab/labRequest";
import db from "./db";

// Diagnostic overlay is dynamically imported and only rendered when the
// ?diag=1 URL flag is present. Production users get zero bundle impact —
// Vite code-splits the lazy import into its own chunk that's never loaded
// without the flag.
const DiagnosticOverlay = DIAG_ENABLED
  ? lazy(() => import("./diag/DiagnosticOverlay.jsx"))
  : null;

// Experimental resonance lab view — a lazy chunk fetched only when the tab is
// opened; opening it is also what starts the lab (resonance-lab/labRequest.js).
// The tab is shown only when Settings' "Show the Resonance lab (experimental)"
// is on (off by default since 2026-10-21, utils/labSetting.js); turning it off
// leaves the tab (to the Dashboard) and stops the running lab.
const LabView = lazy(() => import("./resonance-lab/LabView.jsx"));

// Experimental Voice Shaper (record a phrase, hear it with another pitch or
// resonance; src/voice-preview/, measurements/voice-preview-phase1-2026-10-19.md):
// its own tab since 2026-10-20 (a Resonance lab view before). A lazy chunk fetched
// only when the tab is first opened; loading it starts its worker. Opening it does
// not start the lab.
const VoiceShaperView = lazy(() => import("./voice-preview/VoiceShaperView.jsx"));

// Guided exercises (docs/guided-exercises-design.md, 2026-10-26): short lessons on pitch
// and resonance. A lazy chunk fetched when the tab is first opened; the tab works with the
// mic off too (reading a lesson needs no mic; its live cards offer "Turn on the mic").
// exercises/bridge.js (the frame tap a lesson measures with) is the only part in the
// main bundle. The texts below equal exercises/lessons.js UI.tab / UI.loading /
// UI.loadError (tests/exercises/lessons-test.js checks them).
const ExercisesView = lazy(() => import("./exercises/ExercisesView.jsx"));

const TABS = [
  { id: "dashboard", label: "Dashboard" },
  { id: "exercises", label: "Exercises" },
  { id: "pitch", label: "Pitch & Resonance" },
  { id: "history", label: "History" },
  { id: "shaper", label: "Voice Shaper" },
  { id: "lab", label: "Resonance lab" },
];
// Without the lab setting: the first five.
const TABS_NO_LAB = TABS.filter((t) => t.id !== "lab");

// Row of tabs, six with the Resonance lab on (Settings). Five fit from 320 px up; under about
// 430 px "Pitch & Resonance" and "Voice Shaper" take two lines there (2026-12-26). Six fit from
// about 440 px up: below that the row scrolls sideways inside itself, the last tab peeks out at the
// edge, and the active tab is scrolled into view (Exercises tab, 2026-10-26). With larger text
// (125 % at 360 px) the row is wider than the screen: `justify-center-safe` starts it at its first
// tab and it scrolls, instead of centring and cutting off the first and last tab where nothing could
// scroll to them (review 2026-10-20). At 360 px and under the row reaches into the page's 16 px
// gutters (-mx-4); px-1 / pt-1 / pb-1 keep the focus ring inside the scroll box, and
// -mx-1 / -mt-1 / mb-2 cancel them. Padding: 6 px a side below 400 px, 4 px at 340 px and under
// (since "Pitch" became "Pitch & Resonance", 2026-12-13). Inactive labels neutral-400 (about 7:1;
// neutral-500 was about 4:1 at 12 px), aria-current on the active tab.
function TabNav({ activeTab, setActiveTab, tabs = TABS }) {
  const activeRef = useRef(null);
  useEffect(() => {
    activeRef.current?.scrollIntoView?.({ inline: "nearest", block: "nearest" });
  }, [activeTab, tabs.length]);
  return (
    <nav className="flex-shrink-0 flex justify-center-safe gap-0.5 sm:gap-1 overflow-x-auto -mx-1 max-[360px]:-mx-4 px-1 -mt-1 pt-1 pb-1 mb-2">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          ref={activeTab === tab.id ? activeRef : undefined}
          onClick={() => setActiveTab(tab.id)}
          aria-current={activeTab === tab.id ? "page" : undefined}
          className={`px-1 min-[341px]:px-1.5 min-[400px]:px-2 sm:px-4 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
            activeTab === tab.id
              ? "bg-neutral-700 text-white"
              : "text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/50"
          }`}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  );
}

// A Voice Shaper chunk that fails to download (a deploy replaced the hashed chunks
// while the page stayed open, a flaky phone connection) must not take the app down:
// without a boundary React removes the whole root (tabs, the practice dock, a running
// session recording). The texts equal strings.js S.loading / S.loadError
// (tests/voice-preview/strings-test.js checks them).
class ShaperBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed
      ? <p className="text-sm text-neutral-300" data-vp-load-error="">Voice Shaper could not load. Reload the page to try again.</p>
      : this.props.children;
  }
}

// The same for the Exercises tab's chunk.
class ExercisesBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed
      ? <p className="text-sm text-neutral-300" data-exercises-load-error="">The exercises could not load. Reload the page to try again.</p>
      : this.props.children;
  }
}

// While the browser asks for the microphone. A start that goes through is over
// at once, so the button comes only with one that waits (onWaits).
function Requesting({ onCancel, onWaits }) {
  const [waits, setWaits] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setWaits(true), 1000);
    return () => clearTimeout(id);
  }, []);
  useEffect(() => { if (waits) onWaits(); }, [waits, onWaits]);
  return (
    <div className="flex-1 flex items-center">
      <div className="text-center">
        <p className="text-neutral-400 mb-4 animate-pulse" role="status">
          Requesting microphone access...
        </p>
        <button
          onClick={onCancel}
          data-cancel-start=""
          className={`hc-button px-6 py-3 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white transition-colors cursor-pointer ${waits ? "" : "invisible"}`}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

const WELCOME_KEY = "syrinx_welcomed";

function App() {
  const [activeTab, setActiveTab] = useState("dashboard");
  // Read localStorage in the lazy initializer instead of via a mount-time
  // useEffect: the effect path triggered an extra render (idle → welcome)
  // and React 19's compiler-hint rule flagged the useEffect-then-setState
  // pattern as a cascading-render risk. The initializer runs once before
  // first paint, so first-visit users see the welcome sheet (the goal
  // question's "first" variant) immediately rather than after a
  // render-then-update flicker.
  // localStorage access THROWS (SecurityError) when site data is blocked
  // — uncaught here it white-screened the app (no error boundary). Then
  // there is nowhere to remember the dismissal: show the welcome once per
  // page load.
  const [showWelcome, setShowWelcome] = useState(() => {
    if (typeof window === "undefined") return false;
    try {
      return !localStorage.getItem(WELCOME_KEY);
    } catch {
      return true;
    }
  });
  const [showSettings, setShowSettings] = useState(false);
  const [showMicHelp, setShowMicHelp] = useState(false);
  // Training direction: asked on EVERY load (never assumed). `direction`
  // stays null — no targets, neutral readouts — until it's answered.
  // The last answer (Dexie settings) is preselected in the prompt.
  const [direction, setDirection] = useState(null);
  const [savedDirection, setSavedDirection] = useState(null);
  const [directionLoaded, setDirectionLoaded] = useState(false);
  const [showDirectionPrompt, setShowDirectionPrompt] = useState(true);
  const [savedGoal] = useState(createSavedGoal);
  const [goalCameLate, setGoalCameLate] = useState(false);
  // Experimental "Likely heard as" panel: ON by default since 2026-10-25
  // (missing / blocked storage = on; user decision: no turn-on button, it
  // downloads by itself); Settings' switch is the only way to turn it off.
  const [heardAsEnabled, setHeardAsEnabledState] = useState(HEARD_AS_DEFAULT);
  // "Only show pitch while I'm speaking" — the voice gate: ON
  // by default (utils/voiceGateSetting.js).
  const [voiceGateEnabled, setVoiceGateEnabledState] = useState(VOICE_GATE_DEFAULT);
  // "Show the Resonance lab (experimental)": OFF by default (missing /
  // blocked storage = off); the tab is shown only while it is on.
  const [labEnabled, setLabEnabledState] = useState(false);
  // "Extended pitch range": OFF by default (missing / blocked storage = off).
  const [extendedPitch, setExtendedPitchState] = useState(false);
  const [layout, setLayout] = useState(loadLayout);
  const [pitchReader, setPitchReaderState] = useState(loadReader);
  const [resonanceReader, setResonanceReaderState] = useState(loadResonanceReader);
  // Settings returns focus to the gear when it closes.
  const gearRef = useRef(null);
  const settingsOpenedRef = useRef(false);
  const micHelpButtonRef = useRef(null);
  const [focusMover] = useState(createFocusMover);
  // Ref for session metadata (notes, elapsed, recording state) —
  // kept in sync by CombinedDashboard, readable by a future save/export feature.
  const sessionRef = useRef({ recording: false, elapsed: 0, notes: "" });
  // The practice dock's slot (CombinedDashboard portals the dock into it
  // on every tab), the recording in progress (History's "Recording now"
  // card), the saved toast and the session History should open.
  const [dockSlot, setDockSlot] = useState(null);
  const [liveRecording, setLiveRecording] = useState(null);
  const [savedToast, setSavedToast] = useState(null);
  const [openSessionId, setOpenSessionId] = useState(null);
  const closeSavedToast = useCallback(() => setSavedToast(null), []);
  // A tab change by the user ends the toast's "Show session" request, so
  // History doesn't reopen that card on every later visit.
  const selectTab = useCallback((t) => {
    setOpenSessionId(null);
    setActiveTab(t);
  }, []);
  const showSavedSession = useCallback(() => {
    if (savedToast) setOpenSessionId(savedToast.sessionId);
    setSavedToast(null);
    setActiveTab("history");
  }, [savedToast]);
  const {
    status,
    error,
    voiced,
    holding,
    pitchVoiced,
    pitchHolding,
    voiceHeard = null, // the voice detector's answer, with or without a pitch; null = none
    otherVoice, // the line draws a voice much quieter than the user's
    noSound,
    line: ofLine, // the pitch line's own voiced, other, holding, pitch, pitchLevel
    pitch,
    pitchLevel,
    steadiness,
    steadinessHeld,
    hnr,
    voiceGateStatus,
    modelStatus,
    modelProgress,
    resonanceStatus: earlierStatus,
    resonanceDraws,
    resonanceNetStatus,
    resonanceNetReason,
    intensity,
    start,
    cancelStart,
    stop,
    pitchTraceRef,
    pitchTipRef,
    subscribeTrace,
    subscribeResonance,
    traceNow,
    genderStateRef,
    resonanceRef,
    resonanceWarpRef,
    epoch,
    minuteEpoch,
    setPitchReader,
    setResonanceReader,
    pitchDetector,
    pitchNetStatus,
    pitchNetReason,
    micCut,
    micCutNow,
    canSaveLastMinute,
    saveLastMinute,
    lastMinuteRef = null, // after Mic off: the last minute's sound (a WAV file in memory)
    forget,
    heardAsRef,
    unreadVoiceRef,
    pitchOnlyRef,
    audioClockRef,
    setHeardAsEnabled,
    setVoiceGateEnabled,
    frameCallbackRef,
    streamRef,
  } = useAudioPipeline();
  // The Pitch & Resonance tab's resonance graph: its last 15 s, filled
  // whichever tab is open (useResonanceTraceFeed.js).
  const [resonanceTrace] = useState(() => createResonanceTrace());
  const [startMark] = useState(createStartMark);
  // Of the reading that is shown; while the trained network draws, the earlier one's own troubles do not matter.
  const resonanceStatus = resonanceDraws === "net" ? "ready" : earlierStatus;
  const shown = useShownVoice({ voiced, holding, pitchVoiced, pitchHolding, voiceHeard, otherVoice, pitch, pitchLevel, intensity, resonanceRef: resonanceWarpRef, resonanceStatus: earlierStatus });
  // The pitch line, its number, HNR and the dock's words go on in long held notes that the voice detector no longer hears (audio/heldLine.js); everything else goes by `shown`.
  const stood = useShownVoice({ voiced, holding, pitchVoiced: ofLine.voiced, pitchHolding: ofLine.holding, voiceHeard, otherVoice: ofLine.other, pitch: ofLine.pitch, pitchLevel: ofLine.pitchLevel, hnr, intensity, resonanceRef: resonanceWarpRef, resonanceStatus: earlierStatus });
  const line = { voiced: ofLine.voiced, holding: stood.hold, quiet: stood.quiet, noPitch: stood.noPitch, pitch: stood.pitch, pitchLevel: stood.pitchLevel };
  const catchingUp = useCatchingUp({ pitchTraceRef, subscribeTrace, epoch });
  useResonanceTraceFeed({ trace: resonanceTrace, resonanceRef, subscribeResonance, resonanceStatus, pitchVoiced, pitchHolding: shown.hold, voice: shown.voice, quiet: shown.quiet, noPitch: shown.noPitch, following: catchingUp.resonance, direction, startMark });
  const lastLines = useLastMinuteLines({ on: lastMinuteRef !== null, pitchTraceRef, subscribeTrace, resonanceTrace, epoch: minuteEpoch });
  const savable = canSaveLastMinute ? saveLastMinute : null;
  // The microphone is off, also after it was lost or did not start.
  const off = status === "idle" || status === "error";

  useEffect(() => savedGoal.ask(loadTrainingDirection(db.settings), (dir, late) => {
    setSavedDirection(dir);
    setGoalCameLate(late);
    setDirectionLoaded(true);
  }), [savedGoal]);

  // The "Likely heard as" switch. Nothing waits for it (unlike the direction):
  // the default, on, is in place from the first render, so a slow IndexedDB only
  // delays applying a saved "off" — however late it arrives, it still wins
  // (worst case the gender worker has started, and setHeardAsEnabled(false)
  // terminates it). A user toggle before the load resolves wins.
  const heardAsTouchedRef = useRef(false);
  useEffect(() => {
    let live = true;
    loadHeardAsEnabled(db.settings).then((on) => {
      if (!live || heardAsTouchedRef.current) return;
      setHeardAsEnabledState(on);
      setHeardAsEnabled(on);
    });
    return () => { live = false; };
  }, [setHeardAsEnabled]);

  // How many choices were made that the database keeps (see readChoices).
  const choicesRef = useRef(0);

  function changeHeardAs(on) {
    heardAsTouchedRef.current = true;
    choicesRef.current++;
    setHeardAsEnabledState(on);
    setHeardAsEnabled(on);
    saveHeardAsEnabled(db.settings, on);
  }

  // The voice gate switch: same load pattern (default on; a late answer
  // still counts); a toggle before the load resolves wins.
  const voiceGateTouchedRef = useRef(false);
  useEffect(() => {
    let live = true;
    loadVoiceGateEnabled(db.settings).then((on) => {
      if (!live || voiceGateTouchedRef.current) return;
      setVoiceGateEnabledState(on);
      setVoiceGateEnabled(on);
    });
    return () => { live = false; };
  }, [setVoiceGateEnabled]);

  function changeVoiceGate(on) {
    voiceGateTouchedRef.current = true;
    choicesRef.current++;
    setVoiceGateEnabledState(on);
    setVoiceGateEnabled(on);
    saveVoiceGateEnabled(db.settings, on);
  }

  // The lab switch: same load pattern (default off).
  const labTouchedRef = useRef(false);
  useEffect(() => {
    let live = true;
    loadLabEnabled(db.settings).then((on) => {
      if (live && !labTouchedRef.current) setLabEnabledState(on);
    });
    return () => { live = false; };
  }, []);

  // Turning it off while the lab tab is open goes to the Dashboard, and the
  // running lab (its worker and capture consumer) stops; it starts again only
  // when the tab is opened again (resonance-lab/labRequest.js).
  const showLab = useCallback((on) => {
    labTouchedRef.current = true;
    setLabEnabledState(on);
    if (!on) {
      setActiveTab((t) => (t === "lab" ? "dashboard" : t));
      withdrawResonanceLab();
    }
  }, []);
  function changeLab(on) {
    choicesRef.current++;
    showLab(on);
    saveLabEnabled(db.settings, on);
  }
  const tabs = labEnabled ? TABS : TABS_NO_LAB;

  // The pitch range of every chart and meter: same load pattern; it reaches
  // them through PitchScale, below.
  const extendedPitchTouchedRef = useRef(false);
  useEffect(() => {
    let live = true;
    loadExtendedPitchRange(db.settings).then((on) => {
      if (live && !extendedPitchTouchedRef.current) setExtendedPitchState(on);
    });
    return () => { live = false; };
  }, []);
  function changeExtendedPitch(on) {
    extendedPitchTouchedRef.current = true;
    choicesRef.current++;
    setExtendedPitchState(on);
    saveExtendedPitchRange(db.settings, on);
  }

  // Who reads the pitch: before the microphone starts, and at every change.
  useEffect(() => { setPitchReader(pitchReader === "net"); }, [pitchReader, setPitchReader]);
  function changePitchReader(id) {
    setPitchReaderState(id);
    saveReader(id);
  }
  useEffect(() => { setResonanceReader(resonanceReader === "net"); }, [resonanceReader, setResonanceReader]);
  function changeResonanceReader(id) {
    setResonanceReaderState(id);
    saveResonanceReader(id);
  }

  function changeLayout(id) {
    setLayout(id);
    saveLayout(id);
  }

  // "Delete all data" (Settings), here or in another tab. The choices are then
  // what is stored now: a first visit's, or one made since. Shown, not saved
  // again; one made while they are read makes that reading old.
  const [visit, setVisit] = useState(0);
  const readChoices = useCallback(async () => {
    let at, goal, heardAs, gate, lab, range;
    do {
      at = choicesRef.current;
      [goal, heardAs, gate, lab, range] = await Promise.all(
        [loadTrainingDirection, loadHeardAsEnabled, loadVoiceGateEnabled, loadLabEnabled, loadExtendedPitchRange].map((load) => load(db.settings)),
      );
    } while (at !== choicesRef.current);
    setVisit((n) => n + 1); // the graph switches are read again
    setDirection(goal);
    setSavedDirection(goal);
    setHeardAsEnabledState(heardAs);
    setHeardAsEnabled(heardAs);
    setVoiceGateEnabledState(gate);
    setVoiceGateEnabled(gate);
    showLab(lab);
    setExtendedPitchState(range);
    setLayout(loadLayout());
    setPitchReaderState(loadReader());
    setResonanceReaderState(loadResonanceReader());
  }, [setHeardAsEnabled, setVoiceGateEnabled, showLab]);
  // In memory: the lines, the last minute's sound, the resonance row's start,
  // the saved session's message (not the one that says why a recording ended).
  useEffect(() => onDeleteAll(({ elsewhere }) => {
    forget();
    resonanceTrace.clear();
    lastLines.clear();
    startMark.reset();
    setSavedToast((t) => (elsewhere && ["all", "session"].includes(t?.stopped) ? { stopped: "all" } : null));
    setOpenSessionId(null);
    readChoices();
  }), [forget, resonanceTrace, lastLines, startMark, readChoices]);
  useEffect(() => joinOtherTabs(), []);
  // Lines gain from width: the page uses 86 % of a wide window in the "line +
  // meter" layout, on every tab, so the practice dock does not change its width
  // between them.
  const pageWidth = layout === "rows" ? "max-w-[max(80rem,86vw)]" : "max-w-6xl";

  // The load-time question. Its primary button confirms AND starts
  // listening (one tap per load, as Start Listening alone was before the
  // question existed); "Not now" / Escape only confirm a chosen goal.
  function confirmDirection(next, { start: startListening = true } = {}) {
    focusMover.pressed();
    savedGoal.closed(true);
    choicesRef.current++;
    setDirection(next);
    setSavedDirection(next);
    setShowDirectionPrompt(false);
    markWelcomed();
    saveTrainingDirection(db.settings, next);
    if (startListening && off) start();
  }

  // "Not now" with no goal chosen: close, the goal stays unset.
  function dismissDirection() {
    focusMover.pressed();
    savedGoal.closed(false);
    setShowDirectionPrompt(false);
    markWelcomed();
  }

  // Start Listening: a goal is never assumed — with none set
  // (the first visit's "Not now") the question comes back first and its
  // primary button starts the microphone.
  function requestStart() {
    focusMover.pressed();
    if (direction == null) {
      setGoalCameLate(false);
      setShowDirectionPrompt(true);
    } else start();
  }

  function micOff() {
    focusMover.pressed();
    stop();
  }

  // Settings panel, any time (also mid-session): applies at once.
  function changeDirection(next) {
    savedGoal.closed(true);
    choicesRef.current++;
    setDirection(next);
    setSavedDirection(next);
    saveTrainingDirection(db.settings, next);
  }

  // One-shot repair of sessions a previous visit never finalized (tab
  // close / crash / mobile discard) — see utils/sessionRepair.js. A
  // History list that already loaded re-queries via the same event a
  // normal finalize dispatches.
  useEffect(() => {
    repairInterruptedSessions().then((n) => {
      if (n > 0) window.dispatchEvent(new CustomEvent("syrinx:session-finalized"));
    });
    const away = () => { if (document.hidden) removeLostFramesOnce(); };
    document.addEventListener("visibilitychange", away);
    return () => document.removeEventListener("visibilitychange", away);
  }, []);

  // The first-visit sheet has been answered or put off: later loads get
  // the return-visit sheet (when a goal is saved).
  function markWelcomed() {
    try {
      localStorage.setItem(WELCOME_KEY, "1");
    } catch {
      // Site data blocked — lasts for this page load only.
    }
    setShowWelcome(false);
  }

  useEffect(() => {
    if (showSettings) settingsOpenedRef.current = true;
    else if (settingsOpenedRef.current) {
      settingsOpenedRef.current = false;
      gearRef.current?.focus();
    }
  }, [showSettings]);

  // While the goal question (also while the saved answer is still
  // loading) or Settings is open, everything behind it is inert: no focus,
  // no clicks — so the microphone can't be started and Settings can't be
  // opened behind the question.
  const blocked = showDirectionPrompt || showSettings || showMicHelp;

  // The keyboard's focus after Start, Mic off, or a start that did not
  // happen; a microphone that was lost moves nothing. (Stop & save keeps its
  // button; the opened session: History.)
  useEffect(() => {
    if (blocked) return;
    if (status === "running" ? !dockSlot : !off) return;
    if (off) focusMover.move("[data-start]", "nav [aria-current=page]");
    else focusMover.move("[data-dock-record]");
    focusMover.settled();
  }, [status, off, dockSlot, blocked, focusMover]);
  // A start waits for the browser's question: Cancel is there now, and in a
  // low window the last session's message would lie over it.
  const startWaits = useCallback(() => {
    focusMover.move("[data-cancel-start]");
    closeSavedToast();
  }, [focusMover, closeSavedToast]);

  // The notice may be gone when its sheet closes: then the gear gets the focus.
  function closeMicHelp() {
    setShowMicHelp(false);
    setTimeout(() => (micHelpButtonRef.current ?? gearRef.current)?.focus(), 0);
  }

  const errorText = status === "error" && <p role="alert" className="shrink-0 mb-3 px-4 text-center text-red-400">{error}</p>;

  // The Exercises tab, idle or listening (only the live props differ).
  const exercisesTab = (listening) => (
    <ExercisesBoundary>
      <Suspense fallback={<p className="text-sm text-neutral-400">Loading exercises…</p>}>
        <ExercisesView
          listening={listening}
          direction={direction}
          onStartListening={requestStart}
          pipeline={listening ? { pitchTraceRef, pitchTipRef, subscribeTrace, traceNow, line, steadiness, steadinessHeld } : null}
          sessionId={liveRecording?.sessionId ?? null}
          isSessionRecording={() => sessionRef.current.recording}
        />
      </Suspense>
    </ExercisesBoundary>
  );

  // h-dvh, not h-screen: on phones 100vh is the viewport with the URL bar
  // HIDDEN, so with it showing the bottom row (the practice dock) sat below
  // the fold of a page that can't scroll. Every browser Tailwind 4
  // supports (Safari 16.4+, Chrome 111+, Firefox 128+) has dvh, so no
  // vh fallback is needed. Short landscape phones (shortland) get a smaller
  // bottom padding: the practice dock's 44 px buttons cost the content ~16 px
  // over the old Stop Listening bar.
  return (
    <PitchScale value={extendedPitch ? PITCH_SCALES.extended : PITCH_SCALES.normal}>
    <div className="h-dvh flex flex-col px-4 py-4 shortland:pb-2 overflow-hidden" onKeyDownCapture={focusMover.keyDown} onPointerDownCapture={focusMover.pointerDown}>
      {/* Diagnostic overlay (only when ?diag=1) */}
      {DiagnosticOverlay && (
        <Suspense fallback={null}>
          <DiagnosticOverlay />
        </Suspense>
      )}

      {/* Training-direction question (every load): the welcome sheet on a
          first visit (or with no saved goal), else the return-visit sheet */}
      {showDirectionPrompt && directionLoaded && (
        <DirectionPrompt
          key={savedDirection ?? "none"}
          initial={savedDirection}
          late={goalCameLate}
          onTouch={savedGoal.touched}
          variant={!showWelcome && savedDirection != null ? "return" : "first"}
          onConfirm={confirmDirection}
          onDismiss={dismissDirection}
          layout={layout}
        />
      )}

      {/* Settings overlay */}
      {showSettings && (
        <DataManagement
          onClose={() => setShowSettings(false)}
          direction={direction}
          onDirectionChange={changeDirection}
          heardAsEnabled={heardAsEnabled}
          onHeardAsChange={changeHeardAs}
          voiceGateEnabled={voiceGateEnabled}
          onVoiceGateChange={changeVoiceGate}
          voiceGateStatus={voiceGateStatus}
          labEnabled={labEnabled}
          onLabChange={changeLab}
          resonanceReader={resonanceReader}
          onResonanceReaderChange={changeResonanceReader}
          resonanceDraws={resonanceDraws}
          resonanceNetStatus={resonanceNetStatus}
          resonanceNetReason={resonanceNetReason}
          layout={layout}
          onLayoutChange={changeLayout}
          extendedPitch={extendedPitch}
          onExtendedPitchChange={changeExtendedPitch}
          pitchReader={pitchReader}
          onPitchReaderChange={changePitchReader}
          pitchNetStatus={pitchNetStatus}
          pitchNetReason={pitchNetReason}
          pitchDetector={pitchDetector}
        />
      )}

      {showMicHelp && <MicHelp cut={micCut} onClose={closeMicHelp} />}

      {/* Header. While the microphone's sound is being cut the notice takes the
          title's place, as tall as it, on every tab. */}
      <header className="text-center mb-2 flex-shrink-0 relative" inert={blocked}>
        <h1 className={micCutNow ? "sr-only" : "text-2xl font-light text-white tracking-tight"}>
          Syrinx
        </h1>
        {!micCutNow && (
          <p className="text-neutral-500 text-xs mt-0.5">
            Voice training toolkit
          </p>
        )}
        <div role="status">
          {micCutNow && <MicNotice buttonRef={micHelpButtonRef} onHelp={() => setShowMicHelp(true)} />}
        </div>
        {/* Gear icon: a 44 px tap target centred where the 20 px icon always sat
            (-right-3 / -top-2 offset the padding; the page's 16 px gutter holds it). */}
        <button
          ref={gearRef}
          onClick={() => setShowSettings(true)}
          className="absolute -right-3 -top-2 w-11 h-11 flex items-center justify-center text-neutral-600 hover:text-neutral-400 transition-colors cursor-pointer"
          title="Settings & Data"
          aria-label="Settings & Data"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
            <path fillRule="evenodd" d="M8.34 1.804A1 1 0 0 1 9.32 1h1.36a1 1 0 0 1 .98.804l.295 1.473c.497.144.971.342 1.416.587l1.25-.834a1 1 0 0 1 1.262.125l.962.962a1 1 0 0 1 .125 1.262l-.834 1.25c.245.445.443.919.587 1.416l1.473.294a1 1 0 0 1 .804.98v1.361a1 1 0 0 1-.804.98l-1.473.295a6.95 6.95 0 0 1-.587 1.416l.834 1.25a1 1 0 0 1-.125 1.262l-.962.962a1 1 0 0 1-1.262.125l-1.25-.834a6.953 6.953 0 0 1-1.416.587l-.294 1.473a1 1 0 0 1-.98.804H9.32a1 1 0 0 1-.98-.804l-.295-1.473a6.957 6.957 0 0 1-1.416-.587l-1.25.834a1 1 0 0 1-1.262-.125l-.962-.962a1 1 0 0 1-.125-1.262l.834-1.25a6.957 6.957 0 0 1-.587-1.416l-1.473-.294A1 1 0 0 1 1 10.68V9.32a1 1 0 0 1 .804-.98l1.473-.295c.144-.497.342-.971.587-1.416l-.834-1.25a1 1 0 0 1 .125-1.262l.962-.962A1 1 0 0 1 5.38 3.08l1.25.834a6.957 6.957 0 0 1 1.416-.587l.294-1.524ZM13 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" clipRule="evenodd" />
          </svg>
        </button>
      </header>

      {/* Main content */}
      <div className="flex-1 flex flex-col items-center min-h-0" inert={blocked}>
        {off && activeTab !== "history" && activeTab !== "exercises" && (
          <div className={`flex-1 flex flex-col w-full ${pageWidth} min-h-0`}>
            {/* Tab navigation even when idle */}
            <TabNav activeTab={activeTab} setActiveTab={selectTab} tabs={tabs} />
            {/* Hidden while the goal sheet is up: half of it peeked over
                the return sheet's top edge as a second start button. */}
            <div className={`flex-1 min-h-0 overflow-y-auto flex flex-col items-center [justify-content:safe_center] gap-4 ${showDirectionPrompt ? "invisible" : ""}`}>
              {errorText}
              <button
                onClick={requestStart}
                data-start=""
                className="hc-button px-8 py-4 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white text-lg font-medium transition-colors cursor-pointer"
              >
                Start Listening
              </button>
              {savable && (lastMinuteRef
                ? <LastMinute key={minuteEpoch} wavRef={lastMinuteRef} lines={lastLines} direction={direction} onSave={savable} />
                : <SaveLastMinute onSave={savable} />)}
            </div>
          </div>
        )}

        {off && activeTab === "history" && (
          <div className="flex-1 flex flex-col w-full max-w-6xl min-h-0">
            <TabNav activeTab={activeTab} setActiveTab={selectTab} tabs={tabs} />
            {errorText}
            <SessionHistory openSessionId={openSessionId} />
          </div>
        )}

        {off && activeTab === "exercises" && (
          <div className={`flex-1 flex flex-col w-full ${pageWidth} min-h-0`}>
            <TabNav activeTab={activeTab} setActiveTab={selectTab} tabs={tabs} />
            {errorText}
            <div className="flex-1 flex flex-col min-h-0">{exercisesTab(false)}</div>
          </div>
        )}

        {status === "requesting" && <Requesting onCancel={() => { focusMover.pressed(); cancelStart(); }} onWaits={startWaits} />}

        {status === "running" && (
          <div className={`flex-1 flex flex-col w-full ${pageWidth} min-h-0`}>
            {/* Tab navigation */}
            <TabNav activeTab={activeTab} setActiveTab={selectTab} tabs={tabs} />

            {/* Tab content. Scrolls below lg: on a phone the trace and the
                cue strip fit the first screen above the practice dock, the
                experimental panel may need a scroll (small phones,
                landscape). At lg the side-by-side layout fills the height. */}
            <div className="flex-1 flex flex-col min-h-0 overflow-y-auto lg:overflow-y-visible">
              {/* Always mounted while the pipeline runs: it owns the
                  session recording, and unmounting it finalizes the
                  recording — switching to Pitch/History used to end the
                  session silently. Inactive, it renders nothing (its
                  canvases unmount, so no hidden rAF loops) and keeps its
                  recording state + intervals running. */}
              <CombinedDashboard
                active={activeTab === "dashboard"}
                voiced={voiced}
                holding={holding}
                pitchVoiced={pitchVoiced}
                pitchHolding={shown.hold}
                quiet={shown.quiet}
                noPitch={shown.noPitch}
                noSound={noSound}
                pitchLevel={shown.pitchLevel}
                line={line}
                steadiness={steadiness}
                steadinessHeld={steadinessHeld}
                hnr={stood.hnr}
                modelStatus={modelStatus}
                modelProgress={modelProgress}
                pitchTraceRef={pitchTraceRef}
                pitchTipRef={pitchTipRef}
                subscribeTrace={subscribeTrace}
                traceNow={traceNow}
                genderStateRef={genderStateRef}
                resonanceRef={resonanceRef}
                resonanceWarpRef={resonanceWarpRef}
                subscribeResonance={subscribeResonance}
                startMark={startMark}
                catchingUp={catchingUp}
                unreadVoiceRef={unreadVoiceRef}
                resonanceStatus={resonanceStatus}
                heardAsRef={heardAsRef}
                pitchOnlyRef={pitchOnlyRef}
                audioClockRef={audioClockRef}
                heardAsEnabled={heardAsEnabled}
                direction={direction}
                layout={layout}
                resonanceTrace={resonanceTrace}
                sessionRef={sessionRef}
                frameCallbackRef={frameCallbackRef}
                streamRef={streamRef}
                dockSlot={dockSlot}
                onMicOff={micOff}
                onRecordingChange={setLiveRecording}
                onSessionSaved={setSavedToast}
                onRecordingStopped={(why, lost) => setSavedToast({ stopped: why, lost })}
              />

              {activeTab === "pitch" && (
                <PitchResonanceView
                  key={visit}
                  resonanceTrace={resonanceTrace}
                  resonanceRef={resonanceRef}
                  subscribeResonance={subscribeResonance}
                  resonanceStatus={resonanceStatus}
                  startMark={startMark}
                  following={catchingUp.resonance}
                  saveLastMinute={savable}
                  pitchTraceRef={pitchTraceRef}
                  pitchTipRef={pitchTipRef}
                  subscribeTrace={subscribeTrace}
                  traceNow={traceNow}
                  voiced={pitchVoiced}
                  holding={shown.hold}
                  quiet={shown.quiet}
                  noPitch={shown.noPitch}
                  line={line}
                  direction={direction}
                  steadiness={steadiness}
                  steadinessHeld={steadinessHeld}
                />
              )}

              {activeTab === "history" && <SessionHistory liveRecording={liveRecording} openSessionId={openSessionId} />}

              {activeTab === "exercises" && exercisesTab(true)}

              {activeTab === "shaper" && (
                <ShaperBoundary>
                  <Suspense fallback={<p className="text-sm text-neutral-400">Loading Voice Shaper…</p>}>
                    {/* the target prefill and the playback guard during a
                        Dashboard session recording */}
                    <VoiceShaperView direction={direction} isSessionRecording={() => sessionRef.current.recording} />
                  </Suspense>
                </ShaperBoundary>
              )}

              {activeTab === "lab" && labEnabled && (
                <Suspense fallback={null}>
                  <LabView />
                </Suspense>
              )}
            </div>

            {/* The practice dock on every tab (record / note / Mic off;
                PracticeDock.jsx, rendered by CombinedDashboard) */}
            <div ref={setDockSlot} className="flex-shrink-0" data-dock-slot="" />
          </div>
        )}
      </div>
      {/* Inert with the page while a sheet (goal question, Settings) is
          open: it sits under the sheet's backdrop and must not take focus. */}
      {savedToast && (
        <div inert={blocked}>
          <SavedToast
            key={savedToast.stopped ?? savedToast.sessionId}
            durationSeconds={savedToast.durationSeconds}
            endLost={savedToast.endLost}
            soundLost={savedToast.soundLost}
            stopped={savedToast.stopped}
            lost={savedToast.lost}
            covered={blocked && savedToast.stopped != null}
            onShow={showSavedSession}
            onClose={closeSavedToast}
          />
        </div>
      )}
    </div>
    </PitchScale>
  );
}

export default App;
