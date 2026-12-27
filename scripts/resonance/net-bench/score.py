"""score.py -- the plan's table (measurements/resonance-net-prereg-2026-12-21.md, sections 4, 5 and 12) for women and men, beside the present test line T2 and the shipped line S0.

  python -I score.py --bench=<bench dir> --raw=<raw outputs dir> --net=N1 [--beside=T2,S0] [--fit] [--gate=app] [--full]

--fit  sets the readout's constants once per network and writes <raw>/<net>/const.json: c1, c2, c3 of the stated error and k1, k2 of a difference on the
       calibration readers, the half-life "balanced" (lowest Q that keeps guards 2 and 3 on the live set), the place scale.
--full also prints every condition. Results go to <raw>/<net>/score.json; the lines beside are read from theirs when it is newer than their raw answers (cache).
All numbers are percent of formant change (100 x ln). Women / men. Intervals: 90 %, bootstrap over voices.
"""
import hashlib, json, math, os, sys, time, warnings
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import readout as RO
from common import *
from line import Line, the_set
from run import SETS
warnings.filterwarnings("ignore", category=RuntimeWarning)

VERSION = 8
CAP, HELD_LEAST, NOTHING = 15.0, 5.0, 8.0
SX = "FM"
WRONG = 5.0                         # percent: "confidently wrong" starts here (and at 2.5 stated errors)
rnd = lambda a, n=2: None if a is None or not np.isfinite(a) else round(float(a), n)
nine = lambda a: float(np.nanquantile(a, 0.9)) if np.isfinite(np.asarray(a, float)).any() else math.nan      # 9 of 10 voices stay under it
med = lambda a: float(np.nanmedian(a)) if np.isfinite(np.asarray(a, float)).any() else math.nan


def draws(n, times=300, seed=0):
    return np.random.default_rng(seed).integers(0, n, (times, n))


def boot(per, f):
    """90 % interval of f(values of the voices), voices drawn with replacement"""
    per = np.asarray(per, float); per = per[np.isfinite(per)]
    if len(per) < 3: return [None, None]
    z = per[draws(len(per))]
    q = np.median(z, 1) if f is med else z.mean(1) if f is np.nanmean else np.quantile(z, 0.9, 1) if f is nine else [f(v) for v in z]
    return [rnd(np.nanquantile(q, 0.05)), rnd(np.nanquantile(q, 0.95))]


def by_sex(sex, val, f=med, keep=True):
    """one number per voice -> {"F": f, "M": f, "ci": .., "n": ..}"""
    o = {"ci": {}, "n": {}}
    for x in SX:
        v = np.asarray(val, float)[np.asarray(sex) == x]
        o[x] = rnd(f(v), 3)
        o["ci"][x] = boot(v, f)
        o["n"][x] = int(np.isfinite(v).sum())
    return o


# ---- the live set ---------------------------------------------------------------------------------------------------------------
def live(L, h, gate, detail=True):
    S = the_set(L.bench, "live"); V = L.view("live", h, gate); CL = L.clean("live")[:, None]; have = np.isfinite(CL[:, 0])
    if L.posts:      # the shipped line was run on a fixed half
        have &= L.ran("live")
    e, held = V.x - CL - S.truth, V.held - CL - S.truth
    cost = np.where(V.shown, np.minimum(np.abs(e), CAP) ** 2, np.where(np.isfinite(held), np.maximum(HELD_LEAST, np.minimum(np.abs(held), CAP)) ** 2, NOTHING ** 2))
    m = S.V & S.on & (S.time > 4) & S.tenth & have[:, None]; settled = m & (S.since > 3)
    voices = [v for v in dict.fromkeys(S.voice_id)]; vi = {v: i for i, v in enumerate(voices)}; ci = {c: i for i, c in enumerate(CONDS)}
    a, b = np.array([vi[v] for v in S.voice_id]), np.array([ci[c] for c in S.cond])
    sexv = np.array([S.sex[np.argmax(a == i)] for i in range(len(voices))])
    grpv = np.array([S.grp[np.argmax(a == i)] for i in range(len(voices))])
    cell = lambda z: (lambda o: (np.add.at(o, (a, b), z.sum(1)), o)[1])(np.zeros((len(voices), len(CONDS))))
    N, C, SH = cell(m), cell(np.where(m, cost, 0)), cell(m & V.shown)
    used = N.sum(1) > 0; o = dict(voices=voices, used=used, sexv=sexv, grpv=grpv, N=N, C=C)
    gi = {g: [ci[c] for c in cs] for g, cs in GROUPS.items()}

    def Q(pick, N=N, C=C):
        r = C[pick].sum(0) / np.maximum(N[pick].sum(0), 1e-9)
        gs = [r[gi[g]].mean() for g in GROUPS]
        return math.sqrt(np.mean(gs)), [math.sqrt(v) for v in gs], np.sqrt(r)
    o["Q"] = {}; o["Qg"] = {}; o["Qc"] = {}
    for x in SX:
        p = np.flatnonzero(used & (sexv == x)); q, gs, cs = Q(p); o["Q"][x] = q; o["Qg"][x] = gs; o["Qc"][x] = cs
        rg = np.random.default_rng(1); o.setdefault("Qboot", {})[x] = [Q(p[rg.integers(0, len(p), len(p))])[0] for _ in range(300)]
    o["Qmax"] = max(o["Q"].values())
    # speed: every change of 8 % or more, against the line's own values before and after
    curves = {}; T5 = 250
    x_ = np.where(V.shown, V.x, np.nan)
    for i, r in enumerate(S.rows):
        if not have[i]: continue
        st = r["steps"]
        for k in range(1, len(st)):
            d = st[k][1] - st[k - 1][1]; t = int(round(st[k][0] / 0.02))
            if abs(d) < 8: continue
            pre, post = np.nanmedian(x_[i, t - 200:t]), np.nanmedian(x_[i, t + 200:t + 400])
            y = (x_[i, t:t + T5] - pre) / (post - pre) if (post - pre) * np.sign(d) > 0.4 * abs(d) else None
            curves.setdefault((r["sex"], r["cond"]), []).append(y)

    def speed(cs, x):
        y = [q for c in cs for q in curves.get((x, c), [])]; z = [q for q in y if q is not None]
        if len(z) < 3: return [math.nan, math.nan, 0.0]
        w = np.nanmean(np.stack(z), 0); f = lambda p: float((np.argmax(w >= p) + 1) * 0.02) if (w >= p).any() else math.inf
        return [f(0.5), f(0.9), len(z) / len(y)]
    o["speed"] = {k: {x: speed(cs, x) for x in SX} for k, cs in {**{c: (c,) for c in CONDS}, **GROUPS}.items()}
    if not detail: return o
    # response: slope of the shown value on the truth, settled moments; no slope where shown under 30 % of the time
    share = SH / np.maximum(N, 1); sl = np.full(N.shape, np.nan)
    k = settled & V.shown
    for i in range(len(S.rows)):
        if share[a[i], b[i]] >= 0.3 and k[i].sum() > 20:
            t = S.truth[i, k[i]]
            t = t - t.mean()
            sl[a[i], b[i]] = (t * V.x[i, k[i]]).sum() / max((t * t).sum(), 1e-9) if (t * t).sum() > 1 else np.nan
    o["slope"], o["share"] = sl, share
    # truth of the stated error, confidently wrong, coverage
    ae = np.abs(e)
    o["E2"], o["S2"], o["NS"] = cell(np.where(k, e ** 2, 0)), cell(np.where(k, V.s ** 2, 0)), cell(k)
    o["bad"] = cell(k & (ae > WRONG) & (ae > 2.5 * V.s)); o["big"] = cell(k & (ae > 8))
    o["in1"], o["in2"] = cell(k & (ae <= V.s)), cell(k & (ae <= 2 * V.s))
    for nm, lo, hi in (("just", 0.3, 1), ("just2", 1, 2), ("just3", 2, 3)):
        q = m & V.shown & (S.since > lo) & (S.since <= hi) & (S.time > 9)
        o[nm] = [cell(np.where(q, e ** 2, 0)), cell(np.where(q, V.s ** 2, 0)), cell(q)]
    flips = (np.diff(V.shown.astype(int), axis=1) != 0) & S.on[:, 1:]
    o["flips"] = cell(flips * 1.0) / np.maximum(cell((S.V & S.on & have[:, None]) * 1.0) * 0.02 / 60, 1e-9)
    # pitch-only state against the unchanged one
    return o


