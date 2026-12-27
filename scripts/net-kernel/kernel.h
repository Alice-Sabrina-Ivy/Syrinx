// kernel.h — what net.c and pitch.c share: memory, exp and GELU, layer norm, and the layers of a small streaming network (dense, causal
// convolution along the bins, gated depthwise block over time). Included once per module; everything is static.
//
// Arithmetic: dense weights int8 with one scale per output, convolution weights int16 (rounded at load), layer inputs int16 with one scale per
// vector, exact 32-bit sums. The depthwise weights stay in float.
#include <wasm_simd128.h>
typedef v128_t V;
typedef unsigned char u8;
typedef signed char i8;
typedef short i16;
typedef int i32;
#define EX(n) __attribute__((export_name(n)))
#define IN static inline __attribute__((always_inline))
#define LD(p) wasm_v128_load(p)
#define ST(p, v) wasm_v128_store(p, v)
#define SP(x) wasm_f32x4_splat(x)
#define ADD wasm_f32x4_add
#define SUB wasm_f32x4_sub
#define MUL wasm_f32x4_mul
#define MA(a, b, c) ADD(a, MUL(b, c))
void *memset(void *d, int c, unsigned long n) { u8 *p = d; while (n--) *p++ = (u8)c; return d; }
void *memcpy(void *d, const void *s, unsigned long n) { u8 *p = d; const u8 *q = s; while (n--) *p++ = *q++; return d; }

// ---- memory: only ever taken, never given back -------------------------------------------------------------------------
extern u8 __heap_base;
static unsigned long top;
/** n zero bytes on a 64-byte boundary, with 64 bytes to spare behind them; traps when there is no memory left */
EX("alloc") void *get(unsigned long n) {
  if (!top) top = ((unsigned long)&__heap_base + 63) & ~63ul;
  void *p = (void *)top;
  top += (n + 127) & ~63ul;
  unsigned long have = __builtin_wasm_memory_size(0) * 65536;
  if (top > have && __builtin_wasm_memory_grow(0, (top - have + 65535) / 65536) == (unsigned long)-1) __builtin_trap();
  return p; // fresh pages are zero
}

// ---- elementwise -------------------------------------------------------------------------------------------------------
float exp_k[] = { -87.0f, 87.0f, 1.44269504f, 12582912.0f, -0.693145752f, -1.42860677e-6f, 1.0f / 5040, 1.0f / 720, 1.0f / 120, 1.0f / 24, 1.0f / 6, 0.5f, 1.0f };
IN V vexp(V x) { // relative error < 2e-7 on [-87, 87]; the power of two comes from adding 1.5 * 2^23
#define K(i) wasm_v128_load32_splat(exp_k + i)
  x = wasm_f32x4_pmax(K(0), wasm_f32x4_pmin(K(1), x));
  V n = ADD(MUL(x, K(2)), K(3)), m = SUB(n, K(3)), r = MA(x, m, K(4));
  r = MA(r, m, K(5));
  V p = K(6);
  p = MA(K(7), p, r); p = MA(K(8), p, r); p = MA(K(9), p, r); p = MA(K(10), p, r); p = MA(K(11), p, r); p = MA(K(12), p, r); p = MA(K(12), p, r);
  return wasm_i32x4_add(p, wasm_i32x4_shl(n, 23));
#undef K
}
#include "gelu.h"
IN float hsum(V a) { a = ADD(a, wasm_i32x4_shuffle(a, a, 2, 3, 0, 1)); return wasm_f32x4_extract_lane(a, 0) + wasm_f32x4_extract_lane(a, 1); }
/** mean and 1 / sqrt(variance + 1e-5) of n values (n a multiple of 4) */
IN void stats(const float *x, int n, float *mean, float *inv) {
  V a = SP(0), b = a, c = a, d = a;
  int i = 0;
  for (; i + 16 <= n; i += 16) a = ADD(a, LD(x + i)), b = ADD(b, LD(x + i + 4)), c = ADD(c, LD(x + i + 8)), d = ADD(d, LD(x + i + 12));
  for (; i < n; i += 4) a = ADD(a, LD(x + i));
  float m = hsum(ADD(ADD(a, b), ADD(c, d))) / n;
  V M = SP(m);
  a = b = c = d = SP(0);
  for (i = 0; i + 16 <= n; i += 16) {
    V p = SUB(LD(x + i), M), q = SUB(LD(x + i + 4), M), r = SUB(LD(x + i + 8), M), s = SUB(LD(x + i + 12), M);
    a = MA(a, p, p); b = MA(b, q, q); c = MA(c, r, r); d = MA(d, s, s);
  }
  for (; i < n; i += 4) { V p = SUB(LD(x + i), M); a = MA(a, p, p); }
  *mean = m;
  *inv = 1 / __builtin_sqrtf(hsum(ADD(ADD(a, b), ADD(c, d))) / n + 1e-5f);
}

