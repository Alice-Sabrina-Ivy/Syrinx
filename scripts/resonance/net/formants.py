"""formants.py -- finds and moves single formants of recorded speech, in batches on the GPU (measurements/resonance-net-prereg-2026-12-21.md).

  F, W, ok, cost = track(x, ceil)       x (B, N) 16 kHz -> F1-F4 and their bandwidths in Hz (B, 4, T), one frame per 10 ms (frame t is centred on
                                        t * 10 ms); ok (B, T): loud enough and four believable resonances; cost (B,): how well the path fits
  y = exchange(x, F, W, ask_for(e, f0)) moves formant k by e[:, k] (natural log of the factor); f0 (B,) the voice's median pitch

Tracker: linear prediction below an analysis ceiling, the poles of every frame, and the cheapest path through the sets of four of them.
Mover: a time-varying filter, (resonator at the new place) / (resonator at the old place), 125 times a second. F1 of a high voice then moves by less than it is asked,
because only a few partials sample it, so ask_for() reads the request from a measured curve (MOVER).
"""
import itertools, math
import torch
import torch.nn.functional as F_

SR, HOP = 16000, 160
CEILINGS = (4400, 4700, 5000, 5300, 5600, 5900, 6200)     # Hz; a small voice needs a higher one
FOURS = torch.tensor(list(itertools.combinations(range(6), 4)))      # which four of the six lowest poles are F1-F4


# ---- tracker ----------------------------------------------------------------------------------------------------------
def spec(x, window=512, pre=.94):
    """power spectrum with the usual pre-emphasis, (B, T, 513)"""
    X = torch.stft(x, 1024, HOP, window, torch.hann_window(window, device=x.device), center=True, return_complex=True)
    f = torch.arange(513, device=x.device) * SR / 1024
    return (X.abs() ** 2 * (1 + pre * pre - 2 * pre * torch.cos(2 * math.pi * f / SR))[None, :, None]).transpose(1, 2)


def lpc(P, order, lag_hz, ceil):
    """prediction polynomials (..., order + 1) of the power spectra P (..., K) that cover 0 .. ceil Hz"""
    r = torch.fft.irfft(P.double(), 2 * (P.shape[-1] - 1))[..., :order + 1]
    r = r * torch.exp(-.5 * (math.pi * lag_hz / ceil * torch.arange(order + 1, device=P.device)) ** 2)
    r[..., 0] = r[..., 0] * (1 + 1e-5) + 1e-12
    A = torch.zeros_like(r); A[..., 0] = 1; e = r[..., 0].clone()
    for i in range(1, order + 1):      # Levinson-Durbin, all frames at once
        k = -(A[..., :i] * r[..., 1:i + 1].flip(-1)).sum(-1) / e
        A[..., 1:i + 1] = A[..., 1:i + 1] + k[..., None] * A[..., :i].flip(-1); e = e * (1 - k * k)
    return A


def roots(A, steps=24):
    """all roots of z^p + a1 z^(p-1) + ... (..., p), by Aberth's iteration"""
    p = A.shape[-1] - 1; k = torch.arange(p, device=A.device); C = A.to(torch.complex128); eye = torch.eye(p, device=A.device)
    z = .9 * torch.exp(1j * (math.pi * (2 * k + 1) / p + .1)).to(torch.complex128).expand(*A.shape[:-1], p).clone()
    for _ in range(steps):
        f = C[..., :1].expand_as(z); d = torch.zeros_like(z)
        for i in range(1, p + 1): d = d * z + f; f = f * z + C[..., i:i + 1]
        w = f / (d + 1e-30); others = (1 / (z[..., None] - z[..., None, :] + eye)).sum(-1) - 1
        z = z - w / (1 - w * others)
    return z


