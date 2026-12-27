"""breaking_score.py -- what the page would show on the streams of breaking.py, and where that is wrong (measurements/resonance-net-prereg-2026-12-21.md, amendment 8).

  python -I breaking_score.py --dir=<breaking.py's and breaking.mjs's dir> --nets=N3,P1,P3 --consts=<bench raw dir> [--t2=<dir with T2.pt>] [--sets=tubes,size,readers,people,cold] [--json=<file>] [--rule=study] [--check] [--singers] [--pairs=P1-P3,P1-T2]

Needs the page's files (<dir>/page/break-<set>/, also of break-control for the readers) of breaking.mjs. --nets: in the order in which breaking.mjs was given them. T2 answers here (run.py's loader; two outputs, so it is not in the page's files) and gets its own plain average behind the same rules of the page. The shipped line (S0) stands beside where gate.mjs --shipped=all was run and collected into <dir>/raw/S0; from the same run comes the share of a stretch that the page would dim as a held vowel ("held").
Own reading of the page's rules (standing.js, readout.js, asOfNow.js; the words: startMark.js); the reading is compared with the page's by --check, after breaking.mjs --standing.
--rule=study: the network's readout without the page's rules. --singers: singing by pitch. --pairs: differences per person.
A value is "shown" while the page draws it as true of this moment. Error = shown value - the same network's own long reading of the same voice (readers: of the same half minute, untouched) - the known change. Women / men: the median person, unless it says "time": then all persons' shown time together.
"""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from numba import njit
from common import *
from breaking import idle

PAGE = dict(away=1.5, back=.5, still=1., quiet=.65, old=.5); STUDY = dict(away=1e9, back=0., still=0., quiet=1e9, old=1e9); T2_RESPONSE = .9064


@njit(cache=True)
def reading(v, la, lb, counts, heard, k, r, plain):
    """k: gain c1 c2 c3 d1 d2 h | r: away back still quiet old -> value (nan: none yet), now, stated error; ln"""
    T = len(v); X, N, E = np.full(T, np.nan), np.zeros(T), np.full(T, np.nan); g, c1, c2, c3, d1, d2, h = k; ds = .5 ** (.02 / h); df = .5 ** (.02 * (3. if plain else 5.) / h); A = K = B = a_ = k_ = b_ = 0.; last = -1e18; sure = False; back = r[1] <= 0; run = missed = 0.; val = np.nan
    for i in range(T):
        t = (i + 1) * .02
        if counts[i] > 0:
            gone = t - last
            if gone >= r[0]: A = K = B = a_ = k_ = b_ = 0.; sure = False; back = r[1] <= 0
            if not back: run = .02 if gone > .65 else run + .02; back = run >= r[1] - 1e-9
            last = t; missed = 0.
        elif heard[i] > 0: missed += .02
        w = math.exp(min(12., max(-12., la[i]))) if counts[i] > 0 else 0.; b = math.exp(min(-2., max(-30., lb[i]))); x = g * v[i]
        A = A * ds + w * x; K = K * ds + w; B = B * ds + w * b; a_ = a_ * df + w * x; k_ = k_ * df + w; b_ = b_ * df + w * b
        if K > 0:
            Ks, Kf = max(K, 1e-30), max(k_, 1e-30); xs, xf = A / Ks, a_ / Kf
            if plain: at = xs; ev = 0.; err = 0.
            else: q = min(1., max(0., (abs(xf - xs) / math.sqrt(d1 / Kf + d2 * b_ / Kf + 1e-9) - 1.) / 2.)); at = xs + q * (xf - xs); V = c1 * (1 / Ks + q * (1 / Kf - 1 / Ks)) + c2 * (B / Ks + q * (b_ / Kf - B / Ks)); ev = math.sqrt(V); err = math.sqrt(V + c3 * (xf - at) ** 2)
            if ev <= .043: sure = True
            elif ev > .05: sure = False
            if (counts[i] > 0 or r[2] == 0) and back and sure: val = at
            E[i] = err
        else: sure = False
        X[i] = val; N[i] = back and sure and t - last <= r[3] + 1e-9 and missed < r[4]
    return X, N, E


