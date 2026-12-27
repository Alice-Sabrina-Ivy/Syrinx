"""even_test.py -- the tests of amendments 9 to 13 (measurements/pitch-net-prereg-2026-12-21.md): any number of pitch lines on the cells of even_sets.py and even_sets2.py, with the limits, the number D and paired intervals.

  python -I even_test.py --rows=<even.json> --posts=<name>=<dir>,<name>=<dir> [--ref=final --old=r2b]
        [--bench=<dir of sets.py>,<base> --bench-posts=<name>=<dir>,..]     the bench's own real doubled voice, for D (today's worker: from <base>/worker)
        [--worker=<dir of worker.mjs>]                                       today's worker beside them, and the same cells with the voice detector's decision
  With the cells of amendment 12: --rows=<even.json>,<even3.json> --frames=<r1s.json>; a line's posts for the second list may lie in a folder of their own: --posts=<name>=<dir>+<dir>, --worker=<dir>+<dir>. With the first list
  alone every number and every printed line is that of amendment 10.
  With the cells of amendment 13 (mic_sets.py): --rows=<even.json>,<even3.json>,<mic.json> --frames=<r1s.json>,<r1s-steady.json>. --brief: only the limits, with the cells of --show=<words;..>.
  python -I even_test.py --rows=<even.json> --decode=<name>=<dir of run_net.py>=<decoder setting>,.. --out=<dir>        scores -> posts, <out>/<name>/<id>.npy

Read per 10 ms: the posted value nearest in time (no line between values). right, half, twice: within 10 % of the rate, of its half, of its double. A person counts for at most 100 frames in a cell; 90 % intervals: 2,000 draws of
persons, the same draws for every line. drops: score.py's sudden drops and leaps, a minute of voice. steps (amendment 12): neighbouring shown values, at most .3125 s apart, that differ by one octave within .15 octaves up or down while the
truth at both moments moves by less than half an octave, a minute of voice. late: after a true change it takes more than .5 s until 9 of the next 10 frames are right. The voice detector's decision is left out, because these cells ask for the octave.
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from concurrent.futures import ThreadPoolExecutor
import score as SC
from common import args, polite

CAP, B, H = 100, 2000, .0125
W = {"F": "women", "M": "men"}
R1, R2, S1, C1, C2, C3, C4, S3 = "R1 even doubled vowels", "R2 ordinary vowels", "S1 own source, clear", "C1 every second cycle out", "C2 even slow notes", "C3 even deep notes", "C4 shimmer and tremor", "S3 clear part"
S4, SLOW = "S4 held doubled notes, clear", "S3 slow part"
CURE = (R1, S1, S3, S4)          # what a cure has to reach; the other limits are what must not break (amendment 10)
REAL = "bench: doubled, real"
# the cells of amendment 12
R1S, S5, S5S, S6, H1, THIN, H2 = "R1s strongest fifth", "S5 held, real partials", "S5 strong frames", "S6 running, real partials", "H1 ordinary held notes", "H1 thin", "H2 real sung notes"
AFTER, LATER, INTO, UP, DOWN = "T1 slow, first .5 s after doubled, natural", "T1 slow, later, natural", "T1 into {} voice", "L1 up", "L1 down"
PLACES, KNOWN = ("webcam: ", "room: "), (H2, S6)                                   # KNOWN: no network of this study has missed them for shares, so keeping them proves nothing (amendment 13)
CALM = {"ordinary voice, pooled": ("S0 untouched voice", R2, "R3 ordinary", "S3 ordinary part"), "slow voice, pooled": (C1, SLOW)}          # octave steps are judged over all of these together (amendment 13): alone they hold 3-10 minutes and 0-5 steps
CAPS = {H2: 1000}                                                                 # frames that one person counts for, where it is not CAP


def tally(P, c, k):
    """posts (n, 5), truth, frames -> per frame right, half, twice, none, other"""
    i = np.flatnonzero(k); t, p = P[:, 1], np.nan_to_num(P[:, 2]).astype(float); v = p[np.clip(np.round((i * .01 - t[0]) / (t[1] - t[0])).astype(int), 0, len(t) - 1)]; on = v > 0; e = np.log2(np.where(on, v, 1) / c[i]); L = np.log2(1.1); r, h, d = (on & (np.abs(e - q) < L) for q in (0, -1, 1)); return np.c_[r, h, d, ~on, on & ~r & ~h & ~d].astype(float)


def octaves(t, p, c, k):
    """[steps down, steps up] of one octave while the truth stays within half an octave; at least one of the two moments in the frames k"""
    s = np.flatnonzero(p > 0)
    if len(s) < 2: return np.zeros(2)
    a, b = s[:-1], s[1:]; q = np.log2(p[b] / p[a]); i = lambda j: np.clip(np.round(t[j] * 100).astype(int), 0, len(c) - 1); u, v = c[i(a)], c[i(b)]; m = (t[b] - t[a] <= .3125) & (u > 0) & (v > 0) & (k[i(a)] | k[i(b)]) & (np.abs(np.abs(q) - 1) < .15) & (np.abs(np.log2(np.maximum(v, 1) / np.maximum(u, 1))) < .5); return np.array([(m & (q < 0)).sum(), (m & (q > 0)).sum()], float)


def lateness(P, c, turns):
    """[(name, s from the true change to the first moment from which 9 of the next 10 frames are right; 9 = never)]; a new part with less than .4 s of voice says nothing"""
    t, p = P[:, 1], np.nan_to_num(P[:, 2]).astype(float); T = np.arange(len(c)) * .01; v = p[np.clip(np.round((T - t[0]) / (t[1] - t[0])).astype(int), 0, len(t) - 1)]; ok = (v > 0) & (np.abs(np.log2(np.maximum(v, 1) / np.maximum(c, 1))) < np.log2(1.1)); o = []
    for a, b, name in turns:
        w = np.flatnonzero((T >= a) & (T < b) & (c > 0))
        if len(w) < 40: continue
        h = np.flatnonzero(np.convolve(ok[w], np.ones(10), "valid") > 8.5); o.append((name, float(T[w[h[0]]] - a) if len(h) else 9.))
    return o


class Cells:
    """{(cell, sex): {person: sums}} for one line: frames, right, half, twice, none, other, drops, leaps, octave steps down, up; late {(change, sex): {person: [s, ..]}}"""
    def __init__(s): s.d, s.late = {}, {}
    def add(s, cell, sex, who, v): s.d.setdefault((cell, sex), {}).setdefault(who, np.zeros(10)).__iadd__(np.r_[v, np.zeros(10 - len(v))])
    def table(s, key): names = sorted(s.d[key]); return names, np.array([s.d[key][n] for n in names])


def share(A, W=None, cap=CAP):
    """(persons, 10) -> percent of right, half, twice, none, other; drops + leaps a minute; octave steps a minute: both, down, up; W (draws, persons)"""
    W = np.ones((1, len(A))) if W is None else W; w = np.minimum(1, cap / np.maximum(A[:, 0], 1)); n = np.maximum(W @ (A[:, 0] * w), 1e-9)[:, None]; m = np.maximum(W @ A[:, 0], 1e-9); z = np.c_[100 * (W @ (A[:, 1:6] * w[:, None])) / n, 6000 * (W @ (A[:, 6] + A[:, 7])) / m]
    return z if A.shape[1] < 10 else np.c_[z, 6000 * (W @ (A[:, 8] + A[:, 9])) / m, 6000 * (W @ A[:, 8]) / m, 6000 * (W @ A[:, 9]) / m]


def tardy(d, W=None):
    """{person: [s, ..]} -> percent of the changes followed more than .5 s late"""
    A = np.array([(len(v), (np.array(v) > .5).sum()) for _, v in sorted(d.items())], float); W = np.ones((1, len(A))) if W is None else W; return 100 * (W @ A[:, 1]) / np.maximum(W @ A[:, 0], 1e-9)


def draws(n, key): r = np.random.default_rng((5, *map(ord, "".join(key)))); W = np.zeros((B, n)); np.add.at(W, (np.arange(B)[:, None], r.integers(0, n, (B, n))), 1); return W


def score(rows, get, gate=None, more=None):
    """more {cell: {stream: [frames]}}: cells that are a list of frames of streams with other cells"""
    C = Cells(); more = more or {}
    def one(r):
        P = get(r); c = np.load(r["truth"]).astype(float); m = np.load(r["marks"]); g = gate(r, P) if gate else None; P = P if g is None else np.where((np.arange(5) == 2)[None] & ~g[:, None], 0, P); q = np.nan_to_num(c); o = []
        for name in sorted({n for v in r["cells"].values() for n in v}): k = np.isin(m, [int(j) for j, v in r["cells"].items() if name in v]) & (q > 0); o.append((name, r["sex"], r["speaker"], np.r_[k.sum(), tally(P, c, k).sum(0), SC.fallen(P[:, 1].astype(float), np.nan_to_num(P[:, 2]).astype(float), c, k)[:2], octaves(P[:, 1].astype(float), np.nan_to_num(P[:, 2]).astype(float), q, k)])) if k.any() else None
        for name, F in more.items():
            if r["id"] in F: k = np.zeros(len(c), bool); k[F[r["id"]]] = True; o.append((name, r["sex"], r["speaker"], np.r_[k.sum(), tally(P, c, k).sum(0), SC.fallen(P[:, 1].astype(float), np.nan_to_num(P[:, 2]).astype(float), c, k)[:2], octaves(P[:, 1].astype(float), np.nan_to_num(P[:, 2]).astype(float), q, k)]))
        if r.get("turns"): o += [(r["sex"], r["speaker"], *l) for l in lateness(P, q, r["turns"])]
        return o
    with ThreadPoolExecutor(3) as ex:
        for o in ex.map(one, rows):
            for q in o: C.add(*q) if not isinstance(q[3], float) else C.late.setdefault((q[2], q[0]), {}).setdefault(q[1], []).append(q[3])
    return C


def paired(C, ref, cell, x, j): A, B_ = C.table((cell, x)), ref.table((cell, x)); assert A[0] == B_[0]; W_ = draws(len(A[0]), (cell, x)); return np.percentile(share(A[1], W_, CAPS.get(cell, CAP))[:, j] - share(B_[1], W_, CAPS.get(cell, CAP))[:, j], [5, 95])


def pooled(C, cells, x, W=None, who=None):
    """octave steps a minute over several cells together; a person is drawn with everything of theirs"""
    P = {}
    for c in cells:
        for w, v in C.d[(c, x)].items(): P[w] = P.get(w, 0) + np.array([v[0], v[8] + v[9]])
    A = np.array([P[w] for w in who or sorted(P)]); W = np.ones((1, len(A))) if W is None else W; return 6000 * (W @ A[:, 1]) / np.maximum(W @ A[:, 0], 1e-9), sorted(P)


def limits(z, ref, C, F):
    """the needed values of amendments 9 and 10 for one line -> [(cell, sex, what, value, limit, ok)]; z, ref: its shares and the final network's; C, F: their sums per person.
    C2 and C3 are notes, right or wrong as a whole: as every blocking guard of the plan they break past twice the allowed difference, or past it with a paired 90 % interval that leaves out "no change" """
    o = []
    def sure(cell, x, j, up): lo, hi = paired(C, F, cell, x, j); d = float(z[(cell, x)][j] - ref[(cell, x)][j]) * (1 if up > 0 else -1); return d > 2 * abs(up) + 1e-9 or (d > abs(up) + 1e-9 and (lo if up > 0 else -hi) > 0)
    def need(cell, x, what, v, lim, below): o.append((cell, x, what, v, lim, v <= lim if below else v >= lim))
    for x in "FM":
        v, f = lambda c, j: float(z[(c, x)][j]), lambda c, j: float(ref[(c, x)][j]); RI, HA, TW, DR = 0, 1, 2, 5
        need(R1, x, "half", v(R1, HA), 10, True); need(R1, x, "right", v(R1, RI), 87, False); need(R1, x, "drops", v(R1, DR), 10, True)
        need(R2, x, "right", v(R2, RI), f(R2, RI) - 1, False); need(R2, x, "twice", v(R2, TW), 1, True); need("R3 ordinary", x, "right", v("R3 ordinary", RI), f("R3 ordinary", RI) - .5, False)
        for c in (S1, S3, S4): need(c, x, "half", v(c, HA), 15 if x == "F" else 12, True); need(c, x, "right", v(c, RI), 72 if x == "F" else 80, False)
        need(C1, x, "right", v(C1, RI), f(C1, RI) - 2, False); [need(c, x, "twice", v(c, TW), min(f(c, TW) + 2, 10), True) for c in (C1, SLOW)]
        for c, up, top in ((C2, 2, 10), (C3, 1, 5)): o.append((c, x, "right", v(c, RI), f(c, RI) - 2, not sure(c, x, RI, -2))); o.append((c, x, "twice", v(c, TW), min(f(c, TW) + up, top), v(c, TW) <= top and not sure(c, x, TW, up)))
        need(C4, x, "half", v(C4, HA), 1, True); need(C4, x, "twice", v(C4, TW), f(C4, TW) + 1, True)
    return o


def limits12(z, ref, C, F):
    """the needed values of amendment 12 -> [(group, cell, sex, what, value, limit, ok, note)]; "over the final network": broken past twice the allowed difference, or past it with a paired 90 % interval that leaves out "no change" """
    o = []; RI, HA, TW, ST = 0, 1, 2, 6; cure, keep = "the cure", "what must not break"
    def need(g, cell, x, what, v, lim, below=True, note=""): o.append((g, cell, x, what, v, lim, v <= lim if below else v >= lim, note))
    def broken(d, up, lo): return d > 2 * up + 1e-9 or (d > up + 1e-9 and lo > 0)
    def over(cell, x, what, j, up, top=1e9, sign=1): d = sign * float(z[(cell, x)][j] - ref[(cell, x)][j]); q = paired(C, F, cell, x, j) if d > up else (0, 0); v = float(z[(cell, x)][j]); lo = q[0] if sign > 0 else -q[1]; o.append((keep, cell, x, what, v, min(float(ref[(cell, x)][j]) + sign * up, top) if sign > 0 else float(ref[(cell, x)][j]) - up, v <= top and not broken(d, up, lo), f"{sign * d:+.1f} against final"))
    def late(name, x): return float(tardy(C.late[(name, x)])[0]), float(np.median(np.concatenate([v for v in C.late[(name, x)].values()])))
    def late_over(name, x, up):
        A, B_ = C.late[(name, x)], F.late[(name, x)]; assert sorted(A) == sorted(B_); W = draws(len(A), (name, x)); d = tardy(A)[0] - tardy(B_)[0]; return broken(d, up, np.percentile(tardy(A, W) - tardy(B_, W), 5)), float(tardy(B_)[0])
    for x in "FM":
        v = lambda c, j: float(z[(c, x)][j]); need(cure, R1S, x, "half", v(R1S, HA), 20); need(cure, R1S, x, "right", v(R1S, RI), 75, False)
        for c in (S5, S6): need(cure, c, x, "half", v(c, HA), 15 if x == "F" else 12); need(cure, c, x, "right", v(c, RI), 72 if x == "F" else 80, False)
        need(cure, S5S, x, "half", v(S5S, HA), 20); l, m = late(INTO.format("doubled"), x); need(cure, INTO.format("doubled"), x, "late", l, 25); need(cure, INTO.format("doubled"), x, "median", m, .15)
        for c in (R1, S1, S3, S4, S5, S6): need(cure, c, x, "steps", v(c, ST), 10)
        over(H1, x, "twice", TW, 1, 2); over(THIN, x, "twice", TW, 2); T = C.d[(H1, x)]; bad = sum(100 * q[3] / q[0] > 10 for q in T.values()); need(keep, H1, x, "voices", bad, 2, note="readers with more than 10 % at twice")
        over(H2, x, "twice", TW, 1); over(H2, x, "right", RI, 1, sign=-1); A, B_ = C.d[(H2, x)], F.d[(H2, x)]; d = {w: 100 * (A[w][3] / A[w][0] - B_[w][3] / B_[w][0]) for w in A}; w = max(d, key=d.get); need(keep, H2, x, "singer", d[w], 5, note=f"twice over the final network, {w.split('-')[-1]}")
        for (n, cells), up in zip(CALM.items(), (2, 3)): (a, who), b = pooled(C, cells, x), pooled(F, cells, x)[0]; W = draws(len(who), (n, x)); d = float(a[0] - b[0]); lo = np.percentile(pooled(C, cells, x, W)[0] - pooled(F, cells, x, W)[0], 5); o.append((keep, n, x, "steps", float(a[0]), float(b[0]) + up, not broken(d, up, lo), f"{d:+.1f} against final"))
        for c in (H1, H2, "T1 ordinary"): over(c, x, "steps", ST, 2)
        for c in (C2, C3, "T1 slow"): over(c, x, "steps", ST, 3)
        over(AFTER, x, "twice", TW, 5); over(LATER, x, "twice", TW, 2)
        for n in ("ordinary", "slow"): l, _ = late(INTO.format(n), x); b, f = late_over(INTO.format(n), x, 3); o.append((keep, INTO.format(n), x, "late", l, max(5., f + 3), l <= 5 or not b, f"final {f:.1f}"))
        for n in (UP, DOWN): l, m = late(n, x); b, f = late_over(n, x, 5); o.append((keep, n, x, "late", l, min(10., f + 5), l <= 10 and not b, f"final {f:.1f}")); need(keep, n, x, "median", m, .15)
        if (PLACES[0] + C2, x) not in C.d: continue
        for p, notes, run in zip(PLACES, (8, 3), (3, 3)):                          # amendment 13: the same voices through a microphone at a desk
            for c, up in ((C1, run), (C2, notes), (C3, notes), (H1, 2)): over(p + c, x, "twice", TW, up)
            for n, up in ((INTO.format("slow"), 5), (DOWN, 3)): l, _ = late(p + n, x); b, f = late_over(p + n, x, up); o.append((keep, p + n, x, "late", l, f + up, not b, f"final {f:.1f}"))
    return o


def D(C, x, W=None):
    """weighted mean of right - half: R1 twice, S1 once, the bench's real doubled voice once where it is given. W {cell: draws}"""
    a = b = 0
    for c, w in ((R1, 2), (S1, 1), (REAL, 1)):
        if (c, x) in C.d: q = share(C.table((c, x))[1], None if W is None else W[(c, x)]); a = a + w * (q[:, 0] - q[:, 1]); b += w
    return a / b


