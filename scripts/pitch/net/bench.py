"""bench.py -- one command: a trained pitch network, run as it would run live over every development set of measurements/pitch-net-prereg-2026-12-21.md,
with the plan's scores for women and men, the baselines beside it, the guards and the selection score.

  python -I bench.py --sets=<dir of sets.py> --base=<dir> --ckpt=<checkpoint> --out=<dir> [--quick] [--cfg=j12-l6-v1-o0-p0.5]
        [--tune]         choose the decoder's constants as the plan allows: 72 on the quick set, the best 12 on everything, among equals the one with fewer drops, then with and without the hum veto
        [--up=2]         the choice of --tune with the decoder's rule against jumps an octave up on (amendment 12; decode.py, Config.up)
        [--runner=<run_net.py>]  the program that turns a checkpoint and a list into scores (default: the one beside this file):
                                 <runner> --ckpt=.. --list=<json rows> --out=<dir> --base=<dir> -> <dir>/post/<id>.npy (steps, 5, 182), <dir>/pm/<id>.npy (steps, 513)
        [--drawn]        the guards once more for the line as drawn, with links over gaps up to 150 ms
        [--keep]         keep those scores (they are large; the posts are always kept, in <out>/posts/<decoder setting>)
  python -I bench.py --sets=... --base=... --only=worker,swiftf0      only baselines
  python -I bench.py --sets=... --base=... --posts=<name>=<dir>       a detector given as posts: <dir>/<id>.npy, float32 [n, 5] as decode.py returns them
  --against=<name>=<dir of posts>  a second detector: the difference of the selection scores with its interval (the same speakers drawn for both), and which of the two the plan takes
  --more=<even.json>   further streams with cells of their own (even_sets.py): printed at the end of the tables, right within 10 %, in no score, no guard and no choice; without it nothing changes
  --private=<list.json>|<base>|<dir>   further streams the same way; everything about them goes to files in <dir> and nothing is printed

What is scored are posts, nothing else: t_post, t_sound, pitch, confidence, early. The voice detector's decision at the hop that posts hides a value, the same for every detector.
<base>/worker/<id>.npy (worker.mjs) holds that decision, today's posts and today's drawn line; <base>/<tracker>/ the other baselines (baselines.py).
"""
import contextlib, hashlib, json, os, pickle, shutil, subprocess, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from concurrent.futures import ThreadPoolExecutor
from dataclasses import replace
from scipy.ndimage import binary_dilation
import decode as DEC, score as SC
from common import args, polite

HERE = os.path.dirname(os.path.abspath(__file__))
THREADS = 3


# ------------------------------------------------------------------ streams
class Stream:
    """a row of dev.json with its truth"""
    def __init__(s, r, base):
        s.row = r; [setattr(s, k, r.get(k)) for k in ("id", "set", "cell", "sex", "speaker")]; c = np.load(r["truth"]).astype(float); n = min(len(c), int(r["seconds"] * 100) + 1); s.c = c[:n]
        s.K = np.load(r["kind"])[:n].astype(int) if r["kind"] else np.zeros(n, int); s.K = np.pad(s.K, (0, n - len(s.K)))
        if r.get("second"): z = np.load(r["second"])[:n]; z = np.pad(z, (0, n - len(z)), constant_values=1); s.K[(s.K == 4) & (z < .2)] = 5          # the weak pulse can hardly be heard: a row of its own
        s.marks = np.pad(np.load(r["marks"])[:n], (0, max(0, n - len(np.load(r["marks"]))))) if r.get("marks") else None          # rows of --more: which cells each moment belongs to
        s.other = np.load(r["other"]).astype(float)[:n] if r.get("other") else None; w = f"{base}/worker/{s.id}.npy"; s.worker = np.load(w) if os.path.exists(w) else None; s.filled = SC.filled(s.c)
    def gate(s, t):
        """is a value posted at time t shown? The voice detector's answer at that hop; no answer = shown"""
        if s.worker is None: return np.ones(len(t), bool)
        k = np.clip(np.round(t / .025).astype(int) - 1, 0, len(s.worker) - 1); return s.worker[k, 5] != 0


# ------------------------------------------------------------------ detectors: name -> (H, line(stream, gated) -> t, p)
TOLD = dict(M=(50, 64, .6), F=(45, 64, .4))          # Hz slow, Hz slow and irregular, share of the usual rate when irregular: fitted once on the truth, see the plan


def last_ordinary(s):
    """at every moment the median of the last ten ordinary values"""
    o = np.zeros(len(s.c)); v = (np.nan_to_num(s.c) > 0) & (s.K == 0); buf = []; last = np.median(s.c[v]) if v.any() else 100.
    for i in range(len(o)):
        if v[i]: buf = (buf + [s.c[i]])[-10:]; last = np.median(buf)
        o[i] = last
    return o


def told(s):
    """a line that is told the kind of creak and shows a constant"""
    a, b, x = TOLD[s.sex]; q = np.where(s.K == 1, a, np.where(s.K == 2, b, np.where(s.K == 3, x * s.row.get("usual", 120), last_ordinary(s)))); return np.where(s.filled > 0, q, 0)


def flat(s): v = np.nan_to_num(s.c); return np.where(s.filled > 0, np.median(v[v > 0]) if (v > 0).any() else 0, 0)
def of_track(f, H=.025): return H, lambda s, gated=True: SC.sampled(f(s), H)


