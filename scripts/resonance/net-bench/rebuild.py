"""rebuild.py -- speech rebuilt from known formant tracks, so that a formant change is exact: F and bandwidths times e^d, everything else the same."""
import math
import numpy as np, torch
from formants import best, smooth

SR = 16000


def response(F, B, f):
    """ln |H| of the cascade: two-pole resonators at F with bandwidths B (n, T), unit gain at 0 Hz; f (K,) -> (K, T)"""
    r = np.exp(-math.pi * np.asarray(B, float) / SR)[:, None]
    th = 2 * math.pi * np.asarray(F, float)[:, None] / SR
    w = 2 * math.pi * np.asarray(f, float)[None, :, None] / SR
    q = lambda a: 0.5 * np.log(np.maximum(1 - 2 * r * np.cos(w - a) + r * r, 1e-9))
    return (np.log(1 - 2 * r * np.cos(th) + r * r) - q(th) - q(-th)).sum(0)


class Model:
    """x (N,) clean speech, f0 = pitch every 10 ms -> formant tracks, gains"""

    def __init__(s, x, f0, dev="cuda"):
        xt = torch.from_numpy(np.asarray(x, np.float32))[None].to(dev)
        F, _, ok = best(xt)[:3]
        F = smooth(F, ok, 7)[0].cpu().numpy().astype(float)
        w = np.hanning(11)[1:-1]
        s.F = np.exp(np.array([np.convolve(np.pad(np.log(v), 4, "edge"), w / w.sum(), "valid") for v in F]))
        T = s.T = s.F.shape[1]
        s.f0 = np.pad(f0, (0, max(0, T - len(f0))))[:T]
        g = np.sqrt(np.convolve(np.asarray(x, float) ** 2, np.ones(400) / 400, "same")[::160][:T])
        s.g = np.pad(g, (0, T - len(g)))
        s.B = np.repeat(np.array([[70.0], [100.0], [140.0], [220.0]]), T, 1) * (s.F / s.F.mean(1, keepdims=True)) ** 0.5
        s.f5 = np.array([s.F[3].mean() * 1.28, s.F[3].mean() * 1.55])
        s.n = len(x)
        s.level = None

    def tracks(s, d, k=slice(None)):
        """F, B with two fixed upper resonances, moved by d (4,) or a number (then the upper two move as well)"""
        e = np.exp(np.broadcast_to(np.asarray(d, float), (4,)))[:, None]
        u = math.exp(float(d)) if np.ndim(d) == 0 else 1.0
        F, B = s.F[:, k] * e, s.B[:, k] * e
        n = F.shape[1]
        return np.concatenate([F, np.repeat(s.f5[:, None] * u, n, 1)]), np.concatenate([B, np.repeat([[250.0], [350.0]], n, 1)])

    def speak(s, d=0.0, seed=0, pitch=1.0):
        """pulse by pulse, each pulse through the resonators of its own moment"""
        M = 2048
        f = np.arange(M // 2 + 1) * SR / M
        rg = np.random.default_rng(seed)
        pt, t = [], 0.0
        while t < s.T / 100 - 0.15:
            k = int(t * 100)
            if s.f0[k] > 0:
                pt.append(t); t += 1 / (s.f0[k] * pitch * math.exp(0.008 * rg.normal()))
            else:
                t += 0.005
        pt = np.array(pt); k = (pt * 100).astype(int)
        F, B = s.tracks(d, k)
        y = np.zeros(s.T * 160 + M)
        src = -6 * np.log2(np.maximum(f, 60) / 100) / 8.686
        for a in range(0, len(k), 256):
            c = np.fft.irfft(response(F[:, a:a + 256], B[:, a:a + 256], f) + src[:, None], axis=0)
            c[1:M // 2] *= 2; c[M // 2 + 1:] = 0
            q = pt[a:a + 256] * SR; i0 = q.astype(int)
            h = np.fft.irfft(np.exp(np.fft.rfft(c, axis=0)) * np.exp(-2j * np.pi * f[:, None] / SR * (q - i0)[None]), axis=0)
            for j in range(h.shape[1]):
                y[i0[j]:i0[j] + M] += h[:, j] * s.g[k[a + j]]
        y = np.pad(y, (0, max(0, s.n - len(y))))[:s.n]
        s.level = s.level or 0.05 / np.sqrt(np.mean(y ** 2))
        return (y * s.level).astype(np.float32)

    def breath(s, d, n, hop, z):
        """spectrum (K, T) of noise z (its spectrum) through the same resonators, as loud as the voice of each moment"""
        T = z.shape[1]
        k = np.minimum((np.arange(T) * hop / 160).astype(int), s.T - 1)
        F, B = s.tracks(d, k)
        H = np.exp(response(F, B, np.arange(n // 2 + 1) * SR / n))
        return z * torch.as_tensor(H * (s.g[k] * (s.f0[k] > 0))[None], dtype=torch.float32, device=z.device)
