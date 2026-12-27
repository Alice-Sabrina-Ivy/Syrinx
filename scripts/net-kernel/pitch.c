// pitch.c — the pitch network of scripts/pitch/net/net.py and everything it hears (features.py there) as one WebAssembly module without
// a library. One step takes 400 samples at 16 kHz (25 ms) and gives the scores of five moments; all past sound and every past frame
// live inside the module, so an instance is one voice's line with its own state.
//
// features(): sound -> X, 180 pitches x 44 channels, and 60 side inputs. 32-bit floats, the same numbers as features.py to 1e-4
// on voices and noise (its export allows a port 1e-3). Where only rounding errors are left to look at (beside a pure tone, in pauses on a large
// constant offset) both programs show those, each its own. The filters, windows and axes are not worked out here: the weight file has features.py's own tables, so a
// network always gets the ones it was trained with.
// step(): X -> the scores of five moments. Four convolutions along the pitch axis (the first one 1 x 1), one dense layer that also takes the side inputs,
// gated blocks (kernel.h), the output layer, and the direct path: a small convolution from the first layer straight to the scores.
// Arithmetic as in kernel.h; the output layer's weights are 32-bit in the file and int16 here (rounded at load, like the stem's).
//
// decode(): scores -> two values of the line (path.h).
//
// Built by build.mjs (pinned compiler, byte for byte reproducible); the weight file is written by pack_pitch.py.
#include "kernel.h"

// what features.py makes; pitch-net.js refuses a weight file that says otherwise
#define ROWS 180
#define CH 44
#define SIDE 60
#define HOP 400
#define HEADS 5
#define OUTS (HEADS * ROWS + HEADS + 1)
#define SEMI 290 // the spectra's axis, from 15 Hz in the same steps as the pitch axis
#define LAGS 280
#define NL 1024  // windows at 8 kHz: 128, 80 and 48 ms
#define NM 640
#define NS 384

// ---- logarithm, natural; x > 0 -----------------------------------------------------------------------------------------------
float log_k[] = { 7.0376836292e-2f, -1.1514610310e-1f, 1.1676998740e-1f, -1.2420140846e-1f, 1.4249322787e-1f, -1.6668057665e-1f, 2.0000714765e-1f, -2.4999993993e-1f, 3.3333331174e-1f, -2.12194440e-4f, -0.5f, 0.693359375f, 0.707106781f, 1.0f };
IN V vlog(V x) { // relative error < 2e-7 (Cephes' polynomial)
#define K(i) wasm_v128_load32_splat(log_k + i)
  V e = wasm_i32x4_sub(wasm_u32x4_shr(x, 23), wasm_i32x4_splat(126)), m = wasm_v128_or(wasm_v128_and(x, wasm_i32x4_splat(0x7fffff)), wasm_i32x4_splat(0x3f000000));
  const V low = wasm_f32x4_lt(m, K(12)); // m in [.5, 1) -> [.707, 1.414)
  e = wasm_i32x4_add(e, low); m = SUB(ADD(m, wasm_v128_and(low, m)), K(13));
  const V q = MUL(m, m), E = wasm_f32x4_convert_i32x4(e);
  V p = K(0);
  p = MA(K(1), p, m); p = MA(K(2), p, m); p = MA(K(3), p, m); p = MA(K(4), p, m); p = MA(K(5), p, m); p = MA(K(6), p, m); p = MA(K(7), p, m); p = MA(K(8), p, m);
  p = MUL(MUL(p, m), q); p = MA(p, E, K(9)); p = MA(p, q, K(10));
  return ADD(ADD(m, p), MUL(E, K(11)));
#undef K
}
IN float first(V v) { return wasm_f32x4_extract_lane(v, 0); }
static float ln(float x) { return first(vlog(SP(x))); }
static float db(float power) { return 4.342944819f * ln(power + 1e-12f); }
IN float cut(float x) { return x < 0 ? 0 : x > 1 ? 1 : x; }

