"""features.py -- what the pitch network sees: 16 kHz sound -> one step per 25 ms. Batched torch; nothing looks ahead, so the live version can do the same step by step.

  X, ex, pm = features(x)       x (B, N) float, full scale 1 -> X (B, 44, 180, T) on the pitch axis, ex (B, 60, T), pm (B, T, 513) = the 80 ms power spectrum divided by its sum; T = N // 400

Step k uses the samples before 400 (k + 1); before the start there is silence. Every window ends at that moment T; the filters' delay (1.4 ms, envelope 4.4 ms more) stays in.
  x8   the sound at 8 kHz (47-tap Kaiser low pass 3,800 Hz, every 2nd sample);  e = the envelope of its 700-3,500 Hz part
  power spectra (mean out, Hann): L 128 ms, M 80 ms, S 48 ms, E 80 ms of e
  pitch axis f_i = 30 * 2^(i / 36), i = 0..179 (30-942 Hz)
X, channels:  0-14  spectrum L at h * f_i, h = H below;  15-29  spectrum S the same;  30-41  autocorrelations of M, whitened L, S, E, each at f_i, one octave down, one octave up;  42, 43  i / 179 and its square
   spectrum = ln amplitude on 15 * 2^(j / 36) Hz minus its running mean over about an octave, / 6 + .5;  autocorrelation = the window's own shape taken out, (r + .4) / 1.6; both cut to 0..1
ex:  0-7 level of 8 bands under the falling peak;  8 whole level under the peak;  9 whole level;  10 its change;  11 the peak;  12-14 largest autocorrelation M, S, E;  15 share of exact zeros;
   16 level above 4 kHz against below;  17-19 zero;  20-59 fine timing: 4 bands x 10 values, the level every 2.5 ms against its mean over 100 ms"""
import math
import numpy as np
import torch
import torch.nn.functional as F
from scipy.signal import firwin

SR, HOP, K, CH, EX, BPO = 16000, 400, 180, 44, 60, 36
H = (1, 2, 3, 4, 5, 6, 8, 10, 12, .5, 1.5, 2.5, 3.5, 4.5, 5.5)
WIN = dict(L=(1024, 2048), M=(640, 1024), S=(384, 1024), E=(640, 1024))
EDGES, FINE = (50, 200, 400, 800, 1200, 1800, 2500, 3200, 3900), ((100, 700), (700, 1500), (1500, 2500), (2500, 3900))
NG = 290


def axis(): return 30 * 2 ** (np.arange(K) / BPO)


