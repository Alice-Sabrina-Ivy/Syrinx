// path.h — the live decoder of the pitch network: scores of one step -> two posted values. The same as scripts/pitch/net/decode.py, function by
// function, in 64-bit floats so that it also decides the same; the comments on why are there. In JavaScript it took a fifth of the whole
// pitch path's time.
#define STATES (ROWS + 1) // the pitches, then "no voice"
#define FIRST 3           // the first step whose moments all lie inside the sound
#define CEILING 700.0     // Hz: above it a value is posted as no pitch; 400 until 2026-12-23, measurements/pitch-high-2026-12-23.md
#define EDGE 487          // the first bin over 3,800 Hz, where the taper ends
#define LONG 2560         // four times the 80 ms window: lags are counted in quarter samples
typedef double f64;
#define LD2(p) wasm_v128_load(p)
#define SP2(x) wasm_f64x2_splat(x)
#define ADD2 wasm_f64x2_add
#define SUB2 wasm_f64x2_sub
#define MUL2 wasm_f64x2_mul
#define MA2(a, b, c) ADD2(a, MUL2(b, c))
IN f64 lane(V v) { return wasm_f64x2_extract_lane(v, 0); }

f64 exp2_k[] = { 1.0 / 6227020800, 1.0 / 479001600, 1.0 / 39916800, 1.0 / 3628800, 1.0 / 362880, 1.0 / 40320, 1.0 / 5040, 1.0 / 720, 1.0 / 120, 1.0 / 24, 1.0 / 6, 0.5, 1, 1 };
IN V exp2d(V x) { // e^x for |x| <= 700 (outside: as at the end), to the last bits
  x = wasm_f64x2_pmax(SP2(-700), wasm_f64x2_pmin(SP2(700), x));
  const V k = MA2(SP2(6755399441055744.0), x, SP2(1.4426950408889634)), n = SUB2(k, SP2(6755399441055744.0)); // adding 1.5 * 2^52 rounds
  const V r = SUB2(SUB2(x, MUL2(n, SP2(0.693147180369123816490))), MUL2(n, SP2(1.90821492927058770002e-10)));
  V p = SP2(exp2_k[0]);
  for (int i = 1; i < 14; i++) p = MA2(wasm_v128_load64_splat(exp2_k + i), p, r);
  return wasm_i64x2_add(p, wasm_i64x2_shl(k, 52));
}
IN V log2d(V x) { // ln x for normal x > 0: x = m 2^e, ln m = 2 atanh((m - 1) / (m + 1))
  V e = wasm_i64x2_sub(wasm_u64x2_shr(x, 52), wasm_i64x2_splat(1023)), m = wasm_v128_or(wasm_v128_and(x, wasm_i64x2_splat(0xfffffffffffffll)), SP2(1));
  const V high = wasm_f64x2_gt(m, SP2(1.4142135623730951));
  m = wasm_v128_bitselect(MUL2(m, SP2(0.5)), m, high); e = wasm_i64x2_sub(e, high);
  const V E = wasm_f64x2_convert_low_i32x4(wasm_i32x4_shuffle(e, e, 0, 2, 0, 2)), s = wasm_f64x2_div(SUB2(m, SP2(1)), ADD2(m, SP2(1))), q = MUL2(s, s);
  V p = SP2(1.0 / 21);
  for (int i = 19; i > 0; i -= 2) p = MA2(SP2(1.0 / i), p, q);
  return ADD2(MUL2(ADD2(p, p), s), MUL2(E, SP2(0.693147180559945309417)));
}
IN f64 exp1(f64 x) { return lane(exp2d(SP2(x))); }
IN f64 ln1(f64 x) { return lane(log2d(SP2(x))); }

static f64 Jump, Limit, Voice, Offset, Pull; // decode.py's settings
static f64 *cosines, *taper2, *own4, *lines;  // cos(2 pi i / 4096); the taper, twice for both halves of the spectrum; the window's own correlation; hum lines
static f64 *prob[HEADS], *wide[HEADS], *emit[HEADS], *best[HEADS], *now, *next, *tmp, *pad, *drawn, *post, *tapered;
static f64 voiced[HEADS];
static float *seen[3]; // the power spectra of the last three steps, the newest at step k % 3
static int step_no, state;

static void mkpath(void) {
  cosines = get(8 * 4096); taper2 = get(8 * EDGE); own4 = get(8 * LONG); lines = get(8 * 32); now = get(8 * 184); next = get(8 * 184); tmp = get(8 * 184); pad = get(8 * 192); drawn = get(8 * 184); post = get(8 * 5); tapered = get(8 * 488);
  for (int i = 0; i < HEADS; i++) prob[i] = (f64 *)get(8 * 192) + 4, wide[i] = get(8 * 184), emit[i] = get(8 * 184), best[i] = get(8 * 184); // prob: zeros on both sides
  for (int i = 0; i < 3; i++) seen[i] = get(4 * 516);
  for (int i = 0; i < 4096; i++) cosines[i] = cosine(i, 4096);
  for (int i = 0; i < EDGE; i++) taper2[i] = (i ? 2 : 1) * (i <= 384 ? 1 : .5 + .5 * cosine(10 * i - 3840, 2048)); // 7.8125 Hz a bin, from 3,000 to 3,800 Hz
  for (int i = 0; i < LONG; i++) { const f64 o = (1 - (f64)i / LONG) * (2.0 / 3 + cosine(i, LONG) / 3) + sine(i, LONG) / 6.283185307179586477; own4[i] = o > .08 ? o : .08; }
}
static void forget(void) {
  for (int i = 0; i < STATES; i++) now[i] = 0;
  step_no = -1; state = -1;
}

