"""net.py -- learned resonance readouts for measurements/resonance-desktop-prereg-2026-12-15.md: features, network, GPU augmentation.

The target is ln(formant scale): R_s + a, a = the known formant change put on the audio, R_s = a free constant per
training reader (the place that reader has on the same scale; learned, not labelled). A formant change is a shift on a
log-frequency axis. Everything is causal.
"""
import math, torch, torch.nn as nn, torch.nn.functional as F
SR, HOP, NFFT, BINS, FLO, FHI = 16000, 160, 512, 112, 150.0, 5600.0


class Front(nn.Module):
    """audio (B, N) -> (B, 2, BINS, T): log power on a log-frequency axis, frame mean out; the level under a slowly falling peak."""
    def __init__(s):
        super().__init__(); f = torch.arange(NFFT // 2 + 1) * SR / NFFT
        c = FLO * torch.exp(torch.linspace(0, math.log(FHI / FLO), BINS)); st = math.log(FHI / FLO) / (BINS - 1); w = torch.clamp(c * st, min=SR / NFFT)
        fb = torch.clamp(1 - (f[None] - c[:, None]).abs() / w[:, None], min=0); s.register_buffer("fb", fb / fb.sum(1, keepdim=True)); s.register_buffer("win", torch.hann_window(NFFT))
    def forward(s, x):
        x = F.pad(x, (NFFT - HOP, 0)); P = torch.stft(x, NFFT, HOP, NFFT, s.win, center=False, return_complex=True).abs() ** 2
        L = torch.log(s.fb @ P + 1e-6); m = L.mean(1, keepdim=True); t = torch.arange(L.shape[2], device=x.device) * 0.01   # peak falls 1 neper/s
        pk = torch.cummax(m + t, 2).values - t
        return torch.stack([(L - m) * 0.4, ((m - pk) * 0.3).expand_as(L)], 1)


class LN(nn.Module):  # per frame, over channels (and bins)
    def __init__(s, c): super().__init__(); s.g = nn.Parameter(torch.ones(c)); s.b = nn.Parameter(torch.zeros(c))
    def forward(s, x):
        d = (1,) if x.dim() == 3 else (1, 2); m = x.mean(d, keepdim=True); v = x.var(d, keepdim=True, unbiased=False); sh = (1, -1) + (1,) * (x.dim() - 2)
        return (x - m) / torch.sqrt(v + 1e-5) * s.g.view(sh) + s.b.view(sh)


class C2(nn.Module):
    def __init__(s, i, o, fs, ts): super().__init__(); s.c = nn.Conv2d(i, o, (5, 3), (fs, ts), (2, 0)); s.n = LN(o)
    def forward(s, x): return F.gelu(s.n(s.c(F.pad(x, (2, 0)))))


class Block(nn.Module):
    def __init__(s, d, dil, k=5):
        super().__init__(); s.p = (k - 1) * dil; s.dw = nn.Conv1d(d, d, k, dilation=dil, groups=d); s.n = LN(d); s.a = nn.Conv1d(d, 2 * d, 1); s.b = nn.Conv1d(d, d, 1)
    def forward(s, x): return x + s.b(F.glu(s.a(s.n(s.dw(F.pad(x, (s.p, 0))))), 1))


class Net(nn.Module):
    """One step per 20 ms. out (B, 2, T): value and log certainty. mem='gru': a recurrent layer that remembers the session."""
    def __init__(s, d=256, ch=(32, 48, 64), dil=(1, 2, 4, 8), mem=None, layers=1):
        super().__init__(); s.cfg = dict(d=d, ch=list(ch), dil=list(dil), mem=mem, layers=layers); s.front = Front()
        s.stem = nn.Sequential(C2(2, ch[0], 2, 1), C2(ch[0], ch[1], 2, 2), C2(ch[1], ch[2], 2, 1)); s.lin = nn.Conv1d(ch[2] * 14, d, 1)
        s.tcn = nn.Sequential(*[Block(d, k) for k in dil]); s.norm = LN(d); s.mem = nn.GRU(d, d, layers, batch_first=True) if mem == "gru" else None; s.out = nn.Conv1d(d, 2, 1)
        nn.init.zeros_(s.out.weight); nn.init.zeros_(s.out.bias)
    def forward(s, x):
        h = s.stem(s.front(x)); h = s.norm(s.tcn(s.lin(h.flatten(1, 2))))
        if s.mem is not None: h = h + s.mem(h.transpose(1, 2))[0].transpose(1, 2)
        o = s.out(h); return torch.stack([o[:, 0] * 0.2, o[:, 1]], 1)


def pool(o, hl, dt=0.02):
    """certainty-weighted average with a half-life of hl seconds of wall time; (B, T)"""
    w = torch.exp(o[:, 1].float().clamp(-12, 8)); T = w.shape[1]; n = int(min(T, 12 * hl / dt)); k = 0.5 ** (torch.arange(n, device=w.device).flip(0) * dt / hl)
    f = lambda z: torch.fft.irfft(torch.fft.rfft(z, 2 * T) * torch.fft.rfft(k.flip(0), 2 * T), 2 * T)[:, :T]
    return f(w * o[:, 0].float()) / (f(w).clamp(min=0) + 1e-6)


# ---- augmentation, all on the GPU -------------------------------------------------------------------------------------
def U(n, lo, hi, dev): return torch.rand(n, device=dev) * (hi - lo) + lo


def resample(x, r, N, taps=24):
    """x read at speed r (formants, pitch and tempo x r), band-limited; (B, N)"""
    B = len(r); p = r[:, None] * torch.arange(N, device=x.device) + taps; i0 = p.floor().long(); fr = p - i0; out = 0; c = torch.clamp(1 / r, max=1.0)[:, None] * 0.97
    for k in range(-taps // 2 + 1, taps // 2 + 1):
        d = k - fr; out = out + torch.gather(x, 1, (i0 + k).clamp(0, x.shape[1] - 1)) * c * torch.sinc(c * d) * (0.5 + 0.5 * torch.cos(math.pi * d / (taps // 2 + 1)))
    return out


def eq_curve(n, f, dev):
    """a random microphone / soft voice: gain in nepers per STFT bin"""
    lf = torch.log2(f.clamp(min=60) / 1000)[None]; g = torch.randn(n, 1, device=dev) * 2.0 * lf.clamp(-3, 3)
    f1, f2 = U(n, 600, 1300, dev)[:, None], U(n, 2000, 4500, dev)[:, None]; st = -U(n, 3, 18, dev)[:, None] * (torch.rand(n, 1, device=dev) < 0.4)
    g = g + st * torch.log2(torch.minimum(torch.maximum(f[None], f1), f2) / f1)
    for _ in range(4): c = U(n, 5, 8.7, dev)[:, None]; g = g + torch.randn(n, 1, device=dev) * 2.5 * torch.exp(-0.5 * ((torch.log(f.clamp(min=30))[None] - c) / U(n, 0.15, 0.6, dev)[:, None]) ** 2)
    hp = U(n, 40, 250, dev)[:, None]; lp = U(n, 4500, 12000, dev)[:, None]
    return (g - 10 * torch.log10(1 + (hp / f[None].clamp(min=20)) ** 4) - 10 * torch.log10(1 + (f[None] / lp) ** 8)) / 8.686


def spectral(x, u2, dev, eq=True):
    """formants moved by exp(u2) (smooth envelope, pitch kept) and a random, sometimes changing, microphone curve"""
    n, hop = 1024, 256; w = torch.hann_window(n, device=dev); X = torch.stft(x, n, hop, n, w, return_complex=True); B, K, T = X.shape
    A = torch.log(X.abs() + 1e-5); q = torch.arange(n, device=dev); q = torch.minimum(q, n - q)[None]; qc = U(B, 22, 42, dev)[:, None]; lif = torch.clamp((qc + 6 - q) / 6, 0, 1)[:, :, None]; V = A; E = None
    for _ in range(5): E = torch.fft.rfft(torch.fft.irfft(V, n, dim=1) * lif, dim=1).real; V = torch.maximum(A, E)
    k = torch.arange(K, device=dev)[None] * torch.exp(-u2)[:, None]; k = k.clamp(max=K - 1.001); i = k.long(); fr = (k - i)[:, :, None]; ix = i[:, :, None].expand(-1, -1, T)
    G = torch.gather(E, 1, ix) * (1 - fr) + torch.gather(E, 1, ix + 1) * fr - E; G = G.clamp(-4, 4) * (u2 != 0)[:, None, None]
    if eq:
        f = torch.arange(K, device=dev) * SR / n; a, b = eq_curve(B, f, dev), eq_curve(B, f, dev); t = torch.arange(T, device=dev)[None] * hop / SR
        m = torch.sigmoid((t - U(B, 0, T * hop / SR, dev)[:, None]) / U(B, 0.1, 1.5, dev)[:, None]) * (torch.rand(B, 1, device=dev) < 0.35); on = (torch.rand(B, 1, 1, device=dev) < 0.85)
        G = G + (a[:, :, None] * (1 - m[:, None]) + b[:, :, None] * m[:, None]) * on
    return torch.istft(X * torch.exp(G), n, hop, n, w, length=x.shape[1])


def rms(x): return x.pow(2).mean(1, keepdim=True).sqrt() + 1e-6


def room_noise(x, dev):
    B, N = x.shape
    if torch.rand(()) < 0.5:
        L = 4800; t = torch.arange(L, device=dev) / SR; h = torch.randn(B, L, device=dev) * 10 ** (-3 * t[None] / U(B, 0.1, 0.5, dev)[:, None]); h[:, 0] = 0; h = h / h.norm(dim=1, keepdim=True) * 10 ** (-U(B, 0, 18, dev)[:, None] / 20); h[:, 0] = 1
        h = torch.where(torch.rand(B, 1, device=dev) < 0.6, h, torch.eye(1, L, device=dev)); M = N + L; x = torch.fft.irfft(torch.fft.rfft(x, M) * torch.fft.rfft(h, M), M)[:, :N]
    f = torch.fft.rfftfreq(N, 1 / SR).to(dev).clamp(min=50); s = -U(B, 0, 8, dev)[:, None]
    z = torch.fft.irfft(torch.fft.rfft(torch.randn(B, N, device=dev)) * 10 ** (s * torch.log2(f / 1000) / 20), N)
    x2 = x + z / rms(z) * rms(x) * 10 ** (-U(B, 2, 50, dev)[:, None] / 20)
    if torch.rand(()) < 0.4: b = x.roll(1, 0) + x.roll(2, 0) + x.roll(3, 0); x2 = x2 + b / rms(b) * rms(x) * 10 ** (-U(B, 10, 40, dev)[:, None] / 20)
    return x2 / rms(x2) * 0.05


def draw_change(n, dev, amax=0.18):
    """a = the formant change (the label), u1 = the part done by speed (moves pitch and tempo too), u2 = the rest, by envelope"""
    a = U(n, -amax, amax, dev); kind = torch.rand(n, device=dev); u1 = U(n, -0.27, 0.27, dev); u1 = torch.where(kind < 0.35, a, u1); u1 = torch.where(kind > 0.85, torch.zeros_like(a), u1)
    u1 = torch.clamp(u1, a - 0.3, a + 0.3); return a, u1, a - u1


# ---- second round: what people do is not one uniform change ---------------------------------------------------------------
# A real high voice (EARS) raises F1 by ~15 % and F2-F4 by 1-3 %. Here the part below ~1 kHz moves by lo and the part above
# ~1.7 kHz by hi; the label is the change of the mean of ln F1, ln F2, ln F3 = lo / 3 + 2 hi / 3. Pitch moves from -6 to +13
# semitones with the formants where they are, with or without the tempo.
def envelope(X, n, order=None):
    """log spectral envelope per frame by linear prediction (a cepstral one leaves half of every formant behind)"""
    B, K, T = X.shape; order = order or int(torch.randint(16, 23, ()).item()); f = torch.arange(K, device=X.device) * math.pi / (K - 1)
    pre = (1.0 + 0.94 ** 2 - 2 * 0.94 * torch.cos(f))[None, :, None]; P = X.abs().double() ** 2 * pre
    r = torch.fft.irfft(P, n, dim=1)[:, :order + 1] * torch.exp(-0.5 * (2 * math.pi * 30 / SR * torch.arange(order + 1, device=X.device)) ** 2)[None, :, None]; r[:, 0] = r[:, 0] * 1.0001 + 1e-9
    A = torch.zeros(B, order + 1, T, device=X.device, dtype=torch.double); A[:, 0] = 1; e = r[:, 0].clone()
    for i in range(1, order + 1):   # Levinson-Durbin, all frames at once
        k = -(A[:, :i] * r[:, 1:i + 1].flip(1)).sum(1) / e; A[:, 1:i + 1] = A[:, 1:i + 1] + k[:, None] * A[:, :i].flip(1); e = e * (1 - k * k)
    H = torch.fft.rfft(A, n, dim=1).abs(); return (0.5 * torch.log(e)[:, None] - torch.log(H + 1e-9) - 0.5 * torch.log(pre)).float().clamp(min=-11)


def stretch(X, rate, T, n, hop):
    """phase vocoder, one rate per item: (B, K, T0) -> (B, K, T) frames read at rate"""
    B, K, T0 = X.shape; t = (torch.arange(T, device=X.device)[None] * rate[:, None]).clamp(max=T0 - 2.001); i = t.long(); fr = (t - i)[:, None]; ix = i[:, None].expand(-1, K, -1)
    a, b = torch.gather(X, 2, ix), torch.gather(X, 2, ix + 1); adv = torch.linspace(0, math.pi * hop, K, device=X.device)[None, :, None]; d = torch.angle(b) - torch.angle(a) - adv; d = d - 2 * math.pi * torch.round(d / (2 * math.pi)) + adv
    ph = torch.cumsum(torch.cat([torch.angle(a[:, :, :1]), d[:, :, :-1]], 2), 2); return torch.polar(a.abs() * (1 - fr) + b.abs() * fr, ph)


def render(x, lo, hi, r, keep, N):
    """x (B, >= 2.2 N): formants moved by lo / hi (ln), pitch by r, tempo kept where keep else moved with the pitch; (B, N)"""
    dev, n, hop = x.device, 1024, 256; w = torch.hann_window(n, device=dev); X = torch.stft(x, n, hop, n, w, return_complex=True); E = envelope(X, n); B, K, T0 = X.shape; L = int(2.2 * N) // hop * hop
    ex = torch.stft(torch.istft(X * torch.exp(-E), n, hop, n, w, length=x.shape[1]), n, hop, n, w, return_complex=True)
    ex = torch.istft(stretch(ex, torch.where(keep, 1 / r, torch.ones_like(r)), L // hop + 1, n, hop), n, hop, n, w, length=L)
    Y = torch.stft(resample(ex, r, N), n, hop, n, w, return_complex=True); T = Y.shape[2]
    t = (torch.arange(T, device=dev)[None] * torch.where(keep, torch.ones_like(r), r)[:, None]).clamp(max=T0 - 1.001); i = t.long(); f = (t - i)[:, None]; ix = i[:, None].expand(-1, K, -1); Et = torch.gather(E, 2, ix) * (1 - f) + torch.gather(E, 2, (ix + 1)) * f
    k = torch.arange(K, device=dev).float(); m = torch.clamp((torch.log(k.clamp(min=1) * SR / n) - math.log(950)) / math.log(1700 / 950), 0, 1)[None]; a = lo[:, None] * (1 - m) + hi[:, None] * m
    s = (k[None] * torch.exp(-a)).clamp(max=K - 1.001); i = s.long(); f = (s - i)[:, :, None]; ix = i[:, :, None].expand(-1, -1, T); return torch.istft(Y * torch.exp(torch.gather(Et, 1, ix) * (1 - f) + torch.gather(Et, 1, ix + 1) * f), n, hop, n, w, length=N)


def draw2(n, dev, amax=0.18):
    """lo, hi, r (pitch), pure (the change done by speed alone: exact and uniform), keep (tempo kept)"""
    hi = U(n, -amax, amax, dev); e = torch.randn(n, device=dev) * 0.09 * (torch.rand(n, device=dev) < 0.6); lo = (hi + e).clamp(-0.28, 0.28); pure = torch.rand(n, device=dev) < 0.3; lo = torch.where(pure, hi, lo)
    r = torch.where(torch.rand(n, device=dev) < 0.6, U(n, -0.3, 0.35, dev), U(n, 0.2, 0.75, dev)); r = torch.exp(torch.where(pure, hi, r)); return lo, hi, r, pure, torch.rand(n, device=dev) < 0.65


def label2(lo, hi): return lo / 3 + 2 * hi / 3


def make2(x, lo, hi, r, pure, keep, N):
    y = render(x, lo, hi, r, keep, N); p = resample(x, torch.where(pure, r, torch.ones_like(r)), N); y = y / rms(y) * rms(p); return torch.where(pure[:, None], p, y)