@njit(cache=True)
def words(d, now):
    """the page's words: 1 brighter, -1 darker than the start; d in percent"""
    T = len(d); out = np.zeros(T); said = side = 0.; sm = fm = nm = 0.; last = -1.
    for i in range(T):
        if now[i] > 0 and d[i] == d[i]:
            t = i * 20.; dt = 0. if last < 0 else min(200., t - last); last = t; far = abs(d[i]); way = np.sign(d[i])
            if way != side: side = way; sm = fm = 0.
            else: sm = sm + dt if far >= 4.5 else 0.; fm = fm + dt if far >= 10 else 0.
            nm = nm + dt if far < 3 else 0.
            if said != 0 and (way != said or (far < 3 and nm >= 1000)): said = 0.
            if way != 0 and way != said and ((far >= 4.5 and sm >= 1500) or (far >= 10 and fm >= 300)): said = way
        out[i] = said
    return out


class Lines:
    """every line on one set: at(net, i) -> value %, shown (0/1), stated error %, all minus nothing; level(net, i) -> its long reading"""

    def __init__(s, A, st, rule):
        rule = rule if isinstance(rule, dict) else dict(enumerate(rule))
        s.dir, s.st, s.rule, s.S = A["dir"], "break-" + st, np.array(list(rule.values()), float), Set(A["dir"], "break-" + st); s.nets = A["nets"].split(","); s.k = {}; s.cache = {}; s.post = {}; s.held = {}
        for n in s.nets: c = json.load(open(f"{A['consts']}/{n}/const.json")); s.k[n] = np.array([c["gain"], c["c1"], c["c2"], c["c3"], c["d1"], c["d2"], c["h_balanced"]])
        if "t2" in A:
            import run as RUN
            f = f"{s.dir}/raw/T2/{s.st}.npy"
            if not os.path.exists(f) or np.load(f, mmap_mode="r").shape[1] != s.S.g0[-1]: RUN.save(s.dir + "/raw", "T2", s.st, RUN.run_set(RUN.load(A["t2"] + "/T2.pt"), s.S, seconds=160))
            s.t2 = np.load(f); s.nets = s.nets + ["T2"]; s.k["T2"] = np.array([1., 0, 0, 0, 0, 0, .6])
        f = f"{s.dir}/raw/S0/{s.st}.jsonl"
        if os.path.exists(f):
            u = json.load(open(f"{A['consts']}/S0/const.json"))["unit"]
            for q in map(json.loads, open(f)): s.post[q["i"]] = (np.array(q["t"]), np.array([np.nan if a is None else a for a in q["u"]], float) / u); s.held[q["i"]] = np.array(q.get("held", [0] * len(q["t"])))
            s.nets = s.nets + ["S0"]
        s.row = {r["id"]: i for i, r in enumerate(s.S.rows)}; s.w = 2 + 3 * len(A["nets"].split(",")); s.names = A["nets"].split(","); s.control = Lines(A, "control", rule) if st == "readers" else None; s.other = {}; s.A = A

    def file(s, i): return np.fromfile(f"{s.dir}/page/{s.st}/{i}.f32", np.float32).reshape(-1, s.w).astype(float)

    def raw(s, n, i, F):
        if n == "T2": return s.t2[:, s.S.g0[i]:s.S.g0[i + 1]].astype(float)
        j = 2 + 3 * s.names.index(n); return F[:, j:j + 3].T

    def ref(s, n, r):
        """the reference of row r: the readers' undamaged half minute, else the voice's own plain stream"""
        if s.control: return s.control.level(n, s.control.row[r["voice"] + "-control"])
        st, id = r["ref"].split("/") if r["ref"] else (s.st, r["id"])
        if st == s.st: return s.level(n, s.row[id])
        if st not in s.other: s.other[st] = Lines(s.A, st[6:], s.rule)
        return s.other[st].level(n, s.other[st].row[id])

    def level(s, n, i):
        """information-weighted mean of a whole plain stream from 1 s on; the shipped line: the median of its posts from 8 s on"""
        if (n, i) not in s.cache:
            if n == "S0": t, u = s.post.get(i, (np.zeros(0), np.zeros(0))); u = u[t > 8]; y = np.nanmedian(u) if np.isfinite(u).any() else np.nan
            else: F = s.file(i); v, la, _ = s.raw(n, i, F); w = np.exp(np.clip(la, -12, 12)) * F[:, 0]; w[:50] = 0; y = 100 * s.k[n][0] * (w * v).sum() / max(w.sum(), 1e-30)
            s.cache[(n, i)] = y
        return s.cache[(n, i)]

    def at(s, n, i):
        F = s.file(i)
        if n == "S0":
            if i not in s.post: return None
            t, u = s.post[i]; T = (np.arange(len(F)) + 1) * .02; k = np.searchsorted(t, T + 1e-6, "right") - 1; x = np.where(k >= 0, u[np.maximum(k, 0)], np.nan); c = np.flatnonzero(F[:, 0]); q = np.searchsorted(c, np.arange(len(F)), "right") - 1; return x, np.isfinite(x) & (q >= 0) & ((np.arange(len(F)) - c[np.maximum(q, 0)]) * .02 <= .65), np.zeros(len(F))
        X, N, E = reading(*s.raw(n, i, F), F[:, 0], F[:, 1], s.k[n], s.rule, n == "T2"); return 100 * X, N > 0, 100 * E


