"""score.py -- the tables and the verdict of the closed check (measurements/closed-check-prereg-2026-12-25.md): the new page beside the live one on the same sound, women and men apart.

  python -I score.py --bench=<make.py's out> --new=<replay.mjs's and page.mjs's out> --live=<the same of the live version> --raw=<answers.mjs's out> --consts=<the network's readout constants>
                     [--n3-consts=<json>: beside the earlier network, answers in <raw>/N3] --out=<dir>
  python -I score.py ... --plant        known answers instead of the page's: does the verdict say what was planted? Nothing is written

Pitch is counted with the pitch study's own functions (../pitch/net/score.py), resonance with the resonance study's (../resonance/net-bench). Intervals: 90 %, over people drawn again and again, the same people for both versions.
-> <out>/result.json, <out>/tables.md, <out>/words.md (the sentences for the model cards and the pull request)
"""
import importlib.util, json, math, os, sys, warnings
from types import SimpleNamespace
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "resonance", "net-bench"))
import numpy as np
import round4 as R4, score as SC
from common import GROUPS, args, idle
from line import Line, the_set
warnings.filterwarnings("ignore", category=RuntimeWarning)
_s = importlib.util.spec_from_file_location("pitch_score", os.path.join(HERE, "..", "pitch", "net", "score.py")); PS = importlib.util.module_from_spec(_s); _s.loader.exec_module(PS)
SX, DRAWS, WORD = "FM", 1000, dict(F="women", M="men")

# ---------------------------------------------------------------- pitch: what counts where
SLOW = (1, 2, 3); FOLDS = ("real", "read")
CELLS = {      # name: (which recordings, which kinds of voice, at most so many moments of a person count)
    "ordinary speech, as recorded": (lambda s, r: s == "clean", (0,), None), "bad microphones": (lambda s, r: r["cell"] == "bad microphone", (0,), None), "room noise, dull or breathy voice": (lambda s, r: r["cell"] in ("room noise", "dull or breathy"), (0,), None),
    "light or soft voice": (lambda s, r: s == "flute" or r["cell"] == "light over noise", (0,), None), "simulated creak": (lambda s, r: s == "creaks", (1, 2, 3, 4), None), "real doubled voice": (lambda s, r: s in FOLDS, (4,), 100), "real slow, uneven creak": (lambda s, r: s in FOLDS, SLOW, 100),
    "sentences beside real creak": (lambda s, r: s in FOLDS, (0,), None), "held doubled vowels, voice patients": (lambda s, r: s == "doubled", (4,), 100), "held vowels, healthy people": (lambda s, r: s == "healthy", (9,), None), "sentences, healthy people": (lambda s, r: s == "healthy", (0,), None),
    "usual voice": (lambda s, r: r["cell"] == "usual voice", (0,), None), "high voice": (lambda s, r: r["cell"] == "high voice", (0,), None), "low voice": (lambda s, r: r["cell"] == "low voice", (0,), None), "loud voice": (lambda s, r: r["cell"] == "loud voice", (0,), None),
    "ordinary speech, 200-400 Hz": (lambda s, r: s == "clean", (0,), None)}
SITUATIONS = (("ordinary speech, as recorded",), ("bad microphones", "room noise, dull or breathy voice"), ("light or soft voice",), ("simulated creak", "real doubled voice", "real slow, uneven creak"))
SETS = ("clean", "live", "flute", "creaks", "real", "read", "doubled", "healthy", "ears", "silence")
N, RIGHT, _R10, HALF, DOUBLE, RING, OTHER, NONE = range(8)
share = lambda c, *k: 100 * c[..., list(k)].sum(-1) / np.maximum(c[..., N], 1e-9)
FIG = dict(right=lambda c: share(c, RIGHT), wrong=lambda c: share(c, HALF, DOUBLE, RING, OTHER), half=lambda c: share(c, HALF), low=lambda c: share(c, HALF, RING), ring=lambda c: share(c, RING), octave=lambda c: share(c, HALF, DOUBLE), none=lambda c: share(c, NONE)); FIG["score"] = lambda c: FIG["right"](c) - .5 * FIG["wrong"](c); FIG["net"] = lambda c: FIG["right"](c) - FIG["wrong"](c)


PARTS = dict(flute="light and soft voice", creaks="simulated creak", real="real speech with a laryngograph", read="read sentences with a laryngograph", doubled="doubled held vowels", healthy="healthy speakers", svd="healthy speakers' vowels", ears="the same people in other voices", silence="nobody speaks", pitch="moved pitch", start="the first seconds")
def missing(bench): return [t for s, t in PARTS.items() if not os.path.exists(f"{bench}/{s}.json")]


def recordings(bench):
    o = []
    for s in SETS:
        if not os.path.exists(f"{bench}/{s}.json"): print("not made, so not part of this check:", s); continue
        z = np.load(f"{bench}/{s}.truth.npz"); t, k, at = z["t"], z["k"], z["at"]
        o += [SimpleNamespace(id=f"{s}--{i}", set=s, row=r, t=t[at[i]:at[i + 1]], k=k[at[i]:at[i + 1]], sex=r["sex"], who=r["speaker"], stratum=r["speaker"].rstrip("0123456789") if s != "silence" else "silence") for i, r in enumerate(json.load(open(f"{bench}/{s}.json"))) if r.get("page")]
    return o


def drawn(folder):
    """the page's line: Hz per 10 ms, under 0 where it is grey"""
    def f(q): d = np.fromfile(f"{folder}/{q.id}.line.f32", "<f4"); return np.pad(d, (0, len(q.t)))[:len(q.t)]
    return f


def undrawn(folder, late):
    """the worker's own line before the page's rules, read as the pitch study reads posts; late: ms by which its times lie behind the sound"""
    def f(q):
        r = json.load(open(f"{folder}/{q.id}.json"))["raw"]
        if len(r) < 3: return np.zeros(len(q.t))
        t, p = np.array(r).T; return PS.drawn(t / 1000 - late / 1000, p, len(q.t), float(np.median(np.diff(t))) / 1000)
    return f


