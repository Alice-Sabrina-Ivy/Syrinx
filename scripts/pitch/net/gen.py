"""gen.py -- training clips for the pitch network: 32 x 8 s at 16 kHz per shard, made on the GPU, with the rate of the vocal folds every 10 ms as the label.
  python -I gen.py --root=<LibriSpeech pack> --pack=<further pack> --labels=<labels.py's folder> --loader=<loader.py> --creak=<creak.py> --damage=<suppress.py> --mics=<cheapmic.py>
                   --real=<list.json,...> --speakers=<name,...> --noise=<noise pack> --out=<dir> [--first=0 --count=100 --seed=1 --only=<kind> --rich --clean --rough[=mixed] --fast --left --patience=20 --dev=cpu --even]      (--even=held | leaps | wide | turns | triple | high: one family of even.py, amendments 11 and 12; --only=none --none=<what>:<share>,..: other shares than usual of noise, hum, music, clicks and whisper among the clips without a voice; --even: the clips of even.py, long and even doubled voice and its counter-examples, instead of the usual ones; --left: the readers left out of training, for checks; --rough: creak as uneven as real creak, see rougher(); --share=<kind>:<share>,..: other shares than P; --fast: below-normal instead of idle priority; --beats: also store the times of the simulated
                   closures, for look_gen.py; --rich: recordings with a laryngograph mostly from their places with doubled or slow voice, as --even has them)
The simulators (creak.py: creaky voice with known pulses; suppress.py: bad microphones) are imported from their files and are not part of this folder. Which damage may be used is decided by
cheapmic.py's draw_train(): general kinds only, never one fitted to a recording (amendment 1 of the plan).

A clip, in this order: speech of one reader, evenly from five classes of pitch -> pitch moved over the whole range, formants moved on their own -> creak, or a held note, or a change of voice
-> light and soft voice (tilt from the fundamental on, breath) -> microphone curve, room -> noise, babble, a second talker, music, hum -> damaging microphone. 8 % have no voice at all.
Shard: <nnnnn>.wav.npy int16 (32, 128000), every clip at full scale (the trainer sets the level); <nnnnn>.lab.npz: cycle (Hz per 10 ms, 0 = no voice), wp and wv (weights of pitch and voice, 0..1),
aud (families of --even only: how audible the second pulses are, dB), irr (roughness), kind (creak.py's: 0 as recorded, 1 plain pulses, 2 doubled, 3 fry, 4 double pulses; 5 held note), meta (JSON, one entry per clip).
Weights are 0 where the sound does not hold what the label says: a weak pulse nobody can hear, a voice under the noise, a voice that the microphone took away."""
import json, math, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, torch
from common import *

SEC, B = 8, 32
N, T = SEC * SR, SEC * 100 + 1
CLASSES = (0, 95, 130, 165, 220, 9999)
SHARE = dict(ls=.35, cv22=.45, sm=.20)
# share of the clips; the last ones are independent of each other
P = dict(none=.08, real=.03, held=.06, switch=.06, move=.60, high=.05, creak=.45, soft_high=.30, soft_low=.10, mic=.85, room=.30, noise=.75, babble=.10, talker=.10, music=.05, hum=.20, click=.05, damage=.45)
LOW, HIGH = 24.0, 1100.0       # labels outside get no weight
AUDIBLE = -8.0                 # dB: a voice weaker than this against the noise in every band has no label


def lu(r, a, b, n=None): return np.exp(r.uniform(np.log(a), np.log(b), n))
def dbv(x): return 10 ** (np.asarray(x) / 20)


class Speech:
    """readers, their labels, and which one comes next"""
    def __init__(s, a, dev):
        s.sp = load(a["loader"]).Speech(a["root"], a["pack"], dev); d = a["labels"]; s.R = [r for r in json.load(open(d + "/readers.json")) if r["out"] == ("left" in a) and r["f0"] > 0 and r["n"] > 36 * SR]; s.tr = {k: np.load(f"{d}/{k}.npy", mmap_mode="r") for k in ("f0", "wp", "voice", "wv")}; g = {}
        for i, r in enumerate(s.R): c = np.searchsorted(CLASSES, r["f0"], side="right") - 1; x = r["sex"] or ("M" if r["f0"] < 155 else "F"); g.setdefault((c, x), {}).setdefault(r["src"], []).append(i)
        s.g = {k: v for k, v in g.items() if sum(map(len, v.values())) >= (1 if "left" in a else 8)}      # (class, sex) -> pack -> readers

    def draw(s, r, high=False):
        c = r.choice([3, 4]) if high else r.integers(0, 5); k = [q for q in s.g if q[0] == c]; q = s.g[k[r.integers(len(k))]]; n = [v for v in q if SHARE.get(v)]; p = np.array([SHARE[v] for v in n]); return s.R[r.choice(q[n[r.choice(len(n), p=p / p.sum())]])]

    def audio(s, rows, pos, n):
        return s.sp.seg(torch.tensor([r["k"] for r in rows]), n, torch.tensor(pos))

    def track(s, row, pos, t):
        """labels at the source times pos / SR + t (s): pitch along a logarithmic line between known values"""
        q = np.clip(pos / FR + np.asarray(t) * 100, 0, row["frames"] - 1.001); i = q.astype(int); u = q - i; at = row["at"]; lo, hi = at + i.min(), at + i.max() + 2; z = {k: np.asarray(v[lo:hi]) for k, v in s.tr.items()}; i = i + at - lo; j = i + (u > .5)
        a, b = z["f0"][i], z["f0"][i + 1]; both = (a > 0) & (b > 0); f = np.where(both, np.exp((1 - u) * np.log(np.maximum(a, 1)) + u * np.log(np.maximum(b, 1))), z["f0"][j]); return f, (f > 0).astype(float), z["voice"][j].astype(float), z["wv"][j].astype(float)


    def filled(s, row, pos, F):
        """pitch per 10 ms from there on with the gaps bridged, and voice"""
        i = row["at"] + pos // FR; f, v = (np.asarray(s.tr[k][i:min(i + F, row["at"] + row["frames"])], float) for k in ("f0", "voice")); k = np.flatnonzero(f > 0); return (np.exp(np.interp(np.arange(len(f)), k, np.log(f[k]))) if len(k) else np.full(len(f), row["f0"])), v


