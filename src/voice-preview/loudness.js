// loudness.js — how loud a voice sounds: ITU-R BS.1770 (K-weighting, the quiet moments left out), for one channel at any rate. Pure. Voice Shaper brings
// both sounds of a sentence to the same loudness with it: a louder one would pass for a better one. (loudness() is the same as training/loudness.js: one of the two can
// go as soon as both are in one branch.)
const LOUD = -24, PEAK = 0.9, MOST = 100; // LUFS: as loud as a creaky voice, all peaks, can be without clipping; the highest sample; and no gain above it: next to nothing is not made a noise

/** The two filters of the standard, made for this rate (their analogue forms, as De Man 2014 gives them). */
function filters(rate) {
  const shelf = () => {
    const k = Math.tan((Math.PI * 1681.974450955533) / rate), q = 0.7071752369554196, h = 10 ** (3.999843853973347 / 20), b = h ** 0.4996667741545416, a = 1 + k / q + k * k;
    return [(h + (b * k) / q + k * k) / a, (2 * (k * k - h)) / a, (h - (b * k) / q + k * k) / a, (2 * (k * k - 1)) / a, (1 - k / q + k * k) / a];
  };
  const low = () => { const k = Math.tan((Math.PI * 38.13547087602444) / rate), q = 0.5003270373238773, a = 1 + k / q + k * k; return [1, -2, 1, (2 * (k * k - 1)) / a, (1 - k / q + k * k) / a]; };
  return [shelf(), low()];
}

/** LUFS; -Infinity for silence. */
export function loudness({ pcm, rate }) {
  const y = Float64Array.from(pcm);
  for (const [b0, b1, b2, a1, a2] of filters(rate)) {
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < y.length; i++) { const x = y[i], v = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = v; y[i] = v; }
  }
  const step = Math.round(rate * 0.1), blocks = []; // 400 ms, every 100 ms
  for (let a = 0; a === 0 || a + 4 * step <= y.length; a += step) { let p = 0; const b = Math.min(y.length, a + 4 * step); for (let i = a; i < b; i++) p += y[i] * y[i]; blocks.push(p / Math.max(1, b - a)); }
  const over = (least) => { const l = blocks.filter((p) => p > least); return l.length ? l.reduce((s, p) => s + p, 0) / l.length : 0; };
  const power = over(over(10 ** ((-70 + 0.691) / 10)) / 10);
  return power > 0 ? 10 * Math.log10(power) - 0.691 : -Infinity;
}

/** What brings a sound to LOUD that is so loud (LUFS) and whose highest sample is `top`. */
export const gainFor = ({ loud, top }) => (top > 0 ? Math.min(10 ** ((LOUD - Math.max(-200, loud)) / 20), PEAK / top, MOST) : 0);