// ---- integers ------------------------------------------------------------------------------------------------------------
#define XMAX 8191          // the largest input after rounding
#define SUM_MAX 2147483647 // what a 32-bit sum holds
static float absf(float a) { return a < 0 ? -a : a; }
IN int rnd(float r) { return (int)(r < 0 ? r - 0.5f : r + 0.5f); }
/** x (n a multiple of 8) as int16 with its largest value at XMAX; returns the scale back */
IN float quant(const float *x, i16 *q, int n) {
  V m = SP(0);
  for (int j = 0; j < n; j += 4) m = wasm_f32x4_pmax(m, wasm_f32x4_abs(LD(x + j)));
  m = wasm_f32x4_pmax(m, wasm_i32x4_shuffle(m, m, 2, 3, 0, 1));
  float a = wasm_f32x4_extract_lane(m, 0), b = wasm_f32x4_extract_lane(m, 1);
  a = a > b ? a : b;
  if (!(a > 1e-9f)) a = 1e-9f;
  V U = SP(XMAX / a), H = SP(12582912.0f); // adding 1.5 * 2^23 rounds to the nearest integer and leaves it in the low bits
  for (int j = 0; j < n; j += 8) {
    V p = wasm_i32x4_sub(ADD(MUL(LD(x + j), U), H), H), r = wasm_i32x4_sub(ADD(MUL(LD(x + j + 4), U), H), H);
    ST(q + j, wasm_i16x8_narrow_i32x4(p, r));
  }
  return a / XMAX;
}

// ---- dense layer: y = W x + b, W int8 in blocks of 32 outputs, inputs in pairs ----------------------------------------------
typedef struct { int in, out; i8 *q; float *s, *b; } Dense; // both sizes rounded up: x and y have room for them
#define P 32
#define EIGHT(T) T(0) T(1) T(2) T(3) T(4) T(5) T(6) T(7)
#define UP(n, k) (((n) + (k) - 1) / (k) * (k))
static i16 *xq;
IN void dense(const Dense *D, const float *x, float *y) {
  const int K = D->in;
  V down = SP(quant(x, xq, K));
  const i8 *w = D->q;
  for (int o = 0; o < D->out; o += P) {
#define T(k) V a##k = wasm_i32x4_splat(0);
    EIGHT(T)
#undef T
    for (int j = 0; j < K; j += 2, w += 2 * P) {
      V v = wasm_v128_load32_splat(xq + j);
#define T(k) a##k = wasm_i32x4_add(a##k, wasm_i32x4_dot_i16x8(v, wasm_i16x8_load8x8(w + 8 * k)));
      EIGHT(T)
#undef T
    }
#define T(k) ST(y + o + 4 * k, MA(LD(D->b + o + 4 * k), wasm_f32x4_convert_i32x4(a##k), MUL(down, LD(D->s + o + 4 * k))));
    EIGHT(T)
#undef T
  }
}
static int toobig; // set when a row of weights could overflow a sum
/** file order: scale [out], weights int8 [out][in] (padded to 4 bytes), bias [out]. f > 0: the file has the inputs as [in / f][f], x has them as [f][in / f] */
static Dense mkdense(const u8 **F, int in, int out, int f) {
  const float *s = (const float *)*F;
  const i8 *w = (const i8 *)(s + out);
  const float *b = (const float *)(w + UP((long)in * out, 4));
  *F = (const u8 *)(b + out);
  Dense D;
  const int K = D.in = UP(in, 8), c = f ? in / f : 0;
  D.out = UP(out, P);
  D.q = get((long)D.out * K); D.s = get(4 * D.out); D.b = get(4 * D.out);
  for (int o = 0; o < out; o++, w += in) {
    long l1 = 0;
    D.s[o] = s[o]; D.b[o] = b[o];
    for (int j = 0; j < in; j++) {
      const int k = f ? j % f * c + j / f : j;
      D.q[o / P * P * K + k / 2 * 2 * P + o % P * 2 + k % 2] = w[j];
      l1 += w[j] < 0 ? -w[j] : w[j];
    }
    if (l1 > SUM_MAX / XMAX) toobig = 1;
  }
  return D;
}

