// cutMic.js — test branch resonance-desktop: is something in front of the app cutting sounds out? A room is never
// exactly silent, so a microphone whose signal keeps dropping to nothing between sounds has a noise suppressor in its path (a
// webcam driver, Windows' audio enhancements, a headset). It also eats deep voices: 2026-12-16, an 80 Hz voice arrived with its
// lowest partials gone and the pitch line jumped to 240 Hz. A muted microphone (nothing at all) is not this.
const WINDOW_S = 20, EMPTY = 2e-5, MIN_SHARE = 0.03, MIN_CUTS = 5;

export function createCutMicCheck() {
  let q = []; // [seconds, empty]
  return {
    /** one capture chunk; -> true while sounds are being cut out */
    push(x, sampleRate) {
      let m = 0; for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i]));
      q.push([x.length / sampleRate, m < EMPTY]);
      let s = 0; for (const [d] of q) s += d;
      while (q.length && s > WINDOW_S) s -= q.shift()[0];
      let empty = 0, cuts = 0; for (let i = 0; i < q.length; i++) { if (q[i][1]) { empty += q[i][0]; if (i && !q[i - 1][1]) cuts++; } }
      return empty >= MIN_SHARE * WINDOW_S && cuts >= MIN_CUTS;
    },
  };
}