/** out(j) = max over i of f(i) - cost(i -> j); cost: min(limit, jump x octaves beyond two bins), voice on or off */
static void spread(const f64 *f, f64 *out) {
  f64 *p = pad + 4;
  p[-2] = p[-1] = p[ROWS] = p[ROWS + 1] = -1e300;
  V t = SP2(-1e300);
  for (int i = 0; i < ROWS; i += 2) { const V a = LD2(f + i); t = wasm_f64x2_pmax(t, a); ST(p + i, a); }
  t = wasm_f64x2_pmax(t, wasm_i64x2_shuffle(t, t, 1, 0));
  const f64 top = lane(t), off = f[ROWS], a = top - Limit, b = off - Voice;
  for (int i = 0; i < ROWS; i += 2) ST(out + i, wasm_f64x2_pmax(wasm_f64x2_pmax(wasm_f64x2_pmax(LD2(p + i - 2), LD2(p + i - 1)), wasm_f64x2_pmax(LD2(p + i + 1), LD2(p + i + 2))), LD2(p + i)));
  const V s = SP2(Jump / 36);
  V v = SP2(out[0]);
  for (int i = 1; i < ROWS; i++) { v = wasm_f64x2_pmax(SUB2(v, s), SP2(out[i])); out[i] = lane(v); }
  for (int i = ROWS - 2; i >= 0; i--) { v = wasm_f64x2_pmax(SUB2(v, s), SP2(out[i])); out[i] = lane(v); }
  const V floor = SP2(a > b ? a : b);
  for (int i = 0; i < ROWS; i += 2) ST(out + i, wasm_f64x2_pmax(LD2(out + i), floor));
  out[ROWS] = off > top - Voice ? off : top - Voice;
}
/** one moment's scores -> probability per pitch, the same over five neighbours, log score per state */
static void emission(const float *s, int m) {
  f64 *p = prob[m], *w = wide[m], *e = emit[m];
  V t = SP(-1e30f), z = SP2(0);
  for (int i = 0; i < ROWS; i += 4) t = wasm_f32x4_pmax(t, LD(s + i));
  float hi = -1e30f;
  for (int i = 0; i < 4; i++, t = wasm_i32x4_shuffle(t, t, 1, 2, 3, 0)) if (first(t) > hi) hi = first(t);
  for (int i = 0; i < ROWS; i += 2) { const V a = exp2d(SUB2(wasm_f64x2_promote_low_f32x4(wasm_v128_load64_zero(s + i)), SP2(hi))); z = ADD2(z, a); ST(p + i, a); }
  const V sum = SP2(lane(ADD2(z, wasm_i64x2_shuffle(z, z, 1, 0))));
  for (int i = 0; i < ROWS; i += 2) ST(p + i, wasm_f64x2_div(LD2(p + i), sum));
  const f64 v = voiced[m] = 1 / (1 + exp1(-((f64)s[ROWS] + Offset)));
  for (int i = 0; i < ROWS; i += 2) {
    const V a = ADD2(ADD2(ADD2(ADD2(LD2(p + i - 2), LD2(p + i - 1)), LD2(p + i)), LD2(p + i + 1)), LD2(p + i + 2));
    ST(w + i, a); ST(e + i, log2d(MA2(SP2(1e-4), SP2(v), a)));
  }
  e[ROWS] = ln1(1 - v + 1e-4);
}
/** the pitch at state i: mean of ln f over the seven bins around it, weighted by their probability */
static f64 hertz(const f64 *p, int i) {
  f64 a = 0, b = 0;
  for (int j = i > 3 ? i - 3 : 0; j < ROWS && j < i + 4; j++) a += p[j], b += p[j] * j;
  return 30 * exp1((a > 1e-12 ? b / a : i) / 36 * 0.693147180559945309417);
}
/** normalised autocorrelation at lag q / 4 samples */
static f64 at_lag(int q, f64 m0) {
  V s = SP2(0), t = s;
  int k = 0;
  for (int b = 0; b < 488; b += 4, k += 4 * q) {
#define C(i) cosines[(k + (i) * q) & 4095]
    s = MA2(s, LD2(tapered + b), wasm_f64x2_make(C(0), C(1))); t = MA2(t, LD2(tapered + b + 2), wasm_f64x2_make(C(2), C(3)));
#undef C
  }
  s = ADD2(s, t);
  return lane(ADD2(s, wasm_i64x2_shuffle(s, s, 1, 0))) / m0 / own4[q];
}
/** ln of the factor that moves f to the top of the autocorrelation nearby (4 %); 0 where the sound does not repeat */
static f64 refine(const float *m, f64 f) {
  f64 m0 = 0;
  for (int b = 0; b < EDGE; b++) m0 += tapered[b] = m[b] * taper2[b];
  if (m0 <= 1e-20) return 0;
  const f64 lag = 32000 / f;
  const int a = __builtin_ceil(lag * .96), b = __builtin_floor(lag * 1.04);
  if (b >= LONG - 1) return 0;
  int k = a;
  f64 r = -9;
  for (int q = a; q <= b; q += 2) { const f64 c = at_lag(q, m0); if (c > r) r = c, k = q; }
  if (r <= .55) return 0;
  f64 y0 = at_lag(k - 1, m0), y2 = at_lag(k + 1, m0);
  if (y0 > r && y0 >= y2) k--, y2 = r, r = y0, y0 = at_lag(k - 1, m0);
  else if (y2 > r) k++, y0 = r, r = y2, y2 = at_lag(k + 1, m0);
  if (r <= .6 || k <= a || k >= b || y0 > r || y2 > r) return 0;
  const f64 d = y0 - 2 * r + y2, at = k + (d < 0 ? .5 * (y0 - y2) / d : 0), sure = (r - .6) / .25;
  return (sure < 1 ? sure : 1) * ln1(lag / at);
}
IN f64 dist(f64 a, f64 b) { return a > b ? a - b : b - a; }

