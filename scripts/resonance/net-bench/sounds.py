"""sounds.py -- what the bench does to a voice (torch, 16 kHz, (B, N) in and out). Everything here is a TEST; the training sound is made elsewhere (../net).

Simulators that are not part of the repository (creak.py, suppress.py, cheapmic.py, real.py) are found through --sim=<dir>,<dir>.
"""
import math, os, sys
import numpy as np, torch

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "desktop"))
from net import envelope      # linear-prediction envelope per frame

SR = 16000
db = lambda v: 10 ** (v / 20)


def unit(x, level=0.05):
    x = torch.nan_to_num(x)
    return x * level / (x.pow(2).mean(1, keepdim=True).sqrt() + 1e-9)


def bandpower(x, lo, hi):
    X = torch.fft.rfft(x)
    f = torch.fft.rfftfreq(x.shape[1], 1 / SR).to(x.device)
    return (X.abs() ** 2 * ((f >= lo) & (f < hi))).sum(1, keepdim=True) / x.shape[1]


def noise(x, snr, lo=800, hi=5000, slope=-5.0, gen=None):
    """room noise (slope dB per octave), snr dB under the voice's band lo..hi"""
    f = torch.fft.rfftfreq(x.shape[1], 1 / SR).to(x.device).clamp(min=50)
    z = torch.fft.irfft(torch.fft.rfft(torch.randn(x.shape, device=x.device, generator=gen)) * db(slope * torch.log2(f / 1000)), x.shape[1])
    return x + z * torch.sqrt(bandpower(x, lo, hi) / bandpower(z, lo, hi)) * db(-snr)


def curve(points, n, dev):
    """a microphone curve, dB straight in log frequency between (Hz, dB) points"""
    f = torch.fft.rfftfreq(n, 1 / SR).numpy()
    g = np.interp(np.log(np.maximum(f, 20)), np.log([p[0] for p in points]), [p[1] for p in points])
    return torch.tensor(10 ** (g / 20), dtype=torch.float32, device=dev)


def through(x, points):
    return x if points is None else torch.fft.irfft(torch.fft.rfft(x) * curve(points, x.shape[1], x.device), x.shape[1])


THIN = [(20, -40), (150, -18), (600, 0), (1200, 4), (2000, 12), (3300, 12), (4500, -4), (8000, -12)]
MICS = {"flat": None, "thin lows": [(20, -40), (150, -18), (500, 0), (8000, 0)], "presence": [(20, 0), (1000, 0), (2000, 12), (3500, 12), (5000, 0), (8000, 0)], "thin + presence": THIN,
        "roll-off": [(20, 0), (3000, 0), (4000, -14), (5600, -30), (8000, -45)], "dull": [(20, 0), (500, 0), (8000, -30)]}


def tilt(x, d, f0):
    """d dB per octave steeper from the fundamental (B,) to 5 kHz"""
    f = torch.fft.rfftfreq(x.shape[1], 1 / SR).to(x.device)[None]
    g = -d * torch.log2(torch.minimum(torch.maximum(f, f0[:, None]), torch.full_like(f, 5000.0)) / f0[:, None])
    return torch.fft.irfft(torch.fft.rfft(x) * db(g), x.shape[1])


N_, H_ = 1024, 256


def spectrum(x):
    return torch.stft(x, N_, H_, N_, torch.hann_window(N_, device=x.device), return_complex=True)


def back(X, n):
    return torch.istft(X, N_, H_, N_, torch.hann_window(N_, device=X.device), length=n)