def of_posts(get, H=.0125, every=1):
    def line(s, gated=True):
        P = get(s)
        if P is None: return None
        P = P[::every]; p = P[:, 2].astype(float); return P[:, 1].astype(float), np.where(s.gate(P[:, 0]), p, 0) if gated else p
    return H * every, line


def worker(col):
    def line(s, gated=True):
        if s.worker is None: return None
        w = s.worker[(s.worker[:, 1] > 0)]; p = w[:, col].astype(float); return w[:, 1].astype(float), np.where(w[:, 5] != 0, p, 0) if gated else p
    return .025, line


def linked(det, longest=.15):
    """the same line with its short gaps closed by a straight piece (log axis)"""
    H, line = det
    def f(s, gated=True):
        L = line(s, gated)
        if L is None: return None
        t, p = L; k = np.flatnonzero(p > 0); p = p.copy()
        for a, b in zip(k[:-1], k[1:]):
            if 1 < b - a <= round(longest / H) + 1: p[a + 1:b] = np.exp(np.interp(t[a + 1:b], (t[a], t[b]), np.log((p[a], p[b]))))
        return t, p
    return H, f


def under(streams, name, det):
    """what lies under the links: right within 6 %, another pitch, no voice, undecided"""
    z = np.zeros(5); l = linked(det)[1]
    for s in streams:
        if s.set in ("silence", "held", "singing") or s.marks is not None or det[1](s) is None: continue
        d, e = SC.drawn(*l(s), len(s.c), det[0]), SC.drawn(*det[1](s), len(s.c), det[0]); k = (d > 0) & (e <= 0); c = np.nan_to_num(s.c); r = k & (c > 0) & SC.near(d, np.maximum(c, 1), .06); z += (k.sum(), r.sum(), (k & (c > 0) & ~r).sum(), (k & (s.c == 0)).sum(), (k & np.isnan(s.c)).sum())
    return f"  {name}: links over gaps up to 150 ms cover {z[0] / 6000:.1f} min; under them right {100 * z[1] / max(1, z[0]):.0f} %, another pitch {100 * z[2] / max(1, z[0]):.0f} %, no voice {100 * z[3] / max(1, z[0]):.0f} %, undecided {100 * z[4] / max(1, z[0]):.0f} %"


def calm(d, truths):
    """mean look score over the scored cells, women and men"""
    H, T = d; return np.mean([excess(combine(T[k][1], c[6]), combine(truths[H][k][1], c[6]))[0] for c in CELLS for k in ((c[0], "F"), (c[0], "M")) if c[2] and k in T and T[k][1][:, 0].sum() > 0])


def folder(d):
    def get(s):
        f = f"{d}/{s.id}.npy"; return np.load(f) if os.path.exists(f) else None
    return get


# ------------------------------------------------------------------ cells: numbers that add up per speaker
mixed = lambda K: np.where((K == 4) | (K == 5) | (K == 0), .06, .2)
def cells():
    """name, group, weight, which streams, which frames, tolerance, at most so many frames per speaker, follow test"""
    creak = lambda K, c: (K > 0) & (K < 5); every = lambda K, c: K >= 0; slow = lambda K, c: (K >= 1) & (K <= 3); dbl = lambda K, c: K == 4; cap = SC.CAP; no = 1e9; F1 = lambda K: K == 1
    S = lambda *n: (lambda s: s.set in n)
    return [
        ("doubled, real", "creak", 2, S("real"), dbl, .06, cap, None),
        ("slow and irregular, real", "creak", 2, S("real"), slow, .2, cap, F1),
        ("sustained, real", "creak", 2, S("sung_fry", "alternate"), creak, mixed, cap, None),
        ("second creak maker", "creak", 1, S("second"), creak, mixed, no, None),
        ("doubled, simulated", "creak", 1, S("simulated"), dbl, .06, no, None),
        ("fry, simulated", "creak", 1, S("simulated"), slow, .2, no, F1),
        ("simulated, bad microphones", "creak", 1, S("simulated_mics"), creak, mixed, no, None),
        ("ordinary speech", "everyday", 1, S("ordinary"), every, .06, no, None),
        ("bad microphones", "everyday", 1, lambda s: s.set == "mics" and s.cell != "clean", every, .06, no, None),
        ("lowest register", "everyday", 1, S("low"), every, .06, no, None),       # women: 120-165 Hz, see frames()
        ("light voice", "everyday", 1, S("light"), every, .06, no, None),
        ("noise", "everyday", 1, lambda s: s.set == "in_noise" and s.other is None, every, .06, no, None),
        ("hum under the voice", "everyday", 1, lambda s: s.set == "in_noise" and s.other is not None, every, .06, no, None),
        ("second maker: doubled", "part", 0, lambda s: s.set == "second" and s.cell == "weak", dbl, .06, no, None),
        ("second maker: slow", "part", 0, lambda s: s.set == "second" and s.cell == "apart", slow, .2, no, F1),
        ("sung fry", "part", 0, S("sung_fry"), slow, .2, no, F1),
        ("folds in turn (Diplophonie)", "part", 0, S("alternate"), dbl, .06, no, None),
        ("doubled, weak pulse hardly there", "part", 0, S("simulated"), lambda K, c: K == 5, .06, no, None),
        ("deep ordinary speech, 80-120 Hz", "part", 0, S("ordinary", "low"), every, .06, no, None),
        ("80-120 Hz, bad microphones", "part", 0, lambda s: s.set == "mics" and s.cell != "clean", every, .06, no, None),
        ("deep men, webcam", "part", 0, lambda s: s.set == "mics" and s.cell == "webcam" and s.row["voices"] == "deep", every, .06, no, None),
        ("AVID ordinary", "part", 0, lambda s: s.set == "real" and s.cell == "modal", every, .06, cap, None),
        ("soft voice", "part", 0, S("soft"), every, .06, no, None),
        ("as recorded", "part", 0, S("mics_real"), every, .06, no, None),
        ("held notes", "part", 0, S("held"), every, .03, no, None),
    ]