class Noise:
    """a pack of noise and music on disk (noise_pack.py)"""
    def __init__(s, path): s.x = np.memmap(path + "/noise.i16", np.int16, "r"); s.J = json.load(open(path + "/noise.json", encoding="utf8")); s.by = {k: [q for q in s.J if q["kind"] == k and q["train"]] for k in ("noise", "music")}
    def get(s, r, kind):
        """8 s of one kind; short recordings are put one after the other. (samples, names)"""
        o, names = [], []
        while sum(map(len, o)) < N:
            q = s.by[kind][r.integers(len(s.by[kind]))]; n = min(q["n"], N); p = q["start"] + int(r.integers(0, q["n"] - n + 1)); v = np.asarray(s.x[p:p + n], np.float32); e = np.sqrt((v ** 2).mean()); names.append(q["file"])
            if e > 3: m = min(160, len(v) // 2); v[:m] *= np.linspace(0, 1, m); v[-m:] *= np.linspace(1, 0, m); o.append(v / e)
        return np.concatenate(o)[:N], names


# ---- sound -----------------------------------------------------------------------------------------------------------------
def rms(x, m=None):
    """(B, 1); m (B, T): over these frames only, where there are any"""
    if m is None: return x.pow(2).mean(1, keepdim=True).sqrt().clamp(min=1e-7)
    e = level(x); n = m.sum(1, keepdim=True); return torch.where(n > 5, (e * m).sum(1, keepdim=True) / n.clamp(min=1), x.pow(2).mean(1, keepdim=True)).sqrt().clamp(min=1e-7)


def level(x, half=320):
    """mean square in 40 ms around every 10 ms, (B, T)"""
    return torch.nn.functional.avg_pool1d(torch.nn.functional.pad(x[:, None] ** 2, (half, half)), 2 * half, FR)[:, 0, :T]


def unheard(y, V):
    """(B, T): moments called silent that may well be creak. labels.py's three methods all miss 64 % of real slow creak, 38 % of slow irregular and 32 % of irregular creak (AVID, 2,371 frames), and "no method hears a voice" used to mean "no
    voice" at full weight: the training speech itself then teaches that creak is silence. This rule, by level and colour alone, finds 80 % of that creak and 4 % of true silence: within 250 ms of voice, not 30 dB under the loud parts,
    at least 6 dB over the quietest tenth, 8 dB more below 1.2 than above 2.5 kHz. Such moments get no weight"""
    f = torch.fft.rfftfreq(2 * N, 1 / SR, device=y.device); X = torch.fft.rfft(y, 2 * N); db = lambda m: 10 * torch.log10(level(torch.fft.irfft(X * m, 2 * N)[:, :N], 200) + 1e-12); L = db(torch.ones_like(f)); near = torch.nn.functional.max_pool1d(V[:, None], 51, 1, 25)[:, 0] > 0
    return (V <= 0) & near & (L > torch.quantile(L, .95, dim=1, keepdim=True) - 30) & (L > torch.quantile(L, .1, dim=1, keepdim=True) + 6) & (db(1 / (1 + (f / 1200) ** 8)) > db(1 / (1 + (2500 / f.clamp(min=1)) ** 8)) + 8)


def by_frame(m):
    """10 ms track -> gain per sample"""
    return torch.nn.functional.interpolate(m[:, None], size=N + 1, mode="linear", align_corners=True)[:, 0, :N]


def minimum_phase(g, n):
    """gain in nepers on n // 2 + 1 frequencies -> causal response"""
    c = torch.fft.irfft(g.to(torch.complex64), n); c[:, 1:n // 2] *= 2; c[:, n // 2 + 1:] = 0; return torch.exp(torch.fft.rfft(c, n))


def apply(x, g, n=4096):
    """a causal filter given as gain in nepers (B, n // 2 + 1)"""
    h = torch.fft.irfft(minimum_phase(g.clamp(-9, 6), n), n)[:, :n // 2]; M = N + n; return torch.fft.irfft(torch.fft.rfft(x, M) * torch.fft.rfft(h, M), M)[:, :N]


GRAIN, STEP = 640, 320       # samples: 40 ms pieces every 20 ms


def places(f, v, r, rng):
    """which place of a sound each 20 ms step comes from when its tempo is divided by r and its pitch stays: the nearest one at which the voice is at the same point of its cycle as the step
    before left it. f: Hz per 10 ms without gaps, v: voice. Unvoiced pieces are moved at random instead, so that repeated noise does not buzz. -> samples (S,)"""
    S = int(r * N * 1.01) // STEP + 4; n = len(f) - 1; H = STEP / SR; ph = np.r_[0, np.cumsum(.005 * (f[1:] + f[:-1]))]; g = np.arange(n + 1); p = np.minimum(np.arange(S) * STEP / FR / r, n); fp = np.interp(p, g, f); out = np.r_[0, np.cumsum(.5 * H * (fp[1:] + fp[:-1]))]
    d = out - np.interp(p, g, ph); d -= np.round(d); q = p + 100 * d / fp; q = q + 100 * (np.interp(p, g, ph) + d - np.interp(q, g, ph)) / np.interp(q, g, f); q = np.where(np.interp(p, g, v) > .3, q, p + rng.uniform(-.5, .5, S)); return np.clip(q * FR, 0, n * FR)


def lay(e, q):
    """pieces of e (B, M) from the places q (B, S) laid over each other every 20 ms"""
    h = GRAIN // 2; E = torch.nn.functional.pad(e, (h, GRAIN)); i = q.round().long()[:, :, None] + torch.arange(GRAIN, device=e.device); g = E[torch.arange(len(e), device=e.device)[:, None, None], i.clamp(max=E.shape[1] - 1)] * torch.hann_window(GRAIN, device=e.device); L = (q.shape[1] - 1) * STEP + GRAIN
    return torch.nn.functional.fold(g.transpose(1, 2), (1, L), (1, GRAIN), stride=(1, STEP))[:, 0, 0, h:]


def move(x, lo, hi, r, keep, n, nt, q):
    """pitch by r, formants by lo / hi (ln, below 1 and above 1.7 kHz), tempo kept or moved with the pitch. Linear prediction takes the voice apart; its source is read at speed r.
    nt = scripts/resonance/desktop/net.py; q: places() of the clips that keep their tempo. Pulses stay pulses (a phase vocoder would smear them). -> sound (B, n) and where in x (s) each 10 ms of it comes from (B, T)"""
    dev, nf, hop = x.device, 1024, 256; w = torch.hann_window(nf, device=dev); X = torch.stft(x, nf, hop, nf, w, return_complex=True); E = nt.envelope(X, nf); BB, K, T0 = X.shape; ex = torch.istft(X * torch.exp(-E), nf, hop, nf, w, length=x.shape[1]); taps = 24     # resample() reads 24 samples ahead
    at = r[:, None] * torch.arange(n // FR + 1, device=dev) * FR + taps
    if keep.any():
        k = torch.nonzero(keep)[:, 0]; z = lay(ex[k], q); m = max(z.shape[1], ex.shape[1]); ex = torch.nn.functional.pad(ex, (0, m - ex.shape[1])); ex[k] = torch.nn.functional.pad(z, (0, m - z.shape[1])); s = (at[k] / STEP).clamp(max=q.shape[1] - 1.001); i = s.long(); u = s - i; v = at[k] - i * STEP; at[k] = torch.where(u < .5, torch.gather(q, 1, i) + v, torch.gather(q, 1, i + 1) + v - STEP)       # the piece that is louder there
    y = nt.resample(ex, r, n); Y = torch.stft(y, nf, hop, nf, w, return_complex=True); TT = Y.shape[2]; t = torch.nn.functional.interpolate(at[:, None], size=(at.shape[1] - 1) * FR // 32 + 1, mode="linear", align_corners=True)[:, 0, ::hop // 32][:, :TT] / hop
    t = t.clamp(0, T0 - 1.001); i = t.long(); f = (t - i)[:, None]; ix = i[:, None].expand(-1, K, -1); E = torch.gather(E, 2, ix) * (1 - f) + torch.gather(E, 2, ix + 1) * f
    k = torch.arange(K, device=dev).float(); m = torch.clamp((torch.log(k.clamp(min=1) * SR / nf) - math.log(950)) / math.log(1700 / 950), 0, 1)[None]; a = lo[:, None] * (1 - m) + hi[:, None] * m
    s = (k[None] * torch.exp(-a)).clamp(max=K - 1.001); i = s.long(); f = (s - i)[:, :, None]; ix = i[:, :, None].expand(-1, -1, TT); return torch.istft(Y * torch.exp(torch.gather(E, 1, ix) * (1 - f) + torch.gather(E, 1, ix + 1) * f), nf, hop, nf, w, length=n), at / SR


def coloured(r, n, dev, g):
    """n noises: slope -9..+1 dB per octave, half with a broad hump, some slowly swelling"""
    f = torch.fft.rfftfreq(N, 1 / SR, device=dev)[None].clamp(min=20); t = lambda v: torch.tensor(np.asarray(v), device=dev, dtype=torch.float32).reshape(n, 1); z = torch.fft.rfft(torch.randn(n, N, device=dev, generator=g))
    z = torch.fft.irfft(z * 10 ** ((t(r.uniform(-9, 1, n)) * torch.log2(f / 500) + t(r.uniform(0, 18, n) * (r.random(n) < .5)) * torch.exp(-(torch.log2(f / t(lu(r, 80, 3000, n))) / t(r.uniform(.2, 2, n))) ** 2)) / 20), N)
    am = torch.nn.functional.interpolate(torch.randn(n, 1, 33, device=dev, generator=g), size=N, mode="linear")[:, 0]; z = z * 10 ** (am * t(r.uniform(0, 6, n) * (r.random(n) < .4)) / 20); return z / rms(z)


def hum(r, dev):
    """mains, transformers, fans: 1-13 partials that stay within one cent (a voice never does), 1-3 sources"""
    t = torch.arange(N, device=dev, dtype=torch.float64) / SR; y = torch.zeros(N, device=dev); what = []
    for q in range(int(r.choice([1, 2, 3], p=[.75, .18, .07]))):
        f = float(r.choice([50, 60, 100, 120, lu(r, 45, 500)], p=[.15, .15, .1, .15, .45])); what.append(round(f, 1)); w = torch.nn.functional.interpolate(torch.tensor(r.uniform(-1, 1, (1, 1, int(r.integers(3, 40)))), device=dev), size=N, mode="linear")[0, 0] * r.uniform(0, 1) * .00058; ph = torch.cumsum(f * (1 + w), 0) / SR; z = torch.zeros(N, device=dev)
        for h in range(1, int(r.integers(2, 15))):
            if h * f < 7500: z = z + torch.sin(2 * math.pi * (h * ph + r.random())).float() * dbv(-r.uniform(0, 30))
        y = y + z / rms(z[None])[0] * dbv(-r.uniform(0, 12) * (q > 0))
    return y / rms(y[None])[0], what


def clicks(r, dev, n):
    """key presses, bumps, pops: short ringing pulses"""
    y = torch.zeros(N + 4000, device=dev); t = torch.arange(4000, device=dev) / SR
    for _ in range(n): p = int(r.integers(0, N)); z = sum(torch.sin(2 * math.pi * float(lu(r, 60, 5000)) * t + r.random() * 6) * torch.exp(-t / float(lu(r, .001, .04))) * r.random() for _ in range(int(r.integers(1, 5)))); y[p:p + 4000] += z * float(lu(r, .1, 1))
    return y[:N]


def held(r, dev, cr, tract, g):
    """one held note: a short stretch of a vocal tract (log magnitude, 513) kept still, pulses at a moving rate. -> sound (N,) at rms 1 while it sounds, Hz per 10 ms (0 = silent), what"""
    t = torch.arange(N, device=dev, dtype=torch.float64) / SR; TT = np.arange(T) * .01; high = r.random() < .12; f0 = float(lu(r, 380, 900) if high else lu(r, 60, 480)); notes = []; p = r.uniform(0, 1.2); total = r.uniform(2, 7)
    k = int(r.choice([1, 2, 3], p=[.6, .25, .15]))
    for i in range(k): d = total / k * r.uniform(.8, 1.2); notes.append((p, min(p + d, SEC - .05))); p += d + r.uniform(.05, .8)
    notes = [(a, b) for a, b in notes if b - a > .3]; l = np.zeros(T); lv = np.zeros(T); knots = lambda n, s: np.interp(TT, np.linspace(0, SEC, n), r.normal(0, s, n))
    l += knots(9, r.uniform(0, 40)) + r.uniform(-60, 60) * TT / SEC; vib = r.uniform(0, 100) * (r.random() < .6); rate = r.uniform(3, 8) if r.random() < .8 else r.uniform(.3, 3); l += vib * np.sin(2 * np.pi * np.cumsum(rate * (1 + knots(12, .08))) * .01 + r.uniform(0, 6)) * np.clip((TT - r.uniform(0, 2)) * 2, 0, 1)
    b = np.convolve(r.normal(0, 1, T + 60), np.hanning(14), "same")[30:30 + T]; wob = float(lu(r, 3, 15)); l += b / b.std() * wob       # the slow unsteadiness every voice has, the same for all partials
    for a, b in notes:
        l[(TT >= a - .05) & (TT <= b + .05)] += r.choice([0, 0, r.uniform(-700, 700)]) if k > 1 else 0
        if r.random() < .3: c, w = r.uniform(a, b), lu(r, .08, 2.5); l += r.uniform(-1200, 1200) * np.clip((TT - c) / w, 0, 1)
        up, dn = lu(r, .01, .2), lu(r, .02, .3); lv = np.maximum(lv, np.clip((TT - a) / up, 0, 1) * np.clip((b - TT) / dn, 0, 1))
    f = np.clip(f0 * 2 ** (l / 1200), 45, 1050); F0 = torch.nn.functional.interpolate(torch.tensor(np.log(f), device=dev)[None, None], size=N + 1, mode="linear", align_corners=True)[0, 0, :N].exp(); jit = torch.nn.functional.interpolate(torch.randn(1, 1, N // 80, device=dev, generator=g, dtype=torch.float64), size=N, mode="linear")[0, 0] * float(lu(r, .0005, .006)); ph = 2 * math.pi * torch.cumsum(F0 * (1 + jit), 0) / SR
    e = torch.zeros(N, device=dev); tilt = r.uniform(-6, 5)
    for h in range(1, min(140, int(7600 / f.min())) + 1): e = e + torch.cos(h * ph).float() * h ** (tilt / 6.02) * (h * F0 < 7600)
    e = e / rms(e[None])[0] + torch.randn(N, device=dev, generator=g) * dbv(-lu(r, 8, 45)); H = cr.minphase(tract[None])[0]; h = torch.fft.irfft(H, 1024); y = torch.fft.irfft(torch.fft.rfft(e, 2 * N) * torch.fft.rfft(h, 2 * N), 2 * N)[:N]; v = torch.tensor(lv * dbv(knots(9, r.uniform(0, 3))), device=dev, dtype=torch.float32)
    y = y / rms(y[None])[0] * by_frame(v[None])[0]; return y, np.where(lv > .06, f, 0), dict(f0=round(f0), vibrato=round(vib), wobble=round(wob, 1), notes=len(notes))


def rougher(pl, sh, r, steady=False):
    """--rough: a plan of creak.py made more like real creak. Measured on AVID's development half (in brackets: the simulator without this):
      slow and irregular creak runs at 32-105 pulses a second, 5-95 % (26-72); its rate moves by over 9 % per 10 ms in a quarter of the time (3 %); it lies 16-18 dB under the recording's loud parts (9-12); between
      its pulses the sound falls by 17-24 dB (13-15);  women's doubled voice mostly keeps its own rate, 126-263 (69-347, half of it under 130);  in doubled voice the first partial of the full rate is the strongest, 4-6 dB over
      the louder of the next three (3-14 dB under it): the simulated pulses had no smooth part, only the click of the closure.
    Doubled voice came in stretches of 0.15-1.2 s with ordinary voice between them, so the ordinary rate was always in the network's memory; now half of these clips are doubled throughout, the weak pulse mostly 0.2-0.6 of the strong one.
    steady (--rough=mixed, two clips in five): fry keeps the simulator's own slow and even rate; with uneven fry alone the network of round 2 showed even fry at twice its rate.
    So: fry up to three quarters of the usual rate, a rate that wanders, slides into and out of ordinary voice, quieter creak, less breath and echo, and a lift of the low partials up to about the voice's own rate."""
    if r.random() < .8: sh["shelf"], sh["lfc"] = float(r.uniform(-4, 22)), float(1.5 * np.median(pl["base"][pl["v"] > 0]) if (pl["v"] > 0).any() else 170)
    sh["asp"], sh["drr"] = float(r.uniform(-40, -8)), float(r.uniform(2, 22)); pl["drop"] = np.where(pl["kind"] == 2, pl["drop"] * 1.8, np.where(pl["kind"] > 2, pl["drop"] * 3, pl["drop"]))
    k, base, rate = pl["kind"], np.asarray(pl["base"], float), pl["rate"]; knots = lambda n, w, sd: np.interp(np.arange(n), np.linspace(0, n, max(2, round(n / w) + 1)), r.normal(0, sd, max(2, round(n / w) + 1)))
    for a, b in ((x, y) for q in ((2,) if steady else (2, 3, 4)) for x, y in np.flatnonzero(np.diff(np.r_[0, (k == q).astype(int), 0])).reshape(-1, 2)):
        n = b - a; m = float(np.median(base[a:b])); was = float(np.median(rate[a:b]))
        if k[a] == 2: rate[a:b] = (base[a:b] if was < .75 * m and r.random() < .67 else rate[a:b]) * np.exp(knots(n, 6, lu(r, .02, .2))); continue
        if k[a] == 4: rate[a:b] = np.clip(rate[a:b] * np.exp(knots(n, 7, lu(r, .05, .3))), 22, 60); continue
        l = np.log(lu(r, 28, np.clip(.75 * m, 50, 115))) + knots(n, 7, lu(r, .05, .45))
        for side, p in ((0, .5), (1, .35)):       # out of ordinary voice and back into it
            g = int(min(n, r.integers(3, 14)))
            if r.random() < p: u = np.linspace(0, 1, g); u = u if side == 0 else u[::-1]; j = slice(0, g) if side == 0 else slice(n - g, n); l[j] = u * l[j] + (1 - u) * np.log(m * r.uniform(.6, 1))
        rate[a:b] = np.clip(np.exp(l), 22, min(140, m)); pl["jit"][a:b] = lu(r, .06, .6); pl["shim"][a:b] = lu(r, .1, .6)


# ---- a batch ---------------------------------------------------------------------------------------------------------------
class Maker:
    def __init__(s, a, dev="cuda"):
        s.dev = dev; s.S = Speech(a, dev); s.cr = load(a["creak"]); s.dm = load(a["damage"], "suppress"); s.mics = load(a["mics"]); s.nt = load(a.get("render", os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "resonance", "desktop", "net.py")), "resonance_net"); s.noise = Noise(a["noise"]) if "noise" in a else None; s.only = a.get("only"); s.beats = "beats" in a; s.rough = a.get("rough"); s.real = []; s.ev = __import__("even").Even(s.cr, dev) if "even" in a else None
        if a.get("even", "1") != "1": __import__("even").family(a["even"])
        s.rich = "rich" in a; s.aud = a.get("even") in __import__("even").WEIGHED; s.none = {k: float(v) for k, v in (q.split(":") for q in a["none"].split(","))} if "none" in a else None
        if "clean" in a: P.update({k: 0 for k in ("none", "soft_high", "soft_low", "mic", "room", "noise", "babble", "talker", "music", "hum", "click", "damage")}); P.update(creak=float(a["clean"]) - 1)      # for checks: --clean leaves speech, moves, held notes, switches; --clean=1.5: creak on half
        if "share" in a: P.update({k: float(v) for k, v in (q.split(":") for q in a["share"].split(","))})
        if "real" in a:       # speech with a laryngograph: only the speakers named
            from scipy.signal import resample_poly
            for q in {q["id"]: q for f in a["real"].split(",") for q in json.load(open(f))}.values():
                if q["speaker"] in a["speakers"].split(",") and q["train_ok"] and q["split"] == "train": x = resample_poly(np.fromfile(q["file"], np.float32), 1, 3).astype(np.float32); s.real.append((q["id"], x, np.load(q["cycle"]), np.nan_to_num(np.load(q["file"][:-4] + ".irr.npy")), np.nan_to_num(np.load(q["file"][:-4] + ".kind.npy"))))


    def t(s, v): return torch.tensor(np.asarray(v), device=s.dev, dtype=torch.float32)

    @torch.no_grad()
    def batch(s, seed):
        r = np.random.default_rng([seed, 77]); g = torch.Generator(s.dev).manual_seed(seed); torch.manual_seed(seed); dev = s.dev; tt = np.arange(T) * .01; types = np.array(["none", "real", "held", "switch", "speech"]); q = [P["none"], P["real"] if s.real else 0, P["held"], P["switch"]]; kind = types[r.choice(5, B, p=q + [1 - sum(q)])]
        if s.only: kind[:] = s.only if s.only in types else "speech"
        if s.ev: kind = s.ev.layout()
        meta = [dict(type=str(k)) for k in kind]; is_ = lambda k: kind == k
        # ---- speech, pitch moved
        F_, WP, V, WV = (np.zeros((B, T)) for _ in range(4)); IR, KD = np.zeros((B, T)), np.zeros((B, T)); rows, pos, ratio, keep, lo, hi = [], [], np.ones(B), np.zeros(B, bool), np.zeros(B), np.zeros(B)
        def pick(i, row, other=None):
            """a place in a reader's recording and what is done to it"""
            u = r.random(); hi_ = other is None and is_high[i]; f = row["f0"]
            if other is not None: x = other * 2 ** (r.choice([-1, 1]) * (r.uniform(.8, 1.2) if r.random() < .5 else r.uniform(.25, 1.6))); x = x if 45 <= f * x <= 520 and .42 <= x <= 2.4 else other ** 2 / x; x = float(np.clip(x, .42, 2.4))
            elif hi_: x = float(np.clip(lu(r, 380, 900) / f, .42, 4))
            elif u < P["move"] or kind[i] == "switch": x = float(np.clip(lu(r, 45, 480) / f, .42, 2.4))
            else: x = 1.0
            k = bool(x > 2.1 or r.random() < .45) and x != 1; a = r.uniform(-.15, .15) * (x != 1); return x, k, a, float(np.clip(a + r.normal(0, .04) * (x != 1), -.18, .18))
        is_high = r.random(B) < P["high"]
        for i in range(B):
            row = s.S.draw(r, is_high[i]); ratio[i], keep[i], lo[i], hi[i] = pick(i, row); rows.append(row)
        def place(row, x, k): need = int((x if not k else 1) * N * 1.02) + 4096; return FR * int(r.integers(0, max(1, (row["n"] - max(need, int(2.3 * N))) // FR)))
        if s.ev: rows, ratio, keep, lo, hi = s.ev.voices(r, s.S)
        pos = [place(q, ratio[i], keep[i]) for i, q in enumerate(rows)] if not s.ev else s.ev.where(place, s.S, rows, ratio, keep)
        def make(rows, pos, x, k, a, b):
            """-> sound at 0.05 rms where there is voice, and its labels"""
            m = len(rows); n = int(2.3 * N); X = s.S.audio(rows, pos, n); y = X[:, :N].clone(); ch = np.flatnonzero(x != 1)
            at = np.tile(tt, (m, 1))
            if len(ch): j = torch.tensor(ch, device=dev); kc = ch[k[ch]]; Z = [places(*s.S.filled(rows[i], pos[i], n // FR), x[i], r) for i in kc]; S = max([len(z) for z in Z], default=0); y[j], q = move(X[j], s.t(a[ch]), s.t(b[ch]), s.t(x[ch]), torch.tensor(k[ch], device=dev), N, s.nt, s.t([np.r_[z, np.full(S - len(z), z[-1])] for z in Z]) if S else None); at[ch] = q.cpu().numpy()
            L = [s.S.track(rows[i], pos[i], at[i]) for i in range(m)]; f, wp, v, wv = (np.stack(z) for z in zip(*L)); wv = np.where(unheard(y, s.t(v)).cpu().numpy(), 0, wv); return y / rms(y, s.t(v)) * .05, f * x[:, None], wp, v, wv
        y, F_, WP, V, WV = make(rows, pos, ratio, keep, lo, hi)
        for i in range(B): meta[i].update(src=rows[i]["src"], speaker=str(rows[i]["speaker"])[:14], sex=rows[i]["sex"], at=round(pos[i] / SR, 2), ratio=round(float(ratio[i]), 3), keep=bool(keep[i]), usual=rows[i]["f0"])
        # ---- one reader changing voice
        w = np.flatnonzero(is_("switch"))
        if len(w):
            R2 = [rows[i] for i in w]; z = [pick(i, rows[i], ratio[i]) for i in w]; x2, k2, a2, b2 = (np.array(q) for q in zip(*z)); p2 = [place(q, x2[j], k2[j]) for j, q in enumerate(R2)]; y2, f2, wp2, v2, wv2 = make(R2, p2, x2, k2, a2, b2)
            for j, i in enumerate(w):
                src = [(y[i].clone(), F_[i].copy(), WP[i].copy(), V[i].copy(), WV[i].copy()), (y2[j], f2[j], wp2[j], v2[j], wv2[j])]; e = torch.quantile(level(y[i:i + 1]).sqrt()[0], .05); c, p, out, times = 1, int(100 * r.uniform(1.2, 4)), y[i].clone(), []
                while p < T - 60:
                    k0 = np.flatnonzero(src[1 - c][2][:p + 50] > 0) if not times else np.array([]); near = k0[(k0 > p - 50)] if len(k0) else k0; p = int(r.choice(near)) if len(near) and r.random() < .7 else p      # mostly out of the middle of a voiced sound
                    gap = 0 if r.random() < .3 else int(r.integers(1, 41)); a = min(T - 1, p + gap); q = np.flatnonzero((src[c][2] > 0) & (np.arange(T) < 300)); o = (int(r.choice(q)) if len(q) and r.random() < .7 else int(r.integers(0, 200))); n = min(T - a, T - o); times.append([round(p / 100, 2), gap * 10])
                    if n < 40: break
                    out[p * FR:a * FR] = torch.randn(max(0, min(N, a * FR) - p * FR), device=dev, generator=g) * e; m = min(N - a * FR, N - o * FR); out[a * FR:a * FR + m] = src[c][0][o * FR:o * FR + m]; out[a * FR + m:] = torch.randn(N - a * FR - m, device=dev, generator=g) * e
                    for A, k in ((F_, 1), (WP, 2), (V, 3), (WV, 4)): A[i, p:] = 0 if k < 4 else 1; A[i, a:a + n] = src[c][k][o:o + n]
                    for q in (p, a): WV[i, max(0, q - 1):q + 2] *= .2; WP[i, max(0, q - 1):q + 1] = 0
                    p, c = a + int(100 * r.uniform(1, 3.5)), 1 - c
                y[i] = out; meta[i].update(other=round(float(x2[j]), 3), switches=times)
        # ---- held notes
        for i in np.flatnonzero(is_("held")):
            H = s.cr.tract(y[i:i + 1], s.t([0.]), s.t([max(60., rows[i]["f0"] * ratio[i])]))[0]; k = np.flatnonzero((WP[i] > 0) & (level(y[i:i + 1]).sqrt()[0].cpu().numpy() > .03)); j = int((r.choice(k) if len(k) else 200) * .01 * SR / 128); z, f, what = held(r, dev, s.cr, H[max(0, j - 5):j + 5].mean(0), g)
            if r.random() < .5: on = s.t(np.convolve(f > 0, np.ones(5), "same") > 0)[None]; y[i] = y[i] * (1 - by_frame(on)[0]) + z * .05; m = f > 0; F_[i], WP[i], V[i], WV[i] = np.where(m, f, F_[i]), np.where(m, 1, WP[i]), np.where(m, 1, V[i]), np.where(m, 1, WV[i])      # out of running speech
            else: y[i] = z * .05; F_[i], WP[i], V[i], WV[i] = f, f > 0, f > 0, 1; what["alone"] = True
            d = np.flatnonzero(np.diff((f > 0).astype(int))); [WV.__setitem__((i, slice(max(0, q - 1), q + 3)), .2) for q in d]; KD[i] = 5 * (f > 0); meta[i].update(held=what)
        # ---- creak
        c = np.flatnonzero((r.random(B) < P["creak"]) & (is_("speech") | is_("switch")) & (V.sum(1) > 50) & ((WP > 0).sum(1) > 20)); al = np.zeros((B, T)); beats = np.zeros((0, 3), np.float32)
        if len(c):
            Q = []
            for i in c:
                k = WP[i] > 0; f = np.exp(np.interp(np.arange(T), np.flatnonzero(k), np.log(F_[i][k]))); style = str(r.choice(["doubled", "fry", "final", "low"], p=[.38, .30, .20, .12] if s.rough == "mixed" else [.45, .25, .18, .12] if s.rough else [.35, .25, .25, .15])); med = float(np.median(F_[i][k])); fix = dict(target=float(np.clip(med * lu(r, .7, 1.15), 55, 330))) if style == "doubled" and r.random() < (.75 if s.rough and med > 155 else .5) else {}
                if s.rough and style == "doubled" and r.random() < .5: fix.update(plain=.01, p_on=1, altmed=lu(r, .25, .55), target=lu(r, 75, 130) if r.random() < (.35 if med > 155 else .7) else float(np.clip(med * lu(r, .8, 1.15), 60, 330)))        # doubled from the first word to the last: no ordinary voice nearby tells the rate
                pl, sh = s.cr.draw(V[i] > 0, f, r, style, **fix); kk = pl["kind"]; pl["jit"] = np.where(kk >= 2, np.clip(pl["jit"] * lu(r, 1, 2.5), 0, .6), pl["jit"])
                for a, b in np.flatnonzero(np.diff(np.r_[0, (kk >= 3).astype(int), 0])).reshape(-1, 2):      # the first pulses of fry often come slower still
                    if r.random() < .4: n = min(b - a, int(r.integers(5, 21))); pl["rate"][a:a + n] = np.maximum(20, pl["rate"][a:a + n] / np.linspace(lu(r, 1, 1.7), 1, n))
                if s.rough: rougher(pl, sh, r, s.rough == "mixed" and r.random() < .4)
                Q.append((pl, sh)); meta[i].update(style=style, creak=[int((kk == v).sum()) for v in range(5)])
            j = torch.tensor(c, device=dev); PL, sh = s.cr.stack(Q, dev); z, o = s.cr.creak_batch(y[j], PL, sh, g); y[j] = z / rms(z, s.t(V[c])) * .05; o = {k: v.cpu().numpy() for k, v in o.items()}
            if s.beats: n, k = np.nonzero(o["ok"]); beats = np.stack([c[n], o["t"][n, k], o["amp"][n, k]], 1).astype(np.float32)
            for n, i in enumerate(c):
                kk = Q[n][0]["kind"]; m = kk > 0; k = o["known"][n] > 0; F_[i] = np.where(m, o["cycle"][n], F_[i]); IR[i] = o["irr"][n]; KD[i] = kk; gap = Q[n][0]["gap"]; pair = (kk == 4) & (gap > .55 * (1 / np.maximum(F_[i], 1) - gap)); weak = (kk == 2) & ((Q[n][0]["half"] > 0) | (o["second"][n] < .2)); al[i] = np.where(kk == 2, o["second"][n], 0)
                WP[i] = np.where(m, k & ~pair & ~weak & (F_[i] > 0), WP[i]); V[i] = np.where(m, F_[i] > 0, V[i]); WV[i] = np.where(m, k, WV[i])
        if s.ev: y, al, usual, beats = s.ev.sound(seed, g, y, rows, F_, WP, V, WV, IR, KD, meta)
        # ---- speech with a laryngograph
        for i in np.flatnonzero(is_("real")):
            nm, x, cy, ir, kd = s.real[r.integers(len(s.real))]; v = float(r.uniform(.85, 1.2)) if r.random() < .5 else 1.0; places_ = max(1, (len(x) - int(v * N) - 200) // FR); p = FR * (int(r.integers(0, places_)) if not (s.ev or s.rich) else max(r.integers(0, places_, 8 if r.random() < .67 else 1), key=lambda q: ((kd > 0) & (np.nan_to_num(cy) > 0))[q:q + 800].sum())); z = np.zeros(int(1.3 * N), np.float32); q = x[p:p + len(z)]; z[:len(q)] = q; z = s.t(z)[None]; y[i] = (s.nt.resample(z, s.t([v]), N) if v != 1 else z[:, :N])[0]; q = np.clip(np.round(p / FR + (tt * v + (.0015 if v != 1 else 0)) * 100).astype(int), 0, len(cy) - 1); f = cy[q]; no = np.isnan(f) | (np.round(p / FR + tt * v * 100) >= len(cy)); F_[i] = np.where(no, 0, f) * v; V[i] = F_[i] > 0; WP[i] = V[i]; WV[i] = ~no; IR[i], KD[i] = ir[q], np.array([0, 3, 3, 3, 2])[kd[q].astype(int)]; y[i] = y[i] / rms(y[i:i + 1], s.t(V[i:i + 1]))[0] * .05; meta[i] = dict(type="real", id=nm, at=p / SR, ratio=v)
        # ---- light and soft voice: tilt from the fundamental on, breath in place of the lost high partials
        med = np.array([np.median(f[f > 0]) if (f > 0).any() else 150 for f in F_]); med = np.where(usual > 0, usual, med) if s.ev else med; soft = r.random(B) < np.where(med > 150, P["soft_high"], P["soft_low"])
        if s.only == "soft": soft[:] = True
        voiced = s.t(V); f = torch.arange(2049, device=dev) * SR / 4096
        if soft.any():
            j = np.flatnonzero(soft); J = torch.tensor(j, device=dev); tl, br, dn = r.uniform(0, 12, len(j)), -r.uniform(3, 25, len(j)), r.uniform(5, 20, len(j)); z = apply(y[J], -s.t(tl)[:, None] * torch.log2((f[None] / s.t(med[j])[:, None]).clamp(min=1)) / 8.686); z = z / rms(z, voiced[J]) * .05
            b = s.cr.filt_frames(torch.randn(len(j), N, device=dev, generator=g), s.cr.minphase(s.cr.tract(y[J], s.t([0.] * len(j)), s.t(np.clip(med[j], 60, 400))))) * by_frame(voiced[J]); y[J] = (z + b / rms(b, voiced[J]) * .05 * s.t(dbv(br))[:, None]) * s.t(dbv(-dn))[:, None]; [meta[i].update(soft=[round(float(v), 1) for v in q]) for i, q in zip(j, zip(tl, br, dn))]
        # ---- microphone curve (some change on the way), room
        mic, room = r.random(B) < P["mic"], r.random(B) < P["room"]; peak = r.uniform(5, 15, B) * (r.random(B) < .25); low = r.uniform(5, 15, B) * (r.random(B) < .15); lf = torch.log2(f.clamp(min=20))[None]; o = lambda a, c, w: s.t(a)[:, None] * torch.exp(-.5 * ((lf - torch.log2(s.t(c)[:, None])) / s.t(w)[:, None]) ** 2) / 8.686
        G = [(s.nt.eq_curve(B, f, dev) + o(peak, lu(r, 2200, 5500, B), r.uniform(.3, .6, B)) + o(low, lu(r, 250, 900, B), r.uniform(.12, .3, B))) * s.t(mic)[:, None] for _ in range(2)]; ref = rms(y, voiced); m = torch.sigmoid((torch.arange(N, device=dev)[None] / SR - s.t(r.uniform(0, SEC, B))[:, None]) / s.t(r.uniform(.1, 1.5, B))[:, None]) * s.t(r.random(B) < .25)[:, None]; z = apply(y, G[0]) * (1 - m) + apply(y, G[1]) * m; y = torch.where(s.t(mic)[:, None] > 0, z / rms(z, voiced) * ref, y)
        j = np.flatnonzero(room)
        if len(j): J = torch.tensor(j, device=dev); t = torch.arange(int(.7 * SR), device=dev) / SR; h = torch.randn(len(j), len(t), device=dev, generator=g) * 10 ** (-3 * t[None] / s.t(lu(r, .1, .7, len(j)))[:, None]) * (t > .0015); h = h / h.norm(dim=1, keepdim=True) * s.t(dbv(-r.uniform(-2, 18, len(j))))[:, None]; h[:, 0] = 1; q = N + len(t); z = torch.fft.irfft(torch.fft.rfft(y[J], q) * torch.fft.rfft(h, q), q)[:, :N]; y[J] = z / rms(z, voiced[J]) * ref[J]
        # ---- no voice at all
        none = is_("none"); what = np.array(["noise", "hum", "music", "clicks", "whisper"]); what = what[r.choice(5, B, p=[s.none.get(k, 0) for k in what] if s.none else [.27, .33, .15 if s.noise else 0, .10, .15 if s.noise else .30] if s.rough == "mixed" else [.35, .25, .15 if s.noise else 0, .10, .15 if s.noise else .30])]; wh = np.flatnonzero(none & (what == "whisper")); talk = y.clone()
        if len(wh): J = torch.tensor(wh, device=dev); z = s.cr.filt_frames(torch.randn(len(wh), N, device=dev, generator=g), s.cr.minphase(s.cr.tract(y[J], s.t([0.] * len(wh)), s.t([150.] * len(wh))))); y[J] = z / rms(z) * .05
        F_[none], V[none], WP[none], WV[none], IR[none], KD[none], al[none] = 0, 0, 0, 1, 0, 0, 0; y = torch.where(s.t(none & (what != "whisper"))[:, None] > 0, 0 * y, y); [meta[i].update(none=str(what[i])) for i in np.flatnonzero(none)]; clean = y.clone(); add = torch.zeros_like(y); speech = ~none
        # ---- other sound; levels against a voice of ordinary loudness (rms .05), so that a soft voice has less over the noise
        on = np.where(none, what != "clicks", r.random(B) < P["noise"]); snr = np.where(none, r.uniform(0, 30, B), r.uniform(0, 45, B)); snr[none & (what == "noise")] = 0; n = coloured(r, B, dev, g)
        for i in np.flatnonzero(on):
            if s.noise and r.random() < .4: q, nm = s.noise.get(r, "noise"); n[i] = s.t(q); meta[i].update(noise=nm[0][-28:])
            meta[i].update(snr=round(float(snr[i])))
        add = add + n * .05 * s.t(on * dbv(-snr))[:, None]; hm = np.where(none, what == "hum", r.random(B) < P["hum"]); mu = np.where(none, what == "music", r.random(B) < P["music"]) & (s.noise is not None); cl = np.where(none, what == "clicks", r.random(B) < P["click"])
        for i in np.flatnonzero(hm): q, hz = hum(r, dev); d = r.uniform(-15, 15) if none[i] else r.uniform(0, 35); add[i] += q * .05 * dbv(-d); meta[i].update(hum=hz, hum_db=round(d))
        for i in np.flatnonzero(mu): q, nm = s.noise.get(r, "music"); d = r.uniform(0, 20) if none[i] else r.uniform(10, 30); add[i] += s.t(q) * .05 * dbv(-d); meta[i].update(music=nm[0][-28:], music_db=round(d))
        for i in np.flatnonzero(cl): add[i] += clicks(r, dev, int(r.integers(2, 25))) * float(lu(r, .02, .5)); meta[i].update(clicks=True)
        for i in np.flatnonzero(speech & (r.random(B) < P["babble"])): k = r.choice(np.delete(np.arange(B), i), int(r.integers(3, 7)), replace=False); z = sum(talk[q].roll(int(r.integers(N))) for q in k); d = r.uniform(10, 30); add[i] += z / rms(z[None])[0] * .05 * dbv(-d); WV[i] = np.where(V[i] > 0, WV[i], np.minimum(WV[i], .3)); meta[i].update(babble=round(d))
        for i in np.flatnonzero(speech & (r.random(B) < P["talker"])):
            k = [q for q in range(B) if q != i and (kind[q] == "speech" if not s.ev else kind[q] != "real" and q // 2 != i // 2)]
            if k: q = int(r.choice(k)); d = r.uniform(8, 25); add[i] += talk[q] / rms(talk[q:q + 1], voiced[q:q + 1])[0] * .05 * dbv(-d); WV[i] = np.where(V[i] > 0, WV[i], 0); meta[i].update(talker=round(d))
        # ---- what can still be heard: the voice against everything added, in the band where it stands out most
        fb = torch.fft.rfftfreq(2 * N, 1 / SR, device=dev); band = [(50, 200), (200, 800), (800, 2000), (2000, 4000)]; A, C = torch.fft.rfft(add, 2 * N), torch.fft.rfft(clean, 2 * N); up = lambda Z, a, b: level(torch.fft.irfft(Z * ((fb >= a) & (fb < b)), 2 * N)[:, :N])
        local = torch.stack([10 * torch.log10((up(C, *q) + 1e-11) / (up(A, *q) + 1e-11)) for q in band]).amax(0).cpu().numpy(); vo = V > 0; WP = np.where(vo & ((local < AUDIBLE) | ((al > 0) & (20 * np.log10(np.maximum(al, 1e-3)) + local < 0))), 0, WP); WV = np.where(vo & (local < AUDIBLE), 0, np.where(vo & (local < AUDIBLE + 5), .3 * WV, WV)); y = clean + add
        # ---- damaging microphones
        st = np.where(r.random(B) < P["damage"], r.uniform(.3, 1.5, B), 0); j = np.flatnonzero(st)
        if len(j):
            J = torch.tensor(j, device=dev); par, kinds = s.mics.draw_train(len(j), torch.tensor(st[j], dtype=torch.float32), seed); z = s.dm.damage_batch(y[J], SR, params=par, seed=seed); kd = s.dm.kept_db(y[J], z)[:, :T]; kd = torch.nn.functional.pad(kd, (0, T - kd.shape[1]), mode="replicate").cpu().numpy(); gone = (level(z, 160) == 0).cpu().numpy(); v = V[j] > 0; dead = v & ((kd < -30) | gone); weak = v & ~dead & (kd < -20)
            F_[j], V[j], WP[j], WV[j] = np.where(dead, 0, F_[j]), np.where(dead, 0, V[j]), np.where(dead | weak, 0, WP[j]), np.where(dead, .5, np.where(weak, 0, WV[j])); y[J] = z; [meta[i].update(damage=round(float(st[i]), 2), mic=kinds[n], dead=round(float(dead[n].mean()), 3)) for n, i in enumerate(j)]
        F_ = np.where(V > 0, F_, 0); out = (F_ > 0) & ((F_ < LOW) | (F_ > HIGH)); WP = np.where((F_ > 0) & ~out, WP, 0); y = torch.nan_to_num(y); pk = y.abs().amax(1, keepdim=True); w = (y / pk.clamp(min=1e-9) * .95 * 32767).round().to(torch.int16)
        # voice without a known pitch: the label says "voice" by a value of 1 Hz
        lab = np.where((V > 0) & (F_ <= 0), 1, F_); return w, dict(cycle=lab.astype(np.float32), wp=WP.astype(np.float16), wv=WV.astype(np.float16), irr=IR.astype(np.float16), kind=KD.astype(np.uint8), **(dict(aud=s.ev.aud.astype(np.float16)) if s.aud else {}), **(dict(beats=beats) if s.beats else {})), meta


def main():
    a = args(); polite(below="fast" in a); torch.set_num_threads(2); dev = a.get("dev", "cuda"); None if dev == "cpu" else torch.cuda.set_per_process_memory_fraction(float(a.get("gpu", 4)) / gpu()[1]); s = Maker(a, dev); os.makedirs(a["out"], exist_ok=True); G = Guard(patience=float(a.get("patience", 20))); k0, n = int(a.get("first", 0)), int(a.get("count", 100)); t0 = time.time(); made = 0
    for k in range(k0, k0 + n):
        p = f"{a['out']}/{k:05d}"
        if os.path.exists(p + ".lab.npz"): continue
        if made % 20 == 0 and disk_free(a["out"]) < float(a.get("disk", 40)): sys.exit("too little disk")
        G.wait(); w, lab, meta = s.batch(int(a.get("seed", 1)) * 1000000 + k); np.save(p + ".tmp.npy", w.cpu().numpy()); os.replace(p + ".tmp.npy", p + ".wav.npy"); np.savez(p + ".tmp.npz", meta=json.dumps(meta), **lab); os.replace(p + ".tmp.npz", p + ".lab.npz"); made += 1     # the labels last: they say that the shard is complete
        if made % 50 == 0: print(f"{k + 1 - k0} of {n}, {(time.time() - t0) / made:.2f} s each, GPU {torch.cuda.max_memory_allocated() / 1e9 if dev != "cpu" else 0:.1f} GB at most, waited {G.waited:.0f} s", flush=True)
    print("DONE", made, "shards", round(time.time() - t0), "s", flush=True)


if __name__ == "__main__": main()
