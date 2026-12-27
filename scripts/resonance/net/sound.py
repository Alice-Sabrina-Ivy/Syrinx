"""sound.py -- the training sound of the resonance network (measurements/resonance-net-prereg-2026-12-21.md, sections 6 and 12), on the GPU.

  plan = draw_versions(f0, rng)                 numpy: what happens to each row, and its label
  y = render(x, F, W, plan, creak)              clean speech -> one version of a voice: formants moved one by one, then together, pitch and tempo drawn anew, the source changed
  x, second, here, gap = use(SP, a, b, passes)  two versions of the same reader -> what a microphone hears: a switch between them, stretches without the user, room, microphone, damage

A label is the change of .15 ln F1 + .25 ln F2 + .30 ln F3 + .30 ln F4 that render() really makes; nothing after the moves changes it. Pitch and tempo are drawn on their own in 80 % of the rows, so they
say almost nothing about the label.
Round 4 (section 19): draw_versions(balanced=True) and render(new=True) = size moves that balance the reader's pitch, and the pitch step of pitchstep.py. Without them everything is as N3 was trained. The creak and damage simulators are not part of this repository (part of their settings was fitted to the user's own recordings, kept outside it): simulators(dirs) imports them.
"""
import importlib, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "desktop"))
import numpy as np, torch
import torch.nn.functional as F_
from net import envelope, eq_curve, resample, rms, stretch
from formants import SR, ask_for, exchange

STEP = 320
SPARE = 4096                                     # samples a version needs beyond 1.25 x its length: the fastest tempo is exp(.2)
W4 = np.array((.15, .25, .30, .30))
REMADE = .006                                    # what remake() adds to the weighted reading (mean over 24 readers)
REMADE_NEW = .0055                               # the same for pitchstep.remake() (64 held-out readers, final pitch x .5 to x 2: +.1 to +.8 %, slope on ln pitch -.2 %)
PLAIN, PARTIALS, BREATH, AIRY, CREAK = range(5)
SOURCES = (("partials", .08), ("breath", .14), ("airy", .08), ("creak", .20))      # shares; the rest keep their own source
# Damage trained on and its shares. "twice" = two ordinary kinds in a row. cheapmic.py refuses the simulated webcam and the mixtures that may hold it.
DAMAGE = dict(wiener=.22, rnn=.18, gate=.08, lowcut=.10, agc=.07, codec=.12, twice=.08, cheapmic=.15); ORDINARY = ("lowcut", "wiener", "rnn", "agc", "gate", "codec"); DAMAGED = .45


def simulators(dirs):
    """imports creak.py, suppress.py and cheapmic.py from the folders in dirs (comma-separated)"""
    sys.path[:0] = [d for d in dirs.split(",") if d]; return tuple(importlib.import_module(k) for k in ("creak", "suppress", "cheapmic"))


# ---- decisions, on the CPU --------------------------------------------------------------------------------------------
def shares(light=1.):
    """share of each source, plain first; light = 2: light and breathy voices twice as often, at the cost of plain ones"""
    q = np.array([p * (light if k != "creak" else 1) for k, p in SOURCES]); return np.r_[1 - q.sum(), q]


