// useShownVoice.js — one clock for what the page shows of a voice. It runs in
// App, so pitch and resonance, on every tab and in both layouts, turn dim and
// go at the same moments. Only in a long held note that the voice detector no
// longer hears (audio/heldLine.js) has the pitch line, with its number, the HNR
// and the dock's words, a second one of its own.
//
// A voice is there while a pitch is shown or the voice detector hears one:
// creak without a readable pitch ends neither the resonance line nor what is
// held. After it the last values stay, dim and without a judgement, for up to
// SILENCE_HOLD_MS: while the audio hook holds its values (a quiet room) or the
// row hold K4 answers yes (createVoiceHoldRef: a room well under the user's own
// voice). Once gone they come back only with a new pitch.

import { useEffect, useRef, useState } from "react";
import { SILENCE_THRESHOLD_DB } from "../audio/pitchGate.js";
import { SILENCE_HOLD_MS } from "../utils/constants.js";
import { createVoiceHoldRef, TRAIL_EVERY_MS } from "./cueStripModel.js";

// Longer than the hook bridges a gap in a loud room (400 ms, and 200 ms between
// two of its states): what is not held any longer goes without turning dim.
export const QUIET_AFTER_MS = 650;
const NO_PITCH_AFTER_MS = 400;
const NO_PITCH_STAYS_MS = 800; // over the gaps in a voice that is hard to hear

/** Whether `voiced` has been false for ms. before: the answer at the start (nothing has been said yet). */
export function useQuiet(voiced, ms = QUIET_AFTER_MS, before = true) {
  const [passed, setPassed] = useState(before && !voiced);
  useEffect(() => {
    if (voiced) return undefined;
    const id = setTimeout(() => setPassed(true), ms);
    return () => { clearTimeout(id); setPassed(false); };
  }, [voiced, ms]);
  return !voiced && passed;
}

/** A voice (heard: the voice detector's answer) in which no pitch is found: a whisper, some creaky voices, loud noise;
 *  "quieter": the line draws a voice that is not the user's (audio/ownVoice.js). -> false, true or "quieter" */
export function useNoPitch(heard, voiced, quieter = false) {
  const now = useQuiet(!heard || voiced || quieter, NO_PITCH_AFTER_MS, false);
  const over = useQuiet(now, NO_PITCH_STAYS_MS);
  const quieterOver = useQuiet(quieter, NO_PITCH_STAYS_MS);
  return !voiced && (!quieterOver ? "quieter" : !over);
}

/** Is a voice there without a pitch? heard: the voice detector's answer, null without one (not loaded, too slow): then a
 *  sound that is no silence, for as long as the row hold vouches for the user's voice. */
export const heardVoice = (heard, held, intensity) => heard ?? (held && intensity !== null && intensity >= SILENCE_THRESHOLD_DB);

export const NOTHING_HELD = Object.freeze({ on: false, pitch: null, pitchLevel: null, hnr: null });
/**
 * The last values after those `held` a state before. pitchVoiced / pitchHolding
 * / pitch / pitchLevel / hnr: the audio hook's; goesOn: whether there is a reason to
 * hold; hidden: the voice gate has hidden what was drawn last, so that was no
 * voice.
 */
export function nextHeld(held, { pitchVoiced, pitchHolding, pitch, pitchLevel, hnr = null, goesOn, hidden }) {
  if (!pitchVoiced && !held.on) return held;
  if (!pitchVoiced && (!goesOn || hidden)) return NOTHING_HELD;
  // The hook's own held value is the newer one, or null: the one before belongs to another register.
  if (!pitchVoiced && !pitchHolding) return held;
  return held.on && held.pitch === pitch && held.pitchLevel === pitchLevel && held.hnr === hnr ? held : { on: true, pitch, pitchLevel, hnr };
}

/**
 * Takes the audio hook's state. -> {
 *   voice    a voice is there, with a pitch or without: the resonance line runs
 *   hold     there is a voice, or the last values still stand
 *   quiet    no new pitch for a while: what stands is dim and judges nothing
 *   noPitch  ... because a voice is heard in which no pitch is found, or ("quieter") one that does not count
 *   pitch, pitchLevel, hnr   the values to show, null = none }
 */
export function useShownVoice({ voiced, holding, pitchVoiced, pitchHolding, voiceHeard = null, otherVoice = false, pitch, pitchLevel, hnr, intensity, resonanceRef, resonanceStatus }) {
  const latest = useRef(null);
  useEffect(() => { latest.current = { pitchVoiced, pitchHolding, pitchLevel, intensity, workerStatus: resonanceStatus }; });
  const [carried, setCarried] = useState(false);
  useEffect(() => {
    const hold = createVoiceHoldRef();
    const id = setInterval(() => setCarried(hold.tick({ ...latest.current, snap: resonanceRef.current, hasRef: true }, performance.now())), TRAIL_EVERY_MS);
    return () => clearInterval(id);
  }, [resonanceRef]);

  const over = useQuiet(pitchVoiced, SILENCE_HOLD_MS);
  const noPitch = useNoPitch(voiceHeard === true, pitchVoiced, otherVoice);
  const quiet = useQuiet(pitchVoiced) || !!noPitch;
  const heard = heardVoice(voiceHeard, carried, intensity);
  const [held, setHeld] = useState(NOTHING_HELD);
  const now = nextHeld(held, {
    pitchVoiced, pitchHolding, pitch, pitchLevel, hnr,
    goesOn: !over && (pitchHolding || carried || heard),
    hidden: (voiced || holding) && !pitchVoiced && !pitchHolding,
  });
  if (now !== held) setHeld(now);
  return { voice: pitchVoiced || (heard && now.on), hold: now.on, quiet, noPitch, pitch: now.pitch, pitchLevel: now.pitchLevel, hnr: now.hnr };
}