// ---- Fourier transform: h complex points (512 or 1024), Stockham, radix 4, a -> b --------------------------------------------------
typedef struct { int h; float *tw, *c, *s; } Fft; // tw: factors in the order they are used; c, s: cos and sin of 2 pi k / 2h, k = 0..h
static Fft F1, F2; // for 1024 and 2048 real points
static float *ar, *ai, *br, *bi;
static double cosine(int k, int n) { // cos(2 pi k / n), 0 <= k <= n: the series on a quarter turn
  double sign = 1, r = 0;
  if (k > n / 2) k = n - k;
  if (k > n / 4) k = n / 2 - k, sign = -1;
  const double x = 6.283185307179586477 * k / n;
  for (int i = 12; i > 0; i--) r = -(1 + r) * x * x / ((2 * i - 1) * (2 * i));
  return sign * (1 + r);
}
IN double sine(int k, int n) { return cosine((k + 3 * n / 4) % n, n); }
static Fft mkfft(int h) {
  Fft F = { h, get(4 * 8 * h), get(4 * (h + 1)), get(4 * (h + 1)) };
  float *t = F.tw;
  for (int k = 0; k <= h; k++) F.c[k] = cosine(k, 2 * h), F.s[k] = sine(k, 2 * h);
  for (int p = 0; p < h / 4; p += 4) for (int j = 1; j <= 3; j++, t += 8) for (int q = 0; q < 4; q++) t[q] = cosine(j * (p + q), h), t[4 + q] = -sine(j * (p + q), h);
  for (int m = h / 16; m; m /= 4) for (int p = 0; p < m; p++) for (int j = 1; j <= 3; j++) *t++ = cosine(j * p, 4 * m), *t++ = -sine(j * p, 4 * m);
  return F;
}
#define CROSS(r, i, wr, wi, R, I) const V R = SUB(MUL(r, wr), MUL(i, wi)), I = MA(MUL(r, wi), i, wr)
/** four points at distance m from the pointers xr, xi -> y0 .. y3 */
#define BUTTERFLY(xr, xi, m, W) \
    const V a0 = LD(xr), a1 = LD(xi), b0 = LD(xr + m), b1 = LD(xi + m), c0 = LD(xr + 2 * m), c1 = LD(xi + 2 * m), d0 = LD(xr + 3 * m), d1 = LD(xi + 3 * m); \
    const V p0 = ADD(a0, c0), p1 = ADD(a1, c1), q0 = SUB(a0, c0), q1 = SUB(a1, c1), r0 = ADD(b0, d0), r1 = ADD(b1, d1), s0 = SUB(b0, d0), s1 = SUB(b1, d1); \
    const V y00 = ADD(p0, r0), y01 = ADD(p1, r1), u0 = ADD(q0, s1), u1 = SUB(q1, s0), v0 = SUB(p0, r0), v1 = SUB(p1, r1), w0 = SUB(q0, s1), w1 = ADD(q1, s0); \
    CROSS(u0, u1, W(0), W(1), y10, y11); CROSS(v0, v1, W(2), W(3), y20, y21); CROSS(w0, w1, W(4), W(5), y30, y31)
IN void turn(float *d, V a, V b, V c, V e) { // four vectors -> their transpose
  const V p = wasm_i32x4_shuffle(a, b, 0, 4, 1, 5), q = wasm_i32x4_shuffle(a, b, 2, 6, 3, 7), r = wasm_i32x4_shuffle(c, e, 0, 4, 1, 5), s = wasm_i32x4_shuffle(c, e, 2, 6, 3, 7);
  ST(d, wasm_i64x2_shuffle(p, r, 0, 2)); ST(d + 4, wasm_i64x2_shuffle(p, r, 1, 3)); ST(d + 8, wasm_i64x2_shuffle(q, s, 0, 2)); ST(d + 12, wasm_i64x2_shuffle(q, s, 1, 3));
}
static void fft(const Fft *F) {
  const int h = F->h;
  const float *t = F->tw;
  for (int p = 0, m = h / 4; p < m; p += 4, t += 24) {
#define W(i) LD(t + 4 * i)
    BUTTERFLY(ar + p, ai + p, m, W);
#undef W
    turn(br + 4 * p, y00, y10, y20, y30); turn(bi + 4 * p, y01, y11, y21, y31);
  }
  float *xr = br, *xi = bi, *yr = ar, *yi = ai;
  int s = 4;
  for (int m = h / 16; m; m /= 4, s *= 4) {
    for (int p = 0; p < m; p++, t += 6) for (int q = 0; q < s; q += 4) {
#define W(i) wasm_v128_load32_splat(t + i)
      const int x = q + s * p, y = q + 4 * s * p;
      BUTTERFLY(xr + x, xi + x, s * m, W);
#undef W
      ST(yr + y, y00); ST(yi + y, y01); ST(yr + y + s, y10); ST(yi + y + s, y11); ST(yr + y + 2 * s, y20); ST(yi + y + 2 * s, y21); ST(yr + y + 3 * s, y30); ST(yi + y + 3 * s, y31);
    }
    float *w = xr; xr = yr; yr = w; w = xi; xi = yi; yi = w;
  }
  if (s < h) for (int q = 0; q < s; q += 4) { // 512 = 2 x 4^4
    const V a = LD(ar + q), b = LD(ar + q + s), c = LD(ai + q), d = LD(ai + q + s);
    ST(br + q, ADD(a, b)); ST(br + q + s, SUB(a, b)); ST(bi + q, ADD(c, d)); ST(bi + q + s, SUB(c, d));
  }
  br[h] = br[0]; bi[h] = bi[0];
}
#define EVEN(a, b) wasm_i32x4_shuffle(a, b, 0, 2, 4, 6)
#define ODD(a, b) wasm_i32x4_shuffle(a, b, 1, 3, 5, 7)
#define BACK(v) wasm_i32x4_shuffle(v, v, 3, 2, 1, 0)