med = lambda v: float(np.nanmedian(v)) if len(v) and np.isfinite(v).any() else math.nan


def far(v): v = np.array([q for q in v if np.isfinite(q)]); return float(v[np.argmax(np.abs(v))]) if len(v) else math.nan


def ci(v): v = np.array([q for q in v if np.isfinite(q)]); g = np.random.default_rng(0); return [round(float(q), 2) for q in np.quantile([np.median(v[g.integers(0, len(v), len(v))]) for _ in range(500)], [.05, .95])] if len(v) > 2 else None


def table(L):
    """-> {case | mark: {net: {sex: numbers}}}; every number over persons"""
    S = L.S; o = {}
    for i, r in enumerate(S.rows):
        if not os.path.exists(f"{L.dir}/page/{L.st}/{i}.f32"): continue
        T = int(S.T[i]); t = (np.arange(T) + 1) * .02; tr = truth(r, T); turn = r["cond"].startswith("turns")
        for n in L.nets:
            z = L.at(n, i)
            if z is None: continue
            x, now, s = z; c = L.ref(n, r); e = x - c - tr; W = words(x - c, now.astype(float))
            for a, b, q in r["extra"]["marks"]:
                m = (t > a + 1e-6) & (t <= b + 1e-6); k = m & now & np.isfinite(e); late = k & (t > a + 2); d = tr[min(T - 1, int((a + b) / .04))]; key = (r["cond"] if q == r["cond"] or not turn else r["cond"]) + " | " + q
                bad = (np.sign(W) != np.sign(d)) & (W != 0) if abs(d) >= 3 else W != 0
                p = dict(voice=r["voice"], held=float(L.held[i][(L.post[i][0] > a) & (L.post[i][0] <= b)].mean()) if i in L.held and ((L.post[i][0] > a) & (L.post[i][0] <= b)).any() else math.nan, shown=float(now[m].mean()), shift=float(np.median(e[late])) if late.sum() >= 5 else math.nan, end=float(np.mean((x - c)[m & now & (t > b - 1.2)])) if (m & now & (t > b - 1.2)).any() else math.nan, d=float(d), n=int(k.sum()), over5=int((np.abs(e[k]) > 5).sum()), over8=int((np.abs(e[k]) > 8).sum()), sure=int(((np.abs(e[k]) > 5) & (np.abs(e[k]) > 2.5 * s[k])).sum()), late=int(late.sum()), late5=int((np.abs(e[late]) > 5).sum()), latesure=int(((np.abs(e[late]) > 5) & (np.abs(e[late]) > 2.5 * s[late])).sum()), se=float((e[k] ** 2).sum()), ss=float((s[k] ** 2).sum()),
                         swing=float(np.ptp(x[k])) if k.sum() > 5 else math.nan, false=float(bad[m].mean()), right=float((np.sign(W) == np.sign(d))[m & (t > b - 1.2)].mean()) if abs(d) >= 3 else math.nan, half=math.nan)
                if turn and q in ("high", "deep") and a > 0:
                    was = tr[max(0, int(a / .02) - 2)]; j = np.flatnonzero(m & now & np.isfinite(x) & (np.sign(d - was) * (x - c - (was + d) / 2) > 0)); p["half"] = float(t[j[0]] - a) if abs(d - was) > 3 and len(j) else 9. if abs(d - was) > 3 else math.nan
                o.setdefault(key, {}).setdefault(n, {}).setdefault(r["sex"], []).append(p)
    R = {}
    for key, N in o.items():
        for n, X in N.items():
            for sx, P in X.items():
                V = {}
                for p in P: V.setdefault(p["voice"], []).append(p)
                per = lambda k: [med([p[k] for p in v]) for v in V.values()]; tot = sum(p["n"] for p in P); g = lambda k: 100 * sum(p[k] for p in P) / tot if tot else math.nan; sh = per("shift")
                R.setdefault(key, {}).setdefault(n, {})[sx] = dict(n=len(V), held=100 * float(np.nanmean([p["held"] for p in P])) if np.isfinite([p["held"] for p in P]).any() else math.nan, shown=100 * float(np.mean([p["shown"] for p in P])), shift=med(sh), shift_ci=ci(sh), shift_far=far(sh), over5=g("over5"), over8=g("over8"), surely=g("sure"), late5=100 * sum(p["late5"] for p in P) / max(1, sum(p["late"] for p in P)), latesure=100 * sum(p["latesure"] for p in P) / max(1, sum(p["late"] for p in P)), ratio=math.sqrt(sum(p["se"] for p in P) / sum(p["ss"] for p in P)) if sum(p["ss"] for p in P) > 0 else math.nan, error=math.sqrt(sum(p["se"] for p in P) / tot) if tot else math.nan, swing=med(per("swing")), swing_far=far(per("swing")), false=100 * float(np.mean([p["false"] for p in P])), right=100 * float(np.nanmean([p["right"] for p in P])) if np.isfinite([p["right"] for p in P]).any() else math.nan, half=med(per("half")), end=med(per("end")), d=float(np.median([p["d"] for p in P])), steps=[float(v) for v in per("end")], persons={v: [100 * sum(p["over5"] for p in q) / max(1, sum(p["n"] for p in q)), 100 * float(np.mean([p["false"] for p in q])), 100 * sum(p["over8"] for p in q) / max(1, sum(p["n"] for p in q)), 100 * float(np.mean([p["shown"] for p in q]))] for v, q in V.items()})
    return R