CELLS = cells(); NP = 25


def add_cells(rows):
    """--more: one cell per name in its rows, weight 0; the frames come from the stream's marks"""
    for m in sorted({c for r in rows for v in r["cells"].values() for c in v}): CELLS.append((m, "more", 0, lambda s, m=m: s.marks is not None and any(m in v for v in s.row["cells"].values()), None, .1, SC.CAP, None))


def frames(cell, s):
    if cell[1] == "more": return np.isin(s.marks, [int(k) for k, v in s.row["cells"].items() if cell[0] in v]) & (np.nan_to_num(s.c) > 0)
    k = cell[4](s.K, None) & (np.nan_to_num(s.c) > 0)
    if "80-120 Hz" in cell[0]: k &= (s.c >= 80) & (s.c < 120)
    if cell[0] == "lowest register" and s.sex == "F": k &= (s.c >= 120) & (s.c < 165)
    return k


def parts(s, t, p, H, k, tol, follow):
    """every sum that the scores of score.py need, for one stream; adding them up over streams and speakers gives score.cell() exactly (checked in bench_test.py)"""
    o = np.zeros(NP); c = s.c
    if not k.any(): return o
    d = SC.drawn(t, p, len(c), H); o[:8] = SC.values(d, c, k, tol(s.K)[k] if callable(tol) else tol); r = binary_dilation(k, iterations=SC.REGION)
    o[8:13] = SC.look(t, p, lambda q: r[np.clip(np.round(q * 100).astype(int), 0, len(r) - 1)] & (q * 100 <= len(r))); a, b = SC.steps(t, p, c, k); o[13:16] = len(a), a.sum(), b.sum(); o[22:25] = SC.fallen(t, p, c, k)
    if follow is not None:
        f = follow(s.K) & (np.nan_to_num(c) > 0) & (d > 0)
        if f.any(): x, y = np.log(d[f]), np.log(c[f]); o[16:22] = f.sum(), x.sum(), y.sum(), x @ x, y @ y, x @ y
    return o


def combine(A, cap, W=None):
    """A (speakers, 25) -> scores; W (draws, speakers): how often each speaker is drawn -> arrays"""
    W = np.ones((1, len(A))) if W is None else W; w = np.minimum(1, cap / np.maximum(A[:, 0], 1)); f = 100 * (W @ (A[:, :8] * w[:, None])) / np.maximum(W @ (A[:, 0] * w), 1e-9)[:, None]; L = W @ A[:, 8:13]; m = np.maximum(L[:, 4], 1e-9); st = W @ A[:, 13:16]; ns = np.maximum(st[:, 0], 1e-9)
    z = dict(right=f[:, 1], right10=f[:, 2], half=f[:, 3], double=f[:, 4], ring=f[:, 5], other=f[:, 6], none=f[:, 7], jumps=L[:, 0] / m, small=L[:, 1] / m, breaks=L[:, 2] / m, islands=L[:, 3] / m, step=st[:, 1] / ns, step_truth=st[:, 2] / ns)
    v = np.maximum(W @ A[:, 0], 1e-9); D = W @ A[:, 22:25]; z.update(down=6000 * D[:, 0] / v, up=6000 * D[:, 1] / v, dropped=100 * D[:, 2] / v)
    n = A[:, 16]; g = n >= 10
    if g.any(): q = A[g][:, 16:22]; n = n[g]; u = np.minimum(1, cap / n)[:, None]; M = np.c_[q[:, 3] - q[:, 1] ** 2 / n, q[:, 4] - q[:, 2] ** 2 / n, q[:, 5] - q[:, 1] * q[:, 2] / n] * u; M = W[:, g] @ M; z["follow"] = M[:, 2] / np.maximum(np.sqrt(np.maximum(M[:, 0] * M[:, 1], 0)), 1e-12)
    return z


def excess(z, t): e = lambda k: np.maximum(0, z[k] - t[k]); return e("jumps") + .5 * e("small") + e("breaks") + e("islands")
def quality(z, t): return z["right"] - .5 * (z["half"] + z["double"] + z["ring"] + z["other"]) - .1 * np.minimum(excess(z, t), 500)


