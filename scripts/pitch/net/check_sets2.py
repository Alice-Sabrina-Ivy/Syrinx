"""check_sets2.py -- is the truth of the cells of even_sets2.py right? Sound and truth only, no network's line is read.
  python -I check_sets2.py --rows=<even3.json, or a folder with rows/> [--each=<streams per kind, 0 = all>]
1. S5's check of amendment 12: in frames with odd partials of -7.5 dB and more, the first partial against the second: median between -23 and -14 dB, under -14 dB in 60 % and more, women and men. The same for S6 and R4, for information
2. voice with one pulse a cycle (H1, L1, T1 ordinary, C5): Praat's autocorrelation, told only the range of the truth (30-600 Hz), says the same within 5 %; its octaves
3. the closures in the finished sound: around every pulse (three tenths of the interval either way) the loudest moment of the source, found again by linear prediction: how far off, and how much louder than midway between two pulses
4. true changes (T1, L1): is the truth on both sides of the moment what the plan says"""
import glob, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from scipy.ndimage import gaussian_filter1d
import even_sets as E
from common import SR, args, polite


def found(x, t, two):
    """-> per pulse (is it a second pulse, ms from the pulse to the loudest moment of the source near it, dB of the source there against midway to the next pulse)"""
    v = gaussian_filter1d(np.abs(E.source(x, E.throat(x))), 5); i = np.argsort(t); t, two = t[i], two[i]; d = np.diff(t); o = []
    for k in range(1, len(t) - 1):
        T = min(d[k - 1], d[k]); a, b = int((t[k] - .3 * T) * SR), int((t[k] + .3 * T) * SR) + 1
        if d[k - 1] > .045 or d[k] > .045 or a < 0 or b + 400 > len(v): continue
        j = a + int(np.argmax(v[a:b])); m = int((t[k] + .5 * d[k]) * SR); o.append((two[k], (j / SR - t[k]) * 1e3, 20 * np.log10((v[j] + 1e-12) / (v[m - 4:m + 5].mean() + 1e-12))))
    return o


def one(r):
    polite(0, below=True); import parselmouth; x = np.fromfile(r["file"], "<f4").astype(float)[::3]; c = np.nan_to_num(np.load(r["truth"]).astype(float)); m = np.load(r["marks"]); o = []
    q = parselmouth.Sound(x, SR).to_pitch_ac(time_step=.01, pitch_floor=30, pitch_ceiling=600, octave_cost=.01); P = np.nan_to_num(np.array([q.get_value_at_time(i * .01) for i in range(len(c))]))
    for j, names in r["cells"].items():
        k = (m == int(j)) & (c > 0); L = lambda p: np.log2(np.maximum(p[k], 1) / c[k]); g = lambda p, d, w: ((p[k] > 0) & (np.abs(L(p) - d) < np.log2(1 + w))).sum(); o.append((names[0] if len(names) < 3 else names[1], r["sex"], np.array([k.sum(), (P[k] > 0).sum(), g(P, 0, .05), g(P, -1, .05), g(P, 1, .05)])))
    t = []
    for a, b, n in r.get("turns") or ():
        i, j = int(a * 100), int(b * 100); u, v = c[max(0, i - 12):i - 2], c[i + 5:min(j, i + 15)]; t.append((n, r["sex"], np.log2(np.median(v[v > 0]) / np.median(u[u > 0])) if (u > 0).any() and (v > 0).any() else np.nan))
    if r.get("pulses"): p = np.load(r["pulses"]); q = np.array(found(x, p[:, 0], p[:, 1])); t += [(r["cell"] + (" second" if w else " first"), r["sex"], q[q[:, 0] == w, 1:]) for w in (0, 1) if (q[:, 0] == w).any()]
    return o, t


def main():
    a = args(); polite(0, below=True); f = a["rows"]; J = json.load(open(f)) if f.endswith(".json") else [r for p in sorted(glob.glob(f + "/rows/*.json")) for r in json.load(open(p))]
    print("1. the first partial of strong doubled frames, dB")
    for cell in ("s5", "s6", "r4"):
        for s in "FM":
            v = [np.load(r["odd"]) for r in J if r["cell"] == cell and r["sex"] == s]
            if not v: continue
            v = np.concatenate(v); v = v[~np.isnan(v[:, 0])]; g = v[:, 0] >= -7.5; p = v[g, 1]; ok = -23 <= np.median(p) <= -14 and (p < -14).mean() >= .6; print(f"  {cell} {'women' if s == 'F' else 'men':6s} {len(v):6d} frames, strong {g.sum():6d} ({100 * g.mean():.0f} %): median {np.median(p):.1f}, quarters {np.percentile(p, 25):.1f} to {np.percentile(p, 75):.1f}, under -14 in {100 * (p < -14).mean():.0f} %" + ("" if cell != "s5" else "  ok" if ok else "  FAILS: mend the maker"))
    n = int(a.get("each", 0)); by = {}; [by.setdefault((r["cell"], r["sex"]), []).append(r) for r in J]; rng = np.random.default_rng(0); L = [r for v in by.values() for r in (v if not n or len(v) <= n else [v[i] for i in rng.choice(len(v), n, replace=False)])]; S, T = {}, {}
    with ProcessPoolExecutor(int(a.get("jobs", 2))) as ex:
        for o, t in ex.map(one, L, chunksize=4): [S.setdefault(q[:2], np.zeros(5)).__iadd__(q[2]) for q in o]; [T.setdefault(q[:2], []).append(q[2]) for q in t]
    print("2. Praat against the truth, % of the frames: voiced; of these within 5 %, at half, at twice")
    for (c, s), v in sorted(S.items()): w = max(v[1], 1); print(f"  {c:52s} {'women' if s == 'F' else 'men':6s} {int(v[0]):6d}  {100 * v[1] / v[0]:5.1f}; {100 * v[2] / w:5.1f} {100 * v[3] / w:5.1f} {100 * v[4] / w:5.1f}")
    print("3. pulses in the finished sound: ms from the pulse to the loudest moment of the source, median (5 to 95 %), share within .5 ms of the median; louder than midway, dB, median (5 %)"); P = {k: np.concatenate(v) for k, v in T.items() if np.ndim(v[0])}; T = {k: v for k, v in T.items() if k not in P}
    for (c, s), v in sorted(P.items()): print(f"  {c:12s} {'women' if s == 'F' else 'men':6s} {len(v):6d}  {np.median(v[:, 0]):5.2f} ({np.percentile(v[:, 0], 5):5.2f} to {np.percentile(v[:, 0], 95):5.2f}), {100 * (np.abs(v[:, 0] - np.median(v[:, 0])) < .5).mean():3.0f} % | {np.median(v[:, 1]):5.1f} ({np.percentile(v[:, 1], 5):5.1f})")
    print("4. true changes: ln2 of the rate after against before, quantiles 0 / 5 / 50 / 95 / 100 %")
    for (c, s), v in sorted(T.items()): print(f"  {c:28s} {'women' if s == 'F' else 'men':6s} {len(v):5d}  " + " ".join(f"{q:6.2f}" for q in np.nanpercentile(v, (0, 5, 50, 95, 100))) + f"   undecided {np.isnan(v).sum()}")


if __name__ == "__main__": main()