def tables():
    """every constant of the features as numpy arrays: the live version reads the same ones"""
    t = dict(lp=firwin(47, 3800, window=("kaiser", 8), fs=16000), bp=firwin(63, (700, 3500), pass_zero=False, fs=8000), env=firwin(31, 900, fs=8000), fine=np.stack([firwin(63, b, pass_zero=False, fs=8000) for b in FINE]), hann5=np.hanning(42)[1:-1] / np.hanning(42).sum())
    for k, (n, m) in WIN.items():
        w = .5 - .5 * np.cos(2 * np.pi * np.arange(n) / n); r = np.fft.irfft(np.abs(np.fft.rfft(w, 2 * n)) ** 2, 2 * n)[:n]; t["w" + k] = w; t["r" + k] = 1 / np.maximum(r / r[0], .08)
    for k in ("L", "S"):     # amplitude on the log axis: a triangle one step wide on each side where that is wider than a bin, else a straight line between two bins
        m = WIN[k][1]; hz = np.arange(m // 2 + 1) * 8000 / m; g = 15 * 2 ** (np.arange(-1, NG + 1) / BPO); lo, c, hi = g[:-2, None], g[1:-1, None], g[2:, None]; W = np.minimum((hz[None] - lo) / (c - lo), (hi - hz[None]) / (hi - c)).clip(0); q = c[:, 0] * m / 8000; i = np.minimum(q.astype(int), m // 2 - 1); I = np.zeros_like(W); I[np.arange(NG), i] = 1 - (q - i); I[np.arange(NG), i + 1] = q - i
        s = W.sum(1, keepdims=True); t["g" + k] = np.where(s > 1.5, W / np.maximum(s, 1e-9), I)
    lag = 8000 / axis(); a, b = lag * 2 ** (-1 / 72), lag * 2 ** (1 / 72); n = np.maximum(3, np.ceil(b - a).astype(int) + 1); P = n.max(); L = np.stack([np.r_[np.linspace(a[i], b[i], n[i]), np.full(P - n[i], b[i])] for i in range(K)]); i = np.floor(L).astype(int); u = L - i     # lags to read per pitch; 4-point (Lagrange) interpolation
    t["at"] = np.stack([i - 1, i, i + 1, i + 2], -1); t["aw"] = np.stack([-u * (u - 1) * (u - 2) / 6, (u + 1) * (u - 1) * (u - 2) / 2, -(u + 1) * u * (u - 2) / 2, (u + 1) * u * (u - 1) / 6], -1)
    for k in ("L", "M"): hz = np.arange(WIN[k][1] // 2 + 1) * 8000 / WIN[k][1]; t["c" + k] = .5 + .5 * np.cos(np.pi * np.clip((hz - 3000) / 800, 0, 1)); t["b" + k] = ((hz >= 50) & (hz <= 3800)).astype(float)
    j = np.arange(K)[None] + np.round(BPO * np.log2(2 * np.array(H))).astype(int)[:, None]; t["h"] = np.where((j >= 0) & (j < NG), j, NG)     # NG: the padding, .5
    i = np.arange(K); t["o"] = np.stack([np.where((q >= 0) & (q < K), q, K) for q in (i, i - BPO, i + BPO)])                                 # K: the padding, .25
    hz = np.arange(513) * 8000 / 1024; t["e"] = np.stack([((hz >= a) & (hz < b)).astype(float) for a, b in zip(EDGES[:-1], EDGES[1:])]); return t


_T = {}


def tab(dev):
    if str(dev) not in _T: _T[str(dev)] = {k: torch.as_tensor(v, device=dev, dtype=torch.long if v.dtype.kind == "i" else torch.float32) for k, v in tables().items()}
    return _T[str(dev)]


def fir(x, h, stride=1):
    """causal; output m ends at input stride * m + stride - 1"""
    return F.conv1d(F.pad(x[:, None], (len(h) - stride, 0)), h.flip(0)[None, None], stride=stride)[:, 0]


def run_mean(x, k):
    """over the values that exist, last axis"""
    return F.avg_pool1d(x.reshape(-1, 1, x.shape[-1]), k, 1, k // 2, count_include_pad=False).reshape(x.shape)


@torch.no_grad()
def features(x):
    t = tab(x.device); T = x.shape[1] // HOP; B = len(x); x = x[:, :T * HOP].float(); low = fir(x, t["lp"]); x8 = low[:, 1::2]; high = F.pad(x, (23, 0))[:, :x.shape[1]] - low
    e = fir(fir(x8, t["bp"]).abs(), t["env"]); P, A = {}, {}
    for k, (n, m) in WIN.items():
        q = F.pad(e if k == "E" else x8, (n - 200, 0)).unfold(1, n, 200); q = (q - q.mean(-1, keepdim=True)) * t["w" + k]; P[k] = torch.fft.rfft(q, m).abs() ** 2; A[k] = P[k].sqrt() if k in "LS" else None

    def corr(p, k):      # power spectrum -> autocorrelation at the pitches, one value per candidate
        r = torch.fft.irfft(p, WIN[k][1])[..., :280]; r = r / (r[..., :1] + 1e-12) * t["r" + k][:280]
        if k == "S": r = torch.where(torch.arange(280, device=x.device) > 128, 0., r)
        return ((r[..., t["at"]] * t["aw"]).sum(-1).amax(-1) + .4).div(1.6).clamp(0, 1)

    a = A["L"] / (run_mean(A["L"], 155) + 1e-9) ** .7 * t["bL"]; R = [corr(P["M"] * t["cM"], "M"), corr(a ** 2 * t["cL"], "L"), corr(P["S"] * t["cM"], "S"), corr(P["E"] * t["cM"], "E")]
    def spec(k): L = torch.log(A[k] @ t["g" + k].T + 1e-3 * A[k].amax(-1, keepdim=True) + 1e-6); return ((L - run_mean(L, 37)) / 6 + .5).clamp(0, 1)
    S = [F.pad(spec(k), (0, 1), value=.5)[..., t["h"]] for k in ("L", "S")]; C = [F.pad(r, (0, 1), value=.25)[..., t["o"]] for r in R]; i = (torch.arange(K, device=x.device) / (K - 1)).expand(B, T, 1, K); X = torch.cat(S + C + [i, i ** 2], 2).permute(0, 2, 3, 1)

    ms = 2 / (1024 * (t["wS"] ** 2).sum()); db = lambda v: 10 * torch.log10(v + 1e-12); lev = db(P["S"].sum(-1) * ms); fall = 3 * .025 * torch.arange(T, device=x.device); pk = torch.cummax(lev + fall, 1).values - fall; u = lambda v: v.clamp(0, 1)
    band = db(P["S"] @ t["e"].T * ms); q = x.reshape(B, T, HOP); w = lambda v: v.reshape(B, T, HOP).pow(2).mean(-1)
    G = [u((band - pk[..., None]) / 60 + 1), u((lev - pk) / 60 + 1)[..., None], u(lev / 100 + 1)[..., None], u((lev - F.pad(lev, (1, 0), value=-120.)[:, :T]) / 40 + .5)[..., None], u(pk / 100 + 1)[..., None], torch.stack([r.amax(-1) for r in (R[0], R[2], R[3])], -1), (q == 0).float().mean(-1, keepdim=True), u((db(w(high)) - db(w(low))) / 60 + 1)[..., None], x.new_zeros(B, T, 3)]
    f = F.conv1d(F.pad(x8[:, None], (62, 0)), t["fine"].flip(1)[:, None]) ** 2; f = F.conv1d(F.pad(f, (20, 0)), t["hann5"].expand(4, 1, 40), stride=20, groups=4)      # (B, 4, 10 T), a value ends every 2.5 ms
    f = torch.log(f + 1e-6 * torch.repeat_interleave(10 ** (pk / 10), 10, 1)[:, None] + 1e-12); m = F.pad(f, (30, 0), value=math.log(1e-12)).unfold(2, 40, 10).mean(-1); f = ((f.reshape(B, 4, T, 10) - m[..., None]) / 6 + .5).clamp(0, 1).permute(0, 2, 1, 3).reshape(B, T, 40)
    return X, torch.cat(G + [f], -1).transpose(1, 2), P["M"] / P["M"].sum(-1, keepdim=True).clamp(min=1e-12)
