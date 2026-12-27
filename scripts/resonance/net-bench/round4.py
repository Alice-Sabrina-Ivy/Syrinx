"""round4.py -- one command: networks in, every limit of round 4 out (measurements/resonance-net-prereg-2026-12-21.md, section 20), women and men apart, beside N3, T2 and the shipped line; then the choice by the rule.

  python -I round4.py --bench=<bench dir> --raw=<raw outputs dir> --phys=<physical.py's and listeners.py's dir> --physraw=<raw outputs dir for those> --ckpts=<dir>,<dir> --nets=P1,P2 [--beside=N3,T2]
         [--vowels=<bench dir with the spent vowel set svd>] [--labels=<DreamVoiceDB csv>] [--json=<file>] [--full]

Runs what is missing or older than the checkpoint: the network over the bench (bench.py: the readout's constants fitted once, guards), over the physical voices "dev" and "more", the readers with moved pitch, the listeners' readers and the vowel set.
The shipped line stands beside where gate.mjs was run (`--set=physical-more --shipped=all`, then `--collect --raw=<physraw>`), "-" elsewhere: held vowels it does not read at all.
"""
import json, math, os, sys, time, warnings
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from common import *
import bench as BE, listeners as LI, physical as PH, run as RUN, score as SC
from line import Line, the_set
warnings.filterwarnings("ignore", category=RuntimeWarning)

SX, MAKERS = "FM", ("tube", "chimera", "tlm", "readers"); C = math.log(2.3)
KEPT = (2, 3, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15)         # section 5's guards that must stay where N3 keeps them; 1 and 4 have limits of their own here
med = lambda v: float(np.nanmedian(v)) if np.isfinite(np.asarray(v, float)).any() else math.nan


def ci(v, f=np.median, n=500):
    v = np.asarray(v, float); v = v[np.isfinite(v)]; g = np.random.default_rng(0)
    return [float(q) for q in np.quantile([f(v[g.integers(0, len(v), len(v))]) for _ in range(n)], [.05, .95])] if len(v) > 2 else [math.nan, math.nan]


def extra(A, name, ckpt):
    """raw answers on the sets of round 4"""
    sets = [(A["phys"], s) for s in ("physical-dev", "physical-more", "readers-dev", "listen")] + ([(A["vowels"], "svd")] if "vowels" in A else [])
    for d, s in sets:
        if os.path.exists(f"{d}/{s}.json"): BE.answers(d, A["physraw"], name, ckpt, [s])


def bodies(A, name, const):
    """{(maker, sex): leaks, shares, ups, downs over the bodies of "dev" and "more"; held vowels of the tube}"""
    o = {}
    for s in ("physical-dev", "physical-more", "readers-dev"):
        L = Line(A["phys"], A["physraw"], name, const=const)
        if not L.has(s): continue
        rows, y = the_set(A["phys"], s).rows, L.level(s, 1.0); k = [i for i in range(len(rows)) if np.isfinite(y[i])]
        for m, r in PH.table([rows[i] for i in k], y[k]).items():
            q = o.setdefault(tuple(m.split()), {})
            for w in ("leaks", "shares", "ups", "downs"): q[w] = q.get(w, []) + r[w]
            q.update({w: r[w] for w in r if w.startswith("held")})
    return o


