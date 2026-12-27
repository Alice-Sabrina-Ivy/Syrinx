// bridge.js — Training's only module in the main bundle (App.jsx adds the tab, its lazy import and error boundary). No imports. "The page is speaking":
// speaking.js says so for as long as the player plays a voice. The microphone hears that voice too (there is no echo cancellation), so until half a second
// after the end nothing it brings counts as the user's: no pitch, no figure, no resonance, no step of the rules that tell the user's own voice by its
// loudness (audio/ownVoice.js, resonance-net/ownVoice.js). Without a sound of Training's nothing of this does anything.

/** Written by speaking.js. spans: { from, to }, ms as Date.now(), the clock every chunk of sound is stamped with; to: Infinity while the page speaks. */
export const page = { spans: [], tell: new Set() };

/** Did the page speak when this sound came in? at: ms as Date.now(); nothing or NaN: now */
export function pageSpoke(at) {
  at ||= Date.now();
  return page.spans.some((s) => at >= s.from && at <= s.to);
}

/** The newest span, if there was one. */
export const pageSpan = () => page.spans.at(-1);

/** fn({ from, to }) at every begin and end; returns the function that takes it off again. */
export function onPageSpeaking(fn) {
  page.tell.add(fn);
  return () => page.tell.delete(fn);
}