def live_metrics(L, h, gate):
    o = live(L, h, gate)
    sx, used = o["sexv"], o["used"]
    M = {}
    ci = {c: i for i, c in enumerate(CONDS)}
    gi = {g: [ci[c] for c in cs] for g, cs in GROUPS.items()}
    M["Q"] = dict(F=rnd(o["Q"]["F"]), M=rnd(o["Q"]["M"]), ci={x: [rnd(np.quantile(o["Qboot"][x], p)) for p in (0.05, 0.95)] for x in SX}, n={x: int((used & (sx == x)).sum()) for x in SX})
    for j, g in enumerate(GROUPS): M[f"Q {g}"] = {x: rnd(o["Qg"][x][j]) for x in SX}
    for c in CONDS: M[f"Q {c}"] = {x: rnd(o["Qc"][x][ci[c]]) for x in SX}
    sl = np.where(used[:, None], o["slope"], np.nan)
    for c in CONDS:
        M[f"response {c}"] = by_sex(sx, sl[:, ci[c]])
        M[f"response<.5 {c}"] = {x: int((sl[sx == x, ci[c]] < 0.5).sum()) for x in SX}
    second = lambda v: np.sort(v[np.isfinite(v)])[1] if np.isfinite(v).sum() > 1 else math.nan
    for g in GROUPS: v = np.nanmean(sl[:, gi[g]], 1); M[f"response {g}"] = by_sex(sx, v); M[f"second lowest {g}"] = by_sex(sx, v, second)
    for k, q in o["speed"].items():
        M[f"halfway {k}"] = {x: rnd(q[x][0]) for x in SX}
        M[f"90 % {k}"] = {x: rnd(q[x][1]) for x in SX}
        M[f"followed {k}"] = {x: rnd(q[x][2]) for x in SX}
    P = {**{c: [ci[c]] for c in CONDS}, **gi}

    def ratio(num, den, cols, x, root=False):
        p = np.flatnonzero(used & (sx == x))
        z = np.stack([num[p][:, cols].sum(1), den[p][:, cols].sum(1)], 1)
        up = math.sqrt if root else float
        t = z.sum(0)
        if t[1] <= 0: return None, [None, None]
        q = z[draws(len(p))].sum(1)
        q = q[q[:, 1] > 0]
        r = q[:, 0] / q[:, 1]
        return rnd(up(t[0] / t[1]), 3), [rnd(up(np.quantile(r, w))) for w in (0.05, 0.95)]
    for k, cols in P.items():
        for nm, a, b, rt in (("truth", o["E2"], o["S2"], True), ("wrong", 100 * o["bad"], o["NS"], False), ("shown", 100 * o["share"] * o["N"], o["N"], False), ("rms", o["E2"], o["NS"], True), ("stated", o["S2"], o["NS"], True), ("within s", 100 * o["in1"], o["NS"], False), ("within 2 s", 100 * o["in2"], o["NS"], False),
                             ("over 8 %", 100 * o["big"], o["NS"], False)) + tuple((f"{z} {n}", o[n][i], o[n][2], True) for n in ("just", "just2", "just3") for i, z in ((0, "rms"), (1, "stated"))):
            r = {x: ratio(a, b, cols, x, rt) for x in SX}; M[f"{nm} {k}"] = dict(F=r["F"][0], M=r["M"][0], ci={x: r[x][1] for x in SX})
        M[f"flips {k}"] = {x: rnd(np.median(o["flips"][used & (sx == x)][:, cols])) for x in SX}
    M["shown -6"] = M["shown light-6"]
    bad = o["big"] / np.maximum(o["NS"], 1)
    M["_ruined live"] = [[o["voices"][j], c, rnd(100 * bad[j, ci[c]], 0)] for c in ("clean", "light12") for j in np.flatnonzero(used) if o["NS"][j, ci[c]] > 20 and bad[j, ci[c]] > 0.10]
    M["_sexes"] = dict(zip(o["voices"], sx))
    M["_cost"] = dict(voices=o["voices"], sex=sx.tolist(), used=used.tolist(), C=np.round(o["C"], 2).tolist(), N=o["N"].tolist())
    return M


# ---- the smaller sets (clean gate) ----------------------------------------------------------------------------------------------
def settled_mean(V, S, a, b=None):
    """mean of the shown value over the scored moments between a and b seconds; nan where shown under 30 % of them; share shown"""
    m = S.V & S.on & (S.time > a) & (S.time <= (b or 1e9)); k = m & V.shown; n = m.sum(1); sh = k.sum(1) / np.maximum(n, 1)
    return np.where(sh >= 0.3, np.where(k, V.x, 0).sum(1) / np.maximum(k.sum(1), 1), np.nan), np.where(n > 0, sh, np.nan)


def steady(L, h, M):
    S = the_set(L.bench, "steady"); V = L.view("steady", h); x = np.where(S.on & S.tenth, V.held, np.nan)
    i = np.flatnonzero(S.kind == "L"); sd = np.array([np.nanstd(x[j][S.time > 15]) for j in i]); M["wobble"] = by_sex(S.sex[i], sd)
    M["halves"] = by_sex(S.sex[i], [abs(np.nanmedian(x[j][(S.time > 8) & (S.time <= 45)]) - np.nanmedian(x[j][S.time > 50])) for j in i], np.nanmean)
    for k, vs in (("12 %", ("U12", "D12")), ("6 %", ("U6", "D6"))):
        T, R = {x_: [[], []] for x_ in SX}, {x_: [] for x_ in SX}
        for v in vs:
            for j in np.flatnonzero(S.kind == v):
                y, t, sg = x[j], S.time, 1 if v[0] == "U" else -1
                a, b = np.nanmedian(y[(t > 14) & (t <= 24)]), np.nanmedian(y[(t > 38) & (t <= 48)])
                R[S.sex[j]].append((b - a) / S.rows[j]["steps"][1][1])
                for q, lv in ((0, 0.5), (1, 0.9)):
                    p = np.flatnonzero((t > 24) & ((y - (a + lv * (b - a))) * sg >= 0))
                    T[S.sex[j]][q].append(t[p[0]] - 24 if len(p) and (b - a) * sg > 0 else math.inf)
        M[f"steady {k} halfway"], M[f"steady {k} 90 %"], M[f"steady {k} response"] = {x_: rnd(np.median(T[x_][0])) for x_ in SX}, {x_: rnd(np.median(T[x_][1])) for x_ in SX}, {x_: rnd(med(R[x_])) for x_ in SX}
    lv = L.level("steady", 1.0); cut = lambda s, x_: lv[(S.kind == "L") & (S.sex == x_) & (S.grp == s)]
    for s in ("dev", "conf"): M[f"AUC {s}"] = rnd(auc(cut(s, "F"), cut(s, "M")), 3)


