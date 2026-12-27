// readout.js — the learned resonance line's reading: what the page shows of the network's answers. Step for step what the network was judged with
// (class Readout in scripts/resonance/net-bench/readout.py of the study); every number in it belongs to the weights and comes from their header.
//
// An answer every 20 ms: v (ln, formant position), ln of how much this moment says (1 / ln^2), ln of the part of its error that does not shrink
// with time. Two averages of the same answers, a slow and a fast one: the slow one stands while a voice does not change, and the fast one takes
// over as far as the two disagree by more than their own errors allow. The averages forget on the clock, so a voice that has ended
// counts for nothing a few seconds later. The reading is shown while its stated error is small; else the last value shown stays, not `sure`.

export const STEP_S = 0.02;

const NEEDS = ["gain", "c1", "c2", "c3", "d1", "d2", "h_balanced", "men", "women"], RULE = ["fast", "give", "all", "hide", "show"];

/** The weight file's header -> the reading's constants; throws, in words, when one is missing. */
export function readoutOf(head) {
  const no = (why) => { throw new Error(`weight file: ${why}`); }, c = head?.calibration ?? {}, r = c.readout ?? {}, o = head?.outputs ?? [];
  for (const k of NEEDS) if (!Number.isFinite(c[k])) no(`calibration.${k} is ${c[k]}`);
  for (const k of RULE) if (!Number.isFinite(r[k])) no(`calibration.readout.${k} is ${r[k]}`);
  if (o.length !== 3 || !o.every(({ range: q }) => Array.isArray(q) && q.length === 2 && q.every(Number.isFinite) && q[0] < q[1])) no("needs three outputs, each with its range");
  if (!(c.h_balanced > 0 && r.fast >= 1 && r.all > r.give && r.show > 0 && r.hide >= r.show && c.gain > 0 && c.women !== c.men)) no("constants of the reading that make no sense");
  return { gain: c.gain, c: [c.c1, c.c2, c.c3], d: [c.d1, c.d2], slowS: c.h_balanced, ...Object.fromEntries(RULE.map((k) => [k, r[k]])), minVoiceS: c.min_voice_s ?? 0, ranges: o.map((q) => q.range) };
}

/** The place scale of the weights: u = 0 the typical man, 1 the typical woman; bands: 8 in 10 readings of 5 s, as the shipped reading's reference has them. */
export function scaleOf({ calibration: c }) {
  const band = (b, who) => { if (!(b?.[0] < b?.[1])) throw new Error(`weight file: no band of typical ${who}`); return { q10: b[0], q90: b[1] }; };
  return { menMedian: c.men, womenMedian: c.women, men: band(c.band_men, "men"), women: band(c.band_women, "women"), readers: { men: c.n_readers?.M ?? null, women: c.n_readers?.F ?? null } };
}

export function createReadout({ gain, c, d, slowS, fast, give, all, hide, show, minVoiceS, ranges }) {
  const slow = { keep: 0.5 ** (STEP_S / slowS), A: 0, K: 0, B: 0 }, quick = { keep: 0.5 ** ((STEP_S * fast) / slowS), A: 0, K: 0, B: 0 };
  const within = (x, k) => Math.min(ranges[k][1], Math.max(ranges[k][0], x));
  let voicedS = 0, sure = false, value = null, error = null, limit = null, told = 0;
  return {
    /** One answer, in order of time; counts: does the moment count as the user's voice (ownVoice.js)? */
    step(v, la, lb, counts) {
      const w = counts ? Math.exp(within(la, 1)) : 0, x = gain * within(v, 0), b = Math.exp(within(lb, 2));
      for (const s of [slow, quick]) { s.A = s.A * s.keep + w * x; s.K = s.K * s.keep + w; s.B = s.B * s.keep + w * b; }
      told = w; if (counts) voicedS += STEP_S;
      if (!(slow.K > 0)) { sure = false; return; } // nothing yet, or so long ago that the numbers ran out: the last value stays
      const K = Math.max(slow.K, 1e-30), Kf = Math.max(quick.K, 1e-30), xs = slow.A / K, xf = quick.A / Kf, bs = slow.B / K, bf = quick.B / Kf;
      const a = Math.min(1, Math.max(0, (Math.abs(xf - xs) / Math.sqrt(d[0] / Kf + d[1] * bf + 1e-9) - give) / (all - give)));
      const at = xs + a * (xf - xs), V = c[0] * (1 / K + a * (1 / Kf - 1 / K)) + c[1] * (bs + a * (bf - bs));
      const e = voicedS >= minVoiceS - 1e-9 ? Math.sqrt(V) : Infinity;
      sure = e <= show ? true : e > hide ? false : sure;
      if (sure) value = at;
      limit = e;
      error = Math.sqrt(V + c[2] * (xf - at) ** 2);
    },
    /** s seconds without sound (a hole in the audio) */
    pause(s) { for (const [a, h] of [[slow, slowS], [quick, slowS / fast]]) { const k = 0.5 ** (s / h); a.A *= k; a.K *= k; a.B *= k; } sure = false; },
    /** another voice may begin now: nothing of what was heard counts any longer; the last value stays, not sure */
    clear() { for (const a of [slow, quick]) a.A = a.K = a.B = 0; voicedS = 0; sure = false; },
    /** value: ln, the last one that was shown (null: none yet); sure: it is of now; error: ln, the stated one */
    get value() { return value; },
    get sure() { return sure; },
    get error() { return error; },
    /** what hide and show are held against: the stated error without what the two averages differ by */
    get limit() { return limit; },
    /** how much the newest moment told (information, 1 / ln^2; 0: it does not count) */
    get told() { return told; },
  };
}
