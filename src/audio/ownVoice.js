// ownVoice.js — is this voice the user's own? A video or a call through the computer's speakers is a voice too, and the pitch line follows it while the
// user is silent. The one thing told apart here is loudness: at their own microphone the user is usually much louder. No voice print is made.
//
// Taking away the user's own voice is the wrong mistake, and people are 20 dB louder when they laugh than when they talk calmly. So:
//   - it is judged per utterance, not per moment, against how SOFTLY the user also speaks, over minutes: a laugh or an angry minute does not make their usual
//     voice somebody else's. A softer voice that once counted keeps counting while it is remembered, also when it was a video: loudness cannot tell the two apart;
//   - nothing is refused before the user has been heard for a while;
//   - a "no" ends by itself, once a softer voice was refused for longestS within the last minutes, in one go or in many. From then on it counts.
// What a "no" does is the page's business: drawn grey, counted nowhere, never hidden.
// Pure: pitch messages go in. measurements/own-voice-2026-12-22.md
import { usesDisplayChain } from "./pitchPost.js";

/** null = no rule: everybody is the user. { belowDb: how much softer than the user's softest `share` an utterance may be, memoryS: over their last so many
 *  seconds of voice, trustS: nothing is refused before so much of it was heard, longestS: so much refused voice (s) in OLD_S, and it counts } */
export const OWN_VOICE = { belowDb: 8, memoryS: 120, share: 0.15, trustS: 10, longestS: 12 };

const HOP_S = 0.025;
const OLD_S = 300; // nothing older is remembered
const UTTERANCE = { gapS: 0.25, hops: 48, firstHops: 6, atOnceHops: 2, percentile: 0.8 };

/** the last `most` levels, in order of time and in order of loudness */
function createLevels(most) {
  let queue = [], sorted = []; // { t, db }; db
  const place = (x) => { let lo = 0, hi = sorted.length; while (lo < hi) { const m = (lo + hi) >>> 1; if (sorted[m] < x) lo = m + 1; else hi = m; } return lo; };
  const drop = () => sorted.splice(place(queue.shift().db), 1);
  return {
    push(t, db) { queue.push({ t, db }); sorted.splice(place(db), 0, db); if (queue.length > most) drop(); },
    forget(before) { while (queue.length && queue[0].t < before) drop(); },
    seconds: () => queue.length * HOP_S,
    count: () => queue.length,
    softest: (n) => sorted[Math.min(sorted.length - 1, Math.floor(n))], // the n-th
    all: () => sorted,
    clear() { queue = []; sorted = []; },
  };
}

/** One hop after the other: push(t in s, level in dB, is there a voice) -> true, or false: not the user. null: no rule.
 *  Without a voice the last answer stays: a consonant belongs to its word. */
export function createOwnVoice(rule = OWN_VOICE) {
  if (!rule) return { push: () => null, reference: () => null };
  const hops = (s) => Math.round(s / HOP_S);
  const utterance = createLevels(UTTERANCE.hops), own = createLevels(hops(rule.memoryS)), refused = createLevels(Infinity); // the last two: how loud the utterance was at each voiced hop
  let heardAt = -Infinity, answer = true, softer = null; // softer: how loud the last refused utterance was
  const reference = () => (own.seconds() < rule.trustS ? null : own.softest(Math.min(rule.share * own.count(), hops(rule.longestS) - 1)));
  return {
    push(t, levelDb, voiced) {
      if (t < heardAt - 1) { own.clear(); refused.clear(); utterance.clear(); answer = true; heardAt = -Infinity; } // another clock
      if (!voiced || !Number.isFinite(levelDb)) return answer;
      if (t - heardAt > UTTERANCE.gapS) utterance.clear();
      heardAt = t;
      utterance.push(t, levelDb); own.forget(t - OLD_S); refused.forget(t - OLD_S);
      const loud = utterance.softest(UTTERANCE.percentile * utterance.count()), was = reference(), enough = was === null || loud >= was - rule.belowDb;
      const sure = utterance.count() >= (enough ? UTTERANCE.atOnceHops : UTTERANCE.firstHops); // else too short to tell
      if (sure) answer = enough;
      if (answer) { if (sure) own.push(t, loud); }
      else {
        if (sure) softer = loud; // the first moments of the next utterance say nothing yet: they count, but not with a loudness of their own
        refused.push(t, softer);
        if (refused.count() >= hops(rule.longestS)) { for (const db of refused.all()) own.push(t, db); refused.clear(); answer = true; }
      }
      return answer;
    },
    /** how softly the user also speaks, dB, or null: too little heard yet */
    reference,
  };
}

/** The same for pitch messages (pitchPost.js): message(msg, hidden) -> own for all of the message's values. hidden: the voice gate hears no voice.
 *  A value describes sound some hops back, and its loudness is that sound's. No answer for the autocorrelation detector's line, where the rule was
 *  never good enough. */
export function createOwnVoiceFeed(rule = OWN_VOICE) {
  let voice = createOwnVoice(rule), levels = []; // { end (s), db } of the last chunks
  return {
    message({ contextTime, levelDb, line, detector }, hidden = false) {
      if (!rule || usesDisplayChain(detector) || typeof contextTime !== "number") return null;
      if (typeof levelDb === "number") levels.push({ end: contextTime, db: levelDb });
      if (levels.length > 16) levels.shift();
      const value = line?.at(-1), at = value?.t ?? contextTime, chunk = levels.find((l) => l.end >= at) ?? levels.at(-1);
      return chunk ? voice.push(at, chunk.db, !!value && value.hz !== null && !hidden) : null;
    },
    reset() { voice = createOwnVoice(rule); levels = []; },
  };
}