def readings(L):
    """5 s readings of the held-out readers -> the place scale: every kind of recording and every reader the same weight"""
    out = {x: [] for x in SX}
    for st, rows in (("clean", None), ("steady", "L")):
        if not L.has(st) or L.posts: continue
        S = the_set(L.bench, st); v, la, _ = L.raws(st); w = np.exp(np.clip(la, *RO.LA)) * S.on * S.V; n = 250; T = w.shape[1] // n
        W, X, G = (z[:, :T * n].reshape(len(z), T, n).sum(2) for z in (w, w * v, S.V & S.on))
        for j in range(len(S.rows)):
            if rows and S.kind[j] != rows: continue
            k = G[j] > 100
            if k.sum() >= 2:
                src = "libri" if st == "steady" else "libri" if S.rows[j]["extra"]["src"] == "libri" else "own"
                out[S.sex[j]].append((src, 100 * X[j, k] / W[j, k]))
    r = {}
    for x, q in out.items():
        c = {s: sum(1 for a, _ in q if a == s) for s in ("libri", "own")}
        val, wt = np.concatenate([v for _, v in q]), np.concatenate([np.full(len(v), 1 / len(v) / c[s]) for s, v in q])
        i = np.argsort(val)
        cw = np.cumsum(wt[i]) / wt.sum()
        f = lambda p: float(np.interp(p, cw, val[i]))
        md = np.array([np.median(v) for _, v in q])
        mw = np.array([1 / c[s] for s, _ in q])
        i2 = np.argsort(md)
        r[x] = dict(typical=float(np.interp(0.5, np.cumsum(mw[i2]) / mw.sum(), md[i2])), band=[f(0.1), f(0.9)], n=len(q), sd_reading=float(np.median([np.std(v) for _, v in q])))
    return r


def pitch(L, h, M):
    S = the_set(L.bench, "pitch"); V = L.view("pitch", h); y, sh = settled_mean(V, S, 3.0); D = {}
    for c in dict.fromkeys(S.cond):
        r = {}
        for v in dict.fromkeys(S.voice_id):
            i = np.flatnonzero((S.voice_id == v) & (S.cond == c)); k = i[np.isfinite(y[i])]
            if len(k) >= 3: r[v] = np.polyfit(np.log([float(S.kind[j]) for j in k]), y[k], 1)[0] * math.log(2.3)
        sx = np.array([S.sex[np.argmax(S.voice_id == v)] for v in r]); D[c] = r
        M[f"pitch {c}"] = by_sex(sx, list(r.values()))
        M[f"|pitch| {c}"] = by_sex(sx, np.abs(list(r.values())))
        M[f"pitch shown {c}"] = by_sex(S.sex[S.cond == c], 100 * sh[S.cond == c], np.nanmean)


def switches(L, h, M):
    S = the_set(L.bench, "switches"); V = L.view("switches", h); D = {}
    x = np.where(V.shown, V.x, np.nan)
    for i, r in enumerate(S.rows):
        if L.posts and not np.isfinite(V.x[i]).any(): continue
        w = [np.nanmean(np.where(S.V[i, int(t / 0.02) + 100:int(t / 0.02) + 250], x[i, int(t / 0.02) + 100:int(t / 0.02) + 250], np.nan)) for t, _ in r["steps"]]
        A, B = np.nanmean(w[2::2]), np.nanmean(w[1::2])
        d = r["steps"][1][1] - r["steps"][0][1]
        q = dict(size=B - A, sex=r["sex"])
        if d and (B - A) * np.sign(d) > 0.4 * abs(d):
            C = [((x[i, int(t / 0.02):int(t / 0.02) + 250] - (B if k % 2 == 0 else A)) / ((A - B) if k % 2 == 0 else (B - A))) for k, (t, _) in enumerate(r["steps"]) if k]
            c = np.nanmean(C, 0)
            q["half"] = float((np.argmax(c >= 0.5) + 1) * 0.02) if (c >= 0.5).any() else math.inf
            q["over"] = float((np.nanmax(c) - 1) * abs(B - A))
        D.setdefault(r["kind"], []).append(q)
    for k, q in D.items():
        sx = [p["sex"] for p in q]
        M[f"switch {k}"] = by_sex(sx, [p["size"] for p in q])
        M[f"|switch| {k}"] = by_sex(sx, [abs(p["size"]) for p in q])
        if k != "pitch":
            M[f"switch halfway {k}"] = by_sex(sx, [p.get("half", math.inf) for p in q], lambda v: float(np.median(v)) if len(v) else math.nan)
            M[f"switch overshoot {k}"] = by_sex(sx, [p.get("over", math.nan) for p in q])


def background(L, h, M, gate):
    S = the_set(L.bench, "background")
    V = L.view("background", h, gate)
    t = S.time
    a, b = int(9.9 / 0.02) - 1, int(15.9 / 0.02) - 1
    x0 = np.where(L.ran("background"), V.held[:, a], np.nan)
    seg = V.shown[:, a + 1:b + 1] & True
    last = np.where(seg.any(1), seg.shape[1] - 1 - np.argmax(seg[:, ::-1], 1), -1)
    d = np.where(last >= 0, np.abs(V.x[np.arange(len(x0)), a + 1 + np.maximum(last, 0)] - x0), 0.0)
    d = np.where(np.isfinite(x0), d, np.nan)
    far = np.nanmax(np.where(seg, np.abs(V.x[:, a + 1:b + 1] - x0[:, None]), 0), 1)
    on = seg.mean(1)
    for k in ("esc", "voice", "voice-6"):
        i = S.kind == k; g = "" if gate == "app" else f" ({gate} gate)"
        for nm, z, f in ((f"background {k} median", d, med), (f"background {k} 9 of 10", d, nine), (f"background {k} farthest", far, med), (f"background {k} shown", 100 * on, np.nanmean)):
            M[nm + g] = by_sex(S.sex[i], z[i], f)


def start(L, h, M):
    S = the_set(L.bench, "start")
    CL = L.clean("start")[:, None]
    V = L.view("start", h)
    R = L.view("start", h, min_voice=0)
    vt = np.cumsum(S.V, 1) * 0.02
    m = S.V & S.on & (vt <= 4)
    e, r0 = V.x - CL, R.x - CL; first = np.where(V.shown.any(1), vt[np.arange(len(vt)), np.argmax(V.shown, 1)], np.nan)
    for c in ("clean", "room", "both"):
        i = np.isin(S.cond, ("clean", "room") if c == "both" else (c,))[:, None]
        for nm, lo, hi in (("after 1 s", 1, 4), ("at 0.3 s", 0.25, 0.35), ("at 1 s", 0.9, 1.1), ("at 2 s", 1.9, 2.1)):
            for z, q in (("rms", e), ("stated", V.s)):
                o = {}
                for x in SX:
                    k = m & V.shown & i & (vt > lo) & (vt <= hi) & (S.sex == x)[:, None]
                    o[x] = rnd(math.sqrt(np.mean(q[k] ** 2))) if k.sum() > 20 else None
                M[f"start {z} {nm} {c}"] = o
        M[f"start first shown {c}"] = by_sex(S.sex[i[:, 0]], first[i[:, 0]])
        M[f"start never shown {c}"] = {x: int(np.isnan(first[i[:, 0] & (S.sex == x)]).sum()) for x in SX}
    k = S.V & S.on & (vt <= 1) & (vt >= 0.1) & np.isfinite(r0) & R.shown
    return math.sqrt(np.mean(r0[k] ** 2) / np.mean(R.s[k] ** 2)) if k.sum() > 50 and not L.plain else None