// ---- the features' tables, straight from the weight file -----------------------------------------------------------------------------
typedef struct { const int *at; const float *w; } Rows; // per row the first bin and how many, a multiple of 4; the values one row after the other
static const float *lp, *bp, *env, *fine, *smooth, *winL, *winM, *winS, *ownL, *ownM, *ownS, *taperL, *taperM, *lagw;
static const int *lagn, *lagi, *bands, *harm;
static Rows specL, specS;
static float msS;

// ---- memory: the newest sample last, moved up by one step every time ------------------------------------------------------------------
static float *hop, *x16, *low, *x8, *hump, *e8, *sq, *flog; // hump: |700-3500 Hz|, e8: its envelope, sq: four bands squared, flog: their logarithms
static float *PL, *PM, *PS, *PE, *amp, *work, *corr, *semiL, *semiS, *X, *side, *S, *power;
static double *running;
static float peak, last;
static int begun;
/** Sound under 1e-12 of full scale (-240 dB: no microphone gives that) is silence, and so is what is not a number. The squares and products of such sound leave the normal range
 *  of 32-bit floats, and there a processor takes several times as long: a stream that fades out in floats would otherwise make the path up to five times as slow. */
IN V heard(V x) { return wasm_v128_and(x, wasm_f32x4_ge(wasm_f32x4_abs(x), SP(1e-12f))); }
/** forget the oldest n of len values; the last n places are free then */
IN void slide(float *p, int len, int n) { for (int i = 0; i + n < len; i += 4) ST(p + i, LD(p + i + n)); }