// ---- stem convolution, KF bins (5 or 1) x KT frames (up to 3), every SR-th bin; the three are constants wherever these are called -------------
typedef struct { int ci, co, fi, fo, len, n; i16 *w, *ring; float *b, *g, *gb, *s, sx[4]; } Conv; // ring: len frames of (fi + 4) x ci, two empty bins at each end; n: inputs per frame, even
IN i16 *frame(const Conv *C, int t) { return C->ring + (t % C->len) * (C->fi + 4) * C->ci; }
IN void put(Conv *C, int t, const float *y) { C->sx[t % C->len] = quant(y, frame(C, t) + 2 * C->ci, C->fi * C->ci); } // a new input frame [fi][ci]
/** eight outputs from o for R neighbouring output bins from f */
IN void rows(const Conv *C, const i16 *w, int o, const i16 *const *x, const float *sx, int f, float *y, const int R, const int KT, const int SR) {
  const int st = SR * C->ci, n = C->n, co = C->co;
  float *z[4];
  for (int r = 0; r < R; r++) z[r] = y + (f + r) * co, ST(z[r], LD(C->b + o)), ST(z[r] + 4, LD(C->b + o + 4));
  for (int k = 0; k < KT; k++) {
    const i16 *p = x[k] + f * st;
    V a[4][2];
    for (int r = 0; r < R; r++) a[r][0] = a[r][1] = wasm_i32x4_splat(0);
    for (int j = 0; j < n; j += 2, w += 16) {
      V w0 = LD(w), w1 = LD(w + 8);
      for (int r = 0; r < R; r++) {
        V v = wasm_v128_load32_splat(p + r * st + j);
        a[r][0] = wasm_i32x4_add(a[r][0], wasm_i32x4_dot_i16x8(v, w0));
        a[r][1] = wasm_i32x4_add(a[r][1], wasm_i32x4_dot_i16x8(v, w1));
      }
    }
    V s0 = MUL(SP(sx[k]), LD(C->s + o)), s1 = MUL(SP(sx[k]), LD(C->s + o + 4));
    for (int r = 0; r < R; r++) ST(z[r], MA(LD(z[r]), wasm_f32x4_convert_i32x4(a[r][0]), s0)), ST(z[r] + 4, MA(LD(z[r] + 4), wasm_f32x4_convert_i32x4(a[r][1]), s1));
  }
}
/** newest input frame t -> y [fo][co], norm and GELU done */
IN void convolve(const Conv *C, int t, float *y, const int KF, const int KT, const int SR) {
  const i16 *x[3];
  float sx[3];
  for (int k = 0; k < KT; k++) x[k] = frame(C, t + C->len - (KT - 1) + k) + (2 - KF / 2) * C->ci, sx[k] = C->sx[(t + C->len - (KT - 1) + k) % C->len];
  const int fo = C->fo, co = C->co;
  for (int o = 0; o < co; o += 8) {
    const i16 *w = C->w + o * KT * C->n;
    int f = 0;
    for (; f + 4 <= fo; f += 4) rows(C, w, o, x, sx, f, y + o, 4, KT, SR);
    for (; f + 2 <= fo; f += 2) rows(C, w, o, x, sx, f, y + o, 2, KT, SR);
    for (; f < fo; f++) rows(C, w, o, x, sx, f, y + o, 1, KT, SR);
  }
  float m, i;
  stats(y, fo * co, &m, &i);
  V M = SP(m), I = SP(i);
  for (int f = 0; f < fo; f++) for (int o = 0; o < co; o += 4) { float *p = y + f * co + o; ST(p, vgelu(MA(LD(C->gb + o), MUL(SUB(LD(p), M), I), LD(C->g + o)))); }
}
static void conv(const Conv *C, int t, float *y) { convolve(C, t, y, 5, 3, 2); }
static float *copy(const float **F, int n) { float *p = get(4 * n); for (int i = 0; i < n; i++) p[i] = (*F)[i]; *F += n; return p; }
/** file order: weights [co][ci][KF][KT], bias, the norm's gain and bias [co] */
static Conv mkconv(const u8 **file, int ci, int co, int fi, int KF, int KT, int SR) {
  Conv C;
  const float *W = (const float *)*file;
  const int n = UP(KF * ci, 2);
  C.ci = ci; C.co = co; C.fi = fi; C.fo = (fi + (SR - 1)) / SR; C.len = 4; C.n = n;
  C.ring = get(2 * C.len * (fi + 4) * ci); C.w = get(2 * KT * co * n); C.s = get(4 * co);
  for (int k = 0; k < 4; k++) C.sx[k] = 0;
  for (int o = 0; o < co; o++) { // one scale per output: the largest weight fits 16 bits and no sum can overflow
    const float *q = W + o * ci * (KF * KT);
    float s = 0;
    for (int k = 0; k < KT; k++) {
      float mx = 1e-20f, l1 = 0;
      for (int j = 0; j < KF * ci; j++) { float a = absf(q[KT * j + k]); l1 += a; if (a > mx) mx = a; }
      float a = mx / 32767, t = l1 / ((float)SUM_MAX / XMAX * 0.98f);
      if (t > a) a = t;
      if (a > s) s = a;
    }
    C.s[o] = s;
    for (int i = 0; i < ci; i++) for (int f = 0; f < KF; f++) for (int k = 0; k < KT; k++) { const int j = f * ci + i; C.w[o / 8 * 8 * KT * n + (k * n + j / 2 * 2) * 8 + o % 8 * 2 + j % 2] = (i16)rnd(q[(i * KF + f) * KT + k] / s); }
  }
  W += co * ci * (KF * KT);
  C.b = copy(&W, co); C.g = copy(&W, co); C.gb = copy(&W, co);
  *file = (const u8 *)W;
  return C;
}