def tally(streams, det, posted=None):
    """-> {(cell, sex): (speakers, A)}. posted: the line before its gaps were linked; its jumps and drops count (a link would hide them), breaks and islands are those of the linked one"""
    H, line = det; o = {}
    for s in streams:
        C = [c for c in CELLS if c[3](s)]
        if not C: continue
        L = line(s)
        if L is None: continue
        for c in C:
            q = parts(s, *L, H, frames(c, s), c[5], c[7])
            if posted: w = parts(s, *posted[1](s), H, frames(c, s), c[5], None); q[8:10], q[22:25] = w[8:10], w[22:25]
            o.setdefault((c[0], s.sex), {}).setdefault(s.speaker, np.zeros(NP)).__iadd__(q)
    return {k: (list(v), np.array(list(v.values()))) for k, v in o.items()}


# ------------------------------------------------------------------ the selection score
def summary(T, truth):
    """(selection score, {sex: (creak, everyday)}, {(cell, sex): Q}); T, truth: tallies, truth at the same spacing"""
    Qs, G = {}, {}
    for x in "FM":
        for g in ("creak", "everyday"):
            a = b = 0.
            for c in CELLS:
                if c[1] != g or (c[0], x) not in T: continue
                A = T[(c[0], x)][1]; z = combine(A, c[6]); q = float(quality(z, combine(truth[(c[0], x)][1], c[6]))[0]); n = (A[:, 0] > 0).sum(); Qs[(c[0], x)] = q
                if A[:, 0].sum() == 0 or (c[0] == "sustained, real" and n < 3): continue
                a += c[2] * q; b += c[2]
            G.setdefault(x, []).append(a / b if b else np.nan)
    return min(np.mean(v) for v in G.values()), G, Qs


def difference(a, b, truths, B=1000):
    """selection score of a minus b, (H, tally) each, with its 90 % interval: the same speakers drawn for both, every speaker one random weight in all cells"""
    r = np.random.default_rng(3); w = {}
    def score(d, k):
        H, T = d; G = []
        for x in "FM":
            for g in ("creak", "everyday"):
                u = v = 0.
                for c in CELLS:
                    if c[1] != g or (c[0], x) not in T: continue
                    sp, A = T[(c[0], x)]
                    if A[:, 0].sum() == 0 or (c[0] == "sustained, real" and (A[:, 0] > 0).sum() < 3): continue
                    W = np.array([w.setdefault(q, r.exponential(1, B)) for q in sp]).T if k else None; u += c[2] * quality(combine(A, c[6], W), combine(aligned(truths[H], (c[0], x), sp), c[6], W)); v += c[2]
                G.append(u / v if v else np.full(B, np.nan))
        return np.minimum(G[0] + G[1], G[2] + G[3]) / 2
    d = score(a, 1) - score(b, 1); return float(score(a, 0)[0] - score(b, 0)[0]), *np.percentile(d, [5, 95])


DROPS = ("doubled, real", "deep ordinary speech, 80-120 Hz")          # amendment 2 names a target for these: at most 2 a minute


def fallen(T):
    """the number the choice goes by: sudden drops and leaps a minute of voice, mean of doubled voice and deep ordinary speech, women and men"""
    L = [combine(T[(m, x)][1], 1e9) for m in DROPS for x in "FM" if (m, x) in T and T[(m, x)][1][:, 0].sum() > 0]; return float(np.mean([z["down"][0] + z["up"][0] for z in L])) if L else np.nan


def draws(names, B=1000):
    """how often every speaker is drawn, the same for every detector"""
    r = np.random.default_rng(1); W = np.zeros((B, len(names))); i = r.integers(0, len(names), (B, len(names))); np.add.at(W, (np.arange(B)[:, None], i), 1); return W


def aligned(T, key, names): sp, A = T[key]; d = dict(zip(sp, A)); return np.array([d.get(n, np.zeros(NP)) for n in names])


# ------------------------------------------------------------------ printing
def table(D, truths, mark=()):
    """D: {name: (H, tally)}; per cell and sex one line per detector"""
    for x in "FM":
        print(f"\n{'WOMEN' if x == 'F' else 'MEN'}")
        for c in CELLS:
            K = [(n, d) for n, d in D.items() if (c[0], x) in d[1] and d[1][(c[0], x)][1][:, 0].sum() > 0]
            if not K: continue
            sp, A = truths[.025][(c[0], x)]; print(f" {c[0]}  (n {int(A[:, 0].sum())} frames, {(A[:, 0] > 0).sum()} speakers" + (f", weight {c[2]}" if c[2] else "") + f"){'':>6}right (10 %)  half dbl ring oth none | look  step" + (" follow" if c[7] else "") + " | drops + leaps a min (time) |  Q   90 %")
            for n, (H, T) in K:
                tr = truths[H]; z = combine(T[(c[0], x)][1], c[6]); t = combine(tr[(c[0], x)][1], c[6]); W = draws(T[(c[0], x)][0]); q = quality(combine(T[(c[0], x)][1], c[6], W), combine(aligned(tr, (c[0], x), T[(c[0], x)][0]), c[6], W)); lo, hi = np.percentile(q, [5, 95]); v = lambda k: z[k][0]
                print(f"  {'>' if n in mark else ' '} {n:24s} {v('right'):5.1f} ({v('right10'):3.0f})   {v('half'):4.1f} {v('double'):3.0f} {v('ring'):4.1f} {v('other'):3.0f} {v('none'):4.0f} | {excess(z, t)[0]:4.0f} {v('step') - v('step_truth'):+5.1f}" + (f"   {z['follow'][0]:+.2f}" if "follow" in z else "       " if c[7] else "") + f" | {v('down'):7.1f} + {v('up'):4.1f} ({v('dropped'):4.1f} %)      | {quality(z, t)[0]:5.1f} {lo:4.0f}..{hi:.0f}")