def draw_versions(f0, rng, creak=True, remade=.8, light=1., balanced=False, bigger=1., same=None, high=0., equal=None):
    """f0 (n,): median pitch. -> dict of arrays: s all formants together, e (n, 4) each one's own (both ln, as achieved), r pitch, c tempo beyond the speed-up of s (ln), own = pitch and tempo
    drawn on their own, f2 = final pitch, tilt (dB per octave), source, label.
    balanced: deep voices are mostly made smaller, high ones larger, so that the pitch a voice had says nothing about the right value; 10 % of the rows keep their pitch. bigger: the formants' own moves times this.
    same (n,): True where the row is the same passage as the row before it (another version of it): then both get the same final tempo and a drawn pitch.
    high: share of rows whose final pitch is drawn from 230-470 Hz instead; never creaky.
    equal (n,): True where the row gets the size move of the row before it, both with a drawn pitch: the two differ in their single formants, final pitch, source and passage, and showed the same pitch before the pitch step"""
    remade = .9 if balanced else remade; n = len(f0); f0 = np.asarray(f0, float); u = lambda a, b: rng.uniform(a, b, n)
    s = u(-.18, .18); e = rng.standard_normal((n, 4)) * (.08, .05, .05, .05) * (rng.random(n) < .75)[:, None]; k = rng.random(n)
    one = np.zeros((n, 4)); one[np.arange(n), rng.integers(0, 4, n)] = u(-.15, .15); e = np.where((k < .15)[:, None], one, e)                          # 15 %: one formant alone
    big = u(-.3, .3); e[:, 0] = np.where(k > .85, big, e[:, 0]); s = np.where(k > .925, 0., s)                                                          # 15 %: a large change of F1, half of them with the rest still
    most = np.stack([np.where(f0 > 150, .20, .30), np.full(n, .16), np.full(n, .14), np.full(n, .14)], 1); e = np.clip(e, -most, most)
    own = rng.random(n) < remade; final = u(math.log(70), math.log(330)); end = u(-.2, .2)
    if same is not None: own = own | same | np.r_[same[1:], False]; k = np.flatnonzero(same); end[k] = end[k - 1]
    if equal is not None: own = own | equal | np.r_[equal[1:], False]
    if balanced: L = np.log(f0) - 5.04; e = np.clip(e * bigger, -most, most); s = np.where(own, np.clip(-.35 * L + u(-.2, .2), -.33, .40), np.clip(-.20 * L + u(-.06, .06), -.24, .24))
    if equal is not None: k = np.flatnonzero(equal); s[k] = s[k - 1]
    top, limit = .8, 420.
    if high: up = rng.random(n) < high; final = np.where(up, u(math.log(230), math.log(470)), final); top, limit = np.where(up, .86, .8), np.where(up, 480., 420.)      # .86: remake() has 2.4 times the length to read from
    f1 = f0 * np.exp(s); r = np.clip(final - np.log(f1), -.75, top); r = np.where(own, np.clip(r, np.log(55 / f1), np.log(limit / f1)), 0.); c = np.where(own, end - s, 0.)
    share = np.cumsum(np.r_[0, shares(light)[1:]]); q = rng.random(n); src = np.where(q < share[-1], np.searchsorted(share, q, "right"), PLAIN)
    if not creak: src = np.where(src == CREAK, PLAIN, src)
    if high: src = np.where((src == CREAK) & up & own, PLAIN, src)
    return dict(s=s, e=e, r=r, c=c, own=own, f0=f0, f2=f1 * np.exp(r), tilt=np.where(rng.random(n) < .5, u(-4, 10), 0.), source=src, label=s + e @ W4 + (REMADE_NEW if balanced else REMADE) * own)


def unclipped(plan):
    """rows whose final pitch would have been the same draw for every size of the voice: draw_versions() keeps the pitch step within limits that move with the size, so over all rows of ONE reader a larger size goes with a higher
    pitch (+1.1 to +1.6 % per 100 -> 230 Hz), which a loss on differences within a reader would teach. The pitch BEFORE the step still goes with the size here; pairs of equal size (draw_versions) have neither"""
    k = np.log(plan["f2"] / plan["f0"]); return plan["own"] & (k > -.35) & (k < .47) & (plan["f2"] > 82) & (plan["f2"] < 300)


def draw_creak(CK, x, plan, j, n, rng):
    """creak.py's plan for row j: voicing and pitch are measured on the reader's own sound x (int16) and read at the version's tempo, times its pitch change. n: samples of the version"""
    v = torch.from_numpy(x.astype(np.float32))[None]; v = v / v.pow(2).mean().sqrt().clamp(min=1.) * .05; voiced, f = CK.voicing(v); T = n // 160 + 1
    i = np.minimum(np.rint(np.arange(T) * math.exp(plan["s"][j] + plan["c"][j])).astype(int), voiced.shape[1] - 1)
    return CK.draw(voiced[0].numpy()[i], f[0].numpy()[i] * math.exp(plan["s"][j] + plan["r"][j]), rng, "mix")


