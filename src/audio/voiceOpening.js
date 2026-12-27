// voiceOpening.js — when the voice filter opens for the pitch network's line
// (2026-12-23, interim; measurements/pitch-network-live-2026-12-22.md, A).
//
// The voice detector (dsp/firered-vad.js) says "voice" from the first 25 ms over
// its threshold and for 2 s after the last. One click in a room with a steady
// tone was enough for 2 s of a line that is no voice. A voice stays over the
// threshold: after a "no voice" the filter waits for HOPS of them among WINDOW.
// The line itself comes 60 ms behind its sound, so hardly any of it is lost.
// Pure.

export const HOPS = 3, WINDOW = 8;

export function createVoiceOpening({ threshold }) {
  let open = true, over = []; // open at the start: until the detector's first "no voice" nothing is known
  return {
    /** One hop's { p, voice }, or null: no decision. -> voice for the line: true | false | null */
    push(vad) {
      if (!vad) { open = true; over = []; return null; }
      if (!vad.voice) { open = false; over = []; return false; }
      if (!open) {
        over = [...over, vad.p >= threshold].slice(-WINDOW);
        open = over.filter(Boolean).length >= HOPS;
      }
      return open;
    },
  };
}
