// restart-readout.mjs — the resonance cue's restart rule (2026-10-21 to
// 2026-12-14), for study harnesses that replay readings measured with it.
// Moved here verbatim from src/resonance/resonanceCue.js when the app stopped
// using it (measurements/resonance-restart-removal-2026-12-14.md). Nothing in
// src/ may import this file.
//
// The rule: the 5 s voiced median against the median of its last shortS
// (1.5 s). When they differ by >= jumpU (0.6 u) with the same sign on confirmN
// (4) bins in a row, the window drops its bins older than shortS.
// restart: null and halfLifeS: null = the plain median, value for value equal
// to readout.js's; halfLifeS: null alone = the readout of 2026-10-21
// (switch-candidates.mjs createDisplayReadout); the defaults = the study's
// E-ewm2.5 (faster-candidates.mjs createShown), shown 2026-10-26 to 2026-12-14.

import { SHOWN_HALF_LIFE_S, weightedMedian } from "../../src/resonance/resonanceCue.js";

export const RESTART = Object.freeze({ shortS: 1.5, jumpU: 0.6, confirmN: 4 });

function median(vals) {
  if (!vals.length) return null;
  const a = Float64Array.from(vals).sort();
  const h = a.length >> 1;
  return a.length % 2 ? a[h] : (a[h - 1] + a[h]) / 2;
}

export function createRestartReadout({ ref, horizonS = 5, restart = RESTART, halfLifeS = restart ? SHOWN_HALF_LIFE_S : null }) {
  const gap = ref.womenMedian - ref.menMedian;
  let items = [];
  let raw = null;
  let streak = 0, sign = 0, restarts = 0;
  return {
    add(stampS, s) {
      if (s === null || !Number.isFinite(s)) return false;
      items.push({ v: stampS, s });
      const lo = stampS - horizonS;
      let cut = 0;
      while (cut < items.length && items[cut].v <= lo) cut++;
      if (cut) items = items.slice(cut);
      raw = median(items.map((x) => x.s));
      if (restart) {
        const lo2 = stampS - restart.shortS;
        let c2 = 0;
        while (c2 < items.length && items[c2].v <= lo2) c2++;
        const short = items.slice(c2);
        const sm = median(short.map((x) => x.s));
        const d = (sm - raw) / gap;
        const sg = Math.abs(d) >= restart.jumpU ? Math.sign(d) : 0;
        if (sg !== 0 && sg === sign) streak++;
        else { sign = sg; streak = sg !== 0 ? 1 : 0; }
        if (streak >= restart.confirmN) {
          items = short;
          raw = sm;
          streak = 0; sign = 0; restarts++;
        }
      }
      if (halfLifeS) raw = weightedMedian(items.map((x) => x.s), items.map((x) => 2 ** (-(stampS - x.v) / halfLifeS)));
      return true;
    },
    snapshot() {
      return { raw, u: raw === null ? null : (raw - ref.menMedian) / gap, n: items.length, restarts };
    },
    reset() { items = []; raw = null; streak = 0; sign = 0; },
  };
}
