// rowState.js — the state of the resonance row while the trained network draws: of the marker, its words and the button alike, so that they never say two
// things. (The earlier reading's: components/cueStripModel.js.) Pure. measurements/resonance-row-prereg-2026-12-22.md, 1, 2 and 8; for these weights resonance-p1-2026-12-22.md
import { isOfNow } from "./asOfNow.js";

/** dimS: at full strength until the last value of now is so old; unreadS: "cannot read" only after so much voice without one; talkS: before a first value, "keep talking" only after so much. */
export const NET_ROW = Object.freeze({ dimS: 0.5, unreadS: 1, talkS: 0.75 });
/** The last value stands no longer than the page's others (constants.js SILENCE_HOLD_MS). */
const KEEP_S = 5;
/** So much of the user's voice and never a value: more talking does not help. (The first value comes after 0.6 s of voice, the slowest tenth 1.7 s.) */
const NO_VALUE_S = 5;

/** Is a voice of the user's there, for the page? quiet: no new pitch for a while; noPitch: because a voice is heard without one (creak), or "quieter": not the user's. */
export const voiceThere = ({ quiet, noPitch }) => noPitch !== "quieter" && (!quiet || !!noPitch);

/**
 * The earlier worker's verdict that a note is held ("needs running speech"), five times a second, to words that can be read: they come when it has stood for
 * inS and go when it has been absent for outS, also when that worker says nothing more. measurements/resonance-now-prereg-2026-12-23.md, D
 */
export const NET_HELD = Object.freeze({ inS: 0.2, outS: 0.8 });
const SILENT_S = 0.4; // two verdicts left out: that worker says nothing more
export function createHeld({ inS, outS } = NET_HELD) {
  let on = false, from = null, last = -Infinity; // last: when the verdict that the words are about was heard last
  return {
    /** verdict: does it say so at t (s, audio clock)? */
    take(verdict, t) {
      if (t < last) { from = null; last = -Infinity; } // another clock
      if (verdict) { from ??= t; if (on || t - from >= inS - 1e-9) { on = true; last = t; } } else { from = null; if (t - last >= outS - 1e-9) on = false; }
    },
    is: (t) => on && t - last < outS + SILENT_S,
    lastAt: () => last,
  };
}

/** The newest value of any strength: its u, goneS, heardS, softS and sure (standing.js rough; a worker without it: the full one's). */
export const anyValue = (snap) => snap.rough ?? snap;
/** The value that goes with a state: at full strength the full one, else the newest: a dimmed marker does not go back to an older place. */
export const valueOf = (snap, state) => (state === "live" ? snap : anyValue(snap)).u;
/** Does the marker stand at a rough value, one of now or the last that was heard? No start is set beside it, no place read aloud. */
export const atRough = (snap, state) => state !== "live" && anyValue(snap).goneS < snap.goneS;
/** Do the words on the page call it rough? As "cannot read", only once it has been so for unreadS, until then they stay those of the last full value: words that flash are worse. */
export const isRough = (snap, state) => (state === "rough" || state === "holding") && snap.goneS - anyValue(snap).goneS >= NET_ROW.unreadS;
/**
 * snap: audio/resonanceReader.js snapshot() of the network. "rough": the value is of now, but only for the looser reading. "unclear" / "unread": a voice is heard, but nothing can be read; with and without a last value beside
 * the words. heldAt: what was heard until then is a held note's, and no value stands at full strength on that alone.
 */
export function netRowState({ snap, voiced, holding, quiet, noPitch }, { dimS, unreadS, talkS } = NET_ROW) {
  if (snap.narrowband?.on === true) return "narrowband";
  const voice = voiceThere({ quiet, noPitch });
  if (snap.verdict === "sustained" && (voice || isOfNow(snap))) return "sustained"; // (the voice detector may not take a held vowel for a voice)
  const newest = anyValue(snap), stands = ({ u, goneS }) => voice && u !== null && goneS <= dimS && !(snap.t - snap.quietS <= snap.heldAt);
  if (stands(snap)) return "live";
  if (stands(newest)) return "rough";
  const unread = newest.heardS >= unreadS;
  if (newest.u === null || newest.goneS > KEEP_S) {
    if (!voice) return "idle";
    const none = newest.u === null, enough = none && snap.voicedS >= NO_VALUE_S;
    if (unread && (!none || enough || tooSoft(snap))) return "unread";
    return !enough && Math.max(newest.heardS, none ? snap.voicedS : 0) > talkS ? "warming" : "idle"; // no words for the moment before a value, nor for a new sound of a voice that never had one
  }
  if (voice && unread) return "unclear";
  return voiced || holding ? "holding" : "idle";
}
/** Why nothing can be read: mostly because the voice is too soft to enter, or the network is not sure of it. */
export const tooSoft = (snap) => { const { softS, heardS } = anyValue(snap); return softS > heardS / 2; };