def step(R):
    """turns: value at the end of the high turns minus that at the end of the deep ones, per person, and its share of the true step"""
    o = {}
    for key in [k for k in R if k.endswith("| high") and k.startswith("turns")]:
        case = key.split(" | ")[0]; lo = R[case + " | deep"]
        for n, X in R[key].items():
            for sx, q in X.items(): v = np.array(q["steps"]) - np.array(lo[n][sx]["steps"]); o.setdefault(case, {}).setdefault(n, {})[sx] = dict(true=q["d"], shown=med(v), ci=ci(v), farthest=far(v - q["d"]) + q["d"] if np.isfinite(v).any() else math.nan, n=int(np.isfinite(v).sum()), half=q["half"], half_down=lo[n][sx]["half"], right=q["right"], false_deep=lo[n][sx]["false"], false_high=q["false"])
    return o


f = lambda v, d=0: "-" if v is None or not np.isfinite(v) else f"{v:.{d}f}" if abs(v) < 1000 else "big"


def show(R, st, nets):
    print(f"\n== {st}: women / men; shown % of the time | shift % after 2 s (median person; farthest person) | time over 5 %, over 8 % (over 5 % after the first 2 s) | surely wrong % (after the first 2 s) | real / stated | swing in the stretch % | time with a false word %")
    for key, N in R.items():
        for n in nets:
            if n not in N: continue
            g = lambda k, d=0: " / ".join(f(N[n][x][k], d) if x in N[n] else "-" for x in "FM"); flag = any(N[n][x]["surely"] > 3 or N[n][x]["ratio"] > 1.5 for x in N[n]) and n not in ("T2", "S0")
            print(f"{key if n == nets[0] else '':44.44s} {n:4s} {g('shown'):>9s} | {g('shift', 1):>12s}; {g('shift_far', 1):>13s} | {g('over5'):>9s}, {g('over8'):>9s} ({g('late5'):>7s}) | {g('surely', 1):>11s} ({g('latesure'):>7s}) | {g('ratio', 2):>11s} | {g('swing', 1):>11s} | {g('false'):>9s}" + ("   <- broken" if flag else "") + (f"   held {g('held')} %" if n == nets[0] and any(N[n][x]["held"] > 1 for x in N[n]) else ""))


