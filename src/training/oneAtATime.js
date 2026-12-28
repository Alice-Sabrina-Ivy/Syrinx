// oneAtATime.js — one short thing at a time: "Tea, please." stands there large, somebody says it, and the next one stands there. When is ONE of them over? Pure.
// **No screen uses it yet**, so no build has it. measurements/training-one-at-a-time-2026-12-28.md
//
// The microphone runs on through the whole run: one recording, and these are the marks in it. An answer that comes too early cuts no sound, it only shows the next
// words too early. A tap always goes on by hand, and there has to be a way back: an "um" and a moment of thinking, a laugh in the middle, a cough count as said
// (a cough by itself two times in five), and from then on the page is one ahead. Going back asks nothing of this rule: the next mark is of the words that stand there again.

/** Said: once there were LEAST_S with a pitch, REST_S after the last voice. A comma inside takes up to .5 s, and a last "t" and a first "p" have no voice either:
 *  with .8 s two in a hundred were cut there. With .2 s of pitch as the least one spelled letter in seven had no answer. */
export const REST_S = 0.9, LEAST_S = 0.1;
/** A voice that is still going on when somebody taps belongs to the thing before, until it has been gone for so long. */
export const GONE_S = 0.1;
/** What stays so much (dB) under the middle of the things before in this run, from the third on, is a breath, a chair or a sip; of sentences said softly on purpose, 2 in 100.
 *  Whoever goes on that softly, because somebody has come home, taps once: from then on loudness decides nothing. */
export const SOFTER_DB = 15;
/** Sound kept around a thing: a first "s" and a last "t" have no voice. */
export const KEEP_S = 0.5;
const HOP_S = 0.025, NEAR = 4, EPS = 1e-6; // the sound of one message of the pitch worker; loudness: of the loudest tenth of a second

const middle = (list) => { const s = list.toSorted((a, b) => a - b), k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };

export function createOneAtATime() {
  const marks = [], loud = []; let near = [], word = null, passed = null, tail = null, last = -Infinity, strict = true; // passed: too short or too soft for an answer; tail: what is still said of the thing before
  const loudness = (w) => 10 * Math.log10(w.power);
  function over(w) { const mark = w && { from: w.from, to: w.last }; if (w) loud.push(loudness(w)); marks.push(mark); word = passed = null; return mark; }
  return {
    /** one for each thing that was up, in order: { from, to } its first and last voice (s, the clock of the messages), or null: tapped on without a voice */
    marks,
    /** The messages one after the other, as createEar of mic.js gets them: t the end of its 25 ms of sound, voice: was one heard, db: how loud, values: the line's
     *  [{ t }]. -> the mark of the thing that is over now, or null */
    hear({ t, voice, db, values }) {
      near = [...near.slice(1 - NEAR), 10 ** (db / 10)];
      if (voice) last = t;
      if (tail) { if (voice && tail.mark) tail.mark.to = t; if (t - last >= GONE_S - EPS) tail = null; return null; }
      if (voice) {
        word ??= { from: t - HOP_S, pitchS: 0, power: 0 };
        word.last = t; word.power = Math.max(word.power, near.reduce((a, b) => a + b, 0) / near.length);
        if (values.length) { word.from = Math.min(word.from, values[0].t); word.pitchS += HOP_S; }
      }
      if (!word || t - word.last < REST_S - EPS) return null;
      if (word.pitchS < LEAST_S - EPS || (strict && loud.length >= 2 && loudness(word) < middle(loud) - SOFTER_DB)) { passed = word; word = null; return null; } // no part of what comes
      return over(word);
    },
    /** The person tapped: for the next one, or at the end. What was passed over was meant, then. t: of the last message */
    next(t) { if (!word && passed?.pitchS >= LEAST_S - EPS) strict = false; const mark = over(word ?? passed); tail = t - last < GONE_S - EPS ? { mark } : null; return mark; },
    /** where each thing lies in the recording, for playing it: KEEP_S more on both sides, never over the middle of the rest between two. null: nothing to play */
    pieces() {
      const said = marks.filter(Boolean);
      return marks.map((m) => { const k = said.indexOf(m), before = said[k - 1], after = said[k + 1]; return m && { from: Math.max(m.from - KEEP_S, before ? (before.to + m.from) / 2 : -Infinity), to: Math.min(m.to + KEEP_S, after ? (m.to + after.from) / 2 : Infinity) }; });
    },
  };
}