def pairs(L, M):
    """two readings of 5 s: their difference, its stated error, how often a 5 % step is told from none"""
    r = differences(L, "pairs", ((0.1, 5.0), (5.1, 10.0))); S = the_set(L.bench, "pairs"); c = L.c
    if r is None: return
    d, P1, P2 = r; k = S.kind; sg = np.array([np.sign(q["steps"][1][1]) for q in S.rows])
    if not L.plain: s = 100 * np.sqrt(c.get("k1", 1) * P1 + c.get("k2", 1) * P2)
    else: s = np.full(len(d), np.nan)
    for nm, i in (("clean", S.cond == "clean"), ("everyday", np.ones(len(d), bool))):
        a, b = i & (k == "same"), i & (k == "step"); sd = lambda v: float(np.sqrt(np.nanmean(v ** 2)))
        M[f"pairs error {nm}"] = by_sex(S.sex[a], d[a], sd)
        M[f"pairs stated {nm}"] = by_sex(S.sex[a], s[a], sd)
        M[f"pairs step read {nm}"] = by_sex(S.sex[b], d[b] * sg[b])
        if not L.plain:
            M[f"pairs told apart {nm}"] = by_sex(S.sex[b], 100.0 * (d[b] * sg[b] > 1.645 * s[b]), np.nanmean)
            M[f"pairs false change {nm}"] = by_sex(S.sex[a], 100.0 * (np.abs(d[a]) > 1.645 * s[a]), np.nanmean)


def differences(L, st, windows, truth_too=False):
    """difference of two long readings of a row, and what its error is made of: 1/K1 + 1/K2, b1 + b2"""
    if L.posts or not L.has(st): return None
    S = the_set(L.bench, st); v, la, lb = L.raws(st); w = np.exp(np.clip(la, *RO.LA)) * S.on * S.V; o = []
    for a, b in windows:
        k = w * (S.time > a) * (S.time <= b)
        K = np.maximum(k.sum(1), 1e-9)
        o.append((100 * (k * v).sum(1) / K, 1 / K, (k * np.exp(np.clip(lb, *RO.LB))).sum(1) / K))
    return o[1][0] - o[0][0], o[0][1] + o[1][1], o[0][2] + o[1][2]


def moves(L, M):
    S = the_set(L.bench, "moves"); y = L.level("moves", 0.5); g = lambda v, n: y[S.row[f"{v}-{n}"]] if f"{v}-{n}" in S.row else math.nan
    for kind, label in (("voice", "voices"), ("twin", "rebuilt")):
        vs = list(dict.fromkeys(S.voice_id[S.kind == kind]))
        sx = np.array([S.sex[np.argmax(S.voice_id == v)] for v in vs])
        gp = np.array([S.grp[np.argmax(S.voice_id == v)] for v in vs])
        t = "twin-" if kind == "twin" else ""
        for f in range(4):
            r = np.array([(g(v, f"{t}F{f + 1}+") - g(v, f"{t}F{f + 1}-")) / 16 for v in vs]); M[f"F{f + 1} {label}"] = by_sex(sx, r)
            M[f"_F{f + 1} {label} by group"] = {q: rnd(med(r[gp == q])) for q in dict.fromkeys(gp)}
        if kind == "twin": M["all rebuilt"] = by_sex(sx, [(g(v, "twin-all+8") - g(v, "twin-all-8")) / 16 for v in vs])
        else:
            for p in (6, 8, 12): M[f"all {p} % voices"] = by_sex(sx, [(g(v, f"all{p:+d}") - g(v, f"all{-p:+d}")) / (2 * p) for v in vs])


def place(L, M):
    """speakers of Hillenbrand et al. against their hand-measured formants, vowels averaged out"""
    S = the_set(L.bench, "place")
    y = L.level("place", 0.0, gate=False)
    a = np.array([r["extra"]["measured"] for r in S.rows])
    v = S.kind
    ok = np.isfinite(y)
    vm = {q: (a[ok & (v == q)].mean(), y[ok & (v == q)].mean()) for q in dict.fromkeys(v)}
    da, dy = a - np.array([vm[q][0] for q in v]), y - np.array([vm[q][1] for q in v])
    sp = list(dict.fromkeys(S.voice_id))
    sx = np.array([S.sex[np.argmax(S.voice_id == p)] for p in sp])
    A_, Y_ = (np.array([np.mean(z[ok & (S.voice_id == p)]) for p in sp]) for z in (da, dy))
    e = (Y_ - Y_.mean()) - (A_ - A_.mean())
    M["place error"] = dict(both=rnd(e.std()), F=rnd(e[sx == "F"].std()), M=rnd(e[sx == "M"].std()), shift={x: rnd(e[sx == x].mean()) for x in SX}, ci=boot(e, np.std), n=len(e))
    M["place r"] = {x: rnd(np.corrcoef(A_[sx == x], Y_[sx == x])[0, 1]) for x in SX}
    M["place slope"] = {x: rnd(np.polyfit(A_[sx == x], Y_[sx == x], 1)[0]) for x in SX}
    M["place gap"] = dict(measured=rnd(A_[sx == "F"].mean() - A_[sx == "M"].mean()), read=rnd(Y_[sx == "F"].mean() - Y_[sx == "M"].mean()))
    M["vowels"] = by_sex(sx, [np.std([dy_ for dy_ in (y - Y_[i])[ok & (S.voice_id == p)]]) for i, p in enumerate(sp)])
    odd = np.array([int(p[1:]) % 2 == 1 for p in sp])
    M["_place_sd"] = dict(fit=rnd(np.sqrt(np.mean(e[odd] ** 2)), 3), test=rnd(np.sqrt(np.mean(e[~odd] ** 2)), 3))