def overview(D, truths):
    """right values and Q of every detector in every cell, on one page"""
    N = [n for n in D if not n.startswith("truth") and not n.endswith((", 25 ms", ", linked"))]; print("\nRIGHT / Q" + " " * 25 + "".join(f"{n[:15]:>17s}" for n in N))
    S = {n: {k: (float(combine(T[k][1], c[6])["right"][0]), float(quality(combine(T[k][1], c[6]), combine(truths[H][k][1], c[6]))[0])) for c in CELLS for k in ((c[0], "F"), (c[0], "M")) if k in T and T[k][1][:, 0].sum() > 0} for n, (H, T) in D.items() if n in N}
    for c in CELLS:
        for x in "FM":
            if any((c[0], x) in S[n] for n in N): print(f"{c[0][:27]:27s} {'women' if x == 'F' else 'men':6s}" + "".join(f"{S[n][(c[0], x)][0]:9.0f} /{S[n][(c[0], x)][1]:5.0f} " if (c[0], x) in S[n] else " " * 17 for n in N))


def falls(D, truths, new):
    """sudden drops + leaps a minute of voice in the cells that amendment 2 names, every detector on one page"""
    N = [n for n in D if not n.startswith("truth, 25") and not n.endswith((", 25 ms", ", linked"))]; print("\nSUDDEN DROPS + LEAPS A MINUTE OF VOICE (share of the time in them; in brackets the minutes of voice: one drop in 0.1 min is already 10 a minute)\n" + " " * 49 + "".join(f"{n[:15]:>19s}" for n in N))
    for c in CELLS:
        for x in "FM":
            if (c[1] == "creak" or c[0] in DROPS or c[0] in ("ordinary speech", "80-120 Hz, bad microphones")) and any((c[0], x) in D[n][1] for n in N):
                Z = {n: combine(D[n][1][(c[0], x)][1], c[6]) for n in N if (c[0], x) in D[n][1]}; print(f"{c[0][:31]:31s} {'women' if x == 'F' else 'men':6s}{' *' if c[0] in DROPS else '  '} {'(%.1f)' % (truths[.025][(c[0], x)][1][:, 0].sum() / 6000):>7s} " + "".join(f"{Z[n]['down'][0]:6.1f} +{Z[n]['up'][0]:4.1f} ({Z[n]['dropped'][0]:3.0f} %)" if n in Z else " " * 19 for n in N))
    print(f"{'mean of *, what the choice goes by':49s}" + "".join(f"{fallen(D[n][1]):13.1f}      " for n in N))
    for n in new:
        o = [(f"{m}, {'women' if x == 'F' else 'men'}", float(z["down"][0] + z["up"][0])) for m in DROPS for x in "FM" if (m, x) in D[n][1] for z in [combine(D[n][1][(m, x)][1], 1e9)]]; print(f"  {n}, target at most 2 a minute: " + "; ".join(f"{k} {'met' if v <= 2 else 'MISSED'} ({v:.1f})" for k, v in o))


def headline(D, truths):
    print("\nSELECTION SCORE (the smaller of the women's and the men's mean of creak and everyday)")
    for n, (H, T) in D.items():
        q, G, _ = summary(T, truths[H]); print(f"  {n:24s} {q:6.1f}   women: creak {G['F'][0]:5.1f} everyday {G['F'][1]:5.1f} | men: creak {G['M'][0]:5.1f} everyday {G['M'][1]:5.1f}")


# ------------------------------------------------------------------ from scores to posts
def lines_of(s): return None if s.worker is None or not s.worker[:, 7].any() else s.worker[:, 7:].reshape(len(s.worker), 4, 2)
def fit(a, n): return None if a is None else a[:n] if len(a) >= n else np.concatenate([a, np.repeat(a[-1:], n - len(a), 0)])


def decode_all(streams, get, cfgs, threads=THREADS):
    """get(stream) -> scores, power; -> one {id: posts} per setting"""
    def one(s):
        S, M = get(s); return s.id, [None] * len(cfgs) if S is None else DEC.decode_many(S, M, fit(lines_of(s), len(S)) if any(c.veto for c in cfgs) else None, cfgs)
    with ThreadPoolExecutor(threads) as ex: R = list(ex.map(one, streams))
    return [{i: q[k] for i, q in R} for k in range(len(cfgs))]


