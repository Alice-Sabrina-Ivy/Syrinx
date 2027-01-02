// parts.js — when may a sound begin whose end is not made yet? As soon as the rest will be there in time, at the pace of what has been made so far, half as much again and .2 s to
// spare. Too early, and it runs dry in the middle of a sentence (playback.js); too late, and somebody waits for nothing. Pure.
//
// The numbers: measurements/voice-shaper-sooner-2026-12-31.md.
const MORE = 1.5, SPARE_S = 0.2;
const HAND_S = 0.05; // from the worker to the loudspeaker: a part has to lie there before the one before it fades out

/** What the network needs for a piece of n frames, in units of a frame. The first piece of a stretch gives fewer frames than go in, so a frame of it is cheaper. */
export const costOf = (n, first) => (first ? 0.684 * n : 6 + 0.875 * n);

/**
 * -> s from now until the sound may begin.
 *   left   what is still to be gone through, in order: [{ cost, ends }], ends: where the sound that is there after it ends, s
 *   ends   where it ends now
 *   pace   s for a unit of cost, in this order so far
 */
export function waitFor(left, ends, pace) {
  let cost = 0, wait = 0;
  for (const p of left) {
    cost += p.cost;
    if (p.ends > ends) { wait = Math.max(wait, cost * pace * MORE + SPARE_S + HAND_S - ends); ends = p.ends; }
  }
  return wait;
}