def count(Q, line, chart=True):
    """{cell: {person: eight counts}}, and how calm the line is in ordinary speech: {person: [jumps, steps, breaks, islands, minutes shown, sudden drops, sudden leaps, minutes of voice, breaks and jumps beyond the voice's own]}"""
    o = {c: {} for c in CELLS}; calm = {}
    for q in Q:
        if q.set == "silence": continue
        d = line(q); t = np.nan_to_num(q.t); ok = (t > 0) & (t <= 400)
        if chart: ok &= ~((d <= 0) & ((t < 55) | (t > 400 / 1.1)))      # the line may leave the chart where the voice does
        tol = np.where(np.isin(q.k, SLOW), .20, np.where(q.k == 9, .03, .06))
        for c, (which, kinds, cap) in CELLS.items():
            if not which(q.set, q.row): continue
            k = ok & np.isin(q.k, kinds) & ((t >= 200) if c.endswith("200-400 Hz") else True)
            if k.any(): o[c][q.who] = o[c].get(q.who, 0) + PS.values(np.maximum(d, 0), t, k, tol[k])
        if q.set == "clean": s = np.maximum(d, 0)[::3]; m = np.arange(len(s)) * .03; calm[q.who] = np.r_[PS.look(m, s, lambda v: np.ones(len(v), bool)), PS.fallen(m, s, q.t, t > 0)[:2], (t > 0).sum() / 6000, 0, 0]; own = PS.look(m, PS.filled(q.t)[::3], lambda v: np.ones(len(v), bool)); calm[q.who][8:] = max(0, calm[q.who][2] - own[2]), max(0, calm[q.who][0] - own[0])
    return o, calm


def behind(Q, line):
    """how much later (ms) than its usual lateness, which the lines have made good, the page's line fits ordinary speech best, women / men"""
    o = {}
    for x in SX:
        R = [(line(q), np.nan_to_num(q.t)) for q in Q if q.set == "clean" and q.sex == x]; hit = lambda d, t, k: (np.abs(np.log2(np.maximum(np.roll(d, -k), 1) / np.maximum(t, 1)))[t > 0] < math.log2(1.03)).sum(); o[x] = 10 * max(range(-9, 10), key=lambda k: sum(hit(d, t, k) for d, t in R))
    return o


class People:
    """the draws: people of one kind (the 48 voices, those with a laryngograph, ..) are drawn among themselves, and one draw holds for every cell and both versions"""
    def __init__(p, Q, sex, seed=20261225):
        s = {q.who: q.stratum for q in Q if q.sex == sex}; p.who = sorted(s); rng = np.random.default_rng([seed, SX.find(sex) + 1]); p.W = np.zeros((DRAWS + 1, len(p.who)))
        for g in sorted(set(s.values())): i = np.flatnonzero([s[w] == g for w in p.who]); d = i[rng.integers(0, len(i), (DRAWS, len(i)))]; np.add.at(p.W, (np.repeat(np.arange(1, DRAWS + 1), len(i)), d.ravel()), 1)
        p.W[0] = 1      # everybody once: the value itself
    def sums(p, by, cap):
        A = np.zeros((len(p.who), 8))
        for i, w in enumerate(p.who):
            if w in by: A[i] = by[w] * (min(1, cap / max(by[w][N], 1)) if cap else 1)
        return p.W @ A, int((A[:, N] > 0).sum())


def value(v): z = v[1:][np.isfinite(v[1:])]; return [float(v[0]), *(float(q) for q in (np.quantile(z, (.05, .95)) if len(z) else (math.nan, math.nan)))]


def pitch(Q, new, live):
    """{cell: {sex: {figure: [new, live, difference and its interval]}}}, the main score"""
    (A, ca), (B, cb) = count(Q, new), count(Q, live); T = {}; S = {}; calm = {}
    for x in SX:
        P = People(Q, x); G = {}
        for c, (_, _, cap) in CELLS.items():
            (a, n), (b, _) = P.sums(A[c], cap), P.sums(B[c], cap)
            if not n: continue
            a[a[:, N] == 0] = np.nan; b[b[:, N] == 0] = np.nan; G[c] = (a, b); T.setdefault(c, {})[x] = dict(people=n, seconds=round(sum(v[N] for w, v in A[c].items() if w in P.who) / 100), **{f: [float(FIG[f](a)[0]), *value(FIG[f](a) - FIG[f](b))] for f in FIG}); [T[c][x][f].insert(1, float(FIG[f](b)[0])) for f in FIG]
        a, b = (P.W @ np.array([c.get(w, np.zeros(10)) for w in P.who]) for c in (ca, cb)); rate = dict(jumps=(0, 4), steps=(1, 4), breaks=(2, 4), islands=(3, 4), drops=(5, 7), leaps=(6, 7), holes=(8, 4), leapt=(9, 4)); per = lambda z, k: z[:, k[0]] / np.maximum(z[:, k[1]], 1e-9)
        for n, k in rate.items(): calm.setdefault(n, {})[x] = [float(per(a, k)[0]), float(per(b, k)[0]), *value(per(a, k) - per(b, k))]
        have = [[c for c in s if c in G] for s in SITUATIONS]
        if all(have): of = lambda k: np.mean([np.mean([FIG["score"](G[c][k]) for c in s], 0) for s in have], 0); S[x] = [float(of(0)[0]), float(of(1)[0]), *value(of(0) - of(1))]
    single = {x: [(w, *(float(FIG[f](A["ordinary speech, as recorded"][w]) - FIG[f](B["ordinary speech, as recorded"][w])) for f in ("right", "wrong"))) for w in A["ordinary speech, as recorded"] if next(q.sex for q in Q if q.who == w) == x] for x in SX}
    return SimpleNamespace(cells=T, main=S, single=single, calm=calm)


def silent(Q, line):
    """share of the time in which a line stands where nobody speaks: per kind of sound -> mean over the sounds, and the groups; and what is grey"""
    o, g = {}, {}
    for q in Q:
        if q.set == "silence": d = line(q)[20:]; o.setdefault(q.row["cell"], []).append(100 * float((d > 0).mean())); g.setdefault(q.row["cell"], []).append(100 * float((d < 0).mean()))
    if not o: return None
    return dict(mean=float(np.mean(sum(o.values(), []))), groups={k: float(np.mean(v)) for k, v in o.items()}, grey=float(np.mean(sum(g.values(), []))))


