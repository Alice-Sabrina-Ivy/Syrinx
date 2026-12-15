// spectralMovement.js — is the sound changing, or is one sound being held?
// Pure; runs in src/resonance/resonanceCue.js.
//
// The utterance gate (src/ml/utterance-gate.js) calls a second of steady
// voicing a held note when the pitch stays within 2 semitones. Speech on a
// level pitch does that too, and the resonance cue then ignored it. A held
// vowel or note is also one unchanging sound; speech is not. vtln already has
// each voiced 10 ms frame's envelope (800–5000 Hz, the frame's mean removed);
// the movement is how far that envelope strays from its own average: the root
// mean square, over its points, of each point's standard deviation over time,
// in dB. Held vowels stay below 3.9 dB 98 % of the time, speech above 5.2 dB 98 %
// of the time, even on one single pitch
// (measurements/resonance-flat-speech-2026-12-15.md).

export const MOVING_DB = 3.9;
const DB = 10 / Math.LN10;
const POINT_STEP = 4;   // every 4th of the band's 92 points
const KEEP_S = 1.2;     // longest lookback asked for is the gate's 1 s
const MIN_FRAMES = 20;  // 200 ms voiced; fewer say nothing

export function createSpectralMovement({ thresholdDb = MOVING_DB } = {}) {
  let frames = []; // { t, x } oldest first
  let nowS = 0;
  /** dB over the voiced frames of the last lookbackS, or null with too few. */
  function value(lookbackS) {
    let i0 = frames.length;
    while (i0 > 0 && frames[i0 - 1].t > nowS - lookbackS) i0--;
    const n = frames.length - i0;
    if (n < MIN_FRAMES) return null;
    const D = frames[i0].x.length;
    let acc = 0;
    for (let d = 0; d < D; d++) {
      let m = 0, q = 0;
      for (let i = i0; i < frames.length; i++) { const v = frames[i].x[d]; m += v; q += v * v; }
      m /= n;
      acc += Math.max(0, q / n - m * m);
    }
    return Math.sqrt(acc / D);
  }
  return {
    /** The end of the audio heard so far, seconds on the frames' clock. */
    now(s) { nowS = s; },
    /** One voiced frame: its time and log power envelope (copied). */
    frame(t, X) {
      const x = new Float64Array(Math.ceil(X.length / POINT_STEP));
      for (let i = 0; i < x.length; i++) x[i] = X[i * POINT_STEP] * DB;
      frames.push({ t, x });
      let cut = 0;
      while (frames[cut].t < t - KEEP_S) cut++;
      if (cut) frames = frames.slice(cut);
    },
    value,
    moving(lookbackS) { const v = value(lookbackS); return v !== null && v > thresholdDb; },
  };
}