/** y[i] = sum of h[k - 1 - j] x[i + j]; n a multiple of 40 */
static void filter(const float *x, const float *h, int k, float *y, int n) {
  for (int i = 0; i < n; i += 40, x += 40, y += 40) {
    V a[10];
    for (int q = 0; q < 10; q++) a[q] = SP(0);
    for (int j = 0; j < k; j++) {
      const V w = wasm_v128_load32_splat(h + k - 1 - j);
      for (int q = 0; q < 10; q++) a[q] = MA(a[q], LD(x + j + 4 * q), w);
    }
    for (int q = 0; q < 10; q++) ST(y + 4 * q, a[q]);
  }
}
/** power spectrum of n samples, mean out, times w: Q[0..h] of 2h points */
static void spectrum(const float *v, const float *w, int n, const Fft *F, float *Q) {
  const int h = F->h;
  V s = SP(0);
  for (int i = 0; i < n; i += 4) s = ADD(s, LD(v + i));
  const V m = SP(hsum(s) / n), half = SP(.5f);
  for (int i = 0; i < n; i += 8) {
    const V a = MUL(SUB(LD(v + i), m), LD(w + i)), b = MUL(SUB(LD(v + i + 4), m), LD(w + i + 4));
    ST(ar + i / 2, EVEN(a, b)); ST(ai + i / 2, ODD(a, b));
  }
  for (int i = n / 2; i < h; i += 4) ST(ar + i, SP(0)), ST(ai + i, SP(0));
  fft(F);
  for (int k = 0; k < h / 2; k += 4) { // bin k = E + W O, bin h - k = conj(E - W O)
    const V zr = LD(br + k), zi = LD(bi + k), yr = BACK(LD(br + h - k - 3)), yi = BACK(LD(bi + h - k - 3)), c = LD(F->c + k), d = LD(F->s + k);
    const V er = MUL(ADD(zr, yr), half), ei = MUL(SUB(zi, yi), half), or = MUL(ADD(zi, yi), half), oi = MUL(SUB(yr, zr), half);
    const V wr = MA(MUL(or, c), oi, d), wi = SUB(MUL(oi, c), MUL(or, d)), pr = ADD(er, wr), pi = ADD(ei, wi), qr = SUB(er, wr), qi = SUB(ei, wi);
    ST(Q + k, MA(MUL(pr, pr), pi, pi)); ST(Q + h - k - 3, BACK(MA(MUL(qr, qr), qi, qi)));
  }
  Q[h / 2] = br[h / 2] * br[h / 2] + bi[h / 2] * bi[h / 2];
}
/** power spectrum Q -> its autocorrelation, the window's own taken out, at every pitch's lags (the largest), 0..1 */
static void correlate(const float *Q, const Fft *F, const float *own, float *out) {
  const int h = F->h;
  for (int j = 0; j < h / 2; j += 4) { // the 2h points of the even spectrum, two by two
    const V a = LD(Q + 2 * j), b = LD(Q + 2 * j + 4), c = LD(Q + h - 2 * j - 7), d = LD(Q + h - 2 * j - 3);
    ST(ar + j, EVEN(a, b)); ST(ai + j, ODD(a, b));
    ST(ar + h / 2 + j, wasm_i32x4_shuffle(d, c, 3, 1, 7, 5)); ST(ai + h / 2 + j, wasm_i32x4_shuffle(d, c, 2, 0, 6, 4));
  }
  fft(F);
  const float r0 = (br[0] + bi[0]) / (2 * h);
  const V scale = SP(1 / (r0 + 1e-12f) / (2 * h)), half = SP(.5f);
  for (int k = 0; k < LAGS; k += 4) {
    const V zr = LD(br + k), zi = LD(bi + k), yr = BACK(LD(br + h - k - 3)), yi = BACK(LD(bi + h - k - 3));
    const V r = MUL(SUB(MA(ADD(zr, yr), ADD(zi, yi), LD(F->c + k)), MUL(SUB(zr, yr), LD(F->s + k))), half);
    ST(work + k, MUL(MUL(r, scale), LD(own + k)));
  }
  const float *w = lagw;
  const int *at = lagi;
  for (int i = 0; i < ROWS; i++) {
    V best = SP(-9);
    for (int j = lagn[i]; j--; w += 4, at++) best = wasm_f32x4_pmax(best, SP(hsum(MUL(LD(work + *at), LD(w)))));
    out[i] = cut((first(best) + .4f) / 1.6f);
  }
}
/** the mean of the k values around each one (of those that exist); k odd, under n */
static void around(const float *x, int n, int k, float *mean) {
  double *c = running, s = 0; // c[i]: the sum of the first i
  const int r = k / 2;
  for (int i = 0; i < n; i++) c[i] = s, s += x[i];
  c[n] = s;
  for (int i = 0; i < r; i++) mean[i] = c[i + r + 1] / (i + r + 1);
  const V g = wasm_f64x2_splat(1. / k);
  int i = r;
  for (; i + 4 <= n - r; i += 4) {
    const V a = wasm_f64x2_mul(wasm_f64x2_sub(LD(c + i + r + 1), LD(c + i - r)), g), b = wasm_f64x2_mul(wasm_f64x2_sub(LD(c + i + r + 3), LD(c + i - r + 2)), g);
    ST(mean + i, wasm_i64x2_shuffle(wasm_f32x4_demote_f64x2_zero(a), wasm_f32x4_demote_f64x2_zero(b), 0, 2));
  }
  for (; i < n; i++) { const int hi = i + r + 1 < n ? i + r + 1 : n; mean[i] = (c[hi] - c[i - r]) / (hi - i + r); }
}
/** amplitudes -> the spectrum on the logarithmic axis, against its surroundings; .5 behind its end */
static void semitones(const float *A, int bins, const Rows *R, float *out) {
  float *y = work, *m = work + SEMI + 6;
  const float *w = R->w;
  V top = SP(0);
  for (int i = 0; i < bins; i += 4) top = wasm_f32x4_pmax(top, LD(A + i));
  float t = 0;
  for (int i = 0; i < 4; i++, top = wasm_i32x4_shuffle(top, top, 1, 2, 3, 0)) if (first(top) > t) t = first(top);
  for (int j = 0; j < SEMI; j++) {
    const float *a = A + R->at[2 * j];
    V s = SP(0);
    for (int i = R->at[2 * j + 1]; i > 0; i -= 4, a += 4, w += 4) s = MA(s, LD(a), LD(w));
    y[j] = hsum(s) + 1e-3f * t + 1e-6f;
  }
  for (int j = 0; j < SEMI; j += 4) ST(y + j, vlog(LD(y + j)));
  around(y, SEMI, 37, m);
  for (int j = 0; j < SEMI; j++) out[j] = cut((y[j] - m[j]) * (1 / 6.f) + .5f);
}

