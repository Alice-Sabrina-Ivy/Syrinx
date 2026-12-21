// hnr.js — Harmonics-to-noise ratio (dB), Boersma (1993) window-corrected
// autocorrelation — the method behind Praat's "To Harmonicity (ac)".
//
// Extracted from dsp-worker.js 2026-10-03. The previous implementation took
// the raw, unwindowed, biased ACF of the frame, whose periodic peak is
// scaled by the lag overlap (n - T) / n, so it measured mostly F0, not
// noise: a perfectly periodic 100 Hz tone read ~5 dB and a 300 Hz tone
// ~10.7 dB (true HNR 40 dB), and vs Praat it was ~-7.5 dB biased with a
// ~5 dB F0 confound across 80-400 Hz.
// measurements/hnr-window-corrected-2026-10-03.md.
//
// Method (per frame): remove the mean, apply a Hann window, take the
// normalized ACF r_x(τ)/r_x(0) via FFT, divide by the Hann window's own
// normalized ACF r_w(τ) (this undoes the window/overlap taper), pick the
// highest local maximum for lags in [sr/600, sr/75 + 2] with parabolic
// interpolation, reflect r > 1 to 1/r (Praat convention), and report
// 10·log10(r / (1 − r)).
//
// Frame length: callers pass a 70 ms frame (5.25 periods of the 75 Hz
// floor), not Praat's 4.5-period (60 ms) harmonicity default. With a
// Hann window and this correction, frames spanning ~4.8 periods of F0
// hit a window-correction resonance (measured band ~4.6-5.0 periods): at
// 60 ms that lands at F0 ~ 77-83 Hz,
// where stationary clean voices (true HNR 20 / 25 dB) read +1.5 / +9 dB
// high with frame-to-frame scatter of 28-40 dB — squarely on low male
// voices sustaining a vowel. At 70 ms the main band sits at ~66-71 Hz,
// below the search floor — but this REDUCES rather than removes the
// ~80 Hz error: at true HNR >= 30 dB, stationary clean voices at ~77-85 Hz
// still read +0.5..+2.9 dB high on average with 2-5 dB frame-to-frame
// scatter (a few frames per second hit the 40 dB cap, when the corrected
// true-period peak lands just above r = 1 and reflects), and at F0
// ~151-155 Hz a 2T peak just under maxLag can out-score T (frames up to
// +4.7 dB). At 25 dB the mean error stays <= +0.75 dB (hnr-test bound).
// Real fix if it ever matters: a Gaussian window (Praat's alternative) or
// derating peaks within a few lags of maxLag. Cost: on running speech 70 ms reads 0.4-0.65 dB below
// Praat to_harmonicity_ac (more F0/amplitude change inside the longer
// frame), uniformly across F0 (no F0 confound), vs ~0 dB at 60 ms.
// measurements/hnr-window-corrected-2026-10-03.md.

// Low voices (2026-12-21): the pitch detector's floor is 50 Hz since
// 2026-12-16, and with the search ending at 75 Hz the true period of a
// 50-75 Hz voice is never tried: such voices read about 0 dB, whatever
// their true HNR (synthetic voices at 5 / 15 / 25 dB). For a
// known pitch under LOW_VOICE_HZ callers pass a LOW_VOICE_MS (100 ms) frame
// and LOW_VOICE_MIN_F0; everything else is exactly as before.
// measurements/pitch-floor-consumers-2026-12-21.md.

// Zero-GC hot path: the FFT buffers, Hann window and window ACF are
// allocated once per (frame length, sample rate, floor) — i.e. once per
// worker init, and once more at the first low voice — with FFT length = next
// power of two >= n + maxLag + 2 so the FFT autocorrelation never wraps
// (4096 at 44.1/48 kHz for a 70 ms frame, 2048 at 16 kHz, 8192 at 96 kHz).

const MIN_F0 = 75;   // the search floor for every voice but the low ones
const MAX_F0 = 600;
export const LOW_VOICE_HZ = 75;      // a pitch under this takes the longer frame ...
export const LOW_VOICE_MS = 100;     // ... of 5 periods at the detector's floor
export const LOW_VOICE_MIN_F0 = 50;  // = boersma-ac.js minPitchHz
const _states = []; // { n, sr, minF0, fftLen, maxLag, re, im, win, winAc }