# ---------------------------------------------------------------- resonance
ROUGH = 2      # the strength of a marker that the page calls rough: a value of this moment, less sure
class Page(Line):
    """a version's resonance row as a line of the resonance study. new: a marker at full strength and a rough one are values, a dimmed one a held value; live: every marker counts as a value, in its favour. full: only what stands at full strength"""
    def __init__(s, bench, folder, name, change=None, full=False): s.full = full; s.bench, s.raw, s.name, s.posts, s.plain, s.c, s.cache, s.places, s.folder, s.change = bench, folder, name, True, True, {}, {}, {}, folder, change
    def has(s, st): return st in ("live", "clean", "ears", "silence") and os.path.exists(f"{s.bench}/{st}.json")
    def marks(s, st):
        if st not in s.cache:
            S = the_set(s.bench, st); x, a = np.full(S.V.shape, np.nan), np.zeros(S.V.shape)
            for i in range(len(S.rows)):
                r = json.load(open(f"{s.folder}/{st}--{i}.row.json")); k = np.searchsorted(np.array(r["t"]) / 1000, S.time + 1e-6, "right") - 1; u = np.array([np.nan if v is None else v for v in r["u"]], float) * r["per"]; x[i], a[i] = np.where(k >= 0, u[np.maximum(k, 0)], np.nan), np.where(k >= 0, np.where(np.array(r["s"]) == "rough", ROUGH, r["a"])[np.maximum(k, 0)], 0)
            if s.change: x, a = s.change(S, x, a)
            s.cache[st] = np.where(S.on, x, np.nan), np.where(S.on & np.isfinite(x), a, 0)
        return s.cache[st]
    def ran(s, st): return np.ones(len(the_set(s.bench, st).rows), bool)
    def view(s, st, h=None, gate=None, min_voice=None, full=False): x, a = s.marks(st); S = the_set(s.bench, st); shown = (a >= .999) & ((a < ROUGH) | (not (full or s.full))) if s.name == "new" else a > 0; return SimpleNamespace(set=S, x=np.where(shown, x, np.nan), ev=np.zeros(x.shape), s=np.zeros(x.shape), shown=shown, held=np.where(a > 0, x, np.nan))
    def level(s, st, a=0.0, b=None, gate=True):
        """a voice's place: the middle of what the page showed at full strength; where it never did, of its dimmed markers; else of its other recordings without their changes; else 0. So no voice is left out because the page showed nothing"""
        V = s.view(st, full=True); late = V.set.time[None] > max(a, 8.0); mid = lambda x: np.array([np.nanmedian(r) if np.isfinite(r).any() else np.nan for r in x]); o = mid(np.where(late, V.x, np.nan)); s.lost = [r["voice"] for r, v in zip(V.set.rows, o) if not np.isfinite(v)]
        if not s.lost or st != "clean": return o
        o = np.where(np.isfinite(o), o, mid(np.where(late, V.held, np.nan))); W = s.view("live") if s.has("live") else None
        for i in np.flatnonzero(~np.isfinite(o)): j = [k for k, r in enumerate(W.set.rows) if r["voice"] == V.set.rows[i]["voice"]] if W else []; z = (W.held - W.set.truth)[j]; o[i] = np.nanmedian(z) if np.isfinite(z).any() else 0
        return o


def ratio(a, b, draws=DRAWS):
    """error of line a over line b on the same voices (the study's Q), women and men: value and interval"""
    gi = [[SC.CONDS.index(c) for c in cs] for cs in GROUPS.values()]; o = {}
    for x in SX:
        p = [i for i, v in enumerate(a["voices"]) if a["sex"][i] == x and a["used"][i] and v in b["voices"] and b["used"][b["voices"].index(v)]]; q = [b["voices"].index(a["voices"][i]) for i in p]; g = np.random.default_rng([20261225, 9, SX.index(x)]); D = np.vstack([np.arange(len(p)), g.integers(0, len(p), (draws, len(p)))])
        def Q(r, k): C, M = np.array(r["C"])[k][D].sum(1), np.array(r["N"], float)[k][D].sum(1); z = np.where(M > 0, C / np.maximum(M, 1e-9), np.nan); return np.sqrt(np.mean([np.nanmean(z[:, i], 1) for i in gi], 0))
        A, B = Q(a, p), Q(b, q); o[x] = dict(first=float(A[0]), second=float(B[0]), ratio=value(A / B), people=len(p))
    return o


def usual(L, st="clean"):
    """an unchanged voice: the spread of the value after 15 s, by person"""
    S = the_set(L.bench, st); V = L.view(st, L.c.get("h_balanced", 0) or None) if L.plain else L.view(st, L.c["h_balanced"]); x = np.where(S.on & S.tenth & (S.time > 15), V.held, np.nan); return SC.by_sex(S.sex, np.nanstd(x, 1))


def stands(L):
    """share of the time with voice, in everyday sound, in which a marker stands at any strength, middle of the voices"""
    S = the_set(L.bench, "live"); a = L.marks("live")[1] > 0; m = S.V & S.on & (S.time > 8); k = np.isin([r["cond"] for r in S.rows], GROUPS["everyday"]); return {x: 100 * float((a & m)[k & (S.sex == x)].sum() / m[k & (S.sex == x)].sum()) for x in SX}


def roughly(L):
    """how much of the time with voice the value is a rough one, how far off it is then and how far at full strength (root mean square, %), and how often by more than 8 and 15 %; all of the live set, and by group"""
    S = the_set(L.bench, "live"); x, a = L.marks("live"); e = x - L.clean("live")[:, None] - S.truth; m = S.V & S.on & (S.time > 4) & S.tenth & np.isfinite(e); rms = lambda v: float(np.sqrt(np.mean(v ** 2))) if len(v) else None; o = {}
    for g, cs in (("all", None), *GROUPS.items()):
        for x_ in SX:
            k = m & ((S.sex == x_) & (True if cs is None else np.isin([r["cond"] for r in S.rows], cs)))[:, None]; v, f = e[k & (a == ROUGH)], e[k & (a == 1)]; n = int((S.V & S.on & (S.time > 4) & S.tenth & ((S.sex == x_) & (True if cs is None else np.isin([r["cond"] for r in S.rows], cs)))[:, None]).sum())
            o[f"{g} {x_}"] = dict(share=100 * len(v) / max(1, n), rms=rms(v), full=rms(f), over8=100 * float((np.abs(v) > 8).mean()) if len(v) else None, over15=100 * float((np.abs(v) > 15).mean()) if len(v) else None)
    return o


def places(L):
    S = the_set(L.bench, "clean"); y = L.level("clean", float(S.rows[0].get("ref_from_s", 1)) if L.posts else 1.0); f, m = (y[(S.sex == x) & np.isfinite(y)] for x in SX); return float(SC.auc(f, m))


def first_value(L):
    S = the_set(L.bench, "clean"); V = L.view("clean"); return SC.by_sex(S.sex, np.where(V.shown.any(1), S.time[np.argmax(V.shown, 1)], np.nan))


