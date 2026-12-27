// soundWatch.js — does sound still come from the microphone? A Bluetooth link, a driver, a phone call or a suspended audio context can stop it without
// a word: no "ended" event, no error. Everything on the page moves with the frames of sound, so it would go on showing the last one.
// Exact zeros (a headset's mute button) are sound: that is silence, not this.
// Pure: times go in.

/** gapMs: from then on there is no voice, as in silence. The longest gap on a computer that was only late was 742 ms (a browser on one busy processor).
 *  goneMs: then the page says so. */
export const SOUND = Object.freeze({ tickMs: 100, gapMs: 1000, goneMs: 3000 });

/** -> tick(now (ms), sound): sound is a number that grows while sound comes (captureSource.js). -> null | "gap" | "gone".
 *  A tick that comes late counts for little: then it was the page that stood still, and the sound that has come meanwhile is still in its queue. */
export function createSoundWatch({ tickMs, gapMs, goneMs } = SOUND) {
  let was = null, at = null, silentMs = 0;
  return (now, sound) => {
    silentMs = at === null || sound !== was ? 0 : silentMs + Math.max(0, Math.min(now - at, 3 * tickMs));
    was = sound; at = now;
    return silentMs >= goneMs ? "gone" : silentMs >= gapMs ? "gap" : null;
  };
}
