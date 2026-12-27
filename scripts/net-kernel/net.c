// net.c — a small streaming network (scripts/resonance/desktop/net.py: three causal 5 x 3 convolutions, one dense layer, gated
// depthwise blocks) as one WebAssembly module without a library. One step takes two feature columns (20 ms) and gives the outputs; every
// past frame lives in ring buffers inside the module, so an instance is one network with its own state.
//
// The shape comes from the weight file: net-kernel.js reads and checks the header, copies the data in and calls init(). Any width d (a
// multiple of 16), stem widths (multiples of 8), number of blocks, dilations and number of outputs. No recurrent layer.
//
// Arithmetic as in kernel.h; the output layer stays in float: rounding it moved every value.
//
// Built by build.mjs (pinned compiler, byte for byte reproducible); the weight file is written by pack.py.
#include "kernel.h"

// ---- the network -----------------------------------------------------------------------------------------------------------
static Conv C1, C2, C3;
static Dense lin;
static Block *B;
static int nb, no, T1, T2;
static float *xin, *flat, *y1, *y2, *ow, *ob, *res;

/**
 * data: the weight file's data (order below); dil: one dilation per block. Once per instance. -> bytes read, or -1: a row of weights
 * too large for 32-bit sums, -2: a shape this code cannot run (net-kernel.js says which before it gets here).
 */
EX("init") int init(int bins, int ch, int c1, int c2, int c3, int d, int blocks, int outs, const int *dil, const u8 *data) {
  if (B || bins < 1 || ch < 1 || bins * ch % 8 || c1 < 8 || c2 < 8 || c3 < 8 || c1 % 8 || c2 % 8 || c3 % 8 || d < 16 || d % 16 || blocks < 1 || outs < 1) return -2;
  const u8 *F = data;
  D = d; nb = blocks; no = outs;
  C1 = mkconv(&F, ch, c1, bins, 5, 3, 2); C2 = mkconv(&F, c1, c2, C1.fo, 5, 3, 2); C3 = mkconv(&F, c2, c3, C2.fo, 5, 3, 2);
  const int nf = C3.fo * c3, most = nf > d ? nf : d;
  xin = get(8 * ch * bins); xq = get(2 * UP(most, 8));
  h = get(4 * UP(d, P)); z = get(4 * UP(d, 8)); u = get(4 * UP(2 * d, P)); v = get(4 * UP(d, P)); flat = get(4 * UP(nf, 8));
  y1 = get(4 * (C1.fo * c1 > bins * ch ? C1.fo * c1 : bins * ch)); y2 = get(4 * C2.fo * c2);
  lin = mkdense(&F, nf, d, C3.fo);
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
  const float *w = (const float *)F;
  ow = copy(&w, no * d); ob = copy(&w, no); res = get(4 * no);
  T1 = T2 = 1024;
  return toobig ? -1 : (int)((const u8 *)w - data);
}
/** where the two columns of the next step go: [2][channels][bins] */
EX("input") float *input(void) { return xin; }
/** the past back to silence */
EX("reset") void reset(void) {
  Conv *C[3] = { &C1, &C2, &C3 };
  for (int i = 0; i < 3; i++) memset(C[i]->ring, 0, 2 * C[i]->len * (C[i]->fi + 4) * C[i]->ci);
  for (int i = 0; i < nb; i++) memset(B[i].ring, 0, 4 * B[i].len * D);
}
/** one step -> the outputs */
EX("step") float *step(void) {
  const int F = C1.fi, n = C1.ci;
  for (int k = 0; k < 2; k++) {
    const float *x = xin + k * n * F;
    for (int c = 0; c < n; c++) for (int i = 0; i < F; i++) y1[n * i + c] = x[c * F + i];
    put(&C1, T1 + k, y1); conv(&C1, T1 + k, y1); put(&C2, T1 + k, y1);
  }
  T1 += 2;
  conv(&C2, T1 - 1, y2); put(&C3, T2, y2); conv(&C3, T2, flat);
  dense(&lin, flat, h);
  for (int i = 0; i < nb; i++) block(B + i, T2);
  T2++;
  float m, i;
  stats(h, D, &m, &i);
  V M = SP(m), I = SP(i);
  for (int j = 0; j < D; j += 4) ST(z + j, MUL(SUB(LD(h + j), M), I)); // the last norm's gain and bias are already in ow, ob
  for (int o = 0; o < no; o++) { V p = SP(0); for (int j = 0; j < D; j += 4) p = MA(p, LD(z + j), LD(ow + o * D + j)); res[o] = hsum(p) + ob[o]; }
  return res;
}

#include "fir.h"
