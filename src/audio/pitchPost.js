// pitchPost.js — what one message of the pitch worker says, and which part of it each reader takes (2026-12-21).
//
// It has two sets of fields:
//   pitch, confidence, voiced, contextTime, early: the autocorrelation detector's (dsp/boersma-ac.js), whichever detector draws the line. The
//     readers whose limits were measured on it stay on them: the DSP worker's formant hint, the gender worker, the "Likely heard as" pool and its
//     pitch-only warning, the shipped resonance worker (the warning reads its posts), the resonance lab and Voice Shaper.
//   detector, line [{ t, hz, conf, regular }]: the pitch line, from the detector named: "net", the app's own network (pitch-net/), or "ac", one
//     value a message, the same one. Another than "ac" may send any number, in time order: t = the moment of the sound the value describes (s, audio clock), hz = null without a voice,
//     conf >= 0.5 exactly when hz is a number (the silence gate relies on it), regular = whether the vocal folds beat evenly (null: not known).
//     The graph draws every value (audio/lineFeed.js); everything else — Hz, note, level, steadiness, the silence gate, recorded frames, the
//     resonance network — takes one a message, the newest: hopValue().
// Beside them: levelDb (level of the chunk that ends at contextTime, dB re full scale) and own (is it the user's own voice? null: nobody decided).

export const AC = "ac", NET = "net";

/** The autocorrelation detector looks at 80 ms of sound: its value describes the moment this long before the end of the newest chunk in it. */
export const HALF_WINDOW_S = 0.04;

/** Only the autocorrelation detector's values go through the display's median, 400 ms hold, paint gate and early tip. */
export const usesDisplayChain = (detector) => (detector ?? AC) === AC;

/**
 * The network's line goes on above it (net-kernel/path.h CEILING), and its line, number, level, steadiness, recorded frames and figures with it. The readings
 * beside it were measured with no pitch there, and have none there still: measurements/pitch-high-2026-12-23.md.
 */
export const READINGS_TOP_HZ = 400;
/** Is this value a voice for them? */
export const readingsVoice = (v) => v.voiced && v.pitch <= READINGS_TOP_HZ;

/** The one value a hop's readers take. contextTime as the autocorrelation detector's posts have it: HALF_WINDOW_S after the value's moment. */
export function hopValue(msg) {
  const detector = msg.detector ?? AC, chain = usesDisplayChain(detector);
  const v = msg.line ? msg.line.at(-1) ?? null : { t: null, hz: msg.pitch, conf: msg.confidence, regular: null }; // no line: a message made by hand (tools, tests)
  return {
    detector,
    pitch: v ? v.hz : null,
    confidence: v ? v.conf : null,
    voiced: !!v && v.hz !== null,
    regular: v ? v.regular : null,
    contextTime: chain ? msg.contextTime ?? null : v ? v.t + HALF_WINDOW_S : null,
    early: chain ? msg.early ?? null : null,
  };
}
