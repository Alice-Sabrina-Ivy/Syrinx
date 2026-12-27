// highPitch.js — which pitches over 400 Hz of the network's line stand (measurements/pitch-high-2-2026-12-23.md,
// `heardS`: long-notes-high-tones-2026-12-24.md).
//
// The voice detector's decision goes on for 2 s after its last voice, so that no word loses its end. In those 2 s whistles, beeps, animals and
// bells drew a line and a number over 400 Hz. Up there the detector's own answer counts, message by message. Singers' long high notes it
// often does not hear for a moment; those belong to a line that has gone on without a break since it heard them - for `heardS` s in all: right after a
// phrase it still hears a voice for a message or two, and a steady tone of the room would be that voice's for the whole 2 s.
// Pure.
import { READINGS_TOP_HZ } from "./pitchPost.js";

const VALUE_S = 0.0125;

/** The line has not broken: gapS = the longest moment without a pitch, leapSt = the largest step from value to value; heardS: see above. null: only what is heard. */
export const HIGH_RUN = Object.freeze({ gapS: 0.025, leapSt: 1, heardS: 1 });

export function createHighPitch(rule = HIGH_RUN) {
  let last = null, heardS = 0; // the newest pitch, and for how long its run of the line has been heard
  return {
    /** A message as it may be used. heard: does the detector hear a voice in this very message? voice: its decision, with the 2 s. heard null: nobody asks it. */
    push(msg, heard, voice = true) {
      if (!msg.line) return msg;
      let changed = false;
      const line = msg.line.map((v) => {
        if (v.hz === null) return v;
        const joined = rule !== null && last !== null && v.t - last.t <= rule.gapS + 1e-6 && Math.abs(12 * Math.log2(v.hz / last.hz)) <= rule.leapSt;
        if (!joined || voice === false) heardS = 0;
        if (heard !== false) heardS += VALUE_S;
        last = v;
        if (heard !== false || (heardS > 0 && heardS >= (rule.heardS ?? 0) - 1e-6) || v.hz <= READINGS_TOP_HZ) return v;
        changed = true;
        return { ...v, hz: null, conf: Math.min(v.conf, 0.499), regular: null };
      });
      return changed ? { ...msg, line } : msg;
    },
    reset() { last = null; heardS = 0; },
  };
}