/** the 400 samples in hop -> X, side, power (the 80 ms spectrum over its sum) */
EX("features") void features(void) {
  // the sound; what is not a number is silence, and nothing is louder than 24 dB over full scale
  slide(x16, HOP + 62, HOP);
  int zeros = HOP; // the exact ones only, as in features.py
  for (int i = 0; i < HOP; i += 4) {
    const V v = LD(hop + i);
    zeros -= __builtin_popcount(wasm_i32x4_bitmask(wasm_f32x4_gt(wasm_f32x4_abs(v), SP(0))));
    ST(x16 + 62 + i, wasm_f32x4_pmin(SP(16), wasm_f32x4_pmax(SP(-16), heard(v))));
  }
  filter(x16 + 16, lp, 47, low, HOP);
  V hi = SP(0), lo = SP(0);
  for (int i = 0; i < HOP; i += 4) { const V l = LD(low + i), g = SUB(LD(x16 + 39 + i), l); hi = MA(hi, g, g); lo = MA(lo, l, l); }
  slide(x8, NL + 62, HOP / 2);
  for (int i = 0; i < HOP; i += 8) ST(x8 + NL + 62 - HOP / 2 + i / 2, ODD(LD(low + i), LD(low + i + 4)));
  const float *new8 = x8 + NL - HOP / 2; // the 200 new samples and 62 before them
  slide(hump, HOP / 2 + 30, HOP / 2);
  filter(new8, bp, 63, hump + 30, HOP / 2);
  for (int i = 0; i < HOP / 2; i += 4) ST(hump + 30 + i, wasm_f32x4_abs(LD(hump + 30 + i)));
  slide(e8, NM, HOP / 2);
  filter(hump, env, 31, e8 + NM - HOP / 2, HOP / 2);

  // spectra and correlations
  spectrum(x8 + 62, winL, NL, &F2, PL); spectrum(x8 + 62 + NL - NM, winM, NM, &F1, PM); spectrum(x8 + 62 + NL - NS, winS, NS, &F1, PS); spectrum(e8, winM, NM, &F1, PE);
  float *const cM = corr + 36, *const cL = cM + 256, *const cS = cL + 256, *const cE = cS + 256; // room for .25 on both sides of each
#define TAPER(Q) for (int i = 0; i < 513; i += 4) ST(amp + i, MUL(LD(Q + i), LD(taperM + i)));
  TAPER(PM) correlate(amp, &F1, ownM, cM);
  TAPER(PS) correlate(amp, &F1, ownS, cS);
  TAPER(PE) correlate(amp, &F1, ownM, cE);
#undef TAPER
  for (int i = 0; i < 1025; i += 4) ST(amp + i, wasm_f32x4_sqrt(LD(PL + i)));
  semitones(amp, 1025, &specL, semiL);
  around(amp, 1025, 155, work);
  for (int i = 0; i < 1025; i += 4) ST(work + i, MUL(MUL(LD(PL + i), LD(taperL + i)), vexp(MUL(SP(-1.4f), vlog(ADD(LD(work + i), SP(1e-9f))))))); // (amplitude / mean^.7)^2
  for (int i = 0; i < 1025; i += 4) ST(amp + i, LD(work + i));
  correlate(amp, &F2, ownL, cL);
  for (int i = 0; i < 513; i += 4) ST(amp + i, wasm_f32x4_sqrt(LD(PS + i)));
  semitones(amp, 513, &specS, semiS);

  // X, rows of 44: the spectra at the partials, the correlations at the pitch, an octave down and an octave up, the place itself (written once)
  const float *from[42];
  for (int c = 0; c < 15; c++) from[c] = semiL + harm[c], from[15 + c] = semiS + harm[c];
  for (int c = 0; c < 4; c++) { const float *p = corr + 36 + 256 * c; from[30 + 3 * c] = p; from[31 + 3 * c] = p - 36; from[32 + 3 * c] = p + 36; }
  for (int i = 0; i < ROWS; i += 4) for (int c = 0; c < 40; c += 4) {
    V a = LD(from[c] + i), b = LD(from[c + 1] + i), d = LD(from[c + 2] + i), e = LD(from[c + 3] + i);
    const V p = wasm_i32x4_shuffle(a, b, 0, 4, 1, 5), q = wasm_i32x4_shuffle(a, b, 2, 6, 3, 7), r = wasm_i32x4_shuffle(d, e, 0, 4, 1, 5), s = wasm_i32x4_shuffle(d, e, 2, 6, 3, 7);
    float *x = X + i * CH + c;
    ST(x, wasm_i64x2_shuffle(p, r, 0, 2)); ST(x + CH, wasm_i64x2_shuffle(p, r, 1, 3)); ST(x + 2 * CH, wasm_i64x2_shuffle(q, s, 0, 2)); ST(x + 3 * CH, wasm_i64x2_shuffle(q, s, 1, 3));
  }
  for (int i = 0; i < ROWS; i++) X[i * CH + 40] = from[40][i], X[i * CH + 41] = from[41][i];

  // the side inputs
  float sum = 0, all = 0;
  for (int i = 0; i < 513; i++) sum += PS[i], all += PM[i];
  const float lev = db(sum * msS);
  peak = begun && peak - .075f > lev ? peak - .075f : lev; begun = 1;
  for (int b = 0; b < 8; b++) { float s = 0; for (int i = bands[2 * b]; i < bands[2 * b + 1]; i++) s += PS[i]; side[b] = cut((db(s * msS) - peak) / 60 + 1); }
  float top[3] = { 0, 0, 0 };
  for (int i = 0; i < ROWS; i++) { if (cM[i] > top[0]) top[0] = cM[i]; if (cS[i] > top[1]) top[1] = cS[i]; if (cE[i] > top[2]) top[2] = cE[i]; }
  side[8] = cut((lev - peak) / 60 + 1); side[9] = cut(lev / 100 + 1); side[10] = cut((lev - last) / 40 + .5f); side[11] = cut(peak / 100 + 1);
  for (int i = 0; i < 3; i++) side[12 + i] = top[i];
  side[15] = zeros / (float)HOP; side[16] = cut((db(hsum(hi) / HOP) - db(hsum(lo) / HOP)) / 60 + 1);
  last = lev;
  const float quiet = 1e-6f * first(vexp(SP(peak * .2302585093f))) + 1e-12f;
  for (int b = 0; b < 4; b++) {
    float *q = sq + b * 224, *g = flog + b * 40, m = 0;
    slide(q, 220, 200);
    filter(new8, fine + 63 * b, 63, q + 20, 200);
    for (int i = 20; i < 220; i += 4) ST(q + i, MUL(LD(q + i), LD(q + i)));
    slide(g, 40, 10);
    for (int j = 0; j < 10; j++) { V s = SP(0); for (int i = 0; i < 40; i += 4) s = MA(s, LD(q + 20 * j + i), LD(smooth + i)); g[30 + j] = ln(hsum(s) + quiet); }
    for (int j = 0; j < 40; j++) m += g[j];
    for (int j = 0; j < 10; j++) side[20 + 10 * b + j] = cut((g[30 + j] - m / 40) * (1 / 6.f) + .5f);
  }
  const V k = SP(1 / (all > 1e-12f ? all : 1e-12f));
  for (int i = 0; i < 513; i += 4) ST(power + i, MUL(LD(PM + i), k));
}

