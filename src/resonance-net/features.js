// features.js — the learned resonance readout's input (test branch resonance-desktop,
// measurements/resonance-desktop-prereg-2026-12-15.md): 16 kHz audio in, one column per 10 ms out.
// The same numbers as net.Front in scripts/resonance/desktop/net.py (tests/resonance-net/parity-test.js).
import { createRealFFT } from "../resonance-lab/fft.js";

export const BINS = 112;
const N = 512, HOP = 160, SR = 16000, FLO = 150, FHI = 5600;

/** push(x16) calls onFrame(Float32Array(224), power) per 10 ms: 112 log-spectrum values, then the level (repeated 112 times); power = the window's mean square. The array is reused. */
export function createFeatures(onFrame) {
  const fft = createRealFFT(N), K = N / 2 + 1, win = Float64Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
  const step = Math.log(FHI / FLO) / (BINS - 1), fb = [];
  for (let b = 0; b < BINS; b++) { // triangles on a log-frequency axis, at least one FFT bin wide
    const c = FLO * Math.exp(step * b), w = Math.max(c * step, SR / N), row = []; let s = 0;
    for (let k = 0; k < K; k++) { const v = 1 - Math.abs((k * SR) / N - c) / w; if (v > 0) { row.push([k, v]); s += v; } }
    fb.push(row.map(([k, v]) => [k, v / s]));
  }
  const ring = new Float64Array(N), x = new Float64Array(N), re = new Float64Array(K), im = new Float64Array(K), P = new Float64Array(K), out = new Float32Array(2 * BINS);
  let at = 0, left = HOP, peak = -Infinity;
  return (x16) => {
    for (let i = 0; i < x16.length; i++) {
      ring[at] = x16[i]; at = (at + 1) % N;
      if (--left) continue;
      left = HOP;
      let pw = 0;
      for (let j = 0; j < N; j++) { const v = ring[(at + j) % N]; pw += v * v; x[j] = v * win[j]; }
      fft.forward(x, re, im);
      for (let k = 0; k < K; k++) P[k] = re[k] * re[k] + im[k] * im[k];
      let m = 0;
      for (let b = 0; b < BINS; b++) { let s = 0; for (const [k, v] of fb[b]) s += v * P[k]; out[b] = Math.log(s + 1e-6); m += out[b]; }
      m /= BINS; peak = Math.max(m, peak - 0.01); // the level's peak falls 1 neper per second
      for (let b = 0; b < BINS; b++) { out[b] = (out[b] - m) * 0.4; out[BINS + b] = (m - peak) * 0.3; }
      onFrame(out, pw / N);
    }
  };
}
