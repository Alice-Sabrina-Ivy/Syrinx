// lead.js — NOT IN THE APP: counted on 2027-01-01, limits missed (measurements/voice-shaper-lead-2027-01-01.md). Where a sentence could begin to play. What is kept of it has half a second before its first voice (listen.js), because an "s" or an "h" before that is no voice to it, and the saved file keeps all of
// it. But after every press that half second was silence. So both sounds were to begin here, just before the first thing that is heard. Pure.
//
// In a still room: back from the first voice (the first pitch, or what the voice detector heard before it: a first word can be without one) for as long as the sound, or its upper half (an "s" is soft, and lies high up), stands OVER_DB over the room, with gaps of up to GAP (before a "p" it is still);
// then EDGE more. Where the room is louder than STILL_DB under the voice, an "f" cannot be told from it: a fixed time before the first voice. And all of it where there is less before that than
// listen.js keeps: somebody spoke as soon as it listened, and nobody knows how still the room is.
//
// The numbers: measurements/voice-shaper-lead-2027-01-01.md.
const STILL_DB = 33, OVER_DB = 6;
const GAP = 6, EDGE = 6, LEAST = 10, FIXED = 30, KNOWN = 40; // in hundredths of a second, as everything here

const dB = (x, from, to) => { let s = 0; for (let i = from; i < to; i++) s += x[i] * x[i]; return 10 * Math.log10(s / (to - from) + 1e-12); };
const levels = (x, hop, n) => Array.from({ length: n }, (_, j) => dB(x, j * hop, (j + 1) * hop));
/** The level that a share q of them do not reach. */
const share = (l, q) => [...l].sort((a, b) => a - b)[Math.floor(q * (l.length - 1))];

/** A sentence, listen.js takeOf() -> s from its beginning. */
export function leadOf({ pcm, rate, pts, from: heard = Infinity }) {
  const hop = Math.round(rate / 100), first = Math.floor(100 * Math.min(heard, pts[0]?.t ?? 0));
  if (first < KNOWN || pcm.length < first * hop) return 0;
  const all = levels(pcm, hop, Math.floor(pcm.length / hop)), less = 1 - 2400 / rate, upper = new Float32Array(first * hop); // (less: what lies under some 400 Hz goes)
  for (let i = 1; i < upper.length; i++) upper[i] = pcm[i] - less * pcm[i - 1];
  const sides = [all.slice(0, first), levels(upper, hop, first)], rooms = sides.map((l) => share(l, 0.33)); // (the softer third of what lies before the voice is the room)
  if (share(all, 0.9) - rooms[0] < STILL_DB) return (first - FIXED) / 100;
  let from = first;
  for (let j = first - 1; j >= 0 && from - j <= GAP + 1; j--) if (sides.some((l, k) => l[j] > rooms[k] + OVER_DB)) from = j;
  return Math.max(0, Math.min(from - EDGE, first - LEAST)) / 100;
}