def track(x, ceil, order=10, lag_hz=30., smooth_cost=6., P=None):
    """formant tracks; P: spec(x), when it is there already"""
    P = spec(x) if P is None else P; dev = P.device; K = int(round(ceil / SR * 1024)) + 1; c = (K - 1) * SR / 1024; B, T, _ = P.shape
    z = roots(lpc(P[..., :K], order, lag_hz, c).reshape(-1, order + 1)).reshape(B, T, order)
    F = z.angle() / math.pi * c; W = -torch.log(z.abs().clamp(1e-6, .99999)) * 2 * c / math.pi
    F = torch.where((F < 150) | (F > c - 60) | (W > 900), torch.full_like(F, 1e5), F); F, i = F.sort(-1); W = torch.gather(W, -1, i)
    F, W = F[..., :6].float(), W[..., :6].float(); miss = F > 9e4; F = torch.where(miss, torch.full_like(F, c), F)
    sets = FOURS.to(dev); Fs, Ws, Ms = F[..., sets], W[..., sets], miss[..., sets]; L = torch.log(Fs)                    # (B, T, 15, 4)
    usual = torch.log(c * torch.tensor([.105, .3, .51, .715], device=dev)); spread = torch.tensor([.33, .27, .14, .1], device=dev); wide = torch.tensor([250., 300, 400, 500], device=dev)
    cost = (.25 * ((L - usual) / spread) ** 2 + (Ws / wide).clamp(max=3) * .6).masked_fill(Ms, 9.).sum(-1)
    E = 10 * torch.log10(P.sum(-1) + 1e-12); top = torch.quantile(E, .95, dim=1, keepdim=True); loud = (E - (top - 30)).clamp(0, 15) / 15; cost = cost * (.1 + .9 * loud[..., None])
    sofar = cost[:, 0]; back = torch.zeros(B, T, len(FOURS), dtype=torch.long, device=dev); g = smooth_cost * (.15 + .85 * loud)
    for t in range(1, T):              # the cheapest path: quiet frames may jump
        step = (L[:, t, :, None] - L[:, t - 1, None]).abs().clamp(max=.35).sum(-1) * g[:, t, None, None]
        m, back[:, t] = (sofar[:, None] + step).min(-1); sofar = m + cost[:, t]
    s = torch.empty(B, T, dtype=torch.long, device=dev); total, s[:, -1] = sofar.min(-1)
    for t in range(T - 1, 0, -1): s[:, t - 1] = torch.gather(back[:, t], 1, s[:, t:t + 1])[:, 0]
    pick = lambda q: torch.gather(q, 2, s[:, :, None, None].expand(-1, -1, 1, 4))[:, :, 0]
    return pick(Fs).transpose(1, 2), pick(Ws).transpose(1, 2), (E > top - 22) & ~pick(Ms.float()).bool().any(-1), total / T


def best(x, ceils=CEILINGS):
    """x: rows of ONE speaker -> F, W, ok, ceil with the ceiling whose paths are cheapest over all rows"""
    P = spec(x); o = [track(x, c, P=P) for c in ceils]; j = int(torch.stack([q[3].sum() for q in o]).argmin()); return (*o[j][:3], ceils[j])


