"""fit_gelu.py -- writes gelu.h: GELU(x) = x (1/2 + a P(u)), a = x clamped to +-5, u = 2 a^2 / 25 - 1, P of degree 12, fitted here
to x (1 + erf(x / sqrt 2)) / 2 (least squares at Chebyshev nodes, reweighted towards the smallest maximum error)."""
import math, numpy as np
from numpy.polynomial import chebyshev as Ch, Polynomial, Chebyshev
X, DEG = 5.0, 12; erf = np.vectorize(math.erf); n = 3000; u = np.cos(np.pi * (np.arange(n) + .5) / n); x = np.sqrt((u + 1) / 2) * X; f = 0.5 * erf(x / 2 ** .5) / x; W = x ** 2; w = W + 1e-3; V = Ch.chebvander(u, DEG)
for _ in range(40): c, *_ = np.linalg.lstsq(V * w[:, None], f * w, rcond=None); e = np.abs(V @ c - f) * W; w = w * (.3 + e / e.max()) ** .5; w /= w.max()
p = Chebyshev(c).convert(kind=Polynomial).coef.astype(np.float32); r = lambda v: f"{float(np.float32(v))!r}f"
s = "; ".join(f"p = MA(K({i + 1}), p, u)" for i in range(DEG))
open("gelu.h", "w").write(f"""// written by fit_gelu.py. Constants stay in memory on purpose: V8 rebuilds a v128.const at every use, a load is one instruction.
float gelu_k[] = {{ {', '.join(r(v) for v in p[::-1])}, {r(X)}, {r(-X)}, {r(2 / X ** 2)}, 1.0f, 0.5f }};
IN V vgelu(V x) {{
#define K(i) wasm_v128_load32_splat(gelu_k + i)
  V a = wasm_f32x4_pmax(K({DEG + 2}), wasm_f32x4_pmin(K({DEG + 1}), x)), u = SUB(MUL(MUL(a, a), K({DEG + 3})), K({DEG + 4})), p = K(0); {s};
  return MUL(x, ADD(K({DEG + 5}), MUL(a, p)));
#undef K
}}
""")