def follow(L, h, ideal=False):
    """the live set: slope of the shown value on the truth (and of an ideal line's with the same certainty, .2 s late), and the response without the lag: one long reading of each state, all of them, steps up, steps down; {group: {sex: ..}}"""
    S = the_set(L.bench, "live"); o = {}
    if L.posts: V = L.view("live"); w = v = None
    else:
        v, la, lb = L.raws("live"); keep = v
        if ideal: t = S.truth / 100; v = np.concatenate([np.repeat(t[:, :1], 10, 1), t[:, :-10]], 1); L.cache["live"][0] = v
        V = L.view("live", h, "app"); L.cache["live"][0] = keep; w = np.exp(np.clip(la, -12, 12)) * V.gate * S.on
    for g, cs in (("clean", ("clean",)), ("everyday", GROUPS["everyday"]), ("damage", GROUPS["damage"]), ("light", GROUPS["light"])):
        for x in SX:
            A, N, U, D = [], [], [], []
            for i in np.flatnonzero((S.sex == x) & np.isin(S.cond, cs)):
                m = S.V[i] & S.on[i] & (S.time > 4) & S.tenth & (S.since[i] > 3) & V.shown[i]; t = S.truth[i, m]
                if m.sum() >= 40 and t.std() >= 1: A.append(np.polyfit(t, V.x[i, m], 1)[0])
                if w is None: continue
                y, tr, st = [], [], S.rows[i]["steps"]
                for k, (a, p) in enumerate(st): b = st[k + 1][0] if k + 1 < len(st) else 1e9; q = (S.time > a + (1 if k == 0 else 1.5)) & (S.time <= b) & S.on[i]; W = w[i, q]; y.append(100 * (W * v[i, q]).sum() / W.sum() if W.sum() > 0 else math.nan); tr.append(p)
                y, tr = np.array(y), np.array(tr, float); z = [y[k] for k in range(len(tr)) if tr[k] == 0][:1]
                if np.isfinite(y).all(): N.append(np.polyfit(tr, y, 1)[0])
                if z: U.append((y[np.argmax(tr)] - z[0]) / tr.max()); D.append((y[np.argmin(tr)] - z[0]) / tr.min())
            o.setdefault(g, {})[x] = dict(shown=med(A), nolag=med(N), up=med(U), down=med(D), n=len(A))
    return o


def vowels(A, name, const):
    """people who said /a i u/ low and high: how far the reading moved beyond what was measured"""
    L = Line(A["vowels"], A["physraw"], name, const=const)
    if not L.has("svd"): return {}
    S = the_set(A["vowels"], "svd"); y = L.level("svd", .2, gate=False); at = {(r["voice"], r["kind"]): i for i, r in enumerate(S.rows)}; o = {}
    for x in SX:
        P = [v for v in dict.fromkeys(S.voice_id) if S.sex[at[(v, "a-h")]] == x]
        for q in "aiu": d = [y[at[(p, q + "-h")]] - y[at[(p, q + "-l")]] - (S.rows[at[(p, q + "-h")]]["extra"] or {}).get("measured", math.nan) for p in P]; o[f"{q} {x}"] = dict(value=med(d), ci=ci(d), n=int(np.isfinite(d).sum()))
    return o


def heard(A, name, const):
    """readings against the listeners' dark - bright, ranks of pitch taken out"""
    L = Line(A["phys"], A["physraw"], name, const=const)
    if "labels" not in A or not L.has("listen"): return {}
    S = the_set(A["phys"], "listen"); D = LI.ratings(A["labels"]); y = np.array([D.get(i, np.nan) for i in S.voice_id]); f = np.array([np.median(z[z > 0]) for z in (S.f0[S.g0[i]:S.g0[i + 1]] for i in range(len(S.rows)))]); r = L.level("listen", 1.0); o = {}
    for x in SX:
        k = np.flatnonzero((S.sex == x) & np.isfinite(y) & np.isfinite(r)); g = np.random.default_rng(0); B = [LI.apart(r[q], y[q], [f[q]]) for q in (k[g.integers(0, len(k), len(k))] for _ in range(300))]; o[x] = dict(value=LI.apart(r[k], y[k], [f[k]]), ci=[float(q) for q in np.quantile(B, [.05, .95])], n=len(k), pitch_alone=LI.apart(f[k], y[k], []))
    return o


