"""twins.py -- speech rebuilt from known formants: the same sentence with any formant, pitch or tempo change made exactly, to measure what the training sound's movers really do.

  t = Twin(x, F, W, voiced, f0)          a stretch of real speech (N,), its tracks (4, T) and pitch (T,), 10 ms frames; the melody, loudness and formants of the twin are read off it
  y = t.sound(d, r, c, n)                (len(d), n) samples: formants x exp(d), pitch x exp(r), tempo x exp(c), over a floor of white noise. The two resonances above F4 stay where they are, as they do for the mover
  d, rest = t.fit(z, d0, r, c)           the formant changes whose exact twin is nearest to the sound z in the network's own input (all four free)

Pulse by pulse: every pulse rings through six resonators as they stand at its moment.
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, torch
from formants import SR, resonator
from model import Front

M = 2048
HANN = np.hanning(11)[1:-1] / np.hanning(11).sum()


class Twin:
    front = None

    def __init__(s, x, F, W, voiced, f0, dev="cuda", seed=0):
        T = F.shape[1]; s.dev, s.T, s.seed = dev, T, seed; s.F = np.exp(np.array([np.convolve(np.pad(np.log(v), 4, "edge"), HANN, "valid") for v in F.astype(float)])); m = s.F.mean(1, keepdims=True)
        s.W = np.array([[70.], [100.], [140.], [220.]]) * (s.F / m) ** .5; s.high = np.array([[m[3, 0] * 1.28], [m[3, 0] * 1.55]]); s.f0 = np.where(voiced[:T] > 0, f0[:T], 0.); s.pitch = float(np.median(s.f0[s.f0 > 0]))
        g = np.sqrt(np.convolve(x.astype(float) ** 2, np.ones(400) / 400, "same")[::160][:T]); s.gain = np.pad(g, (0, T - len(g))); s.scale = 1.; s.scale = .05 / float(s.sound([[0] * 4], n=(T - 2) * 160).pow(2).mean().sqrt())
        if Twin.front is None: Twin.front = Front().to(dev)

    def frames(s, c, n): return np.minimum((np.arange(n // 160 + 1) * math.exp(c)).astype(int), s.T - 1)

    def sound(s, d, r=0., c=0., n=80000, floor=3e-4):
        k = s.frames(c, n); f0, g = s.f0[k] * math.exp(r), s.gain[k]; rng = np.random.default_rng(s.seed); at = []; t = 0.
        while t < n / SR - .01:
            j = int(t * 100)
            if f0[j] > 0: at.append(t); t += 1 / (f0[j] * math.exp(.008 * rng.standard_normal()))
            else: t += .005
        at = np.array(at) * SR; j = k[(at / 160).astype(int)]; T_ = lambda q: torch.tensor(q, dtype=torch.float32, device=s.dev); start = np.floor(at).astype(int); z1 = torch.exp(-1j * math.pi * torch.arange(M // 2 + 1, device=s.dev) / (M // 2)); rho = math.exp(-2 * math.pi * 100 / SR)
        shift = torch.exp(-1j * math.pi * torch.arange(M // 2 + 1, device=s.dev)[None] / (M // 2) * T_(at - start)[:, None]) * (1 - rho) / (1 - rho * z1) * T_(g[(at / 160).astype(int)])[:, None]; i = (torch.tensor(start, device=s.dev)[:, None] + torch.arange(M, device=s.dev)).view(-1); o = []
        for q in np.atleast_2d(np.asarray(d, float)):
            H = shift
            for a in range(4): H = H * resonator(z1, T_(s.F[a, j] * math.exp(q[a]))[None], T_(s.W[a, j] * math.exp(q[a]))[None])[0]
            for a in range(2): H = H * resonator(z1, torch.full((1, len(j)), min(7800., float(s.high[a, 0])), device=s.dev), torch.full((1, len(j)), (250., 350.)[a], device=s.dev))[0]
            o.append(torch.zeros(n + M, device=s.dev).index_add_(0, i, torch.fft.irfft(H, M).reshape(-1))[:n])
        return torch.stack(o) * s.scale + floor * torch.randn(1, n, device=s.dev, generator=torch.Generator(s.dev).manual_seed(s.seed))

    def fit(s, z, d0, r=0., c=0., rounds=3, h=.04):
        """z (N,) at the twin's own level. Gauss-Newton; the twin is made again at every estimate"""
        n = len(z); k = s.frames(c, n)[:n // 160]; v = s.f0[k] > 0; v = torch.tensor(v & np.r_[v[:3], v[:-3]], device=s.dev); look = lambda y: Twin.front(y)[:, 0][:, :, v]; y = lambda e: s.sound(e, r, c, n); d = np.array(d0, float); Z = look(z[None])[0]
        A = look(y([d] + [d + h * np.eye(4)[a] for a in range(4)])); J = ((A[1:] - A[:1]) / h).reshape(4, -1).T; f = A[0]
        for _ in range(rounds): d = np.clip(d + np.clip(torch.linalg.lstsq(J, (Z - f).reshape(-1, 1)).solution[:, 0].cpu().numpy(), -.15, .15), -.5, .5); f = look(y([d]))[0]
        return d, float((Z - f).pow(2).mean().sqrt())
