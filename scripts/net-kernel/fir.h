// ---- the capture-rate -> 16 kHz filter of src/resonance-lab/sinc-resampler.js, its inner loop only --------------------------------
#ifndef FRESH
#define FRESH(x, n) // what a module does to n new samples first; net.c nothing: its bytes must not change
#endif
static float *ft, *fh, *fo;
static int fT, fS, fL, fM, fn, fp; // taps [phase][fS], history, output; taps per phase, padded; samples held, phase
EX("fir_reset") void fir_reset(void) { fn = fT / 2 - 1; fp = 0; for (int i = 0; i < fn; i++) fh[i] = 0; }
/** room for L phases of T taps (rows of (T + 3) & ~3) and chunks up to maxchunk; the history starts as T / 2 - 1 zeros */
EX("fir_init") float *fir_init(int T, int L, int M, int maxchunk) {
  fT = T; fS = (T + 3) & ~3; fL = L; fM = M;
  ft = get(4ul * L * fS); fh = get(4ul * (2 * fS + 2 * M + maxchunk));
  fo = get(4 * ((unsigned long)((unsigned long long)maxchunk * L / M) + 2)); // under 16 kHz more samples come out than go in
  fir_reset();
  return ft;
}
/** where the next chunk goes / where the output is */
EX("fir_in") float *fir_in(void) { return fh + fn; }
EX("fir_out") float *fir_out(void) { return fo; }
/** n new samples are in place -> number of 16 kHz samples written */
EX("fir") int fir(int n) {
  FRESH(fh + fn, n);
  fn += n;
  int p = 0, m = 0;
  while (p + fT <= fn) {
    const float *a = ft + fp * fS, *x = fh + p;
    V s = SP(0), t = s, u = s, v = s;
    int i = 0;
    for (; i + 16 <= fS; i += 16) s = MA(s, LD(a + i), LD(x + i)), t = MA(t, LD(a + i + 4), LD(x + i + 4)), u = MA(u, LD(a + i + 8), LD(x + i + 8)), v = MA(v, LD(a + i + 12), LD(x + i + 12));
    for (; i < fS; i += 4) s = MA(s, LD(a + i), LD(x + i));
    fo[m++] = hsum(ADD(ADD(s, t), ADD(u, v)));
    fp += fM; p += fp / fL; fp %= fL;
  }
  fn -= p;
  for (int i = 0; i < fn; i++) fh[i] = fh[i + p]; // a few hundred samples
  return m;
}