def posts_of(w): return w[w[:, 1] > 0][:, [0, 1, 2, 3, 4]]          # worker.mjs's rows -> the posts


def main():
    a = args(); polite(below=True); lists = [json.load(open(f)) for f in a["rows"].split(",")]; rows = [r for l in lists for r in l]; more = {k: v for f in a["frames"].split(",") for k, v in json.load(open(f)).items()} if a.get("frames") else None; pairs = lambda k: [p.split("=") for p in a[k].split(",")] if a.get(k) else []
    if a.get("decode"):
        import decode as DEC; from bench import config
        for name, d, cfg in pairs("decode"):
            o = f"{a['out']}/{name}"; os.makedirs(o, exist_ok=True); F = config(cfg)
            def one(r): np.save(f"{o}/{r['id']}.npy", DEC.decode(np.load(f"{d}/post/{r['id']}.npy").astype(float), np.load(f"{d}/pm/{r['id']}.npy").astype(float) if os.path.exists(f"{d}/pm/{r['id']}.npy") else None, None, F))
            with ThreadPoolExecutor(3) as ex: list(ex.map(one, rows))
            print(name, len(rows), "streams decoded with", F.name, flush=True)
        return
    def folder(d, J):
        if "+" in d: at = {}; [at.setdefault(r["id"], q) for q in d.split("+") for r in J if os.path.exists(f"{q}/{r['id']}.npy")]; gone = [r["id"] for r in J if r["id"] not in at]
        else: at = None; gone = [r["id"] for r in J if not os.path.exists(f"{d}/{r['id']}.npy")]
        if gone: sys.exit(f"{d}: no posts for {len(gone)} of {len(J)} streams, first {gone[0]}")          # a line is judged on every stream or not at all
        return lambda r: np.load(f"{at[r['id']] if at else d}/{r['id']}.npy")
    get = {n: folder(d, rows) for n, d in pairs("posts")}; det = {n: score(rows, g, more=more) for n, g in get.items()}; look = {}
    if a.get("worker"):
        file = folder(a["worker"], rows)
        def raw(r): return look[r["id"]] if r["id"] in look else look.setdefault(r["id"], file(r))
        def posted(r): return posts_of(raw(r))
        def heard(r, P): w = raw(r); return w[np.clip(np.round(P[:, 0] / .025).astype(int) - 1, 0, len(w) - 1), 5] != 0
        det = {"worker": score(rows, posted, more=more), **det}; gated = {n: score(rows, g, heard) for n, g in get.items()}
    if a.get("bench"):                                                                              # the bench's real doubled voice, read the same way
        sets, base = a["bench"].split(","); J = [r for r in json.load(open(sets + "/dev.json")) if r["set"] == "real" and r["part"] == "dev"]
        own = lambda r: posts_of(np.load(f"{base}/worker/{r['id']}.npy"))
        for n, g in [(n, folder(d, J)) for n, d in pairs("bench-posts")] + ([("worker", own)] if "worker" in det else []):
            for r in J:
                P = g(r); c = np.load(r["truth"]).astype(float); K = np.load(r["kind"]); m = min(len(c), len(K)); c, k = c[:m], (K[:m] == 4) & (np.nan_to_num(c[:m]) > 0)
                if k.any(): det[n].add(REAL, r["sex"], r["speaker"], np.r_[k.sum(), tally(P, c, k).sum(0), SC.fallen(P[:, 1].astype(float), np.nan_to_num(P[:, 2]).astype(float), c, k)[:2]])
    keys = sorted({k for C in det.values() for k in C.d}); w = max(map(len, det)) + 1; V = {n: {k: share(C.table(k)[1], cap=CAPS.get(k[0], CAP))[0] for k in C.d} for n, C in det.items()}; new = len(lists) > 1
    for cell in sorted({k[0] for k in keys}):
        for x in "FM":
            if (cell, x) not in keys or "brief" in a and not any(q in cell for q in a.get("show", "\n").split(";")): continue
            A = next(C for C in det.values() if (cell, x) in C.d).table((cell, x))[1]; print(f"\n{cell}, {W[x]}: {int(A[:, 0].sum())} frames, {len(A)} persons" + " " * 6 + "right (90 %)       half (90 %)      twice   none  other   drops a min" + ("   octave steps a min (down + up)" if new else ""))
            for n, C in det.items():
                if (cell, x) in C.d: A = C.table((cell, x))[1]; z = V[n][(cell, x)]; lo, hi = np.percentile(share(A, draws(len(A), (cell, x)), CAPS.get(cell, CAP)), [5, 95], axis=0); print(f"  {n:{w}s} {z[0]:5.1f} ({lo[0]:3.0f}-{hi[0]:3.0f})   {z[1]:5.1f} ({lo[1]:3.0f}-{hi[1]:3.0f})   {z[2]:5.1f}  {z[3]:5.1f}  {z[4]:5.1f}   {z[5]:6.1f}" + (f"       {z[6]:6.1f} ({z[7]:.1f} + {z[8]:.1f})" if new else ""))
    for name in sorted({k for C in det.values() for k in C.late}): print(f"\n{name[0]}, {W[name[1]]}: " + "   ".join(f"{n}: {tardy(C.late[name])[0]:.1f} % late, " + "median {:.2f}, 90 % within {:.2f} s".format(*np.percentile(np.concatenate(list(C.late[name].values())), [50, 90])) for n, C in det.items() if name in C.late) + f"   ({sum(map(len, next(C for C in det.values() if name in C.late).late[name].values()))} changes)")
    ref = a.get("ref"); full = [n for n in V if all((c, x) in V[n] for c in (R1, R2, S1, S3, S4, SLOW, C1, C2, C3, C4, "R3 ordinary") for x in "FM")]
    if ref in V:
        print("\nTHE LIMITS (amendments 9 and 10); C1-C4, S3 slow, R2 and R3 are read against", ref)
        L = {n: limits(V[n], V[ref], det[n], det[ref]) for n in full}
        for i, q in enumerate(L[full[0]]): print(f"  {q[0]:27s} {W[q[1]]:6s} {q[2]:6s}" + "".join(f"  {n}: {L[n][i][3]:5.1f} {'<=' if q[2] in ('half', 'twice', 'drops') else '>='} {L[n][i][4]:5.1f} {'ok    ' if L[n][i][5] else 'MISSED'}" for n in full))
        for n in full:
            for what, on in (("the cure (R1, S1, S3 clear, S4)", True), ("what must not break", False)): g = [q for q in L[n] if (q[0] in CURE) == on]; miss = [f"{q[0].split(',')[0] if q[0] == SLOW else q[0].split()[0]} {q[2]} {W[q[1]]}" for q in g if not q[5]]; print(f"  {n}: {what}: {len(miss)} of {len(g)} missed" + (": " + "; ".join(miss) if miss else ""))
        if more and all((c, x) in V[n] for c in (R1S, S5, H1, H2, AFTER) for x in "FM" for n in full):
            print("\nTHE LIMITS OF AMENDMENTS 12 AND 13, read against", ref); L = {n: limits12(V[n], V[ref], det[n], det[ref]) for n in full}
            for i, q in enumerate(L[full[0]]): f = (lambda v: f"{v:6.2f}") if q[3] == "median" else (lambda v: f"{v:6.1f}"); print(f"  {q[1]:43s} {W[q[2]]:6s} {q[3]:6s}" + "".join(f"  {n}: {f(L[n][i][4])} {'>=' if q[3] == 'right' else '<='} {f(L[n][i][5])} {'ok    ' if L[n][i][6] else 'MISSED'}" for n in full) + (f"  ({q[7]})" if q[3] in ("voices", "singer") else ""))
            for n in full:
                for g in ("the cure", "what must not break"):
                    for kind, on in (("", False), (", cells that every network has kept so far", True)): u = [q for q in L[n] if q[0] == g and (q[1] in KNOWN) == on]; miss = [f"{q[1].split(',')[0]} {q[3]} {W[q[2]]}" for q in u if not q[6]]; print(f"  {n}: {g}, amendments 12 and 13{kind}: {len(miss)} of {len(u)} missed" + (": " + "; ".join(miss) if miss else "")) if u else None
        print("\nD = right minus half, R1 twice, S1, and the bench's real doubled voice" + ("" if a.get("bench-posts") else " (not given)"))
        for n in full:
            d = {x: float(D(det[n], x)[0]) for x in "FM"}; line = f"  {n:{w}s} women {d['F']:5.1f}  men {d['M']:5.1f}  lower {min(d.values()):5.1f}"
            if (REAL, "F") not in V[n] and any((REAL, "F") in v for v in V.values()): print(line + " | without the bench's real doubled voice: not to be compared"); continue
            for m in [m for m in (ref, a.get("old")) if m in V and m != n]:
                g = {}
                for x in "FM":
                    Q = {}
                    for c in (R1, S1, REAL):
                        if (c, x) in det[n].d and (c, x) in det[m].d: assert det[n].table((c, x))[0] == det[m].table((c, x))[0]; Q[(c, x)] = draws(len(det[n].d[(c, x)]), (c, x))
                    g[x] = (D(det[n], x, Q), D(det[m], x, Q)) if all((c, x) in Q for c in (R1, S1, REAL) if (c, x) in det[n].d) else None
                if all(g.values()): e = np.minimum(g["F"][0], g["M"][0]) - np.minimum(g["F"][1], g["M"][1]); lo, hi = np.percentile(e, [5, 95]); line += f" | minus {m}: {min(d.values()) - min(float(D(det[m], x)[0]) for x in 'FM'):+.1f} ({lo:+.1f} to {hi:+.1f})"
            print(line)
    if look:
        print("\nWITH THE VOICE DETECTOR'S DECISION: right / half / none, women; men")
        for cell in sorted({k[0] for k in keys} - {REAL}): print(f"  {cell[:40]:40s}" + "".join(f" {n}: " + "; ".join("{0:.0f} / {1:.0f} / {3:.0f}".format(*share(gated[n].table((cell, x))[1])[0]) for x in "FM" if (cell, x) in gated[n].d) + "  " for n in gated))


if __name__ == "__main__": main()