def draw_damage(CM, n, rng, damaged=DAMAGED):
    """which of n rows are damaged and how: [(rows, parameters, seed), ...] for damage(), the second for the rows damaged twice; and the kinds drawn"""
    names = list(DAMAGE); kinds = [names[k] for k in rng.choice(len(names), n, p=np.array(list(DAMAGE.values())) / sum(DAMAGE.values()))]; rows = np.flatnonzero(rng.random(n) < damaged); kinds = [kinds[i] for i in rows]; out = []; strength = rng.uniform(.3, 1.4, len(rows))
    pair = [rng.permutation(len(ORDINARY))[:2] for _ in rows]; twice = [j for j, k in enumerate(kinds) if k == "twice"]; seed = lambda: int(rng.integers(2 ** 31))
    if len(rows): q = seed(); out.append((rows, CM.draw_train(len(rows), torch.tensor(strength * np.where([k == "twice" for k in kinds], .7, 1.), dtype=torch.float32), q, [ORDINARY[pair[j][0]] if k == "twice" else k for j, k in enumerate(kinds)])[0], q))
    if twice: q = seed(); out.append((rows[twice], CM.draw_train(len(twice), torch.tensor(strength[twice] * .7, dtype=torch.float32), q, [ORDINARY[pair[j][1]] for j in twice])[0], q))
    return out, [f"{ORDINARY[pair[j][0]]}+{ORDINARY[pair[j][1]]}" if k == "twice" else k for j, k in enumerate(kinds)]