def voices(L):
    """the same person in a high, a low and a loud voice: the marker's way from the usual one, middle in %, and in how many people it goes up"""
    if not L.has("ears"): return {}
    S = the_set(L.bench, "ears"); y = dict(zip(((r["voice"], r["kind"]) for r in S.rows), Line.level(L, "ears", 1.0) if L.name not in ("new", "live") else L.level("ears"))); o = {}
    for k in "HLO":
        for x in SX: d = np.array([y[(v, k)] - y[(v, "R")] for v in sorted({r["voice"] for r in S.rows if r["sex"] == x}) if (v, k) in y and (v, "R") in y]); d = d[np.isfinite(d)]; o[f"{k} {x}"] = [float(np.median(d)) if len(d) else math.nan, int((d > 0).sum()), len(d)]
    return o


def resonance(bench, new, live, raw, consts, n3, change=None):
    P, O = Page(bench, new, "new", change), Page(bench, live, "live"); o = dict(page={n: SC.live_metrics(L, None, "app") for n, L in (("new", P), ("live", O))}); o["main"] = ratio(o["page"]["new"]["_cost"], o["page"]["live"]["_cost"])
    for n, L in (("new", P), ("live", O)): o["page"][n].update(wobble=usual(L), first=first_value(L), apart=places(L), lost=len(L.lost), stands=stands(L), voices=voices(L))
    F = SC.live_metrics(Page(bench, new, "new", change, full=True), None, "app"); o["page"]["new"].update({f"full {g}": F[f"shown {g}"] for g in ("everyday", "light")}, rough=roughly(P)); o["page"]["live"].update({f"full {g}": o["page"]["live"][f"shown {g}"] for g in ("everyday", "light")})
    if not raw: return o
    L = Line(bench, raw, "P1", const=json.load(open(consts))); h = L.c["h_balanced"]; gone = [s for s in ("live", "clean", "pitch", "start", "svd", "ears") if os.path.exists(f"{bench}/{s}.json") and not L.has(s)]
    if gone: sys.exit("no answers of the network for: " + ", ".join(gone))
    M = SC.live_metrics(L, h, "app"); M["wobble"] = usual(L); M["apart"] = places(L); M["_follow"] = R4.follow(L, h)["clean"]; M["voices"] = voices(L); o["raw"] = M
    if L.has("pitch"): SC.pitch(L, h, M)
    if L.has("start"): SC.start(L, h, M)
    if L.has("svd"): M["_vowels"] = R4.vowels(dict(vowels=bench, physraw=raw), "P1", L.c)
    if n3 and os.path.exists(f"{raw}/N3/live.npy"): Z = Line(bench, raw, "N3", const=json.load(open(n3))); o["n3"] = SC.live_metrics(Z, Z.c["h_balanced"], "app"); o["against n3"] = ratio(M["_cost"], o["n3"]["_cost"])
    return o


# ---------------------------------------------------------------- the limits
def lines_of_pitch(P, quiet):
    """[(what, limit, {sex: value}, {sex: held})]. A figure that may fall or rise a little breaks its line when it goes past twice the limit, or past the limit with an interval that leaves out "no change" (the pitch study's rule)"""
    o = []; T = P.cells; enough = lambda q: q["people"] >= 3 and q["seconds"] >= 10      # the pitch plan's rule: less is reported without a bar
    def guard(what, cell, fig, up, limit):
        if cell not in T: return
        v = {x: T[cell][x][fig] for x in T[cell] if enough(T[cell][x])}
        if v: hold(what, v, up, limit)
    def hold(what, v, up, limit):
        worse = {x: (q[2], q[3]) if up else (-q[2], -q[4]) for x, q in v.items()}
        o.append((what, f"at most {limit} {'over' if up else 'under'} the live page", {x: q[2] for x, q in v.items()}, {x: not (w > 2 * limit + 1e-9 and (limit > 0 or lo > 0) or (w > limit and lo > 0)) for x, (w, lo) in worse.items()}))
    guard("ordinary speech: right", "ordinary speech, as recorded", "right", False, .5); guard("ordinary speech: wrong", "ordinary speech, as recorded", "wrong", True, .3); guard("ordinary speech at 200-400 Hz: an octave off", "ordinary speech, 200-400 Hz", "octave", True, .1)
    guard("bad microphones: right", "bad microphones", "right", False, 1); guard("light or soft voice: right", "light or soft voice", "right", False, 0)
    hold("ordinary speech: jumps of 8 semitones or more beyond the voice's own, a minute", P.calm["leapt"], True, 3); hold("ordinary speech: breaks beyond the voice's own, a minute", P.calm["holes"], True, 3); o.append(("ordinary speech: sudden drops, a minute", "at most 2", {x: P.calm["drops"][x][0] for x in SX}, {x: P.calm["drops"][x][0] <= 2 for x in SX}))
    for c in ("simulated creak", "real doubled voice", "real slow, uneven creak"):
        t = {x: q for x, q in T.get(c, {}).items() if enough(q)}
        if t: o += [(f"{c}: more right than the live page", "interval over 0", {x: q["right"][2] for x, q in t.items()}, {x: q["right"][3] > 0 for x, q in t.items()}), (f"{c}: values at half the pitch or ringing", "fewer than the live page", {x: q["low"][2] for x, q in t.items()}, {x: q["low"][2] < 0 or q["low"][0] == 0 for x, q in t.items()})]
    o.append(("single voices, ordinary speech: 5 points less right or 5 more wrong", "none", {x: sum(r < -5 or w > 5 for _, r, w in P.single[x]) for x in SX}, {x: not any(r < -5 or w > 5 for _, r, w in P.single[x]) for x in SX}))
    if quiet: a, b = quiet; d = a["mean"] - b["mean"]; g = max(a["groups"][k] - b["groups"][k] for k in a["groups"]); o += [("nobody speaks: a line stands, % of the time", "at most .5 over the live page", {"both": d}, {"both": d <= .5}), ("nobody speaks, the worst of five groups", "at most 3 over the live page", {"both": g}, {"both": g <= 3})]
    return o