def real(L, M):
    if L.has("ears"):
        S = the_set(L.bench, "ears")
        y = L.level("ears", 0.0 if not L.posts else 8.0, gate=False) if L.name != "T2+S0" else L.level("ears")
        g = dict(zip(zip(S.voice_id, S.kind), y))
        sx = dict(zip(S.voice_id, S.sex))
        X = dict(zip(zip(S.voice_id, S.kind), (r["extra"] for r in S.rows)))
        P = list(sx)
        a, b, c, s = [], [], [], []
        for k in "HLO":
            d = np.array([g[(p, k)] - g[(p, "R")] for p in P])
            M[f"EARS {dict(H='high', L='low', O='loud')[k]}"] = by_sex([sx[p] for p in P], d)
            a += d.tolist()
            b += [X[(p, k)]["measured"] for p in P]
            c += [X[(p, k)]["old"] for p in P]
            s += [sx[p] for p in P]
            M[f"_EARS {k} measured"] = by_sex([sx[p] for p in P], [X[(p, k)]["measured"] for p in P])
        a, b, c, s = map(np.array, (a, b, c, s))
        ok = np.isfinite(a)
        M["EARS rank"] = dict(both=rnd(rank_corr(a[ok], b[ok]), 3), F=rnd(rank_corr(a[ok & (s == "F")], b[ok & (s == "F")]), 3), M=rnd(rank_corr(a[ok & (s == "M")], b[ok & (s == "M")]), 3), old=rnd(rank_corr(a[ok], c[ok]), 3))
        lv = {x: [g[(p, "R")] for p in P if sx[p] == x] for x in SX}; M["AUC EARS"] = rnd(auc(lv["F"], lv["M"]), 3)
    if L.has("teachers"):
        S = the_set(L.bench, "teachers")
        y = L.level("teachers", 0.0 if not L.posts else 8.0, gate=False) if L.name != "T2+S0" else L.level("teachers")
        g = {(r["voice"],) + tuple(r["kind"].split("-")): v for r, v in zip(S.rows, y)}
        res, oth = {}, {}
        for (t, p, r, w), v in g.items():
            for a, b in (("low", "med"), ("med", "high"), ("low", "high")):
                if r == a and (t, p, b, w) in g: res.setdefault(f"{a}>{b}", []).append(g[(t, p, b, w)] - v)
            if p == "low" and (t, "high", r, w) in g: oth.setdefault("pitch", []).append(g[(t, "high", r, w)] - v)
            if w == "low" and (t, p, r, "high") in g: oth.setdefault("weight", []).append(g[(t, p, r, "high")] - v)
        al = np.array(sum(res.values(), []))
        al = al[np.isfinite(al)]
        M["teachers order"] = rnd(100 * np.mean(al > 0), 1)
        M["teachers low to high"] = rnd(med(res["low>high"]))
        M["teachers pitch"], M["teachers weight"] = rnd(med(oth["pitch"])), rnd(med(oth["weight"]))
        M["teachers n"] = len(al)
        F = S.rows[0]["extra"]["pairs"]
        z = [(g[tuple(b.split("-"))] - g[tuple(a.split("-"))], m, o) for _, a, b, m, o in F if tuple(a.split("-")) in g and tuple(b.split("-")) in g]
        z = np.array([q for q in z if np.isfinite(q).all()])
        M["teachers rank"] = rnd(rank_corr(z[:, 0], z[:, 1]), 3)
        M["teachers rank old"] = rnd(rank_corr(z[:, 0], z[:, 2]), 3)
        M["teachers size"] = rnd(np.polyfit(z[:, 1], z[:, 0], 1)[0])


def ordinary_men(L, M, scale):
    """how many of the 60 ordinary men of the earlier study read more than a third of the way to the typical woman"""
    a, b = scale
    S = the_set(L.bench, "steady")
    y = L.level("steady", 1.0)
    m = [y[i] for i in np.flatnonzero((S.kind == "L") & (S.sex == "M"))]
    if L.has("ears"):
        E = the_set(L.bench, "ears")
        z = L.level("ears", 0.0, gate=False)
        m += [z[i] for i in np.flatnonzero((E.kind == "R") & (E.sex == "M"))]
    u = (np.array(m) - a) / (b - a)
    M["men read as women"] = dict(count=int(np.nansum(u > 1 / 3)), n=int(np.isfinite(u).sum()), median=rnd(med(u)))


def source(L, M):
    """source changes: how far a reading moves although the formants did not"""
    S = the_set(L.bench, "source"); d = L.level("source", 0.5) - L.clean("source")
    for k in dict.fromkeys(S.kind):
        if k in ("base", "psola", "light6-psola"): continue
        i = S.kind == k
        M[f"source {k}"] = by_sex(S.sex[i], d[i])
        M[f"|source| {k}"] = by_sex(S.sex[i], np.abs(d[i]))
        M[f"|source| 9 of 10 {k}"] = by_sex(S.sex[i], np.abs(d[i]), nine)


def mics(L, M):
    """six microphones at three noise levels: how far a reading moves, and single formants through them"""
    S = the_set(L.bench, "mics")
    y = L.level("mics", 0.5)
    d = y - L.clean("mics")
    mv = np.array([r["extra"]["move"] for r in S.rows])
    vs = list(dict.fromkeys(S.voice_id))
    sx = np.array([S.sex[np.argmax(S.voice_id == v)] for v in vs])
    for c in dict.fromkeys(S.cond):
        i = S.cond == c
        b = i & (mv == "base")
        M[f"mic {c}"] = by_sex(S.sex[b], np.abs(d[b]))
        M[f"mic worst {c}"] = by_sex(S.sex[b], np.abs(d[b]), np.nanmax)
        q = {(v, m): z for v, m, z in zip(S.voice_id[i], mv[i], y[i])}
        for f in range(4): M[f"mic F{f + 1} {c}"] = by_sex(sx, [(q[(v, f"F{f + 1}+")] - q[(v, f"F{f + 1}-")]) / 16 for v in vs])


def damage(L, M):
    S = the_set(L.bench, "damage")
    y = L.level("damage", 0.5)
    g = {(v, k, r["steps"][0][1]): q for v, k, r, q in zip(S.voice_id, S.kind, S.rows, y)}
    vs = list(dict.fromkeys(S.voice_id))
    sx = np.array([S.sex[np.argmax(S.voice_id == v)] for v in vs])
    for k in dict.fromkeys(S.kind):
        M[f"damage response {k}"] = by_sex(sx, [(g[(v, k, 8.0)] - g[(v, k, -8.0)]) / 16 for v in vs])
        M[f"damage lowest {k}"] = by_sex(sx, [(g[(v, k, 8.0)] - g[(v, k, -8.0)]) / 16 for v in vs], np.nanmin)
        if k != "clean":
            d = np.array([g[(v, k, 0.0)] - g[(v, "clean", 0.0)] for v in vs])
            M[f"damage drift {k}"] = by_sex(sx, d)
            M[f"|damage drift| {k}"] = by_sex(sx, np.abs(d))


def light(L, h, M):
    S = the_set(L.bench, "light")
    V = L.view("light", h)
    CL = L.clean("light")
    e = V.x - CL[:, None] - S.truth
    m = S.V & S.on & (S.time > 3) & S.tenth
    k = m & V.shown
    y, sh = settled_mean(V, S, 3.0)
    mv = np.array([r["steps"][0][1] for r in S.rows])
    vs = list(dict.fromkeys(S.voice_id))
    sx = np.array([S.sex[np.argmax(S.voice_id == v)] for v in vs])
    ruined = []
    for kind in ("A", "A+air", "B"):
        for c in ("light12", "light6", "light0", "light-6"):
            i = (S.kind == kind) & (S.cond == c)
            g = {(v, p): j for v, p, j in zip(S.voice_id[i], mv[i], np.flatnonzero(i))}
            q = f"{kind} {c[5:]}"
            M[f"light response {q}"] = by_sex(sx, [(y[g[(v, 8.0)]] - y[g[(v, -8.0)]]) / 16 for v in vs])
            M[f"light place {q}"] = by_sex(sx, [abs(y[g[(v, 0.0)]] - CL[g[(v, 0.0)]]) for v in vs])
            M[f"light shown {q}"] = by_sex(S.sex[i], 100 * sh[i], np.nanmean)
            for nm, z in (("rms", e), ("stated", V.s)):
                M[f"light {nm} {q}"] = {x: rnd(math.sqrt(np.mean(z[k & (i & (S.sex == x))[:, None]] ** 2))) if (k & (i & (S.sex == x))[:, None]).sum() > 50 else None for x in SX}
            if c == "light12":
                for v in vs:
                    j = [g[(v, p)] for p in (0.0, 8.0, -8.0)]; n = k[j].sum(); b = (np.abs(e[j]) > 8)[k[j]].sum()
                    if n > 40 and b > 0.1 * n: ruined.append([v, f"recipe {kind}", rnd(100 * b / n, 0)])
    M["_ruined light"] = ruined; M["_sexes"] |= {v: s for v, s in zip(vs, sx)}