# ---- helpers ----------------------------------------------------------------------------------------------------------
def db(v): return 10 ** (v / 20)
def U(n, a, b, dev): return torch.rand(n, device=dev) * (b - a) + a
def chance(n, p, dev): return torch.rand(n, device=dev) < p
def freqs(n, dev): return torch.arange(n // 2 + 1, device=dev) * SR / n


class Pieces:
    """short-time spectra: 64 ms Hann windows every 16 ms"""
    n, hop = 1024, 256
    def __init__(s, dev): s.w = torch.hann_window(s.n, device=dev); s.f = freqs(s.n, dev)
    def to(s, x): return torch.stft(x, s.n, s.hop, s.n, s.w, return_complex=True)
    def back(s, X, N): return torch.istft(X, s.n, s.hop, s.n, s.w, length=N)


# ---- one version of a voice -------------------------------------------------------------------------------------------
def remake(x, r, c, N):
    """pitch times r and tempo times c, formants kept. x (B, >= N max(c) + 2048) -> (B, N). The source is taken out of its envelope, stretched, read at another speed and put back.
    Reading it more slowly leaves nothing above 8 kHz x r: that part is refilled with the source's own band .4-1 fc, moved up by .6 fc (without it F4 reads 20 % low at r = .5)"""
    dev = x.device; P = Pieces(dev); n, hop = P.n, P.hop; X = P.to(x); E = envelope(X, n); B, K, T0 = X.shape; L = int(2.4 * N) // hop * hop
    src = P.back(stretch(P.to(P.back(X * torch.exp(-E), x.shape[1])), c / r, L // hop + 1, n, hop), L); src = resample(src, r, N); Y = P.to(src); T = Y.shape[2]
    fc = (7400 * r).clamp(max=7400.)[:, None]; t = torch.arange(N, device=dev)[None] / SR; up = P.to(2 * src * torch.cos(2 * math.pi * .6 * fc * t)); m = (torch.sigmoid((P.f[None] - fc) / 40.) * (r < .85)[:, None])[:, :, None]; Y = Y * (1 - m) + up * m
    t = (torch.arange(T, device=dev)[None] * c[:, None]).clamp(max=T0 - 1.001); i = t.long(); a = (t - i)[:, None]; i = i[:, None].expand(-1, K, -1); return P.back(Y * torch.exp(torch.gather(E, 2, i) * (1 - a) + torch.gather(E, 2, i + 1) * a), N)


def tilt(x, d, f0):
    """d dB per octave steeper from the fundamental to 5 kHz"""
    f = torch.fft.rfftfreq(x.shape[1], 1 / SR).to(x.device)[None]; return torch.fft.irfft(torch.fft.rfft(x) * db(-d[:, None] * torch.log2(torch.minimum(torch.maximum(f, f0[:, None]), torch.full_like(f, 5000.)) / f0[:, None])), x.shape[1])


def above(f, corner, width):
    """0 below the corner, 1 above; (B, K, 1)"""
    return torch.sigmoid(torch.log(f.clamp(min=30)[None] / corner[:, None]) / width)[:, :, None]


def partials(x, f0):
    """one to three strong partials: everything above them falls by 6-24 dB"""
    B, dev = len(x), x.device; P = Pieces(dev); k = torch.randint(1, 4, (B,), device=dev) + .5; return P.back(P.to(x) * db(-U(B, 6, 24, dev)[:, None, None] * above(P.f, k * f0, .06)), x.shape[1])


def breath(x, f0):
    """air through the same throat above a corner, from 5 dB over to 15 dB under the voice there, which itself falls by 0-18 dB"""
    B, dev = len(x), x.device; P = Pieces(dev); X = P.to(x); up = above(P.f, torch.exp(U(B, math.log(500), math.log(2500), dev)), .12); Z = P.to(torch.randn_like(x)) * torch.exp(envelope(X, P.n, 18)) * up
    g = torch.sqrt((X.abs() ** 2 * up).sum((1, 2)) / ((Z.abs() ** 2).sum((1, 2)) + 1e-9)) * db(-U(B, -5, 15, dev)); return P.back(X * db(-U(B, 0, 18, dev)[:, None, None] * up) + Z * g[:, None, None], x.shape[1])


def airy(x, f0):
    """both at once: one to three strong partials, the rest 12-24 dB down, and air 0-12 dB OVER what is left of them there"""
    B, dev = len(x), x.device; P = Pieces(dev); X = P.to(x); up = above(P.f, (torch.randint(1, 4, (B,), device=dev) + .5) * f0, U(B, .05, .35, dev)[:, None]); V = X * db(-U(B, 12, 24, dev)[:, None, None] * up); Z = P.to(torch.randn_like(x)) * torch.exp(envelope(X, P.n, 18)) * up
    g = torch.sqrt(((V.abs() * up) ** 2).sum((1, 2)) / ((Z.abs() ** 2).sum((1, 2)) + 1e-9)) * db(U(B, 0, 12, dev)); return P.back(V + Z * g[:, None, None], x.shape[1])


def dress(x, f0, light=1.):
    """the source of an exactly known voice (exact.py) changed as render() does it: tilt in half of the rows, strong partials, breath or both at their shares"""
    B, dev = len(x), x.device; q = np.cumsum(shares(light)[1:4]); t = U(B, -4, 10, dev) * chance(B, .5, dev); x = tilt(x, t, f0); u = torch.rand(B, device=dev)
    for k, change in enumerate((partials, breath, airy)):
        i = torch.nonzero((u < q[k]) & (u >= (q[k - 1] if k else 0.)))[:, 0]
        if len(i): x[i] = change(x[i], f0[i])
    return x / rms(x) * .05


def step_of(): import pitchstep; return pitchstep.remake


@torch.no_grad()
def render(x, F, W, plan, N, creak=None, new=False):
    """x (B, 1.25 N + SPARE) clean, F, W (B, 4, T) its tracks; plan: draw_versions(); creak: (creak.py, its stacked plan and shape for the rows with source CREAK) -> (B, N), rms .05"""
    dev = x.device; g = lambda k: torch.as_tensor(plan[k], dtype=torch.float32, device=dev); rows = lambda m: torch.as_tensor(np.flatnonzero(m), device=dev); f2 = g("f2"); s = g("s")
    y = exchange(x / rms(x) * .05, F, W, ask_for(g("e"), g("f0"))); y = resample(F_.pad(y, (0, 64)), torch.exp(s), int((1.75 if new else 1.47) * N) + 2112); z = y[:, :N].clone()      # a move of -.33 with the slowest reading takes e^.53 = 1.70 times the length
    if plan["own"].any(): i = rows(plan["own"]); p = (step_of() if new else remake)(y[i], torch.exp(g("r")[i]), torch.exp(g("c")[i]), N); z[i] = p / rms(p) * rms(z[i])
    if plan["tilt"].any(): i = rows(plan["tilt"] != 0); z[i] = tilt(z[i], g("tilt")[i], f2[i])
    for k, change in ((PARTIALS, partials), (BREATH, breath), (AIRY, airy)):
        if (plan["source"] == k).any(): i = rows(plan["source"] == k); z[i] = change(z[i], f2[i])
    if creak is not None:
        CK, P, shape = creak; i = rows(plan["source"] == CREAK); v = z[i] / rms(z[i]) * .05; q = CK.creak_batch(v, P, shape)[0]; z[i] = torch.where(torch.isfinite(q).all(1)[:, None], q, v)
    z = torch.nan_to_num(z); return z / rms(z) * .05


# ---- what the microphone hears ----------------------------------------------------------------------------------------
def household(B, N, dev):
    """made-up sounds, rms 1: bursts of coloured noise, or a hum or whine of a few steady partials"""
    f = torch.fft.rfftfreq(N, 1 / SR).to(dev).clamp(min=50); o = torch.log2(f / 1000)[None]; q = torch.fft.irfft(torch.fft.rfft(torch.randn(B, N, device=dev)) * db(U(B, -9, 3, dev)[:, None] * o - 12 * (o - torch.log2(U(B, 1, 6, dev))[:, None]).clamp(min=0)), N)
    a = torch.rand(B, N // 1600 + 2, device=dev) ** torch.exp(U(B, 0, 3, dev))[:, None]; q = q * F_.interpolate(a[:, None], size=N, mode="linear")[:, 0]; t = torch.arange(N, device=dev)[None] / SR; f0 = U(B, 60, 900, dev)[:, None]
    hum = sum(torch.sin(2 * math.pi * k * f0 * t) / k for k in range(1, 5)); o = torch.where(chance(B, .3, dev)[:, None], hum, q); return o / rms(o)


def absent(x, p=.2):
    """a stretch of 1.5-4 s without the user (a quarter of them from the very start): only the room, household sounds or another voice, 8-25 dB under the user's.
    -> x; here (B, T): 1 where the user speaks, with 0.2 s of hold; gap (B, T): the stretch"""
    B, N = x.shape; dev = x.device; E = F_.avg_pool1d((x ** 2)[:, None], STEP, STEP); E = F_.max_pool1d(F_.pad(E, (10, 0)), 11, 1)[:, 0]; here = (E > torch.quantile(E, .9, dim=1, keepdim=True) * 10 ** -2.5).float(); t = torch.arange(N, device=dev)[None] / SR
    first = chance(B, .25, dev)[:, None]; a = torch.where(first, -1., U(B, 1.5, 5, dev)[:, None]); b = a + U(B, 1.5, 4, dev)[:, None] + first; m = ((t - a) / .05).clamp(0, 1) * ((b - t) / .05).clamp(0, 1) * chance(B, p, dev)[:, None]
    k = torch.rand(B, device=dev)[:, None]; other = x.roll(1, 0); other = torch.where(k < .7, household(B, N, dev), other / rms(other)) * db(-U(B, 8, 25, dev))[:, None] * rms(x) * (k >= .4)
    gap = m[:, STEP - 1::STEP] > .5; return x * (1 - m) + other * m, here * ~gap, gap


def band_power(x, lo, hi): f = torch.fft.rfftfreq(x.shape[1], 1 / SR).to(x.device); return (torch.fft.rfft(x).abs() ** 2 * ((f >= lo) & (f < hi))).sum(1, keepdim=True) / x.shape[1]


def room(x):
    """other voices (20 %), echo (35 %) and room noise; 65 % of the noise is set against the voice's upper part (800-5000 Hz, -4 to +30 dB), the rest against the whole (2-50 dB)"""
    B, N = x.shape; dev = x.device; b = x.roll(1, 0) + x.roll(2, 0) + x.roll(3, 0); x = x + b / rms(b) * rms(x) * db(-U(B, 10, 40, dev))[:, None] * chance(B, .2, dev)[:, None]
    L = 4800; h = torch.randn(B, L, device=dev) * 10 ** (-3 * torch.arange(L, device=dev)[None] / SR / U(B, .1, .6, dev)[:, None]); h[:, 0] = 0; h = h / h.norm(dim=1, keepdim=True) * db(-U(B, 0, 18, dev))[:, None] * chance(B, .35, dev)[:, None]; h[:, 0] = 1; M = 2 ** math.ceil(math.log2(N + L)); x = torch.fft.irfft(torch.fft.rfft(x, M) * torch.fft.rfft(h, M), M)[:, :N]
    f = torch.fft.rfftfreq(N, 1 / SR).to(dev).clamp(min=50); z = torch.fft.irfft(torch.fft.rfft(torch.randn(B, N, device=dev)) * db(-U(B, 0, 8, dev)[:, None] * torch.log2(f / 1000)), N)
    return x + z * torch.where(chance(B, .65, dev)[:, None], torch.sqrt(band_power(x, 800, 5000) / band_power(z, 800, 5000).clamp(min=1e-12)) * db(-U(B, -4, 30, dev))[:, None], rms(x) / rms(z) * db(-U(B, 2, 50, dev))[:, None])


def microphone(x, dull=0.):
    """a random curve on 85 %, a change to a second one on 25 %; a quarter thin (low cut at 100-300 Hz) with a peak of 4-12 dB at 1.5-4 kHz; 15 % roll off from 2.5-4 kHz; then the device's own noise.
    dull: share of rows that fall by 8-30 dB per octave from 1-2.5 kHz on, with a background 15-45 dB under the voice that does not fall with them: F3 and F4 are faint or gone"""
    B, N = x.shape; dev = x.device; P = Pieces(dev); X = P.to(x); T = X.shape[2]; o = torch.log2(P.f.clamp(min=20))[None]; t = torch.arange(T, device=dev)[None] * P.hop / SR
    def curve():
        low = torch.exp(U(B, math.log(100), math.log(300), dev))[:, None]; peak = U(B, 4, 12, dev)[:, None] * torch.exp(-.5 * ((o - torch.log2(U(B, 1500, 4000, dev))[:, None]) / U(B, .3, .6, dev)[:, None]) ** 2)
        g = eq_curve(B, P.f, dev) * 8.686 + chance(B, .25, dev)[:, None] * (peak - 10 * torch.log10(1 + (low / P.f[None].clamp(min=20)) ** 4))
        return g - chance(B, .15, dev)[:, None] * U(B, 12, 40, dev)[:, None] * (o - torch.log2(U(B, 2500, 4000, dev))[:, None]).clamp(min=0)
    m = (torch.sigmoid((t - U(B, 0, N / SR, dev)[:, None]) / U(B, .1, 1.5, dev)[:, None]) * chance(B, .25, dev)[:, None])[:, None]; G = (curve()[:, :, None] * (1 - m) + curve()[:, :, None] * m) * chance(B, .85, dev)[:, None, None]
    y = P.back(X * db(G.clamp(-60, 40)), N) + torch.randn_like(x) * rms(x) * db(-U(B, 25, 60, dev))[:, None]
    if not dull: return y
    k = chance(B, dull, dev)[:, None]; fall = U(B, 8, 30, dev)[:, None] * (o - torch.log2(torch.exp(U(B, math.log(1000), math.log(2500), dev)))[:, None]).clamp(min=0)
    f = torch.fft.rfftfreq(N, 1 / SR).to(dev).clamp(min=50); z = torch.fft.irfft(torch.fft.rfft(torch.randn(B, N, device=dev)) * db(-U(B, 0, 6, dev)[:, None] * torch.log2(f / 1000)), N); q = P.back(P.to(y) * db(-fall.clamp(max=60))[:, :, None], N)
    return torch.where(k, q + z / rms(z) * rms(q) * db(-U(B, 15, 45, dev))[:, None], y)


def damage(SP, x, passes):
    """passes: draw_damage()'s. A row that comes back silent or not finite keeps its undamaged sound"""
    for rows, params, seed in passes: i = torch.as_tensor(rows, device=x.device); y = SP.damage_batch(x[i], SR, params=params, seed=seed); bad = ~torch.isfinite(y).all(1) | (y.abs().amax(1) < 1e-6); x[i] = torch.where(bad[:, None], x[i], y)
    return x


@torch.no_grad()
def use(SP, a, b, passes, switch=.3, without=.2, dull=0.):
    """a, b (B, N): two versions of the same readers -> x (B, N), rms .05; second (B, T): after a switch to b; here, gap (B, T): absent()'s. switch, without: shares of rows, one number or one per row; dull: microphone()"""
    B, N = a.shape; dev = a.device; t = torch.arange(N, device=dev)[None] / SR; at = U(B, 2, N / SR - 1.5, dev)[:, None]; w = ((t - at) / .02 + .5).clamp(0, 1) * chance(B, switch, dev)[:, None]
    x = a * (1 - w) + b * w * db(U(B, -8, 8, dev))[:, None]; second = w[:, STEP - 1::STEP] > .5; x, here, gap = absent(x, without); x = damage(SP, microphone(room(x), dull), passes)
    x = torch.nan_to_num(x); x = x / rms(x) * .05; q = 32768 * db(U(B, -56, -26, dev))[:, None] / .05; x = torch.where(chance(B, .5, dev)[:, None], torch.round(x * q) / q, x); return x, second, here, gap
