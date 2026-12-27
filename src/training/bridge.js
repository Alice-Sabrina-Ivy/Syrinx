// bridge.js — Training's only module in the main bundle (App.jsx adds the tab, its lazy import and error boundary). No imports. "The page is speaking":
// the player (player.js) sets it for as long as it plays a voice. The microphone hears that voice too (there is no echo cancellation), so until TAIL_MS
// after the end nothing it brings counts as the user's: no pitch, no figure, no resonance, no step of the rules that tell the user's own voice by its
// loudness (audio/ownVoice.js, resonance-net/ownVoice.js). Without a sound of Training's nothing of this does anything.

/** A room and a loudspeaker's buffer are over by then. */
export const TAIL_MS = 500;
const KEPT_MS = 20000; // sound that is still on its way through a busy computer

let spans = []; // { from, to }: ms as Date.now(), the clock every chunk of sound is stamped with; to: Infinity while it speaks
const listeners = new Set();

/** The page begins (true) or ends (false) to play a voice. later: ms from now until the end is heard (a Bluetooth loudspeaker). */
export function setPageSpeaking(on, later = 0) {
  const now = Date.now(), last = spans.at(-1);
  if (on === (last?.to === Infinity)) return;
  // One that is not over yet, or begins again within its tail, is the same one.
  spans = [...spans.filter((s) => s.to <= now && s.to > now - KEPT_MS), { from: last?.to > now ? last.from : now, to: on ? Infinity : now + later + TAIL_MS }];
  for (const fn of listeners) fn(spans.at(-1));
}

/** Did the page speak when this sound came in? at: ms as Date.now(); nothing or NaN: now */
export function pageSpoke(at) {
  at ||= Date.now();
  return spans.some((s) => at >= s.from && at <= s.to);
}

/** The newest span, or null. */
export const pageSpan = () => spans.at(-1) ?? null;

/** fn({ from, to }) at every begin and end; returns the function that takes it off again. */
export function onPageSpeaking(fn) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