def gap(L, M):
    S = the_set(L.bench, "gap")
    for k in ("gap", "vox"):
        y = L.level("gap", 36.0)
        g = {(v, r["extra"]["sign"]): q for v, r, q, kk in zip(S.voice_id, S.rows, y, S.kind) if kk == k}
        vs = list(dict.fromkeys(S.voice_id))
        sx = [S.sex[np.argmax(S.voice_id == v)] for v in vs]
        M[f"only the {'background' if k == 'gap' else 'voice'} changes"] = by_sex(sx, [100 * (g[(v, 1)] - g[(v, -1)]) / (200 * math.log(1.12)) for v in vs])


def displays(L, h, M):
    """what the two displays need (plan, section 9): the wobble and the speed at "fast" and "steady" beside "balanced" """
    for nm, k in (("fast", h / 2), ("steady", 2 * h)):
        q = {}; steady(L, k, q); M[f"wobble {nm}"] = q["wobble"]
        if L.has("live"): sp = live(L, k, "app", detail=False)["speed"]["clean"]; M[f"halfway clean {nm}"] = {x: rnd(sp[x][0]) for x in SX}


# ---- the constants --------------------------------------------------------------------------------------------------------------
def fit_errors(L):
    """into L.c, on the calibration readers, all half-lives together: d1, d2 of the difference between the two averages where nothing has changed yet, c1, c2 of the evidence part on settled moments, then c3 of the
    moving part from 0.5 s after a change on, k1, k2 of a difference. L.c["gain"] has to be there"""
    c = L.c; L.cache.clear(); L.places.clear()
    S = the_set(L.bench, "cal"); CL = L.clean("cal")[:, None]; m = S.V & S.on & S.tenth; still = m & (S.time > 3) & (np.abs(S.since - S.time) < 1e-6); v, la, lb = L.raws("cal"); g = (S.pad(S.gate("clean"), S.idx) > 0) & S.on; q = []
    for h in RO.SLOW: x, y, i, b = RO.average(v, la, lb, g, h)[0], *(RO.average(v, la, lb, g, h / RO.FAST)[j] for j in (0, 2, 3)); k = still & np.isfinite(x); q.append(((y - x)[k], i[k], b[k]))
    e, i, b = map(np.concatenate, zip(*q)); c["d1"], c["d2"], _ = RO.fit_constants(e, i, b, np.zeros(len(e))); q = []
    for h in RO.SLOW: V = L.view("cal", h, min_voice=0); k = m & (S.since > .5) & np.isfinite(V.x); q.append((((V.x - CL - S.truth) / 100)[k], V.parts[0][k], V.parts[1][k], (V.parts[2] ** 2)[k], np.broadcast_to(S.since, V.x.shape)[k]))
    e, i, b, d, since = map(np.concatenate, zip(*q)); k = since > 3; c["c1"], c["c2"], _ = RO.fit_constants(e[k], i[k], b[k], np.zeros(k.sum())); V = c["c1"] * i + c["c2"] * b + 1e-9

    def miss(w): z = np.abs(e) / np.sqrt(V + w * d); return float(np.mean(.5 * np.log(V + w * d) + np.where(z < 2.5, .5 * z * z, 2.5 * z - 3.125)))
    c["c3"] = min(np.arange(0, 3.01, .05), key=miss)
    e, P1, P2 = [], [], []
    for a, b in ((0, 1), (1, 2), (0, 2)):
        d, p1, p2 = differences(L, "cal", ((8 * a + 3, 8 * a + 8), (8 * b + 3, 8 * b + 8)))
        tr = np.array([r["steps"][b][1] - r["steps"][a][1] for r in S.rows])
        ok = np.isfinite(d)
        e.append((d - tr)[ok] / 100)
        P1.append(p1[ok])
        P2.append(p2[ok])
    k = RO.fit_constants(*map(np.concatenate, (e, P1, P2)), np.zeros(sum(map(len, e)))); c["k1"], c["k2"] = k[0], k[1]


def fit(L, gate):
    """the gain (from the checkpoint: how much of an exact +/-12 % the network reads on clean readers kept out of training), fit_errors(), then the half-life"""
    c = L.c = dict({k: v for k, v in L.c.items() if k == "cost"}, version=VERSION)
    if not L.plain:
        f = f"{L.raw}/{L.name}/gain.json"; c["gain"] = json.load(open(f))["gain"] if os.path.exists(f) else 1.0; L.cache.clear(); L.places.clear(); fit_errors(L); c = L.c
    if L.name == "T2+S0":
        c.update({k: v for k, v in json.load(open(f"{L.raw}/T2/const.json")).items() if k in ("men", "women")})      # the correction starts from T2's scale
    elif not L.posts:
        r = readings(L)
        c.update(men=r["M"]["typical"] / 100, women=r["F"]["typical"] / 100, band_men=[v / 100 for v in r["M"]["band"]], band_women=[v / 100 for v in r["F"]["band"]], n_readers={x: r[x]["n"] for x in SX})
    tab = {}
    for h in RO.HALF_LIVES if L.plain else RO.SLOW:
        o = live(L, h, gate, detail=False); M = {}; steady(L, h, M); sp = o["speed"]
        ok2 = all(sp[g][x][i] <= lim[i] for g, lim in SPEED.items() for x in SX for i in (0, 1))
        ok3 = all(M["wobble"][x] is not None and M["wobble"][x] <= WOBBLE[x] for x in SX)
        tab[h] = dict(Q=o["Qmax"], F=o["Q"]["F"], M=o["Q"]["M"], guard2=ok2, guard3=ok3, wobble=[M["wobble"]["F"], M["wobble"]["M"]], clean=sp["clean"], everyday=sp["everyday"], damage=sp["damage"], light=sp["light"])
    good = [h for h in tab if tab[h]["guard2"] and tab[h]["guard3"]]
    h = min(good or tab, key=lambda q: tab[q]["Q"])
    c["h_balanced"] = h
    c["guards_2_and_3_kept"] = bool(good)
    c["by_half_life"] = {str(k): {a: (rnd(b) if isinstance(b, float) else b) for a, b in v.items() if a in ("Q", "F", "M", "guard2", "guard3", "wobble")} for k, v in tab.items()}
    if not L.plain and L.has("start"): q = start(L, h, {}); c["first_second"] = rnd(q); c["min_voice_s"] = int(q is not None and q > 1.5)
    M = {}; place(L, M) if L.has("place") else None; c["place_sd"] = (M.get("_place_sd") or {}).get("fit") and M["_place_sd"]["fit"] / 100
    os.makedirs(f"{L.raw}/{L.name}", exist_ok=True)
    json.dump(c, open(f"{L.raw}/{L.name}/const.json", "w"), indent=1)
    L.cache_const = c
    return tab


# ---- the binding guards ---------------------------------------------------------------------------------------------------------
SPEED = dict(clean=(1.3, 2.6), everyday=(1.5, 3.0), voice=(2.0, 4.0), damage=(2.0, 4.0), light=(2.0, 4.0))
WOBBLE = dict(F=1.7, M=1.9)
SHOWN = dict(everyday=95, voice=90, damage=75, light12=80, light6=70)