def lines_of_resonance(R):
    o = []; M = R["raw"]; put = lambda what, limit, f, ok, sexes=SX: o.append((what, limit, {x: f(x) for x in sexes}, {x: f(x) is not None and np.isfinite(f(x)) and bool(ok(f(x))) for x in sexes})); within = lambda a, b: lambda v: a <= v <= b; to = lambda a: lambda v: v <= a
    for c, l in (("clean", 2), ("light12", 3)) if "pitch clean" in M else (): put(f"same formants, pitch 100 to 230 Hz, {c}: false change (%)", f"+/-{l}", lambda x: M[f"pitch {c}"][x], within(-l, l))
    for k, t, a, b in (("nolag", "all", .9, 1.1), ("up", "up", .85, 1.15), ("down", "down", .85, 1.15)): put(f"share of a change that the network reads, {t}", f"{a}-{b}", lambda x: M["_follow"][x][k], within(a, b))
    for q, sx in (("a", "FM"), ("i", "M"), ("u", "M")) if "_vowels" in M else (): put(f"people from low to high on /{q}/: read minus measured (%)", "+/-4", lambda x: M["_vowels"][f"{q} {x}"]["value"], within(-4, 4), sx)
    for g, a, b in (("clean", 1.3, 2.6), ("everyday", 1.5, 3.0)): put(f"half of a change, {g} (s)", f"at most {a}", lambda x: M[f"halfway {g}"][x], to(a)); put(f"nine tenths of a change, {g} (s)", f"at most {b}", lambda x: M[f"90 % {g}"][x], to(b))
    o.append(("spread in an unchanged voice (%)", "at most 1.7 / 1.9", {x: M["wobble"][x] for x in SX}, {x: M["wobble"][x] <= dict(F=1.7, M=1.9)[x] for x in SX}))
    for g in GROUPS: put(f"real error over the stated one, {g}", ".75-1.3", lambda x: M[f"truth {g}"][x], within(.75, 1.3)); put(f"sure and wrong, {g} (% of the time with a value)", f"at most {6 if g == 'damage' else 3}", lambda x: M[f"wrong {g}"][x], to(6 if g == "damage" else 3))
    o.append(("women above men (share of pairs)", "at least .97", {"both": M["apart"]}, {"both": M["apart"] >= .97}))
    if "start rms after 1 s both" in M: put("the first seconds: error after 1 s of voice (%)", "at most 3", lambda x: M["start rms after 1 s both"][x], to(3))
    if "against n3" in R: o.append(("error against the network before it: upper end of the interval", "at most 1.05", {x: R["against n3"][x]["ratio"][2] for x in SX}, {x: R["against n3"][x]["ratio"][2] <= 1.05 for x in SX}))
    return o


def outcome(better, worse, broken, gone=()):
    """better, worse {sex: said with an interval}; broken: names of the lines that did not hold -> (word, why)"""
    if any(worse.values()): return "go back", "worse than the live page for " + " and ".join(WORD[x] for x in worse if worse[x])
    if not all(better.values()): return "failed", "not shown to be better than the live page for " + " and ".join(WORD[x] for x in better if not better[x])
    return ("partly passed", ", ".join([f"{len(broken)} missed"] * bool(broken) + [f"{len(gone)} parts not run"] * bool(gone))) if broken or gone else ("passed", "every line held")


def pitch_outcome(P, L, gone=()):
    T = P.cells["ordinary speech, as recorded"]; better = {x: P.main[x][3] > 0 for x in SX}
    worse = {x: P.main[x][4] < 0 or (T[x]["net"][2] < -1 and T[x]["net"][4] < 0) for x in SX};      # in ordinary speech a wrong value weighs as much as a right one: more wrong ones are no harm only where at least as many right ones come with them
    return outcome(better, worse, broken(L), gone)


def resonance_outcome(R, L, gone=()):
    """an empty row costs 8 %, less than a bad marker: so the marker must also stand (at any strength, as it is counted for the live page) about as much of the time as the live page's, half of the time at full strength, and show at least half of a change"""
    of = lambda n, k, x: (R["page"][n].get(k) or {}).get(x) or 0; stand = {x: (of("new", "stands", x), of("live", "stands", x)) for x in SX}
    better = {x: R["main"][x]["ratio"][2] < 1 and stand[x][0] >= stand[x][1] - 5 and of("new", "full everyday", x) >= 50 and of("new", "response clean", x) >= .5 for x in SX}
    worse = {x: R["main"][x]["ratio"][1] > 1 or stand[x][0] < .5 * stand[x][1] for x in SX}; return outcome(better, worse, broken(L), gone)
def broken(L): return [f"{w} ({' and '.join(WORD.get(x, 'both') for x in ok if not ok[x])})" for w, _, _, ok in L if not all(ok.values())]


# ---------------------------------------------------------------- words
def words(P, R, LP, LR, wp, wr, gone=(), late=()):
    """the exact sentences, women / men"""
    f = lambda c, k, i, d=0: " / ".join(f"{P.cells[c][x][k][i]:.{d}f}" if x in P.cells.get(c, {}) else "-" for x in SX); n = " and ".join(f"{P.cells['ordinary speech, as recorded'][x]['people']} {WORD[x]}" for x in SX); j = lambda k, i: " / ".join(f"{P.calm[k][x][i]:.1f}" for x in SX); crowd = lambda c: " and ".join(f"{v['people']} {WORD[x]}" for x, v in P.cells[c].items()); real = [c for c in ("real doubled voice", "real slow, uneven creak") if c in P.cells]
    a = f"On {n} from an archive that nobody had opened before, the line on the page showed the right pitch in {f('ordinary speech, as recorded', 'right', 0, 1)} % of ordinary speech (women / men; the page before it: {f('ordinary speech, as recorded', 'right', 1, 1)} %) and a wrong one in {f('ordinary speech, as recorded', 'wrong', 0, 1)} % ({f('ordinary speech, as recorded', 'wrong', 1, 1)} %)"
    a += f", through simulated bad microphones the right one in {f('bad microphones', 'right', 0)} % ({f('bad microphones', 'right', 1)} %). In ordinary speech it leaped by 8 semitones or more {j('jumps', 0)} times a minute ({j('jumps', 1)}), broke off for up to .3 s {j('breaks', 0)} times ({j('breaks', 1)}; the voice's own short pauses are among them) and fell for a moment {j('drops', 0)} times ({j('drops', 1)})."
    if real: a += " In other people, some of them from recordings used in earlier studies, it showed the right pitch " + " and ".join(f"in {c} ({crowd(c)}) in {f(c, 'right', 0)} % ({f(c, 'right', 1)} %)" for c in real) + "."
    a += "".join(f" The line of {n} fitted best {'/'.join(f'{v[x]:+d}' for x in SX)} ms from its usual lateness." for n, v in zip(("the page", "the page before it"), late) if max(map(abs, v.values())) > 10)
    head = {"passed": "it passed.", "partly passed": "better than the reading before it for women and for men, but it missed some of its limits.", "failed": "**it was not shown to be better than the reading before it** for both women and men.", "go back": "**it was worse than the reading before it.** The earlier reading is the better choice until this is understood."}; head = {k: f"Checked once, mostly on people nobody had looked at: {v}" for k, v in head.items()}
    miss = lambda L: ((" Missed: " + "; ".join(broken(L)) + ".") if broken(L) else "") + ((" Not run: " + "; ".join(gone) + ".") if gone else "")
    m, pg = R["main"], R["page"]; g = lambda d, k, i=1: " / ".join(f"{d[k][x]:.{i}f}" if d.get(k, {}).get(x) is not None else "-" for x in SX)
    rg = lambda k, i: " / ".join("-" if pg["new"]["rough"][f"everyday {x}"][k] is None else f"{pg['new']['rough'][f'everyday {x}'][k]:.{i}f}" for x in SX)
    b = f"On {' and '.join(f'{m[x]["people"]} {WORD[x]}' for x in SX)} from an archive that nobody had opened before, made brighter and darker by known amounts, the marker on the page was off by {m['F']['first']:.1f} / {m['M']['first']:.1f} % on average (root mean square, women / men; the page before it: {m['F']['second']:.1f} / {m['M']['second']:.1f} %), showed {' / '.join(f'{100 * v:.0f}' for v in (pg['new']['response clean'][x] for x in SX))} % of a change in clean sound ({' / '.join('-' if v is None else f'{100 * v:.0f}' for v in (pg['live']['response clean'][x] for x in SX))} %), and stood at full strength in {g(pg['new'], 'full everyday', 0)} % of everyday sound and as a rough value in another {rg('share', 0)} %, off by {rg('rms', 1)} % then. One word said again and again, where rough values are least reliable, was not part of the check."
    return "\n\n".join([f"## Model card, pitch network ({wp[0]})\n\n{head[wp[0]]} {a}{miss(LP)}", f"## Model card, resonance network ({wr[0]})\n\n{head[wr[0]]} {b}{miss(LR)}",
                        "## Pull request, in place of the exception about fresh voices\n\n" + f"**Both networks were checked once, mostly on voices nobody had looked at** ({n}; for real creak other people, some of them used in earlier studies; others again for held vowels). Pitch: {wp[0]}. Resonance: {wr[0]}. {a} {b}{miss(LP + LR)} The plan was written before the recordings were opened; the recordings have been deleted. (`measurements/closed-check-prereg-2026-12-25.md`)"]) + "\n"


