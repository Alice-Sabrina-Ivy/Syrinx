// bridge.js — Training's only module in the main bundle (App.jsx adds the tab, its lazy import and error boundary). No imports. Two openings in
// useAudioPipeline, both nothing at all until Training uses them:
//   the frame tap: the hook's record of every frame, the same object a session recording gets, for what an exercise counts;
//   "the page is speaking": the player (player.js) sets it for as long as it plays a voice. The microphone hears that voice too (there is no echo
//   cancellation), so until TAIL_MS after the end nothing it brings counts as the user's: no pitch, no figure, no resonance, no step of the rules that
//   tell the user's own voice by its loudness (audio/ownVoice.js, resonance-net/ownVoice.js).

let tap = null;

/** Install (fn) or remove (null) the frame tap. */
export function setTrainingFrameTap(fn) {
  tap = typeof fn === "function" ? fn : null;
}

export const hasTrainingFrameTap = () => tap !== null;

/** useAudioPipeline, beside the session recording's frame callback: hands the frame to the tap, if any. */
export function trainingFrameTap(frame) {
  if (!tap || pageSpoke()) return;
  try { tap(frame); } catch (err) { console.error("Training frame tap", err); }
}

/** A room and a loudspeaker's buffer are over by then. */
export const TAIL_MS = 500;
const KEPT_MS = 20000; // sound that is still on its way through a busy computer

let spans = []; // { from, to }: ms as Date.now(), the clock every chunk of sound is stamped with; to: Infinity while it speaks
const listeners = new Set();

/** The page begins (true) or ends (false) to play a voice. */
export function setPageSpeaking(on) {
  const now = Date.now(), last = spans.at(-1), going = last !== undefined && last.to > now;
  if (on ? last?.to === Infinity : last?.to !== Infinity) return;
  if (!on) spans[spans.length - 1] = { from: last.from, to: now + TAIL_MS };
  else if (going) spans[spans.length - 1] = { from: last.from, to: Infinity };
  else spans = [...spans.filter((s) => s.to > now - KEPT_MS), { from: now, to: Infinity }];
  for (const fn of listeners) fn(spans.at(-1));
}

/** Did the page speak when this sound came in? at: ms as Date.now(), or left out: now */
export const pageSpoke = (at = Date.now()) => spans.some((s) => at >= s.from && at <= s.to);

/** The newest span, or null. */
export const pageSpan = () => spans.at(-1) ?? null;

/** fn({ from, to }) at every begin and end; returns the function that takes it off again. */
export function onPageSpeaking(fn) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
