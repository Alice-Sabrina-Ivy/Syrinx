// spectralMovement.js — is the sound changing, or is one sound being held?
// Pure. Study version: both measures of
// measurements/resonance-flat-speech-prereg-2026-12-15.md.
const DB = 10 / Math.LN10;
const STEP = 4;      // every 4th of the band's points
const KEEP_S = 1.2;

export function createSpectralMovement({ kind = "S", thresholdDb, minFrames = 20 } = {}) {
  let frames = []; // { t, x } oldest first
  let nowS = 0;
  function value(lookbackS) {
    const w = [];
    for (let i = frames.length - 1; i >= 0 && frames[i].t > nowS - lookbackS; i--) w.push(frames[i]);
    if (w.length < minFrames) return null;
    const D = w[0].x.length;
    if (kind === "S") {
      let acc = 0;
      for (let d = 0; d < D; d++) {
        let m = 0, q = 0;
        for (const f of w) { m += f.x[d]; q += f.x[d] * f.x[d]; }
        m /= w.length;
        acc += Math.max(0, q / w.length - m * m);
      }
      return Math.sqrt(acc / D);
    }
    // D: RMS difference from the frame 100 ms earlier, averaged
    let sum = 0, n = 0, j = 0; // w is newest first
    for (let i = 0; i < w.length; i++) {
      while (j < w.length && w[j].t > w[i].t - 0.0995) j++;
      if (j >= w.length) break;
      if (w[i].t - w[j].t > 0.1005) continue;
      let a = 0;
      for (let d = 0; d < D; d++) { const e = w[i].x[d] - w[j].x[d]; a += e * e; }
      sum += Math.sqrt(a / D); n++;
    }
    return n ? sum / n : null;
  }
  return {
    now(s) { nowS = s; },
    frame(t, X) {
      const x = new Float64Array(Math.ceil(X.length / STEP));
      for (let i = 0; i < x.length; i++) x[i] = X[i * STEP] * DB;
      frames.push({ t, x });
      let cut = 0;
      while (frames[cut].t < t - KEEP_S) cut++;
      if (cut) frames = frames.slice(cut);
    },
    value,
    moving(lookbackS) { const v = value(lookbackS); return v !== null && v > thresholdDb; },
  };
}
