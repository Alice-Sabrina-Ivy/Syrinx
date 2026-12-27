// earlyTip.js — the point the NEXT display frame will draw, when it is
// already certain (2026-12-15, measurements/early-tip-2026-12-15.md).
//
// The pitch worker posts each frame's pitch two 25 ms hops after its audio,
// and for most voiced frames adds the next post's pitch (`early`): the
// tracker can no longer change it. This asks the smoothing and the paint gate
// what they will make of it, on copies, so PitchTrace can draw that point one
// hop sooner as the line's tip. Only the tip: the next frame draws and
// records the real point, with the same value, as if there were no tip.
//
// A voiced next post also settles the rest of the next frame: it is not
// silent (confidence >= 0.5) and not held. The voice gate can still hide it;
// the caller passes no early pitch while the gate hides this frame.

import { CONFIDENCE_THRESHOLD } from "./pitchGate.js";
import { PITCH_SMOOTH_LEN, pushAndMedianPitch, smoothingBufferFor } from "./pitchSmoothing.js";

/** -> the smoothed pitch (Hz) the next frame will paint, or null. */
export function earlyTip(early, { smooth, gap, gate }) {
  if (!(early > 0)) return null;
  const value = pushAndMedianPitch([...smoothingBufferFor(smooth, early, gap.peek())], early, PITCH_SMOOTH_LEN);
  return gate.peek(value, { fresh: true, raw: early }) ? value : null;
}

/** The post after `post`, when it tells its pitch: for a frame whose own post
 *  is late (hopPairing.js foretell). The voice decision is the last one. */
export function nextPost(post, ts) {
  if (!(post.early > 0)) return null;
  return { ...post, pitch: post.early, confidence: CONFIDENCE_THRESHOLD, voiced: true, ts, early: null };
}