def places(A, L):
    """guard 10 with the speaker's ln pitch taken out of both sides; and what a line made of pitch alone would score"""
    if L.posts or not L.has("place"): return {}
    S = the_set(L.bench, "place"); y = L.level("place", 0.0, gate=False); a = np.array([r["extra"]["measured"] for r in S.rows]); p = f"{A['physraw']}/place-pitch.npy"
    if not os.path.exists(p): import praat; praat.start(); np.save(p, [praat.median_pitch(np.asarray(S.x(i), float) / 32767) for i in range(len(S.rows))])
    with np.errstate(all="ignore"): f = np.log(np.load(p).astype(float))
    ok = np.isfinite(y) & np.isfinite(f); o = {}; a = a.astype(float)
    for z in (a, y, f): z -= np.array([z[ok & (S.kind == q)].mean() for q in S.kind])
    P = list(dict.fromkeys(S.voice_id)); sx = np.array([S.sex[np.argmax(S.voice_id == p)] for p in P]); M, Y, F = (np.array([z[ok & (S.voice_id == p)].mean() for p in P]) for z in (a, y, f))
    for x in SX:
        k = (sx == x) & np.isfinite(M + Y + F); X = np.column_stack([F[k], np.ones(k.sum())]); out = lambda v: v[k] - X @ np.linalg.lstsq(X, v[k], rcond=None)[0]; r = lambda p, q: float(np.corrcoef(p, q)[0, 1]); o[x] = dict(plain=r(M[k], Y[k]), pitch_out=r(out(M), out(Y)), pitch_alone=r(M[k], F[k]), n=int(k.sum()))
    return o


def measure(A, name):
    """everything of one line"""
    find = [f"{d}/{name}.pt" for d in A["ckpts"].split(",") if os.path.exists(f"{d}/{name}.pt")]; ship = name == "S0"; bench, raw = A["bench"], A["raw"]; o = dict(name=name, taught=False)
    if not ship:
        if name != "T2": o["taught"] = BE.gain(raw, name, find[0]).get("exact", "0").replace(".", "").strip("0").isdigit()
        BE.answers(bench, raw, name, find[0], [s for s in RUN.SETS if os.path.exists(f"{bench}/{s}.json")]); extra(A, name, find[0])
    c = f"{raw}/{name}/const.json"; new = not ship and name != "T2" and (not os.path.exists(c) or os.path.getmtime(c) < os.path.getmtime(find[0]) or json.load(open(c)).get("version") != SC.VERSION)
    R = SC.score(bench, raw, name, refit=new); L = Line(bench, raw, name); o.update(h=R["h"], const=R["const"], M=R["M"], bodies=bodies(A, name, L.c), follow=follow(L, R["h"]), places=places(A, L), vowels=vowels(A, name, L.c) if "vowels" in A else {}, heard=heard(A, name, L.c))
    if not ship: o["ideal"] = follow(L, R["h"], True)["clean"]
    return o