/** where hum lines go: Hz and tolerance of each, 16 at most */
EX("hum") f64 *hum(void) { return lines; }
/** decode.py's settings; the last five letters of its Config */
EX("path") void path(f64 jump, f64 limit, f64 voice, f64 offset, f64 pull) { Jump = jump; Limit = limit; Voice = voice; Offset = offset; Pull = pull; }
/** the step just made (S and power), n hum lines to stay off -> Hz (0 = no pitch) and certainty for 90 ms ago, the same for 77.5 ms ago, the early answer (Hz or 0) for 52.5; or 0 in the first steps */
EX("decode") f64 *decode(int n) {
  const int k = ++step_no;
  float *newest = seen[k % 3];
  for (int i = 0; i < 516; i += 4) ST(newest + i, LD(power + i));
  if (k < FIRST) return 0;
  for (int m = 0; m < HEADS; m++) emission(S + m * (ROWS + 2), m);
  // best[m](i): what the later moments of this step can still add to state i at moment m
  f64 *g = tmp, *q = next;
#define EACH for (int i = 0; i < STATES; i++)
  EACH best[4][i] = 0;
  for (int m = 3; m >= 0; m--) { EACH g[i] = best[m + 1][i] + emit[m + 1][i]; spread(g, best[m]); }
  post[4] = 0;
  for (int m = 0; m < 4; m++) { // moments 0 and 1 are final; 2 and 3 only lead to the early answer
    spread(m < 2 ? now : g, q);
    f64 top = -1e30;
    EACH { q[i] += emit[m][i]; if (q[i] > top) top = q[i]; }
    EACH g[i] = q[i] - top;
    if (m < 2) EACH now[i] = g[i];
    if (m == 2) continue;
    // past, present and future, and a pull toward the last posted value, because each decision is taken alone
    const int pulled = Pull > 0 && state >= 0;
    if (pulled) { EACH drawn[i] = -1e30; drawn[state] = 0; spread(drawn, q); }
    f64 most = -1e30;
    int s = 0;
    EACH { const f64 a = g[i] + best[m][i] + (pulled ? Pull * q[i] : 0); if (a > most) most = a, s = i; }
    if (m == 3) { // only where it is sure; not checked against hum lines, as in decode.py
      const f64 f = s < ROWS && voiced[3] * wide[3][s] >= .8 ? hertz(prob[3], s) : 0;
      post[4] = f <= CEILING ? f : 0;
      break;
    }
    state = s;
    f64 f = 0, c = .5 * voiced[m];
    if (c > .499) c = .499;
    if (s < ROWS) {
      f = hertz(prob[m], s); // the 80 ms spectrum of step k - 2 is centred on moment 0, that of k - 1 on 25 ms later
      const f64 e = refine(seen[(k + 1) % 3], f);
      f *= exp1(m == 0 ? e : .5 * (e + refine(seen[(k + 2) % 3], f)));
      int on = 0;
      for (int i = 0; i < n; i++) { const f64 hz = lines[2 * i], w = lines[2 * i + 1]; if (hz > 0 && (dist(f, hz) <= w || dist(f, 2 * hz) <= 2 * w)) on = 1; }
      if (f > CEILING || on) f = 0;
      else c = .5 + .5 * voiced[m] * (wide[m][s] < 1 ? wide[m][s] : 1);
    }
    post[2 * m] = f; post[2 * m + 1] = c;
  }
#undef EACH
  return post;
}
