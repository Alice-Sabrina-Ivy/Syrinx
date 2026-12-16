// ownVoice.js — test branch resonance-desktop: does this moment count as the user speaking? Two conditions:
//  1. the app's voice detector and pitch heard a voice within the last LAG_S (the same relayed hints the shipped
//     line runs on, so "Only show pitch while I'm speaking" applies here too);
//  2. it is not much quieter than the user's own recent voice. A video or a call through the computer's speakers
//     is a voice as well; only its level at the microphone gives it away.
// If only quiet voice comes for RELEARN_S, the user may have moved away or gone soft: the level is learned again.
export const OWN_VOICE = Object.freeze({ lagS: 0.2, belowDb: 12, relearnS: 20, memory: 400, minSteps: 25 });

export function createOwnVoice({ lagS, belowDb, relearnS, memory, minSteps } = OWN_VOICE) {
  let lastVoiced = -Infinity, smooth = null, own = [], quietS = 0, ref = null, n = 0;
  return {
    hint({ voiced, contextTime }) { if (voiced && typeof contextTime === "number") lastVoiced = Math.max(lastVoiced, contextTime); },
    /** one step of stepS ending at time t (audio clock) with its level in dB -> counts? */
    step(t, levelDb, stepS) {
      smooth = smooth === null ? levelDb : Math.max(levelDb, smooth + 0.15 * (levelDb - smooth)); // ~0.1 s: dips between sounds don't count as quiet
      if (t - lastVoiced > lagS) return false;
      if (ref !== null && smooth < ref - belowDb) {
        quietS += stepS;
        if (quietS < relearnS) return false;
        own = []; ref = null; // learn the level again
      }
      quietS = Math.max(0, quietS - 4 * stepS);
      own.push(levelDb); if (own.length > memory) own.shift();
      if (++n % 10 === 0 || ref === null) ref = own.length < minSteps ? null : [...own].sort((a, b) => a - b)[Math.floor(own.length * 0.7)];
      return true;
    },
    reference: () => ref,
  };
}