def limits(o, N3, T2):
    """[(letter, what, limit, {sex: (value, kept or None)}, detail)]"""
    G = []; M = o["M"]; B = o["bodies"]; put = lambda a, t, l, f, more="": G.append((a, t, l, {x: (lambda v, ok: (v, None if v is None or not np.isfinite(v) else bool(ok(v, x))))(*f(x)) for x in SX}, more)); ins = lambda a, b: lambda v, x: a <= v <= b; ab = lambda a: lambda v, x: abs(v) <= a
    num = lambda k: lambda x: (M.get(k) or {}).get(x); rng = lambda v: "[{:+.1f} {:+.1f}]".format(*ci(v)) if len(v) > 2 else ""
    for m in MAKERS:
        q = {x: B.get((m, x), {}) for x in SX}; n = " + ".join(str(len(q[x].get("leaks", ()))) for x in SX)
        if not q["F"]: continue
        own = " (trained on it: not counted)" if m == "chimera" and o["taught"] else ""
        put("A1b" if m == "readers" else "A1", f"pitch 100 -> 230 Hz, same tract, {m}{own}", "+/-1" if m == "readers" else "+/-2", lambda x: (med(q[x].get("leaks", [])), ab(1 if m == "readers" else 2)), " / ".join(rng(q[x].get("leaks", ())) for x in SX) + f", n {n}; worst body " + " / ".join(f"{max(q[x]['leaks'], key=abs):+.1f}" for x in SX))
    for k, t, l in (("pitch clean", "bench, readers, clean", 2), ("pitch light12", "bench, readers, light 12 dB", 3)): put("A2", f"pitch 100 -> 230 Hz, {t}", f"+/-{l}", lambda x: (num(k)(x), ab(l)))
    for m in MAKERS:
        q = {x: B.get((m, x), {}) for x in SX}; own = " (trained on it: not counted)" if m == "chimera" and o["taught"] else ""
        if q["F"]: put("B1", f"share of a size step, {m}{own}", ".90-1.10", lambda x: (med(q[x].get("shares", [])), ins(.9, 1.1)), "up " + " / ".join(f"{med(q[x].get('ups', [])):.2f}" for x in SX) + ", down " + " / ".join(f"{med(q[x].get('downs', [])):.2f}" for x in SX))
    F = o["follow"]["clean"]; I = o.get("ideal"); g = B.get(("readers", "F")) and {x: med(B[("readers", x)]["shares"]) for x in SX}
    if o["name"] != "S0":
      for k, t, a, b in (("nolag", "all", .9, 1.1), ("up", "steps up", .85, 1.15), ("down", "steps down", .85, 1.15)): put("B2", f"response without the lag, clean, {t}", f"{a:.2f}-{b:.2f}", lambda x: (F[x][k], ins(a, b)))
    put("B3", "response shown, clean, share of an ideal line's", ">= .92", lambda x: (F[x]["shown"] / I[x]["shown"] if I else None, lambda v, x: v >= .92), "shown " + " / ".join(f"{F[x]['shown']:.2f}" for x in SX) + (", ideal " + " / ".join(f"{I[x]['shown']:.2f}" for x in SX) if I else ""))
    if g: d = abs(g["F"] - g["M"]); put("B4", "share of a step with the pitch kept, women and men apart by", "<= .08", lambda x: (d, lambda v, x: v <= .08))
    if N3:
        put("C2", "Q (N3's + .15)", "{:.2f} / {:.2f}".format(*(N3["M"]["Q"][x] + .15 for x in SX)), lambda x: (num("Q")(x), lambda v, x: v < N3["M"]["Q"][x] + .15), " / ".join(str(M["Q"]["ci"][x]) for x in SX))
        a, b = (SC.verdicts(q["M"], T2 and T2["M"], q["name"]) for q in (o, N3)); was = {(n, w): r for n, w, _, _, r in b}
        for n, w, _, l, r in a:
            lost = [x for x in r if n in KEPT and r[x][1] is False and was.get((n, w), {}).get(x, (0, None))[1] is True]
            if lost: G.append(("C1", f"guard {n} lost: {w}", l, {x: (r[x][0], None if r[x][1] is None else x not in lost) for x in r}, "N3 " + " / ".join(str(v[0]) for v in was[(n, w)].values())))
        H, H3 = ({(v, x): q["bodies"].get(("tube", x), {}).get(f"held {v}") for v in "iu" for x in SX} for q in (o, N3))
        for v in "iu" if H[("i", "F")] is not None else "": put("D1", f"held /{v}/ of the tube, 100 -> 230 Hz", "{:.0f} / {:.0f}".format(*(H3[(v, x)] / 2 for x in SX)), lambda x: (H[(v, x)], lambda q, x: abs(q) <= H3[(v, x)] / 2))
    W = o["vowels"]
    if W: [put("D1", f"people low to high /{v}/, read minus measured (n {W[v + ' F']['n']} + {W[v + ' M']['n']})", "+/-4", lambda x: (W[f"{v} {x}"]["value"], ab(4)), " / ".join("[{:+.1f} {:+.1f}]".format(*W[f"{v} {x}"]["ci"]) for x in SX)) for v in "aiu"]
    if o["heard"]: E = o["heard"]; put("D2", f"listeners' dark - bright, pitch out (n {E['F']['n']} + {E['M']['n']})", ">= .48 / .53", lambda x: (E[x]["value"], lambda v, x: round(v, 2) >= dict(F=.48, M=.53)[x]), " / ".join("[{:.2f} {:.2f}]".format(*E[x]["ci"]) for x in SX))
    return G


def broken(o, G):
    """lines of the table with a limit missed by women or men; CHIMERA does not count for a network that trained on it"""
    q = [(a, t) for a, t, _, r, _ in G if any(ok is False for _, ok in r.values()) and "not counted" not in t]
    first = [f"{a} {t}" for a, t in q if a in ("A1", "A1b", "B1")]; return q, first


