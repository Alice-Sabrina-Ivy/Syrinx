"""measure.py: what stands behind a word in a changed voice, counted against the truth (measurements/voice-shaper-word-ends-2026-12-30.md).
old() and places() look for the period within 6 % of the word's last one: an echo that still holds another pitch from earlier in the word is not counted. wide.py does that.
The truth of a recording made by sets.py: the clean voice, moved by the app, in the same room afterwards. All sounds 48 kHz; marks: the pulses of the recording; p: how far the pitch was moved, as a factor.

  old(y, marks, p)          the count the fault was found with, unchanged: ends with .15 s of pause behind them; 25 to 55 ms after the last pulse; does the old period repeat (over .5, and .15 more than the new one), at most 35 dB under the voice?
  places(y, marks, p)       the same question every 10 ms, from the last pulse to the next voice, .6 s at the most, in the gaps inside a sentence too; 60 to 600 Hz only, where nearly all of the fault lies -> for each end [(ms, how alike after the old period, after the new one, dB)]
  comb(y, end, T, p)        without any likeness: how far the old voice's partials stand over what lies between them and the new one's, 20 to 120 ms behind the end, dB; and the new one's
  far(B, truth, marks)      how far from the truth in the .3 s behind the ends: thirds of an octave from 80 to 500 Hz, 100 ms at a time, dB; and all of them up to 5 kHz, 10 ms at a time. B: bands()"""
import numpy as np
from scipy.signal import butter, resample_poly, sosfiltfilt
SR = 48000; bp = lambda a, b, n=4: butter(n, [a, b], "band", fs=SR, output="sos"); BL, BP = bp(60, 1500), bp(60, 600); dB = lambda v: 10 * np.log10(np.maximum(v, 1e-14))
load = lambda f: np.fromfile(f, "<f4").astype(float)
UNDER, ALIKE, MORE = -35, .5, .15                      # dB under the voice; how alike at least; so much more than the other period

def low(y, band=None):
    """the part that is looked at, and its level over 20 ms"""
    z = sosfiltfilt(BL if band is None else band, y); return z, np.convolve(z ** 2, np.ones(960) / 960, "same")
def voice(e, marks): return np.percentile(np.concatenate([e[int(l[0]):int(l[-1])] for l in marks]), 75)

