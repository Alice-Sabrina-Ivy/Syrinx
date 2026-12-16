"""export.py -- a trained net.py readout as a streaming ONNX model: one call per 20 ms with explicit state.
  python -I export.py --ckpt=<pt> --out=<onnx> [--half]
inputs: frames (1, 2, 112, 2) = 10 ms feature frames 2k-1 and 2k (net.Front), state (1, S); outputs: value (1, 2) =
[resonance in ln units, log certainty], next (1, S). Checked against the whole-stream network on real-length input.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, torch, torch.nn as nn, torch.nn.functional as F, onnxruntime as ort, time
from net import *
arg = {k: v for k, v in ((a[2:] + "=1").split("=")[:2] for a in sys.argv[1:])}


class Stream(nn.Module):
    """net.Net after Front, 2 frames in, 1 step out. Every causal convolution keeps its own past in the state vector."""
    def __init__(s, m):
        super().__init__(); s.m = m; c = m.cfg; ch = c["ch"]; s.sh = [(1, 2, 112, 2), (1, ch[0], 56, 1), (1, ch[1], 28, 2)] + [(1, c["d"], b.p) for b in m.tcn] + ([(c["layers"], 1, c["d"])] if m.mem is not None else []); s.n = [int(np.prod(q)) for q in s.sh]
    def forward(s, x, st):
        S = [p.reshape(q) for p, q in zip(torch.split(st, s.n, 1), s.sh)]; N = []; m = s.m
        def conv(b, x, past, keep): z = torch.cat([past, x], 3); N.append(z[:, :, :, -keep:]); return F.gelu(b.n(b.c(F.pad(z, (0, 0, 0, 0)))))
        # layer 1: 3 wide, stride 1: 2 new from past 2; layer 2: 3 wide, stride 2, steps end on even frames; layer 3: 3 wide, past 2
        h = conv(m.stem[0], x, S[0], 2); z = torch.cat([S[1], h], 3); N.append(z[:, :, :, -1:]); h = F.gelu(m.stem[1].n(m.stem[1].c(z))); h = conv(m.stem[2], h, S[2], 2)
        h = m.lin(h.flatten(1, 2))
        for b, p in zip(m.tcn, S[3:]): z = torch.cat([p, h], 2); N.append(z[:, :, -b.p:]); h = h + b.b(F.glu(b.a(b.n(b.dw(z))), 1))
        h = m.norm(h)
        if m.mem is not None: g, hn = m.mem(h.transpose(1, 2), S[-1]); N.append(hn); h = h + g.transpose(1, 2)
        o = m.out(h)[:, :, 0]; return torch.stack([o[:, 0] * 0.2, o[:, 1]], 1), torch.cat([q.reshape(1, -1) for q in N], 1)


if __name__ == "__main__":
    c = torch.load(arg["ckpt"], map_location="cpu"); m = Net(**{k: tuple(v) if isinstance(v, list) else v for k, v in c["cfg"].items()}); m.load_state_dict(c["ema"]); m.eval(); s = Stream(m).eval(); ns = sum(s.n)
    torch.manual_seed(0); x = torch.randn(1, SR * 6) * 0.05 * (torch.sin(torch.arange(SR * 6) / 900)[None] + 1.1)
    with torch.no_grad():
        # in the whole-stream network step k ends on frame 2k (layer 2: frames 2k-2 .. 2k), so step k gets frames (2k-1, 2k)
        f = F.pad(m.front(x), (1, 0)); w = m(x); st = torch.zeros(1, ns); O = []
        for k in range(f.shape[3] // 2): v, st = s(f[:, :, :, 2 * k:2 * k + 2], st); O.append(v)
    print("step shapes", w.shape, len(O)); O = torch.stack(O, 2); print("max difference after 2 s", (O[:, :, 100:300] - w[:, :, 100:300]).abs().amax((0, 2)).tolist())
    torch.onnx.export(s, (f[:, :, :, :2], torch.zeros(1, ns)), arg["out"], input_names=["frames", "state"], output_names=["value", "next"], opset_version=17, dynamo=False)
    so = ort.SessionOptions(); so.intra_op_num_threads = 1; S = ort.InferenceSession(arg["out"], so, providers=["CPUExecutionProvider"]); st = np.zeros((1, ns), np.float32); fn = f.numpy(); d = 0; t = time.process_time()
    for k in range(250): v, st = S.run(None, {"frames": fn[:, :, :, 2 * k:2 * k + 2], "state": st}); d = max(d, np.abs(v[0] - O[0, :, k].numpy()).max())
    print("onnx against torch", d, "state", ns, "MB", round(os.path.getsize(arg["out"]) / 1e6, 2), "CPU ms per audio s (one thread, native)", round((time.process_time() - t) / 5 * 1000, 1))
