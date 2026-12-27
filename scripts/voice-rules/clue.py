"""clue.py -- is there a second clue, besides loudness, that a voice comes from farther away than the user's? (measurements/own-voice-prereg-2026-12-22.md,
"A second clue": an exploration, no candidate rule.)

  python -I clue.py --out=<dir with the "rooms" set of sets.py and its posts>

Every clue is the difference to the user's own first 20 s near the microphone, at equal loudness, over 1 s and 3 s of voice. Printed for women and men apart: the area under the
curve for "somebody else, farther away, same room" against "the user, same place"; the same for somebody else just as near (a loudspeaker beside the screen); and how often the
user's own other voices and the user at twice the distance look farther, at the threshold that catches 80 % of the far voices.
"all together": a logistic regression over the clues, fitted on half of the people in half of the rooms and used on the others.
"""
import glob, json, sys
import numpy as np
from scipy.signal import butter, lfilter, resample_poly, sosfiltfilt

arg = {k: v for k, v in (a[2:].split("=", 1) for a in sys.argv[1:])}; OUT = arg["out"]; SR = 16000; H = 160
BANDS = [butter(4, b, "band", fs=SR, output="sos") for b in ((500, 1000), (1000, 2000), (2000, 4000), (4000, 7000))]
CLUES = ("sound falls slower", "shallower gaps", "less treble", "flatter residual", "detector less sure")


def kurtosis(x):
    """peakedness of the prediction residual of 30 ms (order 16), one value per 10 ms"""
    n = 480; out = np.full(len(x) // H, np.nan); w = np.hanning(n)
    for k in range(len(out)):
        s = x[k * H:k * H + n]
        if len(s) < n or np.mean(s ** 2) < 1e-7: continue
        y = s * w; r = np.correlate(y, y, "full")[n - 1:n + 16]; R = r[np.abs(np.subtract.outer(np.arange(16), np.arange(16)))] + 1e-6 * r[0] * np.eye(16)
        e = lfilter(np.r_[1, -np.linalg.solve(R, r[1:])], 1, s)[16:]; e -= e.mean(); out[k] = np.mean(e ** 4) / np.mean(e ** 2) ** 2
    return out


def recording(r):
    x = resample_poly(np.fromfile(r["file"], "<f4").astype(float), 1, 3); P = json.load(open(f"{OUT}/posts/{r['id']}.json")); n = len(x) // H
    E = np.stack([10 * np.log10(np.convolve(sosfiltfilt(b, x) ** 2, np.ones(2 * H) / (2 * H), "same")[::H][:n] + 1e-10) for b in BANDS]); fall = np.zeros_like(E); fall[:, 5:] = E[:, 5:] - E[:, :-5]
    voice = np.array([a[1] > 0 and v != 0 for a, v in zip(P["net"], P["vad"])]); voice = np.r_[voice[3:], np.zeros(3, bool)]; p = np.r_[np.array(P["p"]), 0]; return E, fall, kurtosis(x), voice, p


def clues(q, a, z):
    """of the stretch from hop a to hop z (25 ms each); each one larger = farther"""
    E, fall, K, voice, p = q; i, j = int(a * 2.5), int(z * 2.5); v = np.repeat(voice[a:z], 5)[::2][:j - i]; h = slice(i, i + len(v)); on = voice[a:z]
    if v.sum() < 20: return None
    return [np.mean(np.percentile(fall[:, h], 5, axis=1)), -np.mean(np.percentile(E[:, h], 90, axis=1) - np.percentile(E[:, h], 15, axis=1)), -(np.median(E[3, h][v]) - np.median(E[1, h][v])),
            -np.log(np.nanmedian(K[h][v])), -np.median(p[a:z][on])]


def windows(voice, a, z, sec):
    out, s, n = [], a, 0
    for k in range(a, z):
        n += voice[k]
        if n >= sec * 40: out.append((s, k + 1)); s, n = k + 1, 0
    return out


def auc(far, near): d = np.subtract.outer(far, near); return float(np.mean(d > 0) + 0.5 * np.mean(d == 0))
def logistic(X, y):
    m, s = X.mean(0), X.std(0) + 1e-9; Z = np.c_[(X - m) / s, np.ones(len(X))]; w = np.zeros(Z.shape[1]); c = np.where(y, 0.5 / y.mean(), 0.5 / (1 - y.mean()))
    for _ in range(50): p = 1 / (1 + np.exp(-Z @ w)); g = Z.T @ (c * (p - y)) + 1e-2 * w; w -= np.linalg.solve((Z * (c * p * (1 - p))[:, None]).T @ Z + 1e-2 * np.eye(len(w)), g)
    return lambda X: np.c_[(X - m) / s, np.ones(len(X))] @ w


R = [r for f in sorted(glob.glob(OUT + "/rooms.*.json")) for r in json.load(open(f))]; D = {1: [], 3: []}
for r in R:
    q = recording(r); T = [(t["name"], int(t["start"] * 40), int(t["end"] * 40)) for t in r["turns"]]
    for sec in D:
        base = [clues(q, a, z) for a, z in windows(q[3], T[0][1], T[0][2], sec)]; base = np.median([b for b in base if b], axis=0)
        for name, a, z in T[1:]:
            for w in windows(q[3], a, z, sec):
                c = clues(q, *w)
                if c: D[sec].append((r["speaker"], r["sex"], r["room"], name, np.array(c) - base))
people = sorted({r["speaker"] for r in R}); rooms = sorted({r["room"] for r in R}); half = lambda d: (people.index(d[0]) // 2 % 2, rooms.index(d[2]) % 2)
print(len(R), "recordings,", len(people), "people,", len(rooms), "rooms:", ", ".join(f"{r['room']} ({r['metres']} m)" for r in {r["room"]: r for r in R}.values()), "(user / far / twice as far / beside)")
for sec, L in D.items():
    X = np.array([d[4] for d in L]); name = np.array([d[3] for d in L]); sex = np.array([d[1] for d in L]); H2 = [half(d) for d in L]; both = np.full(len(L), np.nan)
    for a in (0, 1):
        for b in (0, 1):
            fit = np.array([h == (a, b) for h in H2]) & np.isin(name, ("same", "far")); use = np.array([h == (1 - a, 1 - b) for h in H2]); both[use] = logistic(X[fit], (name[fit] == "far").astype(float))(X[use])
    print(f"\n{sec} s of voice  ({', '.join(f'{k} {int((name == k).sum())}' for k in ('same', 'far', 'beside', 'twice', 'H', 'L', 'O'))} stretches)")
    print(f"{'clue':22} {'far: women, men':18} {'beside: women, men':20} user looks farther, %: same place | high | low | loud voice | twice as far (women, men)")
    for label, v in [*zip(CLUES, X.T), ("all together", both)]:
        g = lambda k, s: v[(name == k) & (sex == s)]; row = lambda k: ", ".join(f"{auc(g(k, s), g('same', s)):.2f}" for s in "FM")
        th = {s: np.percentile(g("far", s), 20) for s in "FM"}; f = " | ".join(", ".join(f"{100 * np.mean(g(k, s) >= th[s]):3.0f}" for s in "FM") for k in ("same", "H", "L", "O", "twice"))
        print(f"{label:22} {row('far'):18} {row('beside'):20} {f}")
