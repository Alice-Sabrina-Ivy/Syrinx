// judge.js — what may be said about a try? Pure: takes go in, a key and numbers come out (contract.js KEYS), never words, and nothing about the sound
// (resonance): only pitch. Rules and limits were written down before they were tried (measurements/training-first-visit-plan-2026-12-27.md) and scored on people
// they were not made on (training-first-visit-2026-12-27.md). What missed is left out: Infinity below. The answer is then "unsure", or nothing.
import { stepOf } from "./pitchStep.js";

export const LIMITS = Object.freeze({
  loudDb: 6, // from here on a try was louder, or nearer to the microphone
  creak: 0.4, // above this share of a take's voice cannot be read
  far: 3, // semitones past what was asked for
  same: 1.5, // semitones: less is "close together"
  leastS: 0.5, // of voice: less is nothing
  todayS: 8, // of readable voice for "around N Hz"
  apart: 3, bothS: 0.8,
  window: 2.5, step: 0.5, back: 6, // own words: seconds, seconds, semitones towards the everyday voice
  // a visit about the mouth (measurements/training-pitch-line-2026-12-28.md), semitones; picked with those people in sight, so to be counted again on others before a screen relies on them:
  alone: 3.5, // `far` where only one everyday sentence can be read
  twice: 3.5, // so far apart two everyday sentences are not one voice: once more
  voices: Infinity, // that far apart the two voices have to be before anything is said about own words. Left out: held for reading, not for free talk
});

/** The two sounds of "Which one is brighter (darker)?": the sentence with its sound changed by so many percent, and with only its pitch changed by so many semitones, to the same side (same note, section 3). A deep voice cannot always go lower: then as it was. */
export const EAR = Object.freeze({ pct: 10, st: 2 });

const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
const median = (list) => { const s = list.toSorted((a, b) => a - b), k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };
const st = (hz) => 12 * Math.log2(hz), hz = (semitones) => Math.round(2 ** (semitones / 12)), half = (semitones) => Math.round(2 * semitones) / 2 || 0;
const known = new WeakMap();
/** The middle of a take's pitch, in semitones: the mean of what counts (contract.js Point) without the highest and the lowest fifth; null without a pitch. */
export function middle(take) {
  if (!known.has(take)) { const s = take.pts.filter((p) => !p.out).map((p) => st(p.hz)).sort((a, b) => a - b), cut = Math.floor(s.length / 5); known.set(take, s.length ? mean(s.slice(cut, s.length - cut)) : null); }
  return known.get(take);
}
/** Seconds of a take in which the pitch can be read. */
const readS = ({ pts, creak }) => pts.filter((p) => !p.out).length * stepOf(pts) * (1 - creak);
const list = (takes) => (Array.isArray(takes) ? takes : [takes]).filter(Boolean);
const answer = (key, numbers = {}) => ({ key, numbers });

/** The same judgements with other limits: for the measurement. */
export function createJudge(L = LIMITS) {
  const heard = (take) => take.voicedS >= L.leastS, readable = (take) => heard(take) && middle(take) !== null && take.creak <= L.creak;
  /** The number beside a take's line: its own middle, in whole Hz (up: of the voice that was made so many semitones above it); null: it cannot be read */
  const pitchOf = (take, up = 0) => (take && readable(take) ? hz(middle(take) + up) : null);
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

  /**
   * The last try beside the sentence the example was made of: higher or lower, and nothing about why. How many semitones is not said either: the page counts the
   * low, creaky end of a sentence, other rulers do not, and that moves the number by up to 3. Whether a pitch came along was asked of the page
   * first, and it could not be told (sentences of one person lie up to 3 semitones apart). usual: for the loudness. @returns {import("./contract.js").Finding}
   */
  function compareTry(before, example, take, usual = [before]) {
    if (heard(take) && louderBy(take, list(usual)) >= L.loudDb) return answer("louder", { db: Math.round(louderBy(take, list(usual))) });
    const want = example?.st ?? 0, usualHz = pitchOf(before), tryHz = pitchOf(take), both = usualHz && tryHz, moved = both ? middle(take) - middle(before) : 0;
    if (want === 0) return answer("nopitch", { ...(usualHz && { usualHz }), ...(tryHz && { tryHz }) });
    if (!both) return answer("unread", { ...(usualHz && { usualHz }), ...(tryHz && { tryHz }) });
    const numbers = { usualHz, exampleHz: pitchOf(before, want), tryHz, st: half(moved), wantSt: want };
    return answer(moved * Math.sign(want) - Math.abs(want) >= L.far ? "beyond" : Math.abs(numbers.st) < L.same ? "same" : "moved", numbers);
  }

  /** The everyday sentences that count: of three the two that lie nearest to each other. */
  function everyday(usual) {
    const said = list(usual).filter(readable), m = said.map(middle); if (said.length < 3) return said;
    let best = [0, 1]; for (let i = 0; i < said.length; i++) for (let j = i + 1; j < said.length; j++) if (Math.abs(m[i] - m[j]) < Math.abs(m[best[0]] - m[best[1]])) best = [i, j];
    return best.map((i) => said[i]);
  }
  /** usual: what was said as the everyday voice so far. Once more, in the everyday voice? Only after the second one, and only once. */
  function onceMore(usual) {
    const said = list(usual); return said.length === 2 && said.every(readable) && Math.abs(middle(said[0]) - middle(said[1])) >= L.twice;
  }
  /**
   * A visit about the mouth: the pitch was to be left alone. Did it go along? usual: the everyday sentences; everyday(usual).at(-1) is the one to stand there as "Before". The distance is
   * afterTry's: a change of 5 semitones is found nine times in ten, one of 3 every second time, so silence ("unsure") says nothing, and "about as high as before" cannot be said at all.
   * { key, numbers: usualHz, tryHz }: higher | lower | unsure: say nothing about the pitch | louder: or nearer | unread
   */
  function pitchFact(usual, take) {
    const before = everyday(usual), all = list(usual).filter(heard), usualHz = pitchOf(before.at(-1)), tryHz = pitchOf(take), numbers = { ...(usualHz && { usualHz }), ...(tryHz && { tryHz }) };
    if (!take || !heard(take)) return answer("unread", numbers);
    const db = all.length ? louderBy(take, all) : 0;
    if (db >= L.loudDb) return answer("louder", { db: Math.round(db) });
    if (!usualHz || !tryHz) return answer("unread", numbers);
    const by = middle(take) - mean(before.map(middle)), least = before.length > 1 ? L.far : L.alone;
    if (by * (middle(take) - middle(before.at(-1))) <= 0) return answer("unsure", numbers); // two everyday sentences very far apart: it would not be true of the one that stands there
    // much softer: a voice falls by itself then
    return answer(by >= least ? "higher" : by <= -least && db > -L.loudDb ? "lower" : "unsure", numbers);
  }

  /** Two voices of one person. @returns {import("./contract.js").Finding} */
  function compareVoices(a, b) {
    const [one, two] = [a, b].map((takes) => list(takes).filter((t) => readS(t) >= L.bothS));
    if (!one.length || !two.length) return answer("unread", { ...(one.length && { aHz: hz(mean(one.map(middle))) }), ...(two.length && { bHz: hz(mean(two.map(middle))) }) });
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
  return { usualVoice, afterTry, compareTry, compareVoices, ownWords, pitchOf, clearest, everyday, onceMore, pitchFact };
}

export const { usualVoice, afterTry, compareTry, compareVoices, ownWords, pitchOf, clearest, everyday, onceMore, pitchFact } = createJudge();