def report(A, R):
    N3, T2 = R.get("N3"), R.get("T2"); T = {n: limits(o, N3, T2) for n, o in R.items()}; f = lambda v: "-" if v is None or not np.isfinite(v) else f"{v:+.1f}" if abs(v) >= 10 else f"{v:.2f}"; rows = {}
    for n, G in T.items():
        for a, t, l, r, more in G: rows.setdefault((a, t.replace(" (trained on it: not counted)", "")), [l, {}])[1][n] = (r, more)
    order = ("A1", "A1b", "A2", "B1", "B2", "B3", "B4", "C1", "C2", "D1", "D2"); print(f"{'women / men':86s}{'limit':>14s} " + "".join(f"{n:>19s}" for n in R))
    for (a, t), (l, q) in sorted(rows.items(), key=lambda z: order.index(z[0][0])):
        print(f"{a:4s}{t:82s}{l:>14s} " + "".join(f"{' / '.join(f(v) for v, _ in q[n][0].values()) + ('*' if any(ok is False for _, ok in q[n][0].values()) else ' '):>19s}" if n in q else f"{'-':>19s}" for n in R))
        if "full" in A: [print(f"{'':20s}{n}: {q[n][1]}") for n in R if n in q and q[n][1].strip(" /")]
    print("\n* = limit missed. Half-life of the readout: " + ", ".join(f"{n} {o['h']}" for n, o in R.items() if n != "S0") + "; gain " + ", ".join(f"{n} {o['const']['gain']:.3f}" for n, o in R.items() if "gain" in o["const"]))
    for g in ("everyday", "damage", "light"): print(f"response without the lag, {g}, all (up, down): " + "; ".join(f"{n} " + " / ".join(f"{o['follow'][g][x]['nolag']:.2f} ({o['follow'][g][x]['up']:.2f}, {o['follow'][g][x]['down']:.2f})" for x in SX) for n, o in R.items() if n != "S0"))
    print("speakers' measured places within a sex, r: " + "; ".join(f"{n} " + " / ".join(f"{o['places'][x]['plain']:.2f}" for x in SX) + ", pitch out " + " / ".join(f"{o['places'][x]['pitch_out']:.2f}" for x in SX) for n, o in R.items() if o["places"]) + ("; pitch alone " + " / ".join(f"{abs(next(o['places'] for o in R.values() if o['places'])[x]['pitch_alone']):.2f}" for x in SX) if any(o["places"] for o in R.values()) else ""))
    nets = [n for n in R if n not in ("N3", "T2", "S0")]; S = {n: broken(R[n], T[n]) for n in R if n != "S0"}
    for n, (q, first) in S.items(): print(f"{n}: {len(q)} limits broken" + (f", {len(first)} of them A1, A1b, B1" if first else ", A1, A1b and B1 all kept"))
    big = lambda n: max(abs(v) for a, t, _, r, _ in T[n] if a in ("A1", "A1b") and "not counted" not in t for v, _ in r.values() if v is not None); q = lambda n: max(R[n]["M"]["Q"][x] for x in SX); good = [n for n in nets if not S[n][1]]
    if good:
        k = min(len(S[n][0]) for n in good); good = [n for n in good if len(S[n][0]) == k]; low = min(map(q, good)); good = [n for n in good if q(n) < low + .15]; print("CHOICE by the rule:", min(good, key=big))
    elif nets: print("no network keeps A1, A1b and B1 for women and men: nothing goes to confirmation; fewest broken limits:", min(nets, key=lambda n: (len(S[n][0]), q(n))))
    return T


if __name__ == "__main__":
    A = args(nets="", beside="N3,T2"); idle(); t0 = time.time(); import torch; torch.set_num_threads(2); R = {}
    for n in [v for v in (A["nets"] + "," + A["beside"]).split(",") if v] + ["S0"]: R[n] = measure(A, n)
    T = report(A, R); print(f"{time.time() - t0:.0f} s")
    if "json" in A: clean = lambda o: {" ".join(k) if isinstance(k, tuple) else str(k): clean(v) for k, v in o.items()} if isinstance(o, dict) else [clean(v) for v in o] if isinstance(o, (list, tuple)) else o if isinstance(o, (str, int, float, bool, type(None))) else float(o); json.dump(clean(dict(limits=T, lines={n: {k: v for k, v in o.items() if k != "M"} for n, o in R.items()})), open(A["json"], "w"), indent=1)