#include "path.h"

// ---- the network -----------------------------------------------------------------------------------------------------------
static Conv S0, S1, S2, S3, K1;
static Dense lin;
static Block *B;
static int nb, T;
static float *y0, *y1, *y2, *yk, *flat, *res, *ob, *os, *k2, *k2b;
static i16 *oq; // output weights in blocks of 32 outputs, inputs in pairs

/** as dense(), with 16-bit weights */
static void output(const float *x, float *y) {
  const V down = SP(quant(x, xq, D));
  const i16 *w = oq;
  for (int o = 0; o < OUTS; o += P) {
#define N(k) V a##k = wasm_i32x4_splat(0);
    EIGHT(N)
#undef N
    for (int j = 0; j < D; j += 2, w += 2 * P) {
      const V v = wasm_v128_load32_splat(xq + j);
#define N(k) a##k = wasm_i32x4_add(a##k, wasm_i32x4_dot_i16x8(v, LD(w + 8 * k)));
      EIGHT(N)
#undef N
    }
#define N(k) ST(y + o + 4 * k, MA(LD(ob + o + 4 * k), wasm_f32x4_convert_i32x4(a##k), MUL(down, LD(os + o + 4 * k))));
    EIGHT(N)
#undef N
  }
}
/** file order: weights [OUTS][d], bias */
static void mkoutput(const u8 **F, int d) {
  const float *w = (const float *)*F;
  oq = get(2 * UP(OUTS, P) * d); os = get(4 * UP(OUTS, P)); ob = get(4 * UP(OUTS, P));
  for (int o = 0; o < OUTS; o++, w += d) {
    float mx = 1e-20f, l1 = 0;
    for (int j = 0; j < d; j++) { const float a = absf(w[j]); l1 += a; if (a > mx) mx = a; }
    const float a = mx / 32767, t = l1 / ((float)SUM_MAX / XMAX * 0.98f), s = os[o] = a > t ? a : t;
    for (int j = 0; j < d; j++) oq[o / P * P * d + j / 2 * 2 * P + o % P * 2 + j % 2] = (i16)rnd(w[j] / s);
  }
  for (int o = 0; o < OUTS; o++) ob[o] = w[o];
  *F = (const u8 *)(w + OUTS);
}

