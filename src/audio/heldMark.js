// heldMark.js — which painted pitch values are no reading of their moment, for
// the drawing of the live line only (components/pitchLine.js joins the
// readings on either side of them at half strength).
//
// A frame without a new detection repeats the last value. There are two
// reasons for that, and only one of them says something about the voice:
//   - the detector heard no pitch: a guess, held;
//   - its answer has not come yet (hopPairing.js waits 20 ms, a busy computer
//     takes longer), and the last answer had a pitch: the voice goes on, only
//     the message is late. Marking these too drew a steady voice as a string
//     of half-strength links. They stay readings for
//     LATE_MAX_FRAMES in a row; a worker that is silent for longer has stalled,
//     and nobody knows what the voice does.
// The first detection after a gap of two or more frames is held as well while
// the display median still answers with a value from before the gap, if the
// gap was one in the voice.
//
// Pure. measurements/pitch-line-2026-12-21.md §2

export const LATE_MAX_FRAMES = 3; // 75 ms

export function createHeldMark() {
  let late = 0;     // frames in a row whose answer has not come
  let gap = false;  // a guess since the last detection
  let ended = false; // this frame is the first detection after such a gap
  return {
    /** Once per display frame, silent ones too. fresh: the frame has a new
     *  detection; waiting: its answer has not come. (After an answer without a
     *  pitch it is held all the same: the gap lasts until the next detection.) */
    frame(fresh, waiting) {
      late = !fresh && waiting ? late + 1 : 0;
      ended = fresh && gap;
      gap = !fresh && (gap || late === 0 || late > LATE_MAX_FRAMES);
    },
    /** Is the value this frame shows held? oldValue: it follows a gap of two
     *  or more frames and is not what was just detected. */
    held: (oldValue) => gap || (ended && oldValue),
    reset() { late = 0; gap = false; ended = false; },
  };
}