def tune(streams, get, truths_of, guard_ok, log=lambda q: print(q, flush=True), no_veto=None, up=0.0):
    """the plan's choice: all 72 on the quick set, the best 12 on everything; of those that keep the guards the one with the fewest drops among all that the best score cannot be told from (amendment 2); then the hum veto, once: left out where amendment 10 allows it"""
    quick = [s for s in streams if s.row["quick"]]; tq = truths_of(quick); R = []; t0 = time.time(); settings = [replace(c, up=up) for c in DEC.SETTINGS]
    for P, c in zip(decode_all(quick, get, settings), settings): R.append((summary(tally(quick, of_posts(lambda s: P.get(s.id))), tq[.0125])[0], c))
    R.sort(key=lambda r: -r[0]); log(f"  72 settings on the quick set, {time.time() - t0:.0f} s: best {R[0][0]:.1f} {R[0][1].name}, median {R[36][0]:.1f}, worst {R[-1][0]:.1f}"); full = truths_of(streams)
    def whole(P, c): d = of_posts(lambda s: P.get(s.id)); T = tally(streams, d); return summary(T, full[.0125])[0], guard_ok(d), c, T, fallen(T)
    def tied(f, b): _, lo, hi = difference((.0125, f[3]), (.0125, b[3]), full); return lo <= 0 <= hi
    best = [c for _, c in R[:12]]; F = [whole(P, c) for P, c in zip(decode_all(streams, get, best), best)]; few = min(f[1] for f in F); keep = [f for f in F if f[1] == few]; log(f"  best 12 on everything, {time.time() - t0:.0f} s: " + "; ".join(f"{f[2].name} score {f[0]:.1f}, {f[1]} guards broken, {f[4]:.1f} drops a min" for f in sorted(F, key=lambda f: -f[0])))
    if few: log(f"  no setting keeps every blocking guard: the best score among those with the fewest broken ({few}) is taken")
    top = max(keep, key=lambda f: f[0]); same = [f for f in keep if f is top or tied(f, top)]; b = min(same, key=lambda f: (f[4], -f[0])); log(f"  {len(same)} of {len(keep)} cannot be told from the best score ({top[2].name}, {top[0]:.1f}); the fewest drops: {b[2].name}, score {b[0]:.1f}, {b[4]:.1f} a min")
    w = replace(b[2], veto=True); v = whole(decode_all(streams, get, [w])[0], w); log(f"  hum veto: score {b[0]:.1f} -> {v[0]:.1f}, guards broken {b[1]} -> {v[1]}, drops {b[4]:.1f} -> {v[4]:.1f}")
    if no_veto is None: return (v if v[1] < b[1] or v[1] == b[1] and (v[4] < b[4] if tied(v, b) else v[0] > b[0]) else b)[2]          # the plan's own rule, for the baselines
    ok, shown, more = no_veto(*(of_posts(lambda s, P=decode_all(streams, get, [c])[0]: P.get(s.id)) for c in (b[2], w))); log(f"  without the veto hum alone is shown in {shown:.1f} % after 5 s, as in the app (at most 5); it breaks beyond the line with it: {more or 'nothing'} -> {'without' if ok else 'with'} the veto"); return b[2] if ok else w


def config(name):
    """j12-l6-v1-o0-p0.5[-veto][-u2] -> Config"""
    import re
    m = re.fullmatch(r"j([\d.]+)-l([\d.]+)-v([\d.]+)-o(-?[\d.]+)-p([\d.]+)(-veto)?(?:-u([\d.]+))?", name); assert m, f"not a decoder setting: {name}"; return DEC.Config(*map(float, m.groups()[:5]), veto=bool(m[6]), up=float(m[7] or 0))


# ------------------------------------------------------------------ all together
class Bench:
    def __init__(s, sets, base, quick=False, threads=THREADS, more=None):
        t = time.time(); s.base = base; s.dir = sets if os.path.isdir(sets) else os.path.dirname(sets); s.list = sets if not os.path.isdir(sets) else sets + "/dev.json"; J = json.load(open(s.list)); J = [r for r in J if r["quick"] or not quick]
        if more: more = json.load(open(more)); add_cells(more); J += more
        assert all(r["part"] in ("dev", "private") for r in J), "held-out streams do not belong here"
        with ThreadPoolExecutor(threads) as ex: s.streams = list(ex.map(lambda r: Stream(r, base), J))
        s.quick = quick; s.key = hashlib.sha1((json.dumps(sorted((q.id, q.worker is None, os.path.getmtime(q.row["truth"])) for q in s.streams)) + "".join(open(f"{HERE}/{f}", encoding="utf8").read() for f in ("score.py", "bench.py"))).encode()).hexdigest()[:12]; s._t = {}; print(f"{len(J)} streams, {sum(r['seconds'] for r in J) / 60:.0f} min of sound" + (", quick set" if quick else "") + f" ({time.time() - t:.0f} s to read)")
        w = [q for q in s.streams if q.worker is None]
        if w: print(f"!! no worker run for {len(w)} streams ({', '.join(sorted({q.set for q in w}))}): no voice gate there")
    def cached(s, name, det):
        q = f"{s.base}/{name.split('_')[0]}/choice.json"; f = f"{s.base}/tally/{name}-{s.key}{hashlib.sha1(open(q, 'rb').read()).hexdigest()[:6] if os.path.exists(q) else ''}.pkl"
        if os.path.exists(f): return pickle.load(open(f, "rb"))
        T = tally(s.streams, det); os.makedirs(os.path.dirname(f), exist_ok=True); pickle.dump(T, open(f, "wb")); return T
    def truths(s, streams=None):
        if streams is not None: return {H: tally(streams, of_track(lambda q: q.filled, H)) for H in (.0125,)}
        if not s._t: s._t = {H: s.cached(f"truth{H}", of_track(lambda q: q.filled, H)) for H in (.025, .0125)}
        return s._t
    def baselines(s):
        o = {"worker": worker(2), "worker, as drawn today": worker(6), "flat line": of_track(flat)}
        for k in DETECTORS[1:]:
            f = f"{s.base}/{k.split()[0]}/posts"
            if os.path.isdir(f): o[k] = of_posts(folder(f))
        return o
    def told(s): return tally([q for q in s.streams if q.set == "real" and q.sex in TOLD], of_track(told))


