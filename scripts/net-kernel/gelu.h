// written by fit_gelu.py. Constants stay in memory on purpose: V8 rebuilds a v128.const at every use, a load is one instruction.
float gelu_k[] = { 0.0004929275601170957f, -0.001514116651378572f, 0.00200195936486125f, -0.0029157581739127636f, 0.006165345199406147f, -0.010973162017762661f, 0.016497688367962837f, -0.023336755111813545f, 0.03142622485756874f, -0.040432944893836975f, 0.0515214204788208f, -0.07029665261507034f, 0.14136378467082977f, 5.0f, -5.0f, 0.07999999821186066f, 1.0f, 0.5f };
IN V vgelu(V x) {
#define K(i) wasm_v128_load32_splat(gelu_k + i)
  V a = wasm_f32x4_pmax(K(14), wasm_f32x4_pmin(K(13), x)), u = SUB(MUL(MUL(a, a), K(15)), K(16)), p = K(0); p = MA(K(1), p, u); p = MA(K(2), p, u); p = MA(K(3), p, u); p = MA(K(4), p, u); p = MA(K(5), p, u); p = MA(K(6), p, u); p = MA(K(7), p, u); p = MA(K(8), p, u); p = MA(K(9), p, u); p = MA(K(10), p, u); p = MA(K(11), p, u); p = MA(K(12), p, u);
  return MUL(x, ADD(K(17), MUL(a, p)));
#undef K
}