def tables(P, raw, R, LP, LR, quiet, late, wp, wr):
    o = [f"Pitch: **{wp[0]}** ({wp[1]}). Resonance: **{wr[0]}** ({wr[1]}).", "", "| pitch, what the page draws | people | right, new | live | difference (90 %) | wrong, new | live | difference (90 %) | nothing, new / live |", "|---|---|---|---|---|---|---|---|---|"]; iv = lambda q, d=1: f"{q[2]:+.{d}f} ({q[3]:+.{d}f} to {q[4]:+.{d}f})"
    for c, t in P.cells.items():
        for x, v in t.items(): o.append(f"| {c}, {WORD[x]} | {v['people']} | {v['right'][0]:.1f} | {v['right'][1]:.1f} | {iv(v['right'])} | {v['wrong'][0]:.1f} | {v['wrong'][1]:.1f} | {iv(v['wrong'])} | {v['none'][0]:.0f} / {v['none'][1]:.0f} |")
    for x in SX: o.append(f"| **main score, {WORD[x]}** | | {P.main[x][0]:.1f} | {P.main[x][1]:.1f} | {iv(P.main[x])} | | | | |")
    if raw: o += ["", "| before the page's rules | right, network | live detector | wrong, network | live detector |", "|---|---|---|---|---|"] + [f"| {c}, {WORD[x]} | {v['right'][0]:.1f} | {v['right'][1]:.1f} | {v['wrong'][0]:.1f} | {v['wrong'][1]:.1f} |" for c, t in raw.cells.items() for x, v in t.items()]
    if quiet: o += ["", "Nobody speaks, a line stands (% of the time), new / live: " + f"{quiet[0]['mean']:.2f} / {quiet[1]['mean']:.2f}; " + ", ".join(f"{k} {v:.1f} / {quiet[1]['groups'][k]:.1f}" for k, v in quiet[0]["groups"].items()) + f"; grey {quiet[0]['grey']:.2f}."]
    o += ["", "| ordinary speech, a minute | women, new | live | difference (90 %) | men, new | live | difference (90 %) |", "|---|---|---|---|---|---|---|"] + [f"| {t} | " + " | ".join(f"{v[x][0]:.1f} | {v[x][1]:.1f} | {iv(v[x])}" for x in SX) + " |" for t, k in (("jumps of 8 semitones or more", "jumps"), ("- of these beyond the voice's own", "leapt"), ("steps of 4-8 semitones", "steps"), ("breaks up to 300 ms", "breaks"), ("- of these beyond the voice's own", "holes"), ("islands under 100 ms", "islands"), ("sudden drops", "drops"), ("sudden leaps", "leaps")) for v in (P.calm[k],)]
    o += ["", "The lines were read 80 ms (new) and 115 ms (live) late, as they usually are. Here they fit best at " + ", ".join(f"{n} {' / '.join(f'{u + v[x]}' for x in SX)} ms" for n, u, v in (("new", 80, late[0]), ("live", 115, late[1]))) + " (women / men)."]
    old = [("real doubled voice", "right", "right", 60, 1), ("real doubled voice", "half", "half", 20, -1), ("real slow, uneven creak", "right", "right", 55, 1), ("real slow, uneven creak", "ring", "ringing", 12, -1)]; g = lambda c, k: {x: v[k][0] for x, v in P.cells.get(c, {}).items()}; met = lambda v, l, up: " / ".join("met" if up * (q - l) >= 0 else "missed" for q in v.values())
    o += ["", "The plans' old targets, women / men: " + "; ".join(f"{c}, {n} {' / '.join(f'{q:.0f}' for q in g(c, k).values())} % (target {'at least' if up > 0 else 'at most'} {l}: {met(g(c, k), l, up)})" for c, k, n, l, up in old if g(c, k)) + (f"; Q of the network {R['raw']['Q']['F']:.1f} / {R['raw']['Q']['M']:.1f} % (target 4.3: {met({x: R['raw']['Q'][x] for x in SX}, 4.3, -1)})" if "raw" in R else "") + "."]
    pg = R["page"]; cell = lambda d, k, i=2: " / ".join("-" if (d.get(k) or {}).get(x) is None else f"{d[k][x]:.{i}f}" for x in SX)
    o += ["", "| resonance, women / men | page, new | page, live | network alone | network before it |", "|---|---|---|---|---|"] + [f"| {t} | {cell(pg['new'], k, i)} | {cell(pg['live'], k, i)} | {cell(R.get('raw', {}), k, i)} | {cell(R.get('n3', {}), k, i)} |" for t, k, i in (("error (Q, %)", "Q", 2), *((f"error, {g}", f"Q {g}", 2) for g in GROUPS), ("share of a change shown, clean", "response clean", 2), *((f"share of a change shown, {g}", f"response {g}", 2) for g in GROUPS), ("half of a change after, clean (s)", "halfway clean", 2), ("time with a value, everyday (%)", "shown everyday", 0), ("- at any strength (page)", "stands", 0), ("time with a value, light", "shown light", 0), ("time at full strength, everyday (%)", "full everyday", 0), ("time at full strength, light (%)", "full light", 0), ("over 8 % wrong, everyday (% of it)", "over 8 % everyday", 1), ("spread in an unchanged voice (%)", "wobble", 2), ("first value after (s)", "first", 1))]
    o += [f"| women above men (share of pairs) | {pg['new']['apart']:.3f} | {pg['live']['apart']:.3f} | {R['raw']['apart']:.3f} | |" if "raw" in R else ""] + ["", f"Voices without a marker at full strength on their unchanged recording: {pg['new']['lost']} / {pg['live']['lost']}. Error of the new page over the live one: " + ", ".join(f"{WORD[x]} {R['main'][x]['ratio'][0]:.2f} ({R['main'][x]['ratio'][1]:.2f} to {R['main'][x]['ratio'][2]:.2f}), n {R['main'][x]['people']}" for x in SX) + "."]
    rg = pg["new"].get("rough"); z = lambda v, i=1: "-" if v is None else f"{v:.{i}f}"
    if rg: o += ["", "| the value is rough (new page, only reported), women / men | of the time with voice (%) | off by then (%) | at full strength (%) | more than 8 % off (%) | more than 15 % off (%) |", "|---|---|---|---|---|---|"] + [f"| {g} | " + " | ".join(" / ".join(z(rg[f"{g} {x}"][k]) for x in SX) for k in ("share", "rms", "full", "over8", "over15")) + " |" for g in ("all", *GROUPS)]
    e = [q.get("voices") for q in (pg["new"], pg["live"], R.get("raw", {}))]; o += ["", "| the same people in another voice, against their usual one: % (people in whom it goes up) | women, new | live | network alone | men, new | live | network alone |", "|---|---|---|---|---|---|---|"] + [f"| {t} | " + " | ".join("{:+.1f} ({} of {})".format(*q[f"{k} {x}"]) if q else "-" for x in SX for q in e) + " |" for k, t in (("H", "high"), ("L", "low"), ("O", "loud"))] if e[0] else []
    for t, L in (("pitch", LP), ("resonance", LR)): o += ["", f"| limits, {t} | limit | women | men | |", "|---|---|---|---|---|"] + [f"| {w} | {l} | " + (f"{v['both']:.3g} | " if "both" in v else " | ".join("-" if v.get(x) is None else f"{v[x]:.3g}" for x in SX)) + f" | {'held' if all(ok.values()) else 'MISSED'} |" for w, l, v, ok in L]
    return "\n".join(o) + "\n"


