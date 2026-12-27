// detectorSwitch.js — when the pitch line may go from one detector to another (2026-12-21; the pitch worker's: dsp/pitch-worker.js).
//
// Two detectors do not agree to the last cent, and one may hear a voice the other does not. So the line changes hands where nobody sees it: in a
// pause of PAUSE_S or more on the line itself. If none comes for WAIT_S after the wish, it changes in the middle of the voice and the line breaks
// there (the page breaks it at every change of `detector`, audio/useAudioPipeline.js). A detector that is gone leaves at once.
// Pure: the pitch worker gives every message's values, of all detectors that have some, and posts the one it gets back.

export const PAUSE_S = 0.3, WAIT_S = 1;
const EPS = 1e-6; // the clock's rounding

export function createDetectorSwitch(first) {
  let drawing = first, wanted = first, askedAt = null, voiceAt = -Infinity, last = -Infinity; // s, audio clock
  return {
    /** Which detector is to draw the line. The same one again takes the wish back. */
    want(name) { if (name !== wanted) { wanted = name; askedAt = null; } },
    /**
     * Once a message. t: the end of its chunk (s, audio clock); lines: { name: [{ t, hz, conf, regular }] } of the detectors that work.
     * -> { detector, line, broken }; broken: changed without a pause.
     */
    next(t, lines) {
      if (t < last) { voiceAt = -Infinity; askedAt = null; } // the audio clock was set back
      last = t;
      let broken = false;
      if (wanted !== drawing) {
        askedAt ??= t;
        const paused = t - voiceAt >= PAUSE_S - EPS && !lines[drawing]?.some((v) => v.hz !== null);
        if (lines[wanted] && (paused || !lines[drawing] || t - askedAt >= WAIT_S - EPS)) { drawing = wanted; broken = !paused; }
      }
      const line = lines[drawing] ?? [];
      if (line.some((v) => v.hz !== null)) voiceAt = t;
      return { detector: drawing, line, broken };
    },
    get detector() { return drawing; },
  };
}