def old(y, marks, p):
    z, e = low(y); loud = voice(e, marks); n = 0; lv = []
    for j, l in enumerate(marks):
        if len(l) < 9 or (j + 1 < len(marks) and marks[j + 1][0] - l[-1] < 7200) or l[-1] + 9000 > len(y): continue
        T = np.median(np.diff(l[-6:])); n += 1; hit = []
        def like(T0, c):
            w = int(1.5 * T); best = -1
            for lag in np.arange(.94, 1.061, .012) * T0:
                k = int(round(lag)); a = z[c - w // 2:c + w // 2 + w % 2]; b = z[c - w // 2 + k:c + w // 2 + w % 2 + k]; best = max(best, (a * b).sum() / np.sqrt((a * a).sum() * (b * b).sum() + 1e-20))
            return best
        for ms in (25, 35, 45, 55): c = int(l[-1] + ms * 48 + .75 * T); hit.append((like(T, c), like(T / p, c)))
        a, b = np.median(hit, 0); L = 10 * np.log10(e[int(l[-1] + 960):int(l[-1] + 3360)].max() / loud)
        if L > UNDER and a > ALIKE and a > b + MORE: lv.append(L)
    return n, len(lv), lv

FAR_S = .6
def places(y, marks, p, least=5):
    z, e = low(y, BP); loud = voice(e, marks); z = resample_poly(z, 1, 2); S = np.concatenate([[0], np.cumsum(z ** 2)]); R = SR // 2; out = []
    for j, l in enumerate(marks):
        if len(l) < least: continue
        T = float(np.median(np.diff(l[-6:]))) / 2; end = l[-1] / 2; stop = min(end + FAR_S * R, marks[j + 1][0] / 2 - .002 * R if j + 1 < len(marks) else np.inf, len(z) - 4); w = int(1.5 * T); q = []
        def like(T0, c):
            k = np.unique(np.round(np.arange(.94, 1.061, .01) * T0).astype(int)); a = np.round(c - (w + k) / 2).astype(int); ok = (a >= 0) & (a + k + w <= len(z))
            if not ok.any(): return -1.
            k, a = k[ok], a[ok]; i = np.arange(w); u, v = z[a[:, None] + i], z[a[:, None] + k[:, None] + i]; return float(((u * v).sum(1) / np.sqrt((S[a + w] - S[a]) * (S[a + k + w] - S[a + k]) + 1e-20)).max())
        c = end + .010 * R + 1.25 * T; reach = 1.25 * T * max(1, 1 / p)
        while c + reach < stop: q.append((round((c - end) / R * 1000), like(T, c), like(T / p, c), float(dB(e[min(len(e) - 1, int(2 * c))] / loud)))); c += .010 * R
        out.append(dict(end=float(l[-1]), T=2 * T, gap=float((stop - end) / R), at=q))
    return out
def gaps(marks, n, least=5):
    """the same ends as places(): (last pulse, s to the next voice, .6 at the most)"""
    return [(float(l[-1]), float((min(l[-1] / 2 + FAR_S * SR / 2, marks[j + 1][0] / 2 - .002 * SR / 2 if j + 1 < len(marks) else np.inf, n / 2 - 4) - l[-1] / 2) / (SR / 2))) for j, l in enumerate(marks) if len(l) >= least]
is_old = lambda q: q[3] > UNDER and q[1] > ALIKE and q[1] > q[2] + MORE
is_new = lambda q: q[3] > UNDER and q[2] > ALIKE and q[2] > q[1] + MORE

def comb(y, end, T, p, a=.02, b=.12):
    s = y[int(end + a * SR):int(end + b * SR)]
    if len(s) < .06 * SR: return None
    P = np.abs(np.fft.rfft(s * np.hanning(len(s)), 32768)) ** 2; f = np.arange(len(P)) * SR / 32768; F = SR / T; k = np.arange(1, 40); res = 1.2 / (b - a)
    away = lambda f0: np.abs(f[:, None] - k[k * f0 < 1600] * f0).min(1); use = (f > 70) & (f < 1500); o, n = away(F), away(F * p)
    A, B, C = use & (o < res) & (n > 2 * res), use & (n < res) & (o > 2 * res), use & (n > 1.5 * res) & (o > 1.5 * res)
    if min(A.sum(), B.sum(), C.sum()) < 20: return None
    lift = lambda q: float(np.mean(dB(P[q])) - np.mean(dB(P[C]))); return lift(A), lift(B)

CENTRES = 80 * 2 ** (np.arange(0, 19) / 3); FB = [butter(3, [c * 2 ** (-1 / 6), c * 2 ** (1 / 6)], "band", fs=SR // 4, output="sos") for c in CENTRES]; HANN4 = np.hanning(240) / np.hanning(240).sum()
def bands(y): y = resample_poly(y, 1, 4); return np.stack([dB(np.convolve(sosfiltfilt(s, y) ** 2, HANN4, "same")[::120]) for s in FB], 1)
H3 = butter(4, 3000, "high", fs=SR, output="sos")
def inside(marks, n, m=720):
    t = np.arange(n) * 480; q = np.zeros(n, bool)
    for l in marks: q |= (t > l[0] + m) & (t < l[-1] - m)
    return q
def far(B, truth, marks):
    n = min(len(B), len(truth)); q = inside(marks, n); B, t = B[:n], truth[:n]; top = np.percentile(t.max(1)[q], 75); B = B - np.median((B.max(1) - t.max(1))[q]); out = []
    for hop, nb in ((10, 9), (1, len(CENTRES))):
        e = []
        for j, l in enumerate(marks):
            a = int(l[-1] / 480) + 1; b = min(n, a + 30, int(marks[j + 1][0] / 480) if j + 1 < len(marks) else n)
            for u in range(a, b - min(hop, 3) + 1, hop): s = slice(u, min(b, u + hop)); L = [np.maximum(dB((10 ** (z[s, :nb] / 10)).mean(0)), top - 45) for z in (B, t)]; e.extend((L[0] - L[1]) ** 2)
        out.append(float(np.sqrt(np.mean(e))) if e else 0.)
    return out