# ---------------------------------------------------------------- planted answers
def planted(a, Q):
    """known answers in the page's place"""
    B, new, live = a["bench"], drawn(a["new"]), drawn(a["live"]); bad = 0; full = {q.id: PS.filled(q.t) for q in Q}; T = lambda q: full[q.id].copy()      # the voice's own line: moments of undecided truth inside a stretch are bridged
    def say(what, ok, seen):
        nonlocal bad; bad += not ok; print(("ok   " if ok else "FAIL ") + what + ": " + seen, flush=True)
    def verdict(line, other=live, quiet=None): P = pitch(Q, line, other); L = lines_of_pitch(P, quiet); return P, L, pitch_outcome(P, L)
    fmt = lambda P: "main score " + " / ".join(f"{P.main[x][0]:.1f} against {P.main[x][1]:.1f}" for x in SX); at = lambda q, d, s: np.r_[np.zeros(s), d][:len(d)] if s else d
    P, L, w = verdict(T); say("the truth itself passes, every line", w[0] == "passed" and P.main["F"][0] > 99.9, f"{w[0]}, {fmt(P)} {'; '.join(broken(L))}")
    P, L, w = verdict(live); say("the live page against itself is not better", w[0] == "failed" and abs(P.main["F"][2]) < 1e-9, f"{w[0]}, {fmt(P)}")
    P, L, w = verdict(live, T); say("the live page against the truth: go back", w[0] == "go back", f"{w[0]}, {fmt(P)}")
    P, L, w = verdict(lambda q: T(q) / 2); say("everything an octave low: go back", w[0] == "go back" and P.cells["ordinary speech, as recorded"]["F"]["half"][0] > 95, f"{w[0]}, half {P.cells['ordinary speech, as recorded']['F']['half'][0]:.0f} %")
    P, L, w = verdict(lambda q: 0 * T(q)); say("nothing drawn: go back", w[0] == "go back", f"{w[0]}, {fmt(P)}")
    P, L, w = verdict(lambda q: at(q, T(q), 15)); say("the truth 150 ms late loses", P.main["F"][0] < 96, fmt(P))
    z = behind(Q, lambda q: at(q, T(q), 5)); say("50 ms more than usual are named", z == dict(F=50, M=50), str(z))
    P, L, w = verdict(lambda q: np.where(np.arange(len(q.t)) % 600 < 9, T(q) / 2, T(q)), T); say("a line that falls for a moment ten times a minute is not calm", {"ordinary speech: jumps of 8 semitones or more beyond the voice's own, a minute", "ordinary speech: sudden drops, a minute"} <= {s.split(" (")[0] for s in broken(L)}, f"{w[0]}; jumps {P.calm['jumps']['F'][0]:.1f}, drops {P.calm['drops']['F'][0]:.1f}")
    one = {next(q.who for q in Q if q.set == "clean" and q.sex == x) for x in SX}; P, L, w = verdict(lambda q: T(q) / (2 if q.set == "clean" and q.who in one else 1)); say("one ruined woman and one ruined man are named", any("single voices" in s and "women and men" in s for s in broken(L)) and w[0] != "passed", f"{w[0]}; {'; '.join(broken(L))[:160]}")
    rng = np.random.default_rng(2); P, L, w = verdict(lambda q: np.where(rng.random(len(q.t)) < .04, T(q) * .5, T(q)) if q.set == "clean" else T(q), lambda q: np.where(rng.random(len(q.t)) < .02, 0, T(q)) if q.set == "clean" else live(q)); say("more wrong values in ordinary speech than right ones gained: go back", w[0] == "go back", f"{w[0]}, {fmt(P)}")
    P, L, w = verdict(lambda q: T(q) * (1 if q.sex == "F" else .5)); say("good for women only: go back for men", w == ("go back", "worse than the live page for men"), f"{w}")
    rng = np.random.default_rng(1); P, L, w = verdict(lambda q: np.where(rng.random(len(q.t)) < .02, T(q) * .5, T(q)) if q.set == "clean" else T(q), T); say("2 % of ordinary speech an octave low is seen", "ordinary speech: wrong" in " ".join(broken(L)), f"{w[0]}, wrong {P.cells['ordinary speech, as recorded']['F']['wrong'][0]:.1f} %")
    none = lambda q: np.zeros(len(q.t)); hum = silent(Q, lambda q: np.full(len(q.t), 120.) if q.row["cell"] == "engines" else none(q)); P, L, w = verdict(T, quiet=(hum, silent(Q, none))); say("a line on engines alone breaks the line about silence", any("nobody speaks" in s for s in broken(L)) and w[0] == "partly passed", f"{w[0]}, {hum['mean']:.1f} %")
    # resonance: the truth of the set is the change against the voice's own clean place, which is 0 here
    def run(f): R = resonance(B, a["new"], a["live"], None, None, None, f); return R, resonance_outcome(R, []), " / ".join(f"error {R['main'][x]['first']:.1f}, ratio {R['main'][x]['ratio'][0]:.2f}" for x in SX) + ", share of a change " + " / ".join(str(R["page"]["new"]["response clean"][x]) for x in SX)
    ones = lambda S: np.ones(S.V.shape)
    R, w, s = run(lambda S, x, a: (S.truth, ones(S))); say("the true change passes", w[0] == "passed" and R["main"]["F"]["first"] < .01, s)
    R, w, s = run(lambda S, x, a: (.5 * S.truth, ones(S))); say("half of every change is read as half", abs(R["page"]["new"]["response clean"]["F"] - .5) < .01, s)
    R, w, s = run(lambda S, x, a: (0 * S.truth + np.where(S.sex == "F", 6, -6)[:, None], ones(S))); say("a marker that never moves shows nothing of a change", abs(R["page"]["new"]["response clean"]["F"]) < .01 and w[0] in ("failed", "go back"), f"{w[0]}, {s}")
    R, w, s = run(lambda S, x, a: (-S.truth, ones(S))); say("a marker that moves the wrong way: go back", w[0] == "go back", s)
    R, w, s = run(lambda S, x, a: (S.truth, 0 * ones(S))); say("no marker at all costs 8 %", abs(R["main"]["F"]["first"] - 8) < .01 and w[0] == "go back", f"{w[0]}, {s}")
    R, w, s = run(lambda S, x, a: (S.truth, .5 * ones(S))); say("a marker that is always dimmed is no value", R["page"]["new"]["shown everyday"]["F"] == 0 and R["main"]["F"]["first"] >= 5 and w[0] in ("failed", "go back"), f"{w[0]}, {s}")
    R, w, s = run(lambda S, x, a: (S.truth + 25 * (S.sex == "M")[:, None] * (S.rows[0]["set"] == "live"), ones(S))); say("worse for men only is said of men", w == ("go back", "worse than the live page for men"), f"{w}, {s}")
    print("planted answers:", "all seen" if not bad else f"{bad} NOT SEEN"); return bad


