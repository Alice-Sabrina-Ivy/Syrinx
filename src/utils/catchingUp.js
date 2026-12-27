// catchingUp.js — is a reading still made mostly from another voice than the one heard now? The resonance row looks back over 5 s of voice, "Likely
// heard as" over 8 s; after a change they describe the voice before for seconds. This does not try to recognise a new voice (rules that
// did failed their plan, measurements/voice-switch-2026-12-22.md): it only compares the pitch of the sound a reading was made from with the pitch level the page shows. Where they contradict, the
// reading is dim and says so, until enough of its window is the present voice. Nothing is reset. Pure: points of the pitch graph go in, in time order.
// measurements/last-fixes-2026-12-22.md

/** { semitones: how far from the level a value must be to be of another voice, share: from which share of the window on; null = never } */
export const CATCHING_UP = Object.freeze({ semitones: 7, share: 0.5 });
/** What the two readings are made from: the last voiceMs of voice, weighted 2^(-age / halfLifeMs) in voiced time (resonanceCue.js), or the last timeMs,
 *  all alike (heard-as.js). behindMs: half of the piece of sound each of their values describes. */
export const READING_WINDOWS = Object.freeze({ resonance: { voiceMs: 5000, halfLifeMs: 2500, behindMs: 500 }, heardAs: { timeMs: 8000, behindMs: 375 } });

const HOP_MS = 25; // a longer distance between two values is a pause

export function createCatchingUp({ voiceMs = Infinity, timeMs = Infinity, halfLifeMs = Infinity, behindMs = 0 }, rule = CATCHING_UP) {
  let coming = [], values = [], voice = 0, last = null; // { t, hz, ms }: heard, and in the reading; there with v, the voiced ms up to it
  return {
    /** time (ms), pitch (Hz), level (Hz): the pitch level shown; read: does the reading get this voice too? -> true: catching up */
    push(time, pitch, level, read = true) {
      if (!rule) return false;
      if (last !== null && time < last) this.reset(); // another clock
      if (read) coming.push({ t: time, hz: pitch, ms: last === null ? 0 : Math.min(time - last, HOP_MS) });
      last = time;
      while (coming.length && coming[0].t <= time - behindMs) { const c = coming.shift(); voice += c.ms; values.push({ ...c, v: voice }); }
      let cut = 0; while (cut < values.length && (values[cut].v <= voice - voiceMs || values[cut].t <= time - behindMs - timeMs)) cut++;
      if (cut) values = values.slice(cut);
      const far = 2 ** (rule.semitones / 12);
      let all = 0, other = 0;
      for (const { v, hz, ms } of values) { const w = ms * 2 ** ((v - voice) / halfLifeMs); all += w; if (hz >= level * far || hz <= level / far) other += w; }
      return all > 0 && other / all >= rule.share;
    },
    reset() { coming = []; values = []; voice = 0; last = null; },
  };
}
