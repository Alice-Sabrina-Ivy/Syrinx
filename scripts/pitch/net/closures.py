"""closures.py -- the rate at which the vocal folds close, from known closure times or from a laryngograph (EGG) signal. One value per 10 ms, index i = i * 0.01 s;
0 = no voice, NaN = undecided. The same rule as the creak lists: every closure counts, also the weak one of a doubled voice; two rises within 7 ms and within 0.55 of
the intervals around them are one pulse.

  t, a = closures(egg, polarity(egg))         16 kHz -> times (s) and strengths; for a vowel without pauses: noise=noise_level(the same person's sentence, ..)
  rate, irr, und = rate_track(t, F)           irr = mean |ln ratio| of neighbouring intervals; und = isolated closures, nothing can be said there
  c, K, irr = truth(sound, t, a)              with the undecided moments, and the kind: 0 ordinary, 1 slow or single pulses, 4 doubled
  x, rate = nsp(bytes)                        a file of the Saarbruecken voice database
"""
import struct
import numpy as np
from scipy.ndimage import gaussian_filter1d, maximum_filter1d, uniform_filter1d
from scipy.signal import butter, find_peaks, sosfiltfilt

SR = 16000
LONGEST = .045                                       # s: the longest interval inside voicing (22 closures a second)
_HP = butter(2, 20, "hp", fs=SR, output="sos")


