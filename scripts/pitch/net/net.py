"""net.py -- the pitch network. Causal, one step per 25 ms. Input: features.py's X (B, 44, 180, T) and ex (B, 60, T); output (B, 906, T): for five moments, HEADS ms before the newest sound,
180 scores on the pitch axis (softmax = a probability per pitch), then one voice score per moment (sigmoid), then the roughness of the voice at the first moment.

Small convolutions along the pitch axis (three with stride 2), one dense layer, gated depthwise blocks with growing dilation (3.1 s of memory), and a direct path from the first layer to
the pitch scores, so that a peak in the input can reach the output at its own place. state_dict order = the weight order of the C kernel."""
import torch
import torch.nn as nn
import torch.nn.functional as F
from features import CH, EX, K

HEADS = (90.0, 77.5, 65.0, 52.5, 40.0)


class LN(nn.Module):
    """per step, over channels (and rows)"""
    def __init__(s, c): super().__init__(); s.g = nn.Parameter(torch.ones(c)); s.b = nn.Parameter(torch.zeros(c))
    def forward(s, x):
        d = (1,) if x.dim() == 3 else (1, 2); m = x.mean(d, keepdim=True); v = x.var(d, keepdim=True, unbiased=False); sh = (1, -1) + (1,) * (x.dim() - 2)
        return (x - m) / torch.sqrt(v + 1e-5) * s.g.view(sh) + s.b.view(sh)


class C2(nn.Module):
    """rows (pitch) x steps (time, causal)"""
    def __init__(s, i, o, kf, kt, st): super().__init__(); s.kt = kt; s.c = nn.Conv2d(i, o, (kf, kt), (st, 1), (kf // 2, 0)); s.n = LN(o)
    def forward(s, x): return F.gelu(s.n(s.c(F.pad(x, (s.kt - 1, 0)))))


class Block(nn.Module):
    def __init__(s, d, dil, k=5): super().__init__(); s.p = (k - 1) * dil; s.dw = nn.Conv1d(d, d, k, dilation=dil, groups=d); s.n = LN(d); s.a = nn.Conv1d(d, 2 * d, 1); s.b = nn.Conv1d(d, d, 1)
    def forward(s, x): return x + s.b(F.glu(s.a(s.n(s.dw(F.pad(x, (s.p, 0))))), 1))


class Net(nn.Module):
    def __init__(s, d=256, ch=(16, 24, 32, 48), dil=(1, 2, 4, 8, 16)):
        super().__init__(); s.cfg = dict(d=d, ch=list(ch), dil=list(dil)); n = len(HEADS); s.nh = n
        s.s0 = C2(CH, ch[0], 1, 1, 1); s.s1 = C2(ch[0], ch[1], 5, 3, 2); s.s2 = C2(ch[1], ch[2], 5, 3, 2); s.s3 = C2(ch[2], ch[3], 5, 3, 2)
        s.lin = nn.Conv1d(ch[3] * 23 + EX, d, 1); s.tcn = nn.Sequential(*[Block(d, q) for q in dil]); s.norm = LN(d); s.out = nn.Conv1d(d, n * K + n + 1, 1); s.k1 = C2(ch[0], 8, 5, 3, 1); s.k2 = nn.Conv2d(8, n, 1)
        with torch.no_grad(): s.out.weight.mul_(.1); s.out.bias.zero_(); s.k2.bias.zero_()

    def forward(s, x, e):
        h0 = s.s0(x); h = s.s3(s.s2(s.s1(h0))); h = s.norm(s.tcn(s.lin(torch.cat([h.flatten(1, 2), e], 1)))); o = s.out(h); B, _, T = o.shape; n = s.nh * K
        return torch.cat([(o[:, :n].reshape(B, s.nh, K, T) + s.k2(s.k1(h0))).flatten(1, 2), o[:, n:]], 1)


def split(o):
    """(B, 906, T) -> pitch scores (B, 5, 180, T), voice scores (B, 5, T), roughness (B, T)"""
    n = len(HEADS); return o[:, :n * K].unflatten(1, (n, K)), o[:, n * K:n * K + n], o[:, -1]


def read(path, dev="cuda", which="ema"):
    """a checkpoint of train.py -> the network with its averaged weights"""
    z = torch.load(path, map_location="cpu", weights_only=True); m = Net(**z["cfg"]); m.load_state_dict(z[which]); return m.to(dev).eval(), z
