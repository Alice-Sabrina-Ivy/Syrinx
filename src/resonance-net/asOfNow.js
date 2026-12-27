// asOfNow.js — does the network's value stand for the voice of this moment? The reading's own rule (readout.js) is about how sure it is, and
// what it has learned from a long voice fades slowly: alone it would let a value stand for 5 to 22 s after the voice has become too soft to enter.
// measurements/resonance-line-prereg-2026-12-22.md, A
export const AS_OF_NOW = Object.freeze({ quietS: 0.65, oldS: 0.5 }); // quietS: useShownVoice.js QUIET_AFTER_MS

/** A moment has counted just now. */
export const isFresh = (m) => m.quietS <= AS_OF_NOW.quietS;
/** A voice is heard and nothing of it counts: too soft, or somebody else's. */
export const isOld = (m) => m.missedS >= AS_OF_NOW.oldS;
export const isOfNow = (m) => m.sure && isFresh(m) && !isOld(m);
