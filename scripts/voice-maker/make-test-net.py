"""make-test-net.py - the little network of tests/voice-preview/maker-net-test.js: a voice maker of the real form with 12 and 8 channels and weights by chance, never trained, made of nobody's voice.
  python -I make-test-net.py --code=<folder of the training's net.py> --out=<repo>/tests/voice-preview/fixtures
Writes maker-tiny.onnx (8-bit form; it says of itself that it is told the step, and orders a breath of its own, so that the tests see whether anybody listens) and maker-tiny.json: what the training's own Core in torch, given the very weights the file holds, makes of the test's numbers (every STEPth value).
Only needed again when the file's form (export.py) changes."""
import json, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from export import PICTURES, TIMES, graph, weights
F, STEP = 150, 997


def chance(n, s):
    """the test's own numbers, -1..1 (its chance())"""
    v = np.empty(n, np.float32)
    for i in range(n): s = (s * 1103515245 + 12345) & 0xffffffff; v[i] = (s >> 8) / 2 ** 23 - 1
    return v


def main():
    a = dict((q[2:].split("=", 1) + [""])[:2] for q in sys.argv[1:]); sys.path.insert(0, a["code"]); import torch; from net import Core
    torch.manual_seed(1); c = Core(8, dim=12).eval(); w = c.state_dict()
    for k, v in w.items():                       # nothing stays at the zeros and ones a network begins with
        if v.is_floating_point(): v.copy_(torch.rand_like(v) + .5 if k.endswith(("scale", "running_var")) or ".norm.weight" in k or ".bn.weight" in k else torch.randn_like(v) * (.5 / max(1., v[0].numel()) ** .5 if v.ndim > 1 and k != "pos" else .2))
    W, _ = weights(dict(w)); M, U = graph(W, "8", dict(step="none, weights by chance", tell="1", fall="-9,-8,-7,-6,-5,-4,-3,-2")); t = lambda k: torch.from_numpy(np.array(U[k])); s = {}
    s.update({"i1.weight": t("time.in.weight"), "i1.bias": t("time.in.bias"), "o1.weight": t("time.out.weight").T, "o1.bias": t("time.out.bias"), "i2.weight": t("picture.in.weight"), "i2.bias": t("picture.in.bias"), "pos": t("picture.place"), "o2.weight": t("picture.out.weight"), "o2.bias": t("picture.out.bias")})
    for b in range(TIMES): p, q = f"b1.{b}.", f"time.{b}."; s.update({p + "dw.weight": t(q + "near.weight"), p + "dw.bias": t(q + "near.bias"), p + "norm.weight": t(q + "norm.weight"), p + "norm.bias": t(q + "norm.bias"), p + "a.weight": t(q + "wide.weight").T, p + "a.bias": t(q + "wide.bias"), p + "b.weight": t(q + "back.weight").T, p + "b.bias": t(q + "back.bias"), p + "scale": torch.ones(12)})
    for b in range(PICTURES): p, q = f"b2.{b}.", f"picture.{b}."; s.update({p + "dw.weight": t(q + "near.weight"), p + "bn.weight": torch.ones(8), p + "bn.bias": t(q + "near.bias"), p + "bn.running_mean": torch.zeros(8), p + "bn.running_var": torch.full((8,), 1 - 1e-5), p + "a.weight": t(q + "wide.weight"), p + "a.bias": t(q + "wide.bias"), p + "b.weight": t(q + "back.weight"), p + "b.bias": t(q + "back.bias")})
    m = c.load_state_dict(s, strict=False); assert not m.unexpected_keys and all(k.endswith("num_batches_tracked") for k in m.missing_keys), m
    with torch.no_grad(): y = c(torch.from_numpy(chance(100 * F, 7).reshape(1, 100, F)), torch.from_numpy(chance(6 * 256 * F, 11).reshape(1, 6, 256, F)))[0].numpy().ravel()
    os.makedirs(a["out"], exist_ok=True); b = M.SerializeToString(deterministic=True); open(a["out"] + "/maker-tiny.onnx", "wb").write(b)
    open(a["out"] + "/maker-tiny.json", "w", newline="\n").write(json.dumps(dict(frames=F, every=STEP, rms=float(f"{np.sqrt((y ** 2).mean()):.6g}"), out=[float(f"{v:.7g}") for v in y[::STEP]])) + "\n"); print(f"{len(b)} bytes, {len(y[::STEP])} values, rms {np.sqrt((y ** 2).mean()):.3f}, largest {np.abs(y).max():.2f}")
if __name__ == "__main__": main()