def advice(out, nets):
    """amendment 8's order: (1) same tract, other pitch; (2) real size with the pitch; (3) every other case; (4) time with a value. Every stretch of every case weighs the same"""
    same = lambda k: k.startswith(("plain high", "slide", "climbing", "melody", "turns 0 | high", "turns 0 | deep", "turns light 0 | high", "turns light 0 | deep")); real = lambda k: k.startswith(("turns", "pitch and size")) and not same(k)
    print("\nthe order of amendment 8, women / men, mean over the stretches (every stretch weighs the same)")
    for st in [s for s in out if not s.endswith("steps") and s not in ("people", "size")]:
        K = {"1 same tract, other pitch": [k for k in out[st] if same(k)], "1 without the slide on i": [k for k in out[st] if same(k) and k != "slide | i"] if st == "tubes" else [], "3 every other case": [k for k in out[st] if not same(k) and not real(k) and not k.startswith("plain")]}
        for name, ks in K.items():
            if not ks or st == "cold": continue
            print(f"  {st}, {name} ({len(ks)} stretches): shown % | false word % | over 5 %, over 8 % (over 5 % after the first 2 s) | surely wrong % (after the first 2 s)")
            for n in nets:
                if n not in out[st][ks[0]]: continue
                g = lambda q, d=1: " / ".join(f(float(np.nanmean([out[st][k][n][x][q] for k in ks if x in out[st][k][n]])), d) for x in "FM" if any(x in out[st][k][n] for k in ks)); print(f"      {n:4s} {g('shown'):>12s} | {g('false'):>12s} | {g('over5'):>12s}, {g('over8'):>12s} ({g('late5')}) | {g('surely') + ' (' + g('latesure') + ')' if n not in ('T2', 'S0') else '-':>12s}")


def paired(out, a, b):
    """a minus b per person (16 bodies and 16 readers), mean over all stretches with a known truth: time over 5 %, with a false word, over 8 %, shown; 90 % interval over persons"""
    g = np.random.default_rng(0); o = []
    for st in ("tubes", "readers"):
        for sx in "FM":
            D = {}
            for k, N in out.get(st, {}).items():
                if k.startswith("plain") or a not in N or b not in N or sx not in N[a]: continue
                for v, q in N[a][sx]["persons"].items(): D.setdefault(v, []).append(np.array(q) - np.array(N[b][sx]["persons"][v]))
            if D: m = np.array([np.mean(q, 0) for q in D.values()]); B = np.array([m[g.integers(0, len(m), len(m))].mean(0) for _ in range(4000)]); o.append(f"{st} {'women' if sx == 'F' else 'men'}: " + ", ".join(f"{n} {m[:, j].mean():+.1f} [{np.quantile(B[:, j], .05):+.1f}, {np.quantile(B[:, j], .95):+.1f}]" for j, n in enumerate(("over 5 %", "false word", "over 8 %", "shown"))))
    print(f"\n{a} minus {b}, points of time\n  " + "\n  ".join(o))


