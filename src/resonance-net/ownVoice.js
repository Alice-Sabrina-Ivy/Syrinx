// ownVoice.js — does this moment count as the user speaking, for the learned resonance line? Two conditions:
//  1. the app's voice detector heard a voice then (the caller's hints): one of the hints from fromS to toS before the moment is voiced. On time
//     the newest hint is 0.055 to 0.075 s old. On a busy computer hints come late: a moment without a voiced one waits until
//     all of its hints are there, up to lateS, and then still counts. Or this worker is late: hints ahead of the audio are kept for the
//     moments they belong to. So lateness changes when a moment counts, never which;
//  2. it is not much quieter than the user's own recent voice. A video or a call through the computer's speakers
//     is a voice as well; only its level at the microphone gives it away.
// If only quiet voice comes for RELEARN_S, the user may have moved away or gone soft: the level is learned again.
// (Left out from December 23 to 24, 2026: an ordinary voice after a louder one is then read, and so is somebody softer who talks early on: measurements/resonance-rules-2026-12-23.md.)
export const OWN_VOICE = Object.freeze({ fromS: 0.23, toS: 0.06, lateS: 1, belowDb: 12, relearnS: 20, memory: 400, minSteps: 25 });

export function createOwnVoice({ fromS, toS, lateS, belowDb, relearnS, memory, minSteps } = OWN_VOICE) {
  let newest = -Infinity, voicedAt = []; // times of the newest hint, of the voiced ones
  let voice = false; // is a voice there at the newest hint, whoever's and however soft?
  let waiting = []; // moments in order, the oldest first
  let smooth = null, own = [], quietS = 0, ref = null, n = 0;

  /** true, false, or null: the hints that decide it are not there yet */
  function heard(t, now) {
    while (voicedAt[0] < t - fromS) voicedAt.shift();
    if (voicedAt[0] <= t - toS) return true;
    return newest >= t - toS || now - t > lateS ? false : null;
  }
  function loudEnough(levelDb, smoothed, stepS) {
    if (ref !== null && smoothed < ref - belowDb) {
      quietS += stepS;
      if (quietS < relearnS) return false;
      own = []; ref = null; // learn the level again
    }
    quietS = Math.max(0, quietS - 4 * stepS);
    own.push(levelDb); if (own.length > memory) own.shift();
    if (++n % 10 === 0 || ref === null) ref = own.length < minSteps ? null : [...own].sort((a, b) => a - b)[Math.floor(own.length * 0.7)];
    return true;
  }
  return {
    hint({ voiced, heard: any = voiced, contextTime: at }) {
      if (typeof at !== "number") return;
      voice = any;
      if (at < newest - lateS) { newest = -Infinity; voicedAt = []; waiting = []; } // the audio clock was set back
      newest = Math.max(newest, at); if (voiced) voicedAt.push(at);
    },
    /** One step of stepS ending at time t (audio clock) with its level in dB; what: anything. -> [{ what, counts, heard: is there a voice? }], in order: every moment that is decided now */
    decide(t, levelDb, stepS, what) {
      smooth = smooth === null ? levelDb : Math.max(levelDb, smooth + 0.15 * (levelDb - smooth)); // ~0.1 s: dips between sounds don't count as quiet
      waiting.push({ t, levelDb, smooth, what });
      const out = [];
      for (let yes; waiting.length && (yes = heard(waiting[0].t, t)) !== null;) {
        const m = waiting.shift();
        out.push({ what: m.what, counts: yes && loudEnough(m.levelDb, m.smooth, stepS), heard: voice });
      }
      return out;
    },
    /** the same -> the `what` of every moment that turned out to count */
    step(...a) { return this.decide(...a).filter((m) => m.counts).map((m) => m.what); },
    reference: () => ref,
  };
}