if __name__ == "__main__":
    a = args(); idle(); Q = recordings(a["bench"])
    if "plant" in a: sys.exit(1 if planted(a, Q) else 0)
    new, live = drawn(a["new"]), drawn(a["live"]); P = pitch(Q, new, live); raw = pitch(Q, undrawn(a["new"], float(a.get("late_new", 0))), undrawn(a["live"], float(a.get("late_live", 0)))); quiet = [silent(Q, l) for l in (new, live)]; quiet = quiet if quiet[0] else None
    late = [behind(Q, l) for l in (new, live)]; R = resonance(a["bench"], a["new"], a["live"], a["raw"], a["consts"], a.get("n3_consts")); LP, LR = lines_of_pitch(P, quiet), lines_of_resonance(R); gone = missing(a["bench"]); wp, wr = pitch_outcome(P, LP, [g for g in gone if g not in ("moved pitch", "the first seconds", "healthy speakers' vowels")]), resonance_outcome(R, LR, [g for g in gone if g in ("moved pitch", "the first seconds", "healthy speakers' vowels", "the same people in other voices")])
    os.makedirs(a["out"], exist_ok=True); text, said = tables(P, raw, R, LP, LR, quiet, late, wp, wr), words(P, R, LP, LR, wp, wr, gone, late)
    if not os.path.exists(a["bench"] + "/opened.txt"): text, said = ("**Practice people, used before: these numbers and sentences say nothing about strangers.**\n\n" + v for v in (text, said))
    open(a["out"] + "/tables.md", "w", encoding="utf8").write(text); open(a["out"] + "/words.md", "w", encoding="utf8").write(said)
    small = lambda M: {k: v for k, v in M.items() if not k.startswith("_cost") and k != "_sexes" and k != "_ruined live"}; json.dump(dict(pitch=wp, resonance=wr, cells=P.cells, main=P.main, calm=P.calm, raw=raw.cells, quiet=quiet, late=late, page={k: small(v) for k, v in R["page"].items()}, network=small(R["raw"]), error=R["main"], against=R.get("against n3"), limits=dict(pitch=LP, resonance=LR)), open(a["out"] + "/result.json", "w"), default=lambda v: v.item() if hasattr(v, "item") else str(v)); print(text + "\n" + said)
    now = {"pitch": P.main, "marker": {x: [R["main"][x]["first"], R["main"][x]["second"]] for x in SX}, "nobody speaks": {"both": [q["mean"] for q in quiet]} if quiet else {}}
    if "as" in a:      # the dry run: do both versions still read as they did when the plan was written?
        was = json.load(open(a["as"])); far = lambda i: max(abs(now[k][x][i] - was[k][x][i]) for k in was for x in was[k]); print(f"SAME AS WHEN PLANNED? largest difference: new page {far(0):.2f}, live page {far(1):.2f}"); sys.exit(5 if far(1) > .5 else 0)
    if "keep" in a: json.dump({k: {x: [round(float(q), 3) for q in v[:2]] for x, v in t.items()} for k, t in now.items()}, open(a["keep"], "w"), indent=1)
