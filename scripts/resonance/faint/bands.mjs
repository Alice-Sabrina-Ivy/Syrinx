// bands.mjs — le.js's 64 band log energies of one frame, before its mean removal (the same numbers).
import { createFFT } from "../../../src/resonance-lab/fft.js";
const SR = 16000, NFFT = 1024, WIN = 512, NB = 64;
export const FC = Float64Array.from({ length: NB }, (_, i) => Math.exp(Math.log(150) + (Math.log(6000 / 150) * i) / (NB - 1)));
export function createBands() {
  const M = [...FC].map((c) => {
    const bw = Math.max(450, 0.25 * c), row = Float64Array.from({ length: NFFT / 2 + 1 }, (_, k) => Math.max(0, 1 - Math.abs((k * SR) / NFFT - c) / bw)), s = row.reduce((a, v) => a + v, 0);
    let lo = 0; while (row[lo] === 0) lo++; let hi = NFFT / 2; while (row[hi] === 0) hi--;
    return { lo, w: row.slice(lo, hi + 1).map((v) => v / s) };
  });
  const hann = Float64Array.from({ length: WIN }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * (i + 0.5)) / WIN)), fft = createFFT(NFFT), re = new Float64Array(NFFT), im = new Float64Array(NFFT), E = new Float64Array(NB);
  return {
    frame(ring, center) {
      for (let i = 0; i < NFFT; i++) { re[i] = i < WIN ? ring.at(center - WIN / 2 + i) * hann[i] : 0; im[i] = 0; }
      fft.forward(re, im);
      for (let b = 0; b < NB; b++) { const { lo, w } = M[b]; let s = 0; for (let k = 0; k < w.length; k++) { const q = lo + k; s += w[k] * (re[q] * re[q] + im[q] * im[q] + 1e-12); } E[b] = Math.log(s + 1e-12); }
      return E;
    },
  };
}