def verdicts(M, T2, name):
    """[number, what, limit, {F, M or both: (value, ok)}] ; ok None = not measured"""
    G = []

    def add(n, what, key, limit, ok, src=None):
        v = (src or M).get(key); r = {}
        for x in (SX if isinstance(v, dict) and "F" in v else ("both",)):
            q = v[x] if isinstance(v, dict) and x in v else v if x == "both" and not isinstance(v, dict) else None
            r[x] = (q, None if q is None and key not in M else bool(q is not None and ok(q, x)))
        G.append((n, what, key, limit, r))
    inside = lambda a, b: lambda v, x: a <= v <= b
    under = lambda a: lambda v, x: v <= a
    over = lambda a: lambda v, x: v >= a
    add(1, "response, clean, median", "response clean", ".90-1.10", inside(0.90, 1.10))
    for g in GROUPS:
        add(1, f"response, {g}, median", f"response {g}", ".85-1.15", inside(0.85, 1.15))
        add(1, f"response, {g}, second-lowest voice", f"second lowest {g}", ">= .60", over(0.6))
    for g, (a, b) in SPEED.items():
        add(2, f"halfway, {g} (s)", f"halfway {g}", f"<= {a}", under(a))
        add(2, f"90 %, {g} (s)", f"90 % {g}", f"<= {b}", under(b))
    add(3, "wobble, 90 s unchanged", "wobble", "<= 1.7 / 1.9", lambda v, x: v <= WOBBLE[x])
    absu = lambda a: lambda v, x: abs(v) <= a
    add(4, "pitch 100 to 230 Hz, clean", "pitch clean", "+/-2", absu(2))
    [add(4, f"pitch 100 to 230 Hz, {c}", f"pitch {c}", "+/-3", absu(3)) for c in ("light12", "light6", "light0", "webcam", "codec")]
    add(4, "pitch-only switch", "switch pitch", "+/-2", absu(2))
    add(5, "background, everyday sounds, median", "background esc median", "<= 1", under(1))
    add(5, "background, everyday sounds, 9 of 10", "background esc 9 of 10", "<= 3", under(3))
    add(5, "background, another voice, median", "background voice median", "<= 2", under(2))
    if name not in ("T2", "S0", "T2+S0"):
        for g in GROUPS: add(6, f"real / stated error, {g}", f"truth {g}", ".75-1.30", inside(0.75, 1.30))
        for c in CONDS[:-1]:
            v = M.get(f"truth {c}")
            if v and any(v["ci"][x][0] is not None and (v["ci"][x][1] < 0.7 or v["ci"][x][0] > 1.5) for x in SX):
                add(6, f"real / stated error, {c}, whole interval", f"truth {c}", ".7-1.5", lambda q, x, v=v: not (v["ci"][x][0] is not None and (v["ci"][x][1] < 0.7 or v["ci"][x][0] > 1.5)))
    for g in GROUPS:
        add(7, f"confidently wrong, {g} (% of shown)", f"wrong {g}", f"<= {6 if g == 'damage' else 3}", under(6 if g == "damage" else 3))
    for g, a in SHOWN.items(): add(8, f"shown, {g} (%)", f"shown {g}", f">= {a}", over(a))
    for k in range(4):
        for l in ("voices", "rebuilt"):
            add(9, f"F{k + 1} alone, {l}", f"F{k + 1} {l}", f"{WEIGHTS[k]:.2f} +/-.08", lambda v, x, k=k: abs(v - WEIGHTS[k]) <= 0.0805)
    if "place error" in M:
        G.append((10, "place error, Hillenbrand speakers (SD)", "place error", "<= 2.2", {"both": (M["place error"]["both"], M["place error"]["both"] <= 2.2)}))
    add(10, "place, correlation within a sex", "place r", ">= .85", over(0.85))
    [add(10, f"women above men, {s} (AUC)", f"AUC {s}", ">= .97", over(0.97)) for s in ("dev", "conf", "EARS")]
    c = M.get("_cost_live") or {}
    G.append((11, "cost, ms per second of sound", "cost", "<= 25", {"both": (c.get("ms_per_s"), c["ms_per_s"] <= 25 if "ms_per_s" in c else None)}))
    G.append((11, "int8 against 32 bit, median / worst (%)", "cost", "<= .1 / .5", {"both": (c.get("int8_median"), (c["int8_median"] <= 0.1 and c["int8_worst"] <= 0.5) if "int8_median" in c else None)}))
    r = {x: sum(M["_sexes"].get(v) == x for v, *_ in M.get("_ruined live", []) + M.get("_ruined light", [])) for x in SX}
    G.append((12, "single voices over 8 % wrong in > 10 % of shown time, clean and light 12 dB", "_ruined", "none", {x: (r[x], r[x] == 0) for x in SX}))
    if "men read as women" in M:
        q = M["men read as women"]
        G.append((13, f"ordinary men over a third of the way to women (of {q['n']})", "men read as women", "<= 7", {"M": (q["count"], q["count"] <= 7 and q["n"] >= 40)}))
    add(14, "first voice, error after 1 s (rms)", "start rms after 1 s both", "<= 3", under(3))
    add(15, "EARS, high voice", "EARS high", "> 0", lambda v, x: v > 0)
    add(15, "EARS, low voice", "EARS low", "< 0", lambda v, x: v < 0)
    add(15, "teachers, low to high resonance", "teachers low to high", "> 0", lambda v, x: v > 0)
    for k, w in (("EARS rank", "EARS, rank correlation"), ("teachers rank", "teachers, rank correlation")):
        v, t = M.get(k), (T2 or {}).get(k)
        v, t = (q["both"] if isinstance(q, dict) else q for q in (v, t))
        G.append((15, w, k, "not under T2", {"both": (v, None if v is None or t is None else v >= t - 1e-9)}))
    return G


# ---- run ------------------------------------------------------------------------------------------------------------------------
def stamp(L, bench):
    f = [f"{L.raw}/{n}/{st}." + e for n in L.name.split("+") for st in SETS for e in ("npy", "jsonl")]
    f += [f"{bench}/{st}.json" for st in SETS] + [f"{L.raw}/{L.name}/const.json", f"{bench}/live.app.u8"]
    return hashlib.sha1(json.dumps([VERSION] + [[q, os.path.getmtime(q), os.path.getsize(q)] for q in f if os.path.exists(q)]).encode()).hexdigest()


def score(bench, raw, name, gate="app", h=None, force=False, refit=False):
    if name == "S0":
        c = f"{raw}/S0/const.json"
        if not os.path.exists(c): json.dump(dict(unit=shipped_unit(bench, raw)), open(c, "w"))
    L = Line(bench, raw, name); f = f"{raw}/{name}/score.json" if gate == "app" else f"{raw}/{name}/score-{gate}.json"
    if L.name != "S0" and (refit or not os.path.exists(f"{raw}/{name}/const.json")): fit(L, "app")
    s = stamp(L, bench); old = json.load(open(f)) if os.path.exists(f) and not force else {}
    if old.get("stamp") == s and (h is None or h == old["h"]): return old
    h = h or L.c.get("h_balanced", 0.6); M = {}; has = L.has; t0 = time.time()
    M = live_metrics(L, h, gate) if has("live") else {"_sexes": {}}
    for st, fn in (("steady", lambda: steady(L, h, M)), ("pitch", lambda: pitch(L, h, M)), ("switches", lambda: switches(L, h, M)), ("background", lambda: background(L, h, M, gate)), ("background", lambda: background(L, h, M, "app0") if the_set(bench, "background").has_gate("app0") else None), ("background", lambda: background(L, h, M, "open")), ("start", lambda: start(L, h, M)), ("pairs", lambda: pairs(L, M)), ("moves", lambda: moves(L, M)),
                   ("place", lambda: place(L, M)), ("ears", lambda: real(L, M)), ("source", lambda: source(L, M)), ("mics", lambda: mics(L, M)), ("damage", lambda: damage(L, M)), ("light", lambda: light(L, h, M)), ("gap", lambda: gap(L, M))):
        if has(st) and (name != "S0" or st in ("steady", "switches", "background", "ears")): fn()
    if has("steady") and not L.posts: displays(L, h, M)
    if "men" in L.c and has("steady"): ordinary_men(L, M, (100 * L.c["men"], 100 * L.c["women"]))
    if "cost" in L.c: M["_cost_live"] = L.c["cost"]
    out = dict(name=name, h=h, gate=gate, stamp=s, const=L.c, M=M, seconds=round(time.time() - t0, 1))
    os.makedirs(f"{raw}/{name}", exist_ok=True)
    open(f, "w").write(json.dumps(out))
    return out


