// VoiceShaperView.jsx — the "Voice Shaper" tab: say one sentence, hear it more feminine or more masculine. An experiment. App.jsx loads this file when the
// tab is first opened, so nothing of it is fetched before; it opens with the microphone off, too. What the tab does lives in session.js, outside React, for
// the page visit; every word is in strings.js. Recorded and then played, never live. Nothing is kept: closing the page lets go of the sentence, and so does
// "Delete all data" in Settings.
import { useEffect, useSyncExternalStore } from "react";
import { onDeleteAll } from "../utils/deleteAll.js";
import { createSession, whyOf } from "./session.js";
import { Result } from "./ui/Result.jsx";
import { Say } from "./ui/Say.jsx";
import "./shaper.css";

const session = createSession({ start: () => new Worker(new URL("./shaper-worker-start.js", import.meta.url), { type: "module" }) });
window.addEventListener("pagehide", () => session.forget());
onDeleteAll(() => session.forget());

/**
 * listening: the microphone is on; startError: why the last start failed (the error's name), or null; trouble: the app's own line about why the microphone went off or
 * did not start, or nothing: it stands over the tab, but not where the tab itself has just said why its start failed; onStart(): turns the microphone on;
 * direction: the goal (utils/trainingDirection.js) or null; recording: a session is being recorded; isRecording(): the same, asked in the moment of a press
 */
export default function VoiceShaperView({ listening, startError = null, trouble = null, onStart, direction = null, recording = false, isRecording }) {
  const state = useSyncExternalStore(session.subscribe, session.getState);
  useEffect(() => { session.guard(() => Boolean(isRecording?.())); }, [isRecording]);
  useEffect(() => { session.quiet(recording); }, [recording]);
  useEffect(() => { if (!listening) session.micIsOff(startError); }, [listening, startError]);
  useEffect(() => { session.enter(); return session.leave; }, []);
  const said = startError !== null && (session.waits() || (state.now === "say" && state.why === whyOf(startError)));
  return (
    <>
      {!said && trouble}
      {state.now === "result" ? <Result session={session} state={state} direction={direction} recording={recording} onStart={onStart} /> : <Say session={session} state={state} micOn={listening} recording={recording} onStart={onStart} />}
      {/* the dock's own height, so that the button does not move when it comes */}
      {!listening && <div className="vs-dockroom" />}
    </>
  );
}