def freqs(dev):
    return torch.arange(N_ // 2 + 1, device=dev) * SR / N_


def frames(track, T):
    """(B, steps of 20 ms) -> (B, T) at the frames of `spectrum`"""
    k = (torch.arange(T, device=track.device) * H_ / 320).round().long().clamp(max=track.shape[1] - 1)
    return track[:, k]


def above(f0, k, width, T, dev):
    """1 above (k) x the fundamental, 0 below, soft edge; f0 (B,) or (B, steps); -> (B, K, T)"""
    f = freqs(dev).clamp(min=30)[None, :, None]
    e = (f0[:, None] if f0.dim() == 1 else frames(f0, T)) * (k if not torch.is_tensor(k) else k[:, None])
    return torch.sigmoid(torch.log(f / e[:, None]) / width)


def shelf(x, f0, down, k=2.5):
    """a light source: everything above k x the fundamental `down` dB lower"""
    X = spectrum(x)
    d = down[:, None, None] if torch.is_tensor(down) else down
    return back(X * db(-d * above(f0, k, 0.06, X.shape[2], x.device)), x.shape[1])


def air(x, up, hnr, gen=None):
    """breath through the same throat: noise with the voice's own envelope where up (B, K, T) or (K,) is 1, hnr dB under the voice there"""
    X = spectrum(x)
    up = up[None, :, None] if up.dim() == 1 else up
    Z = spectrum(torch.randn(x.shape, device=x.device, generator=gen)) * torch.exp(envelope(X, N_, 18)) * up
    g = torch.sqrt((X.abs() ** 2 * up).sum((1, 2)) / ((Z.abs() ** 2).sum((1, 2)) + 1e-9)) * db(-hnr)
    return back(X + Z * g[:, None, None], x.shape[1])


def breathy(x, f0, gen=None):
    f = freqs(x.device).clamp(min=30)
    return air(shelf(x, f0, 12.0), torch.sigmoid(torch.log(f / 1000.0) / 0.12), 3.0, gen)


def creak(x, seed, style="mix", CK=None):
    CK = CK or __import__("creak")
    y = unit(x)
    v, f = (q.cpu().numpy() for q in CK.voicing(y))
    rg = np.random.default_rng(seed)
    P, sh = CK.stack([CK.draw(v[j], f[j], rg, style) for j in range(len(x))], x.device)
    z = CK.creak_batch(y, P, sh, torch.Generator(x.device).manual_seed(seed))[0]
    return torch.where(torch.isfinite(z).all(1)[:, None], z, y)


def damage(x, kind, strength, seed, loud=0.0, offset=0):
    """simulated damage at 16 kHz, one draw per row; rows keep their draw when the batch is cut differently (offset = index of the first row)"""
    SP = __import__("suppress")
    P = SP.draw(offset + len(x), kind, strength, seed, 0.0)
    P = {k: v[offset:] for k, v in P.items()}
    P["snr"] = torch.where(P["snr"] < 90, (P["snr"] + torch.as_tensor(loud, dtype=torch.float32)).clamp(max=80), P["snr"])
    return SP.damage_batch(x, SR, params=P, seed=seed + offset)


def suppressor(x, name, seed, loud, offset=0, tmp=None):
    """the webcam front end without its suppressor, then a real program: rnnoise | webrtc | afftdn | dfn3 (48 kHz, 16 bit)"""
    import subprocess, real
    from scipy.signal import resample_poly
    SP = __import__("suppress")
    P = SP.draw(offset + len(x), "webcam", 1.0, seed, 0.0)
    P = {k: v[offset:].clone() for k, v in P.items()}
    P["snr"] = P["snr"] + torch.as_tensor(loud, dtype=torch.float32)
    P["ns"][:] = 0; P["gate"][:] = -99; P["level"][:] = -26
    y = torch.from_numpy(resample_poly(x.cpu().numpy().astype(float), 3, 1, axis=1).astype(np.float32)).to(x.device)
    y = SP.damage_batch(y, 48000, params=P, seed=seed + offset).cpu().numpy()
    if name == "dfn3":
        a = []
        for i, v in enumerate(y):
            v.astype("<f4").tofile(f"{tmp}/{seed}-{offset + i}.in")
            a += [f"{tmp}/{seed}-{offset + i}.in", f"{tmp}/{seed}-{offset + i}.out"]
        subprocess.run(["node", os.path.join(os.path.dirname(real.__file__), "dfn3.mjs"), *a], check=True)
        o = np.stack([np.fromfile(q, "<f4")[:y.shape[1]] for q in a[1::2]])
        [os.remove(q) for q in a]
    else:
        fn = dict(rnnoise=real.rnnoise, webrtc=real.webrtc, afftdn=lambda v: np.roll(real.ff(v, "afftdn=nr=40:nf=-45:tn=1"), -1200))[name]
        o = np.stack([fn(v) for v in y])
    o = resample_poly(np.round(o.astype(float) * 32768) / 32768, 1, 3, axis=1)[:, :x.shape[1]]
    return torch.from_numpy(o.astype(np.float32)).to(x.device)


def condition(x, name, f0, seed, loud, offset=0, tmp=None):
    """one condition of the live set. f0 (B, steps): the pitch each moment has, for the sources that hang on it; loud (B,): dB the voice is louder than the deep ones (real suppressors)"""
    g = torch.Generator(x.device).manual_seed(1000 * seed + offset)
    med = f0.median(1).values
    y = {"clean": lambda: x, "room": lambda: noise(x, 10, 50, 8000, gen=g), "thin": lambda: through(noise(x, 15, 50, 8000, gen=g), THIN), "tilt": lambda: tilt(x, 8.0, med), "breathy": lambda: breathy(x, f0, g),
         "creak": lambda: creak(x, seed + offset), "webcam": lambda: damage(x, "webcam", 1.0, seed, 0.0, offset), "codec": lambda: damage(x, "codec", 1.0, seed, 0.0, offset),
         "rnnoise": lambda: suppressor(x, "rnnoise", seed, loud, offset, tmp), "webrtc": lambda: suppressor(x, "webrtc", seed, loud, offset, tmp)}
    return unit(y[name]() if name in y else noise(shelf(x, f0, 18.0), float(name[5:]), gen=g))