def nsp(b):
    """-> samples of channel 1 (int16), sampling rate; chunks FORM DS16 / HEDR / SDA_"""
    assert b[:8] == b"FORMDS16", b[:8]
    p, sr, x = 12, None, None
    while p + 8 <= len(b):
        k, n = b[p:p + 4], struct.unpack("<I", b[p + 4:p + 8])[0]; d = b[p + 8:p + 8 + n]; p += 8 + n + (n & 1)
        if k in (b"HEDR", b"HDR8"): sr = struct.unpack("<I", d[20:24])[0]
        elif k[:2] == b"SD" and x is None: x = np.frombuffer(d[:len(d) // 2 * 2], "<i2")
    return x, sr


def _edge(z, pol):
    """how much the contact rises, at three scales multiplied (electrode noise does not line up across scales); and how step-like the rise is"""
    z = sosfiltfilt(_HP, z) * pol; p = np.ones(len(z)); q = []
    for ms in (.2, .4, .8): d = gaussian_filter1d(z, ms * SR / 1000, order=1); q.append(d); p *= np.maximum(d * ms ** .5, 0)
    return np.cbrt(p), maximum_filter1d(q[0], 9) / (maximum_filter1d(q[2], 9) + 1e-12)


def polarity(z):
    """+1 where contact goes up: closing is faster than opening"""
    d = gaussian_filter1d(sosfiltfilt(_HP, z), .4 * SR / 1000, order=1); a = np.abs(d) > np.percentile(np.abs(d), 60); return 1 if (d[a] ** 3).sum() > 0 else -1


def noise_level(z, pol):
    """of the contact signal in the pauses of a sentence. A sustained vowel has no pause: give closures() the noise of the same person's sentence, or it finds nothing"""
    return np.percentile(maximum_filter1d(_edge(z, pol)[0], int(.03 * SR))[::int(.01 * SR)], 12)


def closures(z, pol, share=.22, k=4, floor=.08, noise=None):
    p, sharp = _edge(z, pol); q = maximum_filter1d(p, int(.03 * SR))[::int(.01 * SR)]; noise = np.percentile(q, 12) if noise is None else noise; i, _ = find_peaks(p, height=max(k * noise, floor * np.percentile(q, 90)), distance=int(.0018 * SR))
    a = p[i]; near = maximum_filter1d(p, int(.03 * SR) | 1)[i]; g = (a > share * near) & ((a > .5 * near) | (sharp[i] > 1.9)); i, a = i[g], a[g]
    for _ in range(4):                               # a second rise soon after the first belongs to it
        if len(i) < 4: break
        d = np.diff(i / SR); prev, nxt = np.r_[9, d[:-1]], np.r_[d[1:], 9]; m = np.minimum(np.where(prev < LONGEST, prev, 9), np.where(nxt < LONGEST, nxt, 9)); bad = np.zeros(len(i), bool)
        for j in np.flatnonzero((d < .55 * m) & (m < 9) & (d < .007)):
            if not bad[j] and not bad[j + 1]: bad[j + 1 if a[j] >= .6 * a[j + 1] else j] = True
        if not bad.any(): break
        i, a = i[~bad], a[~bad]
    if len(i) > 5:                                   # soft closures: an interval of 2-5 usual ones, with a weak rise at each expected place
        c, _ = find_peaks(p, height=k * noise); t = i / SR; d = np.diff(t); add = []
        for j in np.flatnonzero((d > .0045) & (d < .05)):
            w = np.r_[d[max(0, j - 3):j], d[j + 1:j + 4]]; w = w[w < .02]
            if len(w) < 2: continue
            for usual in {float(np.median(w)), float(d[j - 1]) if j else 0., float(d[j + 1]) if j + 1 < len(d) else 0.}:
                n = int(round(d[j] / usual)) if usual > .002 else 0
                if not 2 <= n <= 5 or abs(d[j] / n / usual - 1) > .25: continue
                f = []
                for m in range(1, n):
                    e = (t[j] + d[j] * m / n) * SR; r = c[np.abs(c - e) < .2 * d[j] / n * SR]
                    if len(r): b = r[np.argmax(p[r])]; f += [b] if p[b] > .05 * min(a[j], a[j + 1]) else []
                if len(f) == n - 1: add += f; break
        if add: i = np.sort(np.r_[i, add].astype(int)); a = p[i]
    return i / SR, a


def rate_track(t, F, least=3):
    """closures counted over the interval at the frame and two on each side, weights 1 / .75 / .4"""
    rate, irr, T, und = np.zeros(F), np.zeros(F), np.arange(F) * .01, np.zeros(F, bool)
    if len(t) < 2: return rate, irr, und
    d = np.diff(t); g = np.r_[1e-9, np.where(d < LONGEST, d, 1e-9), 1e-9]; z = np.r_[1e-9, 1e-9, g[1:-1], 1e-9, 1e-9]; around = np.stack([z[:-4], z[1:-3], z[3:-1], z[4:]])
    calm = (around.max(0) < 1.25 * around.min(0)) & (around.max(0) < .012); brk = (d > LONGEST) | ((d > .025) & (np.maximum(g[:-2], g[2:]) < .5 * d)) | (calm & (d > 1.5 * around.max(0)) & (d > .010)); run = np.r_[0, np.cumsum(brk)]
    for j in np.flatnonzero(brk & (d < LONGEST)): und |= (T >= t[j]) & (T <= t[j + 1])      # one lone long interval inside steady voice: a glottal stop, or closures too soft to see
    for r in np.unique(run):
        s = t[run == r]
        if len(s) < least: und |= (T >= s[0] - .02) & (T <= s[-1] + .02); continue
        d = np.diff(s); L = np.log(d); f = np.flatnonzero((T >= s[0]) & (T <= s[-1])); j = np.clip(np.searchsorted(s, T[f], side="right") - 1, 0, len(d) - 1); num, den, ir, cn = (np.zeros(len(f)) for _ in range(4))
        for o, w in ((-2, .4), (-1, .75), (0, 1.), (1, .75), (2, .4)): b = j + o; ok = (b >= 0) & (b < len(d)); b = np.clip(b, 0, len(d) - 1); num += ok * w; den += ok * w * d[b]
        for o in (-2, -1, 0, 1): b = j + o; ok = (b >= 0) & (b + 1 < len(d)); b = np.clip(b, 0, max(0, len(d) - 2)); ir += ok * np.abs(L[np.minimum(b + 1, len(L) - 1)] - L[b]); cn += ok
        rate[f] = num / den; irr[f] = ir / np.maximum(cn, 1)
    return rate, irr, und


def alternating(v, least, n=4):
    """pulses in stretches of at least n where v goes up and down in turn by more than `least` on average"""
    o = np.zeros(len(v), bool)
    if len(v) < n + 2: return o
    b = np.zeros(len(v)); b[1:-1] = v[1:-1] - (v[:-2] + v[2:]) / 2; s = b * np.where(np.arange(len(v)) % 2, 1, -1)
    for sg in (1, -1):
        for p, q in np.flatnonzero(np.diff(np.r_[0, (s * sg > .35 * least).astype(int), 0])).reshape(-1, 2):
            if q - p >= n and np.mean(s[p:q] * sg) > least: o[max(0, p - 1):q + 1] = True
    return o


def truth(x, t, a, praat):
    """x: the microphone at 16 kHz; praat: its pitch per 10 ms (0 = none). Undecided: 20 ms around every voiced run, lone closures, and loud frames that Praat calls voiced but that have no closure"""
    F = len(praat); T = np.arange(F) * .01; rate, irr, und = rate_track(t, F); v = rate > 0; dbl = np.zeros(F, bool)
    if len(t) > 5:
        run = np.r_[0, np.cumsum(np.diff(t) > LONGEST)]
        for r in np.unique(run):
            s, w = t[run == r], np.log(a[run == r] + 1e-12)
            if len(s) < 6: continue
            m = alternating(w, .45); m[:-1] |= alternating(np.log(np.diff(s)), .15)       # every second closure weaker by a third, or intervals alternating by 15 %
            for p, q in np.flatnonzero(np.diff(np.r_[0, m.astype(int), 0])).reshape(-1, 2): dbl |= (T >= s[p]) & (T <= s[min(q, len(s) - 1)])
    L = 10 * np.log10(uniform_filter1d(x ** 2, 480)[np.minimum((T * SR).astype(int), len(x) - 1)] + 1e-12); top = np.percentile(L, 97); near = maximum_filter1d((v | und).astype(int), 5) > 0
    nan = ~v & (((und | near) & (L > top - 45)) | ((praat > 0) & (L > top - 35))); kind = np.zeros(F, int); kind[v & (rate < 71)] = 1; kind[v & dbl] = 4; return np.where(nan, np.nan, rate).astype(np.float32), kind.astype(np.int8), irr.astype(np.float32)