function stateFor(n, sr, minF0) {
  for (const s of _states) if (s.n === n && s.sr === sr && s.minF0 === minF0) return s;
  // +2 lags of headroom (as Praat) so a peak exactly at sr/minF0 is still an
  // interior local maximum.
  const maxLag = Math.min(Math.ceil(sr / minF0) + 2, Math.floor(n / 2));
  let fftLen = 1;
  while (fftLen < n + maxLag + 2) fftLen <<= 1;
  const win = new Float64Array(n);     // Hann window
  const winAc = new Float64Array(maxLag + 1); // its ACF normalized to 1 at lag 0
  for (let i = 0; i < n; i++) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * (i + 0.5)) / n);
  let r0 = 0;
  for (let i = 0; i < n; i++) r0 += win[i] * win[i];
  for (let lag = 0; lag <= maxLag; lag++) {
    let s = 0;
    for (let i = 0; i + lag < n; i++) s += win[i] * win[i + lag];
    winAc[lag] = s / r0;
  }
  const st = { n, sr, minF0, fftLen, maxLag, re: new Float64Array(fftLen), im: new Float64Array(fftLen), win, winAc };
  if (_states.length >= 4) _states.shift(); // other rates (a new start, harnesses)
  _states.push(st);
  return st;
}

// buffer: the analysis frame (production passes the last 70 ms of the
// dsp-worker ring; the last 100 ms with minF0 = LOW_VOICE_MIN_F0 for a low
// voice). Returns HNR in dB, or null for silence / no periodicity.
export function computeHNR(buffer, sr, minF0 = MIN_F0) {
  const n = buffer.length;
  const st = stateFor(n, sr, minF0);
  const { re, im, win: _win, winAc: _winAc, fftLen: _fftLen, maxLag: _maxLag } = st;

  let mean = 0;
  for (let i = 0; i < n; i++) mean += buffer[i];
  mean /= n;
  re.fill(0);
  im.fill(0);
  for (let i = 0; i < n; i++) re[i] = (buffer[i] - mean) * _win[i];

  fft(re, im);
  for (let i = 0; i < _fftLen; i++) {
    re[i] = re[i] * re[i] + im[i] * im[i];
    im[i] = 0;
  }
  fft(re, im); // real, even input: forward FFT == inverse up to a scale
  const r0 = re[0];
  if (!(r0 > 0)) return null;

  const minLag = Math.max(2, Math.floor(sr / MAX_F0));
  let best = 0;
  let prev = re[minLag - 1] / r0 / _winAc[minLag - 1];
  let cur = re[minLag] / r0 / _winAc[minLag];
  for (let lag = minLag; lag < _maxLag; lag++) {
    const next = re[lag + 1] / r0 / _winAc[lag + 1];
    if (cur > prev && cur >= next && cur > 0) {
      let peak = cur;
      const den = prev - 2 * cur + next;
      if (den < 0) peak = cur - (0.125 * (prev - next) * (prev - next)) / den;
      if (peak > best) best = peak;
    }
    prev = cur;
    cur = next;
  }
  if (best <= 0) return null;
  if (best > 1) best = 1 / best; // Praat convention for over-unity peaks
  best = Math.min(best, 0.9999);   // cap at 40 dB
  return 10 * Math.log10(best / (1 - best));
}

// Radix-2 Cooley-Tukey FFT (in-place); same implementation as dsp-worker.js.
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      let tmp = re[i]; re[i] = re[j]; re[j] = tmp;
      tmp = im[i]; im[i] = im[j]; im[j] = tmp;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1;
    const angle = -2 * Math.PI / len;
    const wRe = Math.cos(angle);
    const wIm = Math.sin(angle);
    for (let i = 0; i < n; i += len) {
      let curRe = 1, curIm = 0;
      for (let j = 0; j < half; j++) {
        const a = i + j;
        const b = a + half;
        const tRe = curRe * re[b] - curIm * im[b];
        const tIm = curRe * im[b] + curIm * re[b];
        re[b] = re[a] - tRe;
        im[b] = im[a] - tIm;
        re[a] += tRe;
        im[a] += tIm;
        const nextRe = curRe * wRe - curIm * wIm;
        curIm = curRe * wIm + curIm * wRe;
        curRe = nextRe;
      }
    }
  }
}