def smooth(F, ok, k=5):
    """tracks (B, C, T) with holes filled from the nearest good frame, then a median over k frames"""
    B, C, T = F.shape; t = torch.arange(T, device=F.device)[None].expand(B, -1); none = torch.full_like(t, -1)
    a = torch.cummax(torch.where(ok, t, none), 1).values; b = T - 1 - torch.cummax(torch.where(ok.flip(1), t, none), 1).values.flip(1); b = torch.where(b >= T, none, b)
    i = torch.where(a < 0, b, torch.where(b < 0, a, torch.where(t - a <= b - t, a, b))).clamp(min=0)
    G = torch.gather(F, 2, i[:, None].expand(-1, C, -1)); return F_.pad(G, (k // 2, k // 2), mode="replicate").unfold(2, k, 1).median(-1).values


# ---- mover ------------------------------------------------------------------------------------------------------------
def resonator(z1, F, W):
    """complex response of a two-pole resonator with unit gain at 0 Hz; z1 = e^(-jw) (K,), F, W (B, T) in Hz -> (B, T, K)"""
    r = torch.exp(-math.pi * W / SR)[..., None]; c = torch.cos(2 * math.pi * F / SR)[..., None]
    return (1 - 2 * r * c + r * r) / (1 - 2 * r * c * z1 + r * r * z1 * z1)


def exchange(x, F, W, d, narrow=.85, least=40., n=512, hop=128, nf=2048, top=7400.):
    """x (B, N); F, W (B, 4, T) with their holes filled (smooth()); d (B, 4) or (B, 4, T): ln change asked of each formant -> (B, N).
    32 ms pieces every 8 ms, each through the exact minimum-phase filter new / old of its moment, added up. The measured bandwidths are a little too wide: narrow."""
    B, N = x.shape; dev = x.device; w = torch.hann_window(n, device=dev) * (2 * hop / n); p = F_.pad(x, (n // 2, n // 2)).unfold(1, n, hop) * w; T = p.shape[1]
    t = (torch.arange(T, device=dev) * hop / HOP).clamp(max=F.shape[2] - 1.001); i = t.long(); a = t - i; at = lambda q: q[:, :, i] * (1 - a) + q[:, :, i + 1] * a
    old, width = at(torch.log(F)), (at(W) * narrow).clamp(min=least); d = d[:, :, None].expand(-1, -1, T) if d.dim() == 2 else at(d)
    z1 = torch.exp(-1j * math.pi * torch.arange(nf // 2 + 1, device=dev) / (nf // 2)); Y = torch.fft.rfft(p, nf)
    for k in range(4): Y = Y * resonator(z1, torch.exp(old[:, k] + d[:, k]).clamp(max=top), width[:, k] * torch.exp(d[:, k])) / resonator(z1, torch.exp(old[:, k]), width[:, k])
    y = torch.fft.irfft(Y, nf); return F_.fold(y.transpose(1, 2), (1, (T - 1) * hop + nf), (1, nf), stride=(1, hop))[:, 0, 0][:, n // 2:n // 2 + N]


# What exchange() must be asked for so that a formant really moves by `want`: per pitch group (median pitch under / between `edges`, Hz) and formant. Measured on speech rebuilt from
# known formants, 24 LibriSpeech readers, six per group (F2-F4: one factor per direction).
MOVER = dict(
    edges=(98.5, 150., 205.), want=(-.3, -.2, -.1, -.05, 0., .05, .1, .2, .3),
    ask=(((-.3591, -.2493, -.1369, -.0763, 0., .0678, .1255, .2372, .3487), (-.3157, -.2105, -.1052, -.0526, 0., .0489, .0979, .1957, .2936),
          (-.2959, -.1973, -.0986, -.0493, 0., .0490, .0980, .1961, .2941), (-.3068, -.2045, -.1023, -.0511, 0., .0474, .0948, .1896, .2844)),
         ((-.3717, -.2567, -.1449, -.0823, 0., .0671, .1234, .2379, .3504), (-.3306, -.2204, -.1102, -.0551, 0., .0496, .0992, .1983, .2975),
          (-.3039, -.2026, -.1013, -.0506, 0., .0490, .0980, .1960, .2940), (-.3051, -.2034, -.1017, -.0509, 0., .0474, .0949, .1897, .2846)),
         ((-.4388, -.3017, -.1722, -.1003, 0., .0736, .1398, .2670, .3934), (-.3312, -.2208, -.1104, -.0552, 0., .0499, .0998, .1997, .2995),
          (-.3025, -.2017, -.1008, -.0504, 0., .0488, .0975, .1951, .2926), (-.3072, -.2048, -.1024, -.0512, 0., .0474, .0948, .1896, .2844)),
         ((-.4799, -.3266, -.1805, -.1087, 0., .0741, .1428, .2763, .4146), (-.3269, -.2179, -.1090, -.0545, 0., .0498, .0995, .1990, .2985),
          (-.2967, -.1978, -.0989, -.0495, 0., .0493, .0986, .1972, .2958), (-.3036, -.2024, -.1012, -.0506, 0., .0486, .0972, .1944, .2916))))


def ask_for(e, f0):
    """wanted ln change of each formant (B, 4), median pitch (B,) in Hz -> the request for exchange()"""
    dev = e.device; x = torch.tensor(MOVER["want"], device=dev); A = torch.tensor(MOVER["ask"], device=dev)[torch.searchsorted(torch.tensor(MOVER["edges"], device=dev), f0.contiguous())]
    i = (torch.searchsorted(x, e.contiguous()) - 1).clamp(0, len(x) - 2); a, b = (torch.gather(A, 2, (i + k)[..., None])[..., 0] for k in (0, 1)); return a + (b - a) * (e - x[i]) / (x[i + 1] - x[i])
