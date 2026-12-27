// judge.js — what may be said about a try? Pure: takes go in, a key and numbers come out (contract.js KEYS), never words, and nothing about the sound
// (resonance): only pitch. Rules and limits were written down before they were tried (measurements/training-first-visit-plan-2026-12-27.md) and scored on people
// they were not made on (training-first-visit-2026-12-27.md). What missed is left out: Infinity below. The answer is then "unsure", or nothing.
import { stepOf } from "./pitchStep.js";

export const LIMITS = Object.freeze({
  loudDb: 6, // from here on a try was louder, or nearer to the microphone
  creak: 0.4, // above this share of a take's voice cannot be read
  // each with 1, 2, 3 usual sentences, in semitones:
  perDb: [0.5, 0.4, 0.5], // a louder voice is higher by itself, a decibel
  came: [2.7, 2.6, 2.6],
  stayed: [0, 2, 2.1],
  // the smallest example for which it says so: usual sentences of one person lie up to 3 semitones apart, so a small step cannot be told from chance
  sayStayed: [Infinity, 4.5, 4.5],
  sayCame: [Infinity, Infinity, Infinity], // left out: too many good copies were not told so
  far: 3, // semitones past what was asked for
  leastS: 0.5, // of voice: less is nothing
  todayS: 8, // of readable voice for "around N Hz"
  apart: 3, bothS: 0.8,
  window: 2.5, step: 0.5, back: 6, // own words: seconds, seconds, semitones towards the everyday voice
  voices: Infinity, // that far apart the two voices have to be before anything is said about own words. Left out: held for reading, not for free talk
});

const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
const median = (list) => { const s = list.toSorted((a, b) => a - b), k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };
const st = (hz) => 12 * Math.log2(hz), hz = (semitones) => Math.round(2 ** (semitones / 12)), half = (semitones) => Math.round(2 * semitones) / 2 || 0;
const known = new WeakMap();
/** The middle of a take's pitch, in semitones: the mean without the highest and the lowest fifth; null without a pitch. */
export function middle(take) {
  if (!known.has(take)) { const s = take.pts.map((p) => st(p.hz)).sort((a, b) => a - b), cut = Math.floor(s.length / 5); known.set(take, s.length ? mean(s.slice(cut, s.length - cut)) : null); }
  return known.get(take);
}
/** Seconds of a take in which the pitch can be read. */
const readS = ({ pts, creak }) => pts.length * stepOf(pts) * (1 - creak);
const list = (takes) => (Array.isArray(takes) ? takes : [takes]).filter(Boolean);
const answer = (key, numbers = {}) => ({ key, numbers });