def network(ckpt, B, out, runner, cfg=None, keep=False):
    """the network over every stream of the bench, by its own program. cfg given: every stream is decoded as soon as its scores are there, and these are deleted -> {id: posts}"""
    os.makedirs(out, exist_ok=True); f = f"{out}/list.json"; json.dump([s.row for s in B.streams], open(f, "w")); t = time.time(); mark = f"{os.path.abspath(ckpt)} {os.path.getmtime(ckpt) if os.path.exists(ckpt) else ''}"; m = f"{out}/scores_of.txt"
    if not (os.path.exists(m) and open(m).read() == mark): [shutil.rmtree(f"{out}/{k}", ignore_errors=True) for k in ("post", "pm")]      # scores of another checkpoint
    open(m, "w").write(mark); P = subprocess.Popen([sys.executable, "-I", runner, f"--ckpt={ckpt}", f"--list={f}", f"--out={out}", f"--base={B.base}"]); get = folder_scores(out); R, left = {}, {s.id: s for s in B.streams}

    def one(s):
        S, M = get(s); L = lines_of(s) if cfg.veto else None; R[s.id] = DEC.decode(S, M, fit(L, len(S)), cfg)
        if not keep: [os.remove(f"{out}/{k}/{s.id}.npy") for k in ("post", "pm")]
    with ThreadPoolExecutor(THREADS) as ex:
        while cfg:
            over = P.poll() is not None; J = [ex.submit(one, left.pop(i)) for i in [i for i in left if os.path.exists(f"{out}/pm/{i}.npy")]]; [j.result() for j in J]
            if over: break
            if not J: time.sleep(.2)
    if P.wait(): sys.exit(f"{runner} failed")
    print(f"network{' and decoder ' + cfg.name if cfg else ''}: {time.time() - t:.0f} s"); return R if cfg else get


def folder_scores(d):
    def get(s):
        f, m = f"{d}/post/{s.id}.npy", f"{d}/pm/{s.id}.npy"; return (np.load(f), np.load(m) if os.path.exists(m) else None) if os.path.exists(f) else (None, None)
    return get


def early(streams, name, get):
    """the first answer (37.5 ms before the final one) against the final value for the same sound: sums per sex"""
    for x, w in (("F", "women"), ("M", "men")):
        z = np.zeros(4)
        for s in streams:
            if s.sex != x or s.set != "ordinary": continue
            P = get(s)
            if P is None: continue
            on = s.gate(P[:, 0]); e = P[:-3:2, 4]; f = P[3::2, 2] * on[3::2]; n = min(len(e), len(f)); e, f = e[:n] * on[:-3:2][:n], f[:n]; b = (e > 0) & (f > 0); z += ((f > 0).sum(), b.sum(), (b & (np.abs(12 * np.log2(np.maximum(e, 1) / np.maximum(f, 1))) < 1)).sum(), ((e > 0) & (f == 0)).sum())
        if z[0]: print(f"  early answer, ordinary speech, {w}: given for {100 * z[1] / z[0]:.0f} % of the shown values, within 1 semitone of the final one in {100 * z[2] / max(1, z[1]):.1f} % (aim 98), then nothing in {100 * z[3] / max(1, z[1] + z[3]):.1f} %; {name}")


def evaluate(a, sets, base, out):
    """one table over one list of streams"""
    import guards as G
    T0 = time.time(); B = Bench(sets, base, "quick" in a, more=a.get("more")); os.makedirs(out, exist_ok=True) if out else None; D = {"truth, 25 ms": (.025, B.truths()[.025]), "truth, 12.5 ms": (.0125, B.truths()[.0125])}; det = B.baselines(); only = a.get("only", ",".join(det)).split(",")
    for k, d in det.items():
        if k in only: D[k] = (d[0], B.cached(k.replace(" ", "_").replace(",", ""), d))
    D["told the kind"] = (.025, B.told()); new, posts = {}, {}
    if a.get("posts") and not a.get("ckpt"): n, d = a["posts"].split("=", 1); posts[n] = folder(d)
    if a.get("ckpt"):
        run = a.get("runner", HERE + "/run_net.py"); cfg = config(a["cfg"]) if a.get("cfg") else DEC.Config()
        if "tune" in a: get = network(a["ckpt"], B, out, run); w = G.collect(B.streams, det["worker"]); cfg = tune(B.streams, get, B.truths, lambda d: G.broken(B.streams, d, w), no_veto=lambda p, v: G.no_veto(B.streams, p, v, w), up=float(a.get("up", 0))); P = decode_all(B.streams, get, [cfg])[0]
        else: P = network(a["ckpt"], B, out, run, cfg, "keep" in a)
        d = f"{out}/posts/{cfg.name}"; os.makedirs(d, exist_ok=True)
        for k, v in P.items():
            if v is not None: np.save(f"{d}/{k}.npy", v)
        posts[os.path.splitext(os.path.basename(a["ckpt"]))[0]] = lambda s: P.get(s.id)
        if "keep" not in a: [shutil.rmtree(f"{out}/{k}", ignore_errors=True) for k in ("post", "pm")]
    if a.get("against"): n, d = a["against"].split("=", 1); posts[n] = folder(d)
    for n, g in posts.items(): new[n] = of_posts(g); D[n] = (.0125, tally(B.streams, new[n])); D[n + ", 25 ms"] = (.025, tally(B.streams, of_posts(g, every=2))); D[n + ", linked"] = (.0125, tally(B.streams, linked(new[n]), new[n]))
    table(D, B.truths(), new); overview(D, B.truths()); falls(D, B.truths(), new); headline({n: d for n, d in D.items() if n != "told the kind"}, B.truths())
    for n in new: print(under(B.streams, n, new[n])); print(f"  look, mean of the scored cells: {n} as posted {calm(D[n], B.truths()):.0f}, with gaps up to 150 ms linked {calm(D[n + ', linked'], B.truths()):.0f}")
    for n, d in (new or {k: det[k] for k in only if k in DETECTORS[1:]}).items(): G.report(B.streams, n, d, det["worker"], out if n in new else None)
    if "drawn" in a:                     # the same guards for the line as it is drawn, gaps up to 150 ms linked
        for n, d in new.items(): G.report(B.streams, n + ", linked", linked(d), det["worker"], None)
    for n, g in posts.items(): early(B.streams, n, g)
    if new: rivals(D, B.truths(), new)
    if a.get("against"): versus(D, B.truths(), *list(new)[:2])
    print(f"\n{time.time() - T0:.0f} s in all")