// ---- gated depthwise block over the last 4 dil + 1 steps ---------------------------------------------------------------------------
typedef struct { int dil, len; float *w, *bias, *ring; Dense a, b; } Block;
static int D;
static float *h, *z, *u, *v; // h: what the blocks pass on; the others are scratch
static void block(Block *b, int t) { // h += b(glu(a(norm(depthwise(h))))); the norm's gain and bias are already in a
  const int L = b->len, d = b->dil;
  float *now = b->ring + t % L * D;
  const float *p[5], *w = b->w;
  for (int k = 0; k < 5; k++) p[k] = b->ring + (t + L - (4 - k) * d) % L * D;
  for (int i = 0; i < D; i += 4) ST(now + i, LD(h + i));
  for (int i = 0; i < D; i += 4) { V a = LD(b->bias + i); for (int k = 0; k < 5; k++) a = MA(a, LD(p[k] + i), LD(w + k * D + i)); ST(z + i, a); }
  float m, i;
  stats(z, D, &m, &i);
  V M = SP(m), I = SP(i);
  for (int j = 0; j < D; j += 4) ST(z + j, MUL(SUB(LD(z + j), M), I));
  dense(&b->a, z, u);
  for (int j = 0; j < D; j += 4) ST(z + j, wasm_f32x4_div(LD(u + j), ADD(SP(1), vexp(wasm_f32x4_neg(LD(u + D + j))))));
  dense(&b->b, z, v);
  for (int j = 0; j < D; j += 4) ST(h + j, ADD(LD(h + j), LD(v + j)));
}