/** the past back to silence */
EX("reset") void reset(void) {
  Conv *C[4] = { &S0, &S1, &S2, &S3 };
  for (int i = 0; i < 4; i++) memset(C[i]->ring, 0, 2 * C[i]->len * (C[i]->fi + 4) * C[i]->ci);
  for (int i = 0; i < nb; i++) memset(B[i].ring, 0, 4 * B[i].len * D);
  memset(x16, 0, 4 * (HOP + 62)); memset(x8, 0, 4 * (NL + 62)); memset(hump, 0, 4 * (HOP / 2 + 30)); memset(e8, 0, 4 * NM); memset(sq, 0, 4 * 4 * 224);
  for (int i = 0; i < 160; i++) flog[i] = -27.6310211f; // ln 1e-12
  begun = 0; last = -120;
  forget();
}

static const u8 *G; // where the tables are being read
static int bad;
IN const float *floats(int n) { const float *p = (const float *)G; G += 4 * n; return p; }
IN const int *ints(int n) { return (const int *)floats(n); }
static Rows rows_of(int bins, int values) {
  const Rows R = { ints(2 * SEMI), floats(values) };
  int n = 0;
  for (int j = 0; j < SEMI; j++) {
    const int a = R.at[2 * j], k = R.at[2 * j + 1];
    if (a < 0 || k < 0 || k % 4 || k > bins || a > bins || a + k > bins + 3) { bad = 1; break; }
    n += k;
  }
  if (n != values) bad = 1;
  return R;
}
/**
 * data: the weight file's data (order below); it is used where it is, so it has to stay there. nL, nS, nlag: how many values the tables of
 * the two spectra and of the lags have. Once per instance. -> bytes read, or -1: a row of weights too large for 32-bit sums, -2: a shape
 * this code cannot run (pitch-net.js says which before it gets here), -3: tables that point outside.
 */