def main():
    a = args(); polite(below=True); evaluate(a, a["sets"], a["base"], a.get("out"))
    if a.get("private"):
        l, b, d = a["private"].split("|"); os.makedirs(d, exist_ok=True); n = os.path.splitext(os.path.basename(a.get("ckpt", a.get("posts", "baselines").split("=")[0])))[0]
        with open(f"{d}/{n}.txt", "w") as f, contextlib.redirect_stdout(f): evaluate({k: v for k, v in a.items() if k not in ("tune", "quick", "against", "more")}, l, b, f"{d}/{n}")
        print(f"private streams: results in {d}")


DETECTORS = ("worker", "swiftf0", "rmvpe", "small network")
REAL = ("doubled, real", "slow and irregular, real")


def rivals(D, truths, new):
    """the plan's condition: a network can be chosen only if its Q beats every detector among the baselines in every creak cell; and the success reading of amendment 1"""
    det = [k for k in DETECTORS if k in D]
    for n in new:
        q = summary(D[n][1], truths[D[n][0]])[2]; o = {k: summary(D[k][1], truths[D[k][0]])[2] for k in det}; bad = []
        for c in CELLS:
            for x in "FM":
                if c[1] == "creak" and (c[0], x) in q: b = max(det, key=lambda k: o[k].get((c[0], x), -999)); bad += [f"{c[0]}, {'women' if x == 'F' else 'men'} ({q[(c[0], x)]:.0f} against {b} {o[b][(c[0], x)]:.0f})"] if q[(c[0], x)] <= o[b].get((c[0], x), -999) else []
        print(f"\n{n}: " + ("Q beats every baseline detector in every creak cell" if not bad else "Q is NOT above every baseline detector in: " + "; ".join(bad))); print("  real creak as amendment 1 reads it (more right than the worker with an interval above 0, more right than the others, fewer half + ringing than the worker, look at most 60):")
        for m in REAL:
            for x in "FM":
                if (m, x) not in D[n][1] or (m, x) not in D["worker"][1]: continue
                H, T = D[n]; sp, A = T[(m, x)]; W = draws(sp); f = lambda k, W=None: combine(aligned(D[k][1], (m, x), sp), SC.CAP, W); a, b = f(n), f("worker"); d = f(n, W)["right"] - f("worker", W)["right"]; lo, hi = np.percentile(d, [5, 95]); l = excess(a, combine(aligned(truths[H], (m, x), sp), SC.CAP))[0]; top = max((float(f(k)["right"][0]), k) for k in det if k != "worker") if len(det) > 1 else (0, "-")
                ok = (lo > 0, a["right"][0] > top[0], a["half"][0] + a["ring"][0] < b["half"][0] + b["ring"][0], l <= 60); print(f"    {'yes' if all(ok) else 'NO '} {m}, {'women' if x == 'F' else 'men'}: right {a['right'][0]:.0f} against {b['right'][0]:.0f} ({d.mean():+.0f} [{lo:+.0f}, {hi:+.0f}]), best other {top[1]} {top[0]:.0f}; half + ringing {a['half'][0] + a['ring'][0]:.0f} against {b['half'][0] + b['ring'][0]:.0f}; look {l:.0f}")


def versus(D, truths, a, b):
    d, lo, hi = difference(D[a], D[b], truths); print(f"\n{a} minus {b}: selection score {d:+.1f}, 90 % interval {lo:+.1f} .. {hi:+.1f}: " + ("better" if lo > 0 else "worse" if hi < 0 else f"no difference that this many speakers can show; the one with fewer drops is taken: {fallen(D[a][1]):.1f} against {fallen(D[b][1]):.1f} a minute"))


if __name__ == "__main__": main()