def shipped_unit(bench, raw):
    L = Line(bench, raw, "S0", const=dict(unit=1.0)); S = the_set(bench, "steady"); x = L.shipped("steady"); U = {}
    for j, k in enumerate(S.kind):
        if k in ("U12", "D12") and S.rows[j]["grp"] == "dev": U.setdefault(S.voice_id[j], {})[k] = np.nanmedian(x[j][S.time > 36])
    return float(np.nanmedian([q["U12"] - q["D12"] for q in U.values() if len(q) == 2]) / 24)


def cell(M, key, dig=2):
    v = M.get(key)
    if v is None: return "-"
    f = lambda q: "-" if q is None else f"{q:.{dig}f}" if isinstance(q, float) and abs(q) < 10 else f"{q:.0f}" if isinstance(q, (int, float)) else str(q)
    if isinstance(v, dict): return " / ".join(f(v.get(x)) for x in SX) if "F" in v else f(v.get("both", v.get("count")))
    return f(v)


def ratio_on_common(a, b):
    """Q and the four group scores of line a over line b, on the voices both were run on"""
    both = [v for v, u in zip(a["voices"], a["used"]) if u and v in {w for w, k in zip(b["voices"], b["used"]) if k}]
    gi = [[CONDS.index(c) for c in cs] for cs in GROUPS.values()]
    o, n = {}, {}

    def q(r, x):
        p = [r["voices"].index(v) for v in both if r["sex"][r["voices"].index(v)] == x]
        n[x] = len(p)
        c = np.array(r["C"])[p].sum(0) / np.maximum(np.array(r["N"])[p].sum(0), 1e-9)
        g = np.array([c[k].mean() for k in gi])
        return np.sqrt(np.r_[g.mean(), g])
    for x in SX: o[x] = q(a, x) / q(b, x)
    return o, n


def report(R, beside, full=False):
    M = R["M"]
    T2 = next((b["M"] for b in beside if b["name"] == "T2"), M if R["name"] == "T2" else None)
    c = R["const"]
    print(f"\n=== {R['name']}, women / men, percent of formant change; gate {R['gate']}, half-life {R['h']} s" + (f", error constants {c['c1']:.2f} {c['c2']:.2f} {c['c3']:.2f}, first shown after {c.get('min_voice_s', 0)} s" if "c1" in c else ""))
    names = [b["name"] for b in beside]; w = 74; print(f"{'':{w}s}{'limit':>14s}  {R['name']:>18s}" + "".join(f"{n:>16s}" for n in names))
    print(f"{'Q (lower is better)':{w}s}{'4.3':>14s}  {cell(M, 'Q'):>18s}" + "".join(f"{cell(b['M'], 'Q'):>16s}" for b in beside) + ("   90 % " + " / ".join(str(M["Q"]["ci"][x]) for x in SX) if "Q" in M else ""))
    for g in GROUPS:
        print(f"{'  Q ' + g:{w}s}{'':>14s}  {cell(M, 'Q ' + g):>18s}" + "".join(f"{cell(b['M'], 'Q ' + g):>16s}" for b in beside))
    G = verdicts(M, T2, R["name"]); failed = {}
    for n, what, key, limit, r in G:
        bad = [x for x, (_, ok) in r.items() if ok is False]; dash = all(ok is None for _, ok in r.values())
        if bad: failed.setdefault(n, []).append(what)
        val = " / ".join("-" if v is None else f"{v:.2f}" if isinstance(v, float) and abs(v) < 10 else f"{v:.0f}" for v, _ in r.values())
        v = M.get(key)
        ci = v.get("ci") if bad and isinstance(v, dict) else None
        note = "   90 % " + " / ".join(f"{ci[x][0]}..{ci[x][1]}" for x in SX) if isinstance(ci, dict) and any(ci[x][0] is not None for x in SX) else ""
        print(f"{n:2d} {what:{w - 3}s}{limit:>14s}  {val:>18s} {'     ' if dash else 'FAIL ' if bad else 'ok   '}" + "".join(f"{cell(b['M'], key):>{16 if i else 11}s}" for i, b in enumerate(beside)) + note)
    print(f"\nbinding guards broken: {len(failed)} of 15" + (" -- " + "; ".join(f"{n} ({len(v)})" for n, v in failed.items()) if failed else "") + f"; not measured: {sorted({n for n, *_, r in G if all(ok is None for _, ok in r.values())})}")
    for b in beside:
        if "_cost" not in M or "_cost" not in b["M"]: continue
        q, n = ratio_on_common(M["_cost"], b["M"]["_cost"])
        need = ("  (success: .80 / .95 .95 .85 .85)" if b["name"] == "T2" else "  (success: under 1)" if b["name"] == "S0" else "")
        print(f"against {b['name']} on the same {n['F']} women, {n['M']} men: Q x " + " / ".join(f"{q[x][0]:.2f}" for x in SX) + "; " + ", ".join(f"{g} x " + " / ".join(f"{q[x][k + 1]:.2f}" for x in SX) for k, g in enumerate(GROUPS)) + need)
    if "band_men" in c:
        two = lambda k: f"{cell(M, k)}"; pc = lambda q: f"{100 * q[0]:+.1f} to {100 * q[1]:+.1f}"
        print(f"for the displays: typical man {100 * c['men']:+.1f}, typical woman {100 * c['women']:+.1f} (from {c['n_readers']['M']} men, {c['n_readers']['F']} women); 10-90 % of 5 s readings: men {pc(c['band_men'])}, women {pc(c['band_women'])}; same formants in another reading +/-{100 * (c.get('place_sd') or math.nan):.1f}")
        print(f"  wobble fast / balanced / steady: {two('wobble fast')}, {two('wobble')}, {two('wobble steady')}; halfway, clean: {two('halfway clean fast')}, {two('halfway clean')}, {two('halfway clean steady')} s; two 5 s readings differ by +/-{two('pairs error everyday')}"
              + (f" (stated {two('pairs stated everyday')}); a 5 % change is told from none in {two('pairs told apart everyday')} % of cases, a change seen where there is none in {two('pairs false change everyday')} %" if "pairs told apart everyday" in M else ""))
    if full:
        print("\neverything else")
        [print(f"  {k:{w}s}{cell(M, k):>18s}" + "".join(f"{cell(b['M'], k):>16s}" for b in beside)) for k in M if not k.startswith("_") and k not in {g[2] for g in G}]
        print("single voices:", M.get("_ruined live"), M.get("_ruined light"))
    return failed


if __name__ == "__main__":
    A = args(gate="app", beside="T2,S0"); idle(); t0 = time.time(); full = "full" in A
    B = [score(A["bench"], A["raw"], n, A["gate"]) for n in A["beside"].split(",") if n and Line(A["bench"], A["raw"], n).has("live")]
    for n in A["net"].split(","):
        report(score(A["bench"], A["raw"], n, A["gate"], float(A["h"]) if "h" in A else None, "force" in A, "fit" in A), [b for b in B if b["name"] != n], full)
    print(f"\n{time.time() - t0:.0f} s")