EX("init") int init(int c0, int c1, int c2, int c3, int d, int blocks, const int *dil, int nL, int nS, int nlag, const u8 *data) {
  if (B || c0 < 8 || c1 < 8 || c2 < 8 || c3 < 8 || c0 % 8 || c1 % 8 || c2 % 8 || c3 % 8 || d < 16 || d % 16 || blocks < 1) return -2;
  G = data;
  lp = floats(47); bp = floats(63); env = floats(31); fine = floats(4 * 63); smooth = floats(40);
  winL = floats(NL); winM = floats(NM); winS = floats(NS);
  ownL = floats(LAGS); ownM = floats(LAGS); ownS = floats(LAGS);
  taperL = floats(1028); taperM = floats(516);
  specL = rows_of(1025, nL); specS = rows_of(513, nS);
  lagn = ints(ROWS); lagi = ints(nlag); lagw = floats(4 * nlag);
  bands = ints(16); harm = ints(15);
  int n = 0;
  for (int i = 0; i < ROWS; i++) { if (lagn[i] < 1 || lagn[i] > nlag) bad = 1; else n += lagn[i]; }
  if (n != nlag) bad = 1;
  for (int i = 0; i < nlag; i++) if (lagi[i] < 0 || lagi[i] > LAGS - 4) bad = 1;
  for (int b = 0; b < 8; b++) if (bands[2 * b] < 0 || bands[2 * b + 1] > 513) bad = 1;
  for (int c = 0; c < 15; c++) if (harm[c] < 0 || harm[c] > 204) bad = 1;
  if (bad) return -3;

  F1 = mkfft(512); F2 = mkfft(1024);
  ar = get(4 * 1028); ai = get(4 * 1028); br = get(4 * 1028); bi = get(4 * 1028);
  hop = get(4 * HOP); x16 = get(4 * (HOP + 62)); low = get(4 * HOP); x8 = get(4 * (NL + 62)); hump = get(4 * (HOP / 2 + 30)); e8 = get(4 * NM); sq = get(4 * 4 * 224); flog = get(4 * 4 * 40);
  PL = get(4 * 1028); PM = get(4 * 516); PS = get(4 * 516); PE = get(4 * 516); amp = get(4 * 1028); work = get(4 * 1028); corr = get(4 * 4 * 256); semiL = get(4 * 388); semiS = get(4 * 388);
  running = get(8 * 1026); X = get(4 * ROWS * CH); side = get(4 * SIDE); S = get(4 * (HEADS * (ROWS + 2) + 513 + 3)); power = S + HEADS * (ROWS + 2);
  for (int i = 0; i < 4 * 256; i++) corr[i] = .25f;
  for (int i = 0; i < 388; i++) semiL[i] = semiS[i] = .5f;
  for (int i = 0; i < ROWS; i++) { const float a = i / (ROWS - 1.f); X[i * CH + 42] = a; X[i * CH + 43] = a * a; }
  double w2 = 0;
  for (int i = 0; i < NS; i++) w2 += (double)winS[i] * winS[i];
  msS = 2 / (1024 * w2);

  const u8 *F = G;
  D = d; nb = blocks;
  S0 = mkconv(&F, CH, c0, ROWS, 1, 1, 1); S1 = mkconv(&F, c0, c1, ROWS, 5, 3, 2); S2 = mkconv(&F, c1, c2, S1.fo, 5, 3, 2); S3 = mkconv(&F, c2, c3, S2.fo, 5, 3, 2);
  const int nf = S3.fo * c3, ni = nf + SIDE, most = ni > d ? ni : d;
  xq = get(2 * UP(most, 8)); flat = get(4 * UP(ni, 8)); y0 = get(4 * ROWS * c0); y1 = get(4 * S1.fo * c1); y2 = get(4 * S2.fo * c2);
  h = get(4 * UP(d, P)); z = get(4 * UP(d, 8)); u = get(4 * UP(2 * d, P)); v = get(4 * UP(d, P));
  lin = mkdense(&F, ni, d, 0);
  B = get(sizeof(Block) * nb);
  for (int i = 0; i < nb; i++) {
    Block *b = B + i;
    const float *w = (const float *)F;
    if (dil[i] < 1) return -2;
    b->dil = dil[i]; b->len = 4 * dil[i] + 1; b->ring = get(4ul * b->len * d); b->w = get(20 * d);
    for (int c = 0; c < d; c++) for (int k = 0; k < 5; k++) b->w[k * d + c] = w[c * 5 + k];
    w += 5 * d; b->bias = copy(&w, d); F = (const u8 *)w;
    b->a = mkdense(&F, d, 2 * d, 0); b->b = mkdense(&F, d, d, 0);
  }
  mkoutput(&F, d);
  K1 = mkconv(&F, c0, 8, ROWS, 5, 3, 1); K1.ring = S1.ring; // both read the first layer
  const float *w = (const float *)F;
  k2 = copy(&w, 8 * HEADS); k2b = copy(&w, HEADS); yk = get(4 * ROWS * 8); res = get(4 * UP(OUTS, P));
  T = 1024;
  mkpath(); reset();
  return toobig ? -1 : (int)((const u8 *)w - data);
}
/** where the next 400 samples go; and, for the tests, what features() made and step() reads: X [180][44], the 60 side inputs behind it */
EX("sound") float *sound(void) { return hop; }
EX("inputs") float *inputs(int which) { return which ? side : X; }
/** what step() writes and decode() reads: five moments x (180 pitch scores, voice score, roughness), then power, 513 values */
EX("scores") float *scores(void) { return S; }
/** X and side -> scores() */
EX("step") void step(void) {
  put(&S0, T, X); convolve(&S0, T, y0, 1, 1, 1);
  put(&S1, T, y0); conv(&S1, T, y1);
  put(&S2, T, y1); conv(&S2, T, y2);
  put(&S3, T, y2); conv(&S3, T, flat);
  for (int i = 0; i < SIDE; i++) flat[S3.fo * S3.co + i] = side[i];
  dense(&lin, flat, h);
  for (int i = 0; i < nb; i++) block(B + i, T);
  float m, i;
  stats(h, D, &m, &i);
  const V M = SP(m), I = SP(i);
  for (int j = 0; j < D; j += 4) ST(z + j, MUL(SUB(LD(h + j), M), I)); // the last norm's gain and bias are already in the output layer
  output(z, res);
  K1.sx[T % 4] = S1.sx[T % 4];
  convolve(&K1, T, yk, 5, 3, 1);
  for (int o = 0; o < HEADS; o++) {
    float *s = S + o * (ROWS + 2);
    const float *r = res + o * ROWS;
    const V a = LD(k2 + 8 * o), b = LD(k2 + 8 * o + 4);
    for (int f = 0; f < ROWS; f++) s[f] = r[f] + k2b[o] + hsum(MA(MUL(LD(yk + 8 * f), a), LD(yk + 8 * f + 4), b));
    s[ROWS] = res[HEADS * ROWS + o]; s[ROWS + 1] = res[OUTS - 1];
  }
  T++;
}
/** heard() for the sound at the capture rate, before the filter */
IN void fresh(float *x, int n) {
  int i = 0;
  for (; i + 4 <= n; i += 4) ST(x + i, heard(LD(x + i)));
  for (; i < n; i++) if (!(absf(x[i]) >= 1e-12f)) x[i] = 0;
}
#define FRESH fresh
#include "fir.h"
