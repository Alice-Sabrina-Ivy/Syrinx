// features.js — the learned resonance readout's input
// (measurements/resonance-desktop-prereg-2026-12-15.md): 16 kHz audio in, one column per 10 ms out.
// The same numbers as net.Front in scripts/resonance/desktop/net.py. The constants belong to the weights: the weight file's
// header carries them as `input`, and the worker passes them in.
import { createRealFFT } from "../resonance-lab/fft.js";

export const INPUT = Object.freeze({ sampleRate: 16000, hop: 160, window: 512, bins: 112, lowHz: 150, highHz: 5600, floor: 1e-6, shapeGain: 0.4, levelGain: 0.3, peakFall: 0.01 });
export const BINS = INPUT.bins;

/** Throws, in words, when a weight file's `input` is not something createFeatures() can make for a network of this shape (two columns per step of stepS). */
export function checkInput(input, shape, stepS) {
  const no = (why) => { throw new Error(`weight file: ${why}`); };
  if (!input) no("no input in its header");
  for (const k in INPUT) if (!Number.isFinite(input[k])) no(`input.${k} is ${input[k]}`);
  if (input.sampleRate !== INPUT.sampleRate) no(`made for ${input.sampleRate} Hz, the app feeds ${INPUT.sampleRate}`);
  if (2 * input.hop !== Math.round(stepS * input.sampleRate)) no(`a hop of ${input.hop} samples, a step needs two of ${(stepS * input.sampleRate) / 2}`);
  if (input.window < 2 || Math.log2(input.window) % 1) no(`a window of ${input.window} samples, not a power of two`);
  if (!(input.lowHz > 0 && input.lowHz < input.highHz && input.highHz <= input.sampleRate / 2)) no(`bins from ${input.lowHz} to ${input.highHz} Hz`);
  if (shape.channels !== 2 || shape.bins !== input.bins) no(`takes ${shape.channels} x ${shape.bins} values, the input has 2 x ${input.bins}`);
}

/** push(x16) calls onFrame(Float32Array(2 * bins), power) per hop: the log spectrum around its own mean, then the level under its slowly falling peak (repeated); power = the window's mean square. The array is reused. */
export function createFeatures(onFrame, input = INPUT) {
  const { sampleRate: SR, hop: HOP, window: N, bins, lowHz: FLO, highHz: FHI, floor, shapeGain, levelGain, peakFall } = input;
  const fft = createRealFFT(N), K = N / 2 + 1, win = Float64Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
  const step = Math.log(FHI / FLO) / (bins - 1), fb = [];
  for (let b = 0; b < bins; b++) { // triangles on a log-frequency axis, at least one FFT bin wide
    const c = FLO * Math.exp(step * b), w = Math.max(c * step, SR / N), row = []; let s = 0;
    for (let k = 0; k < K; k++) { const v = 1 - Math.abs((k * SR) / N - c) / w; if (v > 0) { row.push([k, v]); s += v; } }
    fb.push(row.map(([k, v]) => [k, v / s]));
  }
  const ring = new Float64Array(N), x = new Float64Array(N), re = new Float64Array(K), im = new Float64Array(K), P = new Float64Array(K), out = new Float32Array(2 * bins);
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
      for (let b = 0; b < bins; b++) { let s = 0; for (const [k, v] of fb[b]) s += v * P[k]; out[b] = Math.log(s + floor); m += out[b]; }
      m /= bins; peak = Math.max(m, peak - peakFall); // per hop; 0.01 = 1 neper per second
      for (let b = 0; b < bins; b++) { out[b] = (out[b] - m) * shapeGain; out[bins + b] = (m - peak) * levelGain; }
      onFrame(out, pw / N);
    }
  };
}
