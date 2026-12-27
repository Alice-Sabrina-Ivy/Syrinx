// firstWords.js — the beginning of a sentence, when all of it was too much ("Tight or stuck?"): up to the longest breath in its middle. Less to do, never a
// smaller step. Pure (tests/training/lines-test.js).

/** Where the first words end (s): the longest hole between a quarter and two thirds of the way; null: there is none, the sentence stays whole */
export function firstWordsEnd({ pts, from, to }) {
  let best = null;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1].t, hole = pts[i].t - a, way = (a - from) / (to - from);
    if (way > 0.25 && way < 0.66 && hole > 0.12 && hole > (best?.hole ?? 0)) best = { hole, a };
  }
  return best ? best.a + Math.min(0.15, best.hole / 2) : null;
}

const cutSound = ({ pcm, rate }, end) => {
  const out = pcm.slice(0, Math.min(pcm.length, Math.ceil(end * rate))), fade = Math.min(out.length, Math.round(0.03 * rate));
  for (let i = 0; i < fade; i++) out[out.length - 1 - i] *= i / fade;
  return { pcm: out, rate };
};

const cuts = new WeakMap();
/** A take or a version up to there; whole when there is nothing to cut. The same one gives the same one. */
export function firstWords(of) {
  if (!cuts.has(of)) cuts.set(of, cut(of, firstWordsEnd(of)));
  return cuts.get(of);
}
function cut(of, end) {
  if (end === null) return of;
  const pts = of.pts.filter((p) => p.t <= end), short = { ...of, pts, to: pts.at(-1)?.t ?? of.from };
  if (of.sound) return { ...short, sound: cutSound(of.sound, end) };
  return { ...short, seconds: Math.min(of.seconds, end), voicedS: of.pts.length ? (of.voicedS * pts.length) / of.pts.length : 0, audio: cutSound(of.audio, end) };
}