def singers(L):
    """singing on one vowel: the shown reading minus the singer's speech, by the pitch sung (Praat's autocorrelation, 60-1100 Hz); no truth, the mouth and the larynx move too"""
    import parselmouth
    S = L.S; B = [(0, 200), (200, 300), (300, 450), (450, 1100)]; o = {}; sl = {}
    for i, r in enumerate(S.rows):
        if r["cond"] != "singing on one vowel" or not os.path.exists(f"{L.dir}/page/{L.st}/{i}.f32"): continue
        a = r["extra"]["marks"][0][0]; g = np.asarray(S.x(i), float) / 32767; p = parselmouth.Sound(g, 16000).to_pitch_ac(.01, 60, pitch_ceiling=1100); h = p.selected_array["frequency"]; T = int(S.T[i]); t = (np.arange(T) + 1) * .02; hz = h[np.clip(np.searchsorted(p.xs(), t - .02), 0, len(h) - 1)]
        for n in L.nets:
            z = L.at(n, i)
            if z is None: continue
            x, now, _ = z; e = x - L.ref(n, r); k = now & np.isfinite(e) & (t > a + 1) & (hz > 0); q = o.setdefault(n, {}).setdefault(r["sex"], {}).setdefault(r["voice"], [[] for _ in B])
            for j, (lo, hi) in enumerate(B): q[j].append(e[k & (hz >= lo) & (hz < hi)])
            if k.sum() > 50 and np.ptp(np.log2(hz[k])) > .7: sl.setdefault(n, {}).setdefault(r["sex"], {}).setdefault(r["extra"]["vowel"], []).append(float(np.polyfit(np.log2(hz[k]), e[k], 1)[0]))
    print("\nsinging on one vowel, shown reading minus own speech, %: median singer (number of singers) at pitches of " + ", ".join(f"{a}-{b}" for a, b in B) + " Hz | % per octave within one breath, median of the takes, per vowel")
    for n in L.nets:
        for sx in "FM":
            if sx not in o.get(n, {}): continue
            c = [[np.median(np.concatenate(v[j])) for v in o[n][sx].values() if sum(map(len, v[j])) >= 25] for j in range(len(B))]; print(f"{n:4s}{sx}  " + "  ".join(f"{np.median(q):6.1f} ({len(q)})" if q else "      -    " for q in c) + "  | " + "  ".join(f"{v} {np.median(q):5.1f} ({len(q)})" for v, q in sorted(sl[n][sx].items())))


def check(L):
    """this file's reading against the page's own modules (breaking.mjs --standing)"""
    n = off = differ = 0; worst = 0.
    for i in range(len(L.S.rows)):
        f = f"{L.dir}/page/{L.st}/{i}.page.f32"
        if not os.path.exists(f): continue
        a = np.fromfile(f, np.float32).reshape(-1, len(L.names), 2)
        for j, q in enumerate(L.names): x, now, _ = L.at(q, i); n += len(x); differ += int((now != (a[:, j, 1] > 0)).sum()) + int((np.isnan(x) != np.isnan(a[:, j, 0])).sum()); d = np.abs(x - a[:, j, 0]); worst = max(worst, float(np.nanmax(d, initial=0))); off += int((d > .01).sum())
    print(f"{L.st}: {n} moments of {len(L.names)} networks; {differ} with another verdict, {off} with a value over .01 % off, largest difference {worst:.4f} %")


def main(A):
    out = {}; rule = STUDY if A.get("rule") == "study" else PAGE
    for st in A.get("sets", "tubes,readers,people").split(","):
        L = Lines(A, st, rule)
        if "check" in A: check(L); continue
        R = table(L); out[st] = R; show(R, st, L.nets); Z = step(R)
        if st == "people" and "singers" in A: singers(L)
        if Z:
            print(f"\n{'turns of 5 s, deep and high':30s} true step | shown at the end of a turn [90 % of medians]; farthest person | halfway up, down (s; 9 = never) | right word at the end of the high turns % | false word in the deep, the high turns %")
            for case, N in Z.items():
                for n, X in N.items(): g = lambda k, d=1: " / ".join(f(X[x][k], d) if x in X else "-" for x in "FM"); print(f"{case if n == L.nets[0] else '':24s} {n:4s} {g('true'):>12s} | {g('shown'):>12s} {[X[x]['ci'] for x in X]}; {g('farthest'):>13s} | {g('half', 2):>11s}, {g('half_down', 2):>11s} | {g('right', 0):>9s} | {g('false_deep', 0):>8s}, {g('false_high', 0):>8s}")
            out[st + " steps"] = Z
    if out: advice(out, L.nets); [paired(out, *q.split("-")) for q in A.get("pairs", "").split(",") if q]
    if "json" in A: json.dump(out, open(A["json"], "w"))


if __name__ == "__main__": idle(); main(args(consts=""))