/** The same judgements with other limits: for the measurement. */
export function createJudge(L = LIMITS) {
  const heard = (take) => take.voicedS >= L.leastS, readable = (take) => heard(take) && take.pts.length > 0 && take.creak <= L.creak;
  /** Where these takes lie together, as it may be said beside a chart: whole Hz, up: so many semitones above it; null: none of them can be read */
  const pitchOf = (takes, up = 0) => { const clear = list(takes).filter(readable); return clear.length ? hz(mean(clear.map(middle)) + up) : null; };
  /** The take the changed voices are made of: the last one, or, where creak or noise hides too much of that, the one with the most voice to read. */
  const clearest = (takes) => { const said = list(takes), last = said.at(-1); return last && readable(last) && readS(last) >= L.bothS ? last : said.toSorted((a, b) => readS(b) - readS(a))[0] ?? null; };
  const louderBy = (take, usual) => take.levelDb - mean(usual.map((u) => u.levelDb));

  /** @returns {import("./contract.js").Finding} */
  function usualVoice(take) {
    return readS(take) >= L.todayS ? answer("heard", { hz: hz(middle(take)) }) : answer("little");
  }

  /** The one hint after a try. @returns {import("./contract.js").Finding} */
  function afterTry(usual, example, take) {
    const before = list(usual), plain = before.filter(readable);
    if (!take || !heard(take)) return answer("unheard");
    const db = before.length ? louderBy(take, before) : 0;
    if (db >= L.loudDb) return answer("louder", { db: Math.round(db) });
    if (!readable(take)) return answer("unread");
    if (!plain.length) return answer("fine");
    const want = example?.st ?? 0, moved = middle(take) - mean(plain.map(middle)), past = want === 0 ? Math.abs(moved) : moved * Math.sign(want) - Math.abs(want);
    return past >= L.far ? answer("far", { st: half(moved), wantSt: want }) : answer("fine");
  }

  /** Did the pitch come along? usual, tries: takes of the same words. @returns {import("./contract.js").Finding} */
  function compareSentence(usual, example, tries) {
    const before = list(usual).filter(heard), said = list(tries).filter(heard), want = example?.st ?? 0, enough = Math.min(2, Math.max(1, said.length));
    if (!before.length || !said.length) return answer("unread");
    const loud = said.filter((t) => louderBy(t, before) >= L.loudDb), soft = said.filter((t) => !loud.includes(t));
    if (loud.length && soft.length < enough) return answer("louder", { db: Math.round(mean(loud.map((t) => louderBy(t, before)))) });
    const plain = before.filter(readable), clear = soft.filter(readable);
    if (!plain.length || clear.length < enough) return answer("unread");
    const usualSt = mean(plain.map(middle)), trySt = mean(clear.map(middle)), moved = trySt - usualSt, db = mean(clear.map((t) => louderBy(t, plain)));
    const numbers = { usualHz: hz(usualSt), exampleHz: hz(usualSt + want), tryHz: hz(trySt), st: half(moved), wantSt: want };
    if (want === 0) return answer("nopitch", { usualHz: numbers.usualHz, tryHz: numbers.tryHz, st: numbers.st });
    // a louder voice goes up by itself, a softer one down: that part is not the user's doing
    const along = moved * Math.sign(want), k = Math.min(plain.length, L.came.length) - 1, size = Math.abs(want);
    if (db <= -L.loudDb) return answer("unsure", numbers); // much softer: that alone takes a voice down
    const own = Math.sign(moved) === Math.sign(db) ? Math.max(0, Math.abs(moved) - L.perDb[k] * Math.abs(db)) * Math.sign(along) : along;
    if (own >= L.came[k]) return answer(along >= size + L.far ? "beyond" : size >= L.sayCame[k] ? "came" : "unsure", numbers);
    if (own <= -L.came[k]) return answer("other", numbers);
    return answer(size >= L.sayStayed[k] && Math.abs(moved) <= L.stayed[k] ? "stayed" : "unsure", numbers);
  }

  /** Two voices of one person. @returns {import("./contract.js").Finding} */
  function compareVoices(a, b) {
    const [one, two] = [a, b].map((takes) => list(takes).filter((t) => readS(t) >= L.bothS));
    if (!one.length || !two.length) return answer("unread");
    const [x, y] = [one, two].map((takes) => mean(takes.map(middle))), numbers = { aHz: hz(x), bHz: hz(y), st: half(Math.abs(y - x)) };
    return answer(Math.abs(y - x) >= L.apart ? "apart" : "close", numbers);
  }

  /** Free talk in the trained voice: where did it go back to the everyday one? @returns {import("./contract.js").Finding} */
  function ownWords(take, usual, trained) {
    const [from, to] = [usual, trained].map((takes) => { const m = list(takes).map(middle).filter((v) => v !== null); return m.length ? mean(m) : null; });
    if (from === null || to === null || Math.abs(to - from) < Math.max(L.voices, L.back + 1)) return answer("unread");
    const { pts } = take, s = stepOf(pts), n = Math.round(L.window / s), step = Math.round(L.step / s), way = Math.sign(from - to), places = [];
    if (pts.length < n || take.creak > L.creak) return answer("unread");
    for (let i = 0; i + n <= pts.length; i += step) {
      const w = pts.slice(i, i + n), away = (st(median(w.map((p) => p.hz))) - to) * way;
      if (away < L.back || away < Math.abs(to - from) / 2) continue;
      const last = places.at(-1), end = w.at(-1).t;
      if (last && w[0].t <= last.to) last.to = end; else places.push({ from: w[0].t, to: end });
    }
    const numbers = { hz: hz(middle(take)) };
    return places.length ? { ...answer("back", numbers), places } : answer("stayed", numbers);
  }
  return { usualVoice, afterTry, compareSentence, compareVoices, ownWords, pitchOf, clearest };
}

export const { usualVoice, afterTry, compareSentence, compareVoices, ownWords, pitchOf, clearest } = createJudge();
