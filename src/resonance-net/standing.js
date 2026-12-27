// standing.js — from the network's answers to what its worker posts (net-worker.js; scripts/resonance-line/lib.mjs replays recordings with it): the
// reading (readout.js) with what the page needs beside it: is the value of now (asOfNow.js), and if not, for how long and why.
import { createReadout, STEP_S } from "./readout.js";
import { AS_OF_NOW, isOfNow } from "./asOfNow.js";

/**
 * After awayS without a moment that counts, another voice may begin. afresh: the reading then starts without what it has heard before: a second voice
 * is not shown near the first one's place, but the same voice comes back a little beside its own. Which of the two is better depends on the weights.
 * backS: only after so much voice that counts, without a longer gap, is a value shown again. So single words with pauses between them get none: whatever
 * showed one earlier showed the place of the voice before the pause (resonance-now-prereg-2026-12-23.md, C and C2).
 * still: while nothing counts the last value stands (the averages only fade then, each at its own speed: it would slide back to the voice before).
 * measurements/resonance-row-prereg-2026-12-22.md, 3
 * says: is there anything of the sound now in the value (createSays)? null: not asked.
 * rough: a second reading of the same answers with limits `times` as wide as the weights' own (and half-lives `slower` as long), for the values that are shown as
 * rough ones; stayS: only once it has stood for so long. null: none. measurements/resonance-rough-2-2026-12-26.md
 */
export const RETURN = Object.freeze({ awayS: 1.5, afresh: false, backS: 0.5, still: true, says: Object.freeze({ lastS: 1.5, alone: 1 }), rough: Object.freeze({ times: 2.4, slower: 2, stayS: 1 }) });
/** The reading as the network was judged with it: none of that (parity.mjs). */
export const PLAIN = Object.freeze({ awayS: Infinity, afresh: false, backS: 0, still: false, says: null, rough: null });

/**
 * The averages stay sure for up to 20 s after a voice that said much, whatever is heard then: a slide on one vowel, a thin voice. So the last lastS
 * seconds are asked for themselves: is what they told enough by itself for the network's own limit (alone: times it)?
 * measurements/resonance-now-prereg-2026-12-23.md, B
 */
function createSays({ lastS, alone }, { c, hide, slowS }) {
  const last = new Float64Array(Math.round(lastS / STEP_S)), fades = Float64Array.from(last, (_, k) => 0.5 ** ((k * STEP_S) / slowS)), enough = c[0] / (alone * hide) ** 2; let at = 0, K = 0; // K: what they told, as much of it as the reading still holds
  return {
    add(w) { at = (at + 1) % last.length; last[at] = w; K = 0; for (let k = 0; k < last.length; k++) K += last[(at - k + last.length) % last.length] * fades[k]; },
    clear() { last.fill(0); K = 0; },
    get enough() { return K >= enough; },
  };
}

/** A reading and what hangs on its limits. stands(t): is its value of now? (The moments that count, and whether a voice is back, are the same for every view.) */
function createView(constants, { still, says: rule, stayS = 0 }) {
  const reading = createReadout(constants), says = rule && createSays(rule, constants);
  let nowAt = -Infinity, heardS = 0, softS = 0, value = null, stoodS = 0;
  const forget = () => { heardS = softS = 0; }, ready = (back) => back && reading.sure && (!says || says.enough) && stoodS >= stayS - 1e-9;
  return {
    reading, ready, forget,
    clear() { reading.clear(); },
    hear(y, counts) { reading.step(...y, counts); says?.add(reading.told); },
    /** ...after hear(), with what all views share: now = { quietS, missedS } */
    step(t, counts, heard, back, now, silent) {
      if (stayS > 0) stoodS = back && isOfNow({ ...now, sure: reading.sure && (!says || says.enough) }) ? stoodS + STEP_S : 0;
      if ((counts || !still) && ready(back)) value = reading.value;
      if (isOfNow({ ...now, sure: ready(back) })) { nowAt = t; forget(); } else if (silent) forget(); else if (heard) { heardS += STEP_S; if (!counts) softS += STEP_S; }
    },
    pause(s) { reading.pause(s); says?.clear(); stoodS = 0; },
    setBack() { nowAt = -Infinity; },
    at: (t) => ({ value, goneS: t - nowAt, heardS, softS }),
  };
}

export function createStanding(constants, { awayS, afresh, backS, still, says, rough } = RETURN) {
  const full = createView(constants, { still, says }), { hide, show, slowS } = constants;
  const loose = rough && createView({ ...constants, hide: rough.times * hide, show: rough.times * show, slowS: (rough.slower ?? 1) * slowS }, { still, says, stayS: rough.stayS });
  const views = loose ? [full, loose] : [full];
  let countedAt = -Infinity, missedS = 0, voicedS = 0, silentS = 0, inS = 0, back = !(backS > 0), end = 0;
  return {
    /** One moment ending at t (audio clock) with the network's three answers; counts: as the user's voice; heard: there is a voice. */
    step(t, y, counts, heard) {
      const quietS = t - countedAt; end = t;
      if (counts && quietS >= awayS) { if (afresh) for (const v of views) v.clear(); back = !(backS > 0); }
      for (const v of views) v.hear(y, counts);
      if (counts) {
        if (!back) { inS = quietS > AS_OF_NOW.quietS ? STEP_S : inS + STEP_S; back = inS >= backS - 1e-9; }
        countedAt = t; missedS = 0; voicedS += STEP_S;
      } else if (heard) missedS += STEP_S;
      silentS = counts || heard ? 0 : silentS + STEP_S;
      const now = { quietS: t - countedAt, missedS };
      for (const v of views) v.step(t, counts, heard, back, now, silentS >= awayS);
    },
    /** s seconds without sound; set back: the audio clock was */
    pause(s, setBack = false) { for (const v of views) { v.pause(s); if (s >= awayS) v.forget(); if (setBack) v.setBack(); } if (setBack) countedAt = -Infinity; },
    /**
     * At t: value (ln; null: none yet), sure, quietS (since the newest moment that counted), missedS (voice heard since then), goneS (since the
     * last value of now), heardS (voice heard since then, or since a pause of awayS), softS (of that: too soft, or not the user's), voicedS (voice
     * that has counted in all). rough: value, sure, goneS, heardS and softS with the looser reading's counted in: of the newest value of either.
     */
    at(t = end) {
      const { value, ...of } = full.at(t), sure = full.ready(back), s = { value, sure, quietS: t - countedAt, missedS, ...of, voicedS };
      if (!loose) return s;
      const r = loose.at(t); return { ...s, rough: { ...(r.goneS < of.goneS ? r : { value, ...of }), sure: sure || loose.ready(back) } };
    },
    reading: full.reading, loose: loose?.reading,
  };
}
