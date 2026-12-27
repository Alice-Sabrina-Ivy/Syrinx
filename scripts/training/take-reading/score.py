"""score.py -- chooses the rule on the choice half and counts the check half (measurements/training-take-reading-2026-12-27.md).

  python -I score.py --dir=<heard sets> --part=choice [--out=rule.json]            the candidates, the smallest limits, planted faults
  python -I score.py --dir=... --part=check --rule=rule.json                        the limits, the rest of the tables
Women / men throughout; % = 100 ln of the formant position; a person's share is one number, a figure is the mean over people."""
import itertools, json, os, sys, zlib
import numpy as np
arg = {k: (v or "1") for k, _, v in (a[2:].partition("=") for a in sys.argv[1:] if a.startswith("--"))}; DIR, PART = arg["dir"], arg.get("part", "choice")
DRAWS, GRID, NU, SEX, NAME = 60, np.arange(4, 10.01, .5), (1, 2, 3), "FM", {"F": "women", "M": "men"}
crc = lambda s: zlib.crc32(str(s).encode()); draw = lambda *k: np.random.default_rng([20261227, *map(crc, k)])
CANDS = [dict(way=w, two=t, E=e, g=g) for w in ("mean", "sum", "middle") for t in (0, 1) for e in (None, 8., 6.) for g in (None, 1., .7)] # in the plan's order, the simplest first
short = lambda c: f"{c['way']}{', two of three' if c['two'] else ''}{', E ' + str(c['E']) if c['E'] else ''}{', breath ' + str(c['g']) if c['g'] else ''}"


# ---------------------------------------------------------------- what was heard
def load(name): f = f"{DIR}/{name}.read.json"; return json.load(open(f)) if os.path.exists(f) else []
def of(take, first=None):
    r = take["r"] if first is None else take["first"][first]; return (100 * r["value"], 100 * r["error"], r["told"], r["seconds"], take.get("dB") or 0.) if r else (np.nan, np.inf, 1e-9, 1., 0.)
table = lambda takes, first=None: np.array([of(t, first) for t in takes if t["k"] in ("usual", "try")])
class World:
    """per person: usual[base], tries[cond] -> arrays (value, stated error, information, seconds, level)"""
    def __init__(w, name, rows, first=None):
        w.name, w.P = name, {}
        for r in rows: # two sets may use the same label for different people
            p = w.P.setdefault(f"{r['set']} {r['person']}", dict(sex=r["sex"], half=r["half"], U={}, T={})); c = r["cond"]; assert c not in p["U"] and c not in p["T"], ("two people in one", r["person"], c)
            if c in ("usual", "far", "web"): p["U"][c] = table(r["takes"], first)
            else: p["T"][c] = table([t for t in r["takes"] if t["k"] == "try"], first)
    def people(w, half, sex): return [(k, p) for k, p in w.P.items() if p["sex"] == sex and (half in (None, p["half"]) or p["half"] == "all")]
base = lambda c: "far" if c in ("far0", "nearer") else "web" if c.startswith("web") else "usual"


# ---------------------------------------------------------------- the rule
def judged(X, U, c, pairs=False):
    """X (draws, tries, 5), U (draws, usual, 5) -> D (NaN: unread), the second highest and second lowest try by itself, is it breath?"""
    ok, ku = (np.ones(X.shape[:2], bool), np.ones(U.shape[:2], bool)) if c["E"] is None else (X[..., 1] <= c["E"], U[..., 1] <= c["E"]); n, m = ok.sum(1), ku.sum(1); need = min(2, X.shape[1])
    mean = lambda v, k: (np.where(k, v, 0)).sum(1) / np.maximum(1, k.sum(1)); um = mean(U[..., 0], ku)
    if c["way"] == "sum": s = lambda q, k: (np.where(k, q[..., 0] * q[..., 2], 0)).sum(1) / np.maximum(1e-12, np.where(k, q[..., 2], 0).sum(1)); D = s(X, ok) - s(U, ku)
    elif c["way"] == "middle": D = np.nanmedian(np.where(ok | (n == 0)[:, None], X[..., 0], np.nan), 1) - um
    else: D = mean(X[..., 0], ok) - um
    d = np.where(ok, X[..., 0] - (U[..., 0] if pairs else um[:, None]), np.nan); hi, lo = (np.where(np.isnan(d), -s * np.inf, d) for s in (1, -1)); k = min(2, X.shape[1]); hi, lo = np.sort(hi, 1)[:, -k], np.sort(lo, 1)[:, k - 1]
    per = lambda q, k_: np.log(np.where(k_, q[..., 2], 0).sum(1) / np.maximum(1e-9, np.where(k_, q[..., 3], 0).sum(1)) + 1e-12); weak = per(X, ok) - per(U, ku) < -c["g"] if c["g"] else np.zeros(len(D), bool)
    return np.where((n >= need) & (m >= 1), D, np.nan), hi, lo, weak
def said(J, c, T):
    """+1 brighter, -1 darker, 0 nothing"""
    D, hi, lo, weak = J; D = np.nan_to_num(D, nan=0.); up, down = D >= T - 1e-9, D <= -T + 1e-9
    if c["two"]: up, down = up & (hi >= T / 2), down & (lo <= -T / 2)
    return np.where(weak, 0, up.astype(int) - down.astype(int))
def picks(key, n, k): g = draw(*key); return np.stack([g.permutation(n)[:k] for _ in range(DRAWS)])


# ---------------------------------------------------------------- the draws: (person, X, U) for a cell
def plain(w, half, sex, cond, nt, nu):
    for k, p in w.people(half, sex):
        X, U = p["T"].get(cond), p["U"].get(base(cond))
        if X is not None and U is not None and len(X) >= nt and len(U) >= nu: yield k, X[picks((k, cond, nt, nu, "t"), len(X), nt)], U[picks((k, cond, nt, nu, "u"), len(U), nu)]
class Same:
    """EARS: the same words in two sayings; and other pieces, each less what the words do in the others of that sex"""
    def __init__(w, rows):
        w.P = {}
        for r in rows: p = w.P.setdefault(r["person"], dict(sex=r["sex"], half=r["half"], S={}, M={})); L = [t for t in r["takes"] if t["k"] != "lead"]; p["S"][r["cond"]] = {t["clip"]: of(t) for t in L}; p["M"][r["cond"]] = {t["clip"]: (t.get("dB", 0), t.get("ruler")) for t in L}
        for x, h in itertools.product(SEX, ("choice", "check")): # what the words do: from the others of the same half, so the choice sees nothing of the check
            Q = {k: p for k, p in w.P.items() if (p["sex"], p["half"]) == (x, h)}; own = {k: np.mean([v[0] for v in p["S"]["0"].values()]) for k, p in Q.items()}; J = sorted({j for p in Q.values() for j in p["S"]["0"]})
            for k, p in Q.items(): p["word"] = {j: float(np.mean(v)) if (v := [q["S"]["0"][j][0] - own[o] for o, q in Q.items() if o != k and j in q["S"]["0"]]) else 0. for j in J}
    def people(w, half, sex): return [(k, p) for k, p in w.P.items() if p["sex"] == sex and half in (None, p["half"])]
    def pairs(w, half, sex, cond, nt, nu=None):
        for k, p in w.people(half, sex):
            J = [j for j in p["S"][cond] if j in p["S"]["0"]]; i = picks((k, cond, nt, "pairs"), len(J), nt); X, U = (np.array([p["S"][c][j] for j in J]) for c in (cond, "0")); yield k, X[i], U[i]
    def others(w, half, sex, cond, nt, nu):
        for k, p in w.people(half, sex):
            J = [j for j in p["S"]["0"] if j in p["S"][cond]]; i = picks((k, cond, nt, nu, "others"), len(J), nt + nu); fix = lambda c: np.array([(p["S"][c][j][0] - p["word"][j], *p["S"][c][j][1:]) for j in J]); X, U = fix(cond), fix("0"); yield k, X[i[:, :nt]], U[i[:, nt:]]
def wider(J, nu):
    """three against three around the person's own middle -> three against nu, by calculation"""
    f = np.sqrt((1 / 3 + 1 / nu) / (2 / 3)); m = np.nanmean(J[0]); return m + (J[0] - m) * f, m + (J[1] - m) * f, m + (J[2] - m) * f, J[3]


def cell(gen, c, pairs=False, nu=None): return [(k, wider(J, nu) if nu else J) for k, X, U in gen for J in [judged(X, U, c, pairs)]]
share = lambda L, c, T, way: np.array([np.mean(way(said(J, c, T))) for _, J in L]) if L else np.array([np.nan])
EITHER, UP, DOWN = (lambda s: s != 0), (lambda s: s > 0), (lambda s: s < 0)
def between(v, n=2000): g = np.random.default_rng(1); v = np.asarray(v, float); m = v[g.integers(len(v), size=(n, len(v)))].mean(1) if len(v) else [np.nan]; return np.percentile(m, 5), np.percentile(m, 95)


# ---------------------------------------------------------------- the cells that count
def unchanged(half, sex, c, nu, nt=3):
    o = {}
    if W: o["home"] = cell(plain(W, half, sex, "0", nt, nu), c); o["home, webcam"] = cell(plain(W, half, sex, "web+0", nt, nu), c); o["home, room"] = cell(plain(W, half, sex, "far0", nt, nu), c)
    if N: o["sitting"] = cell(plain(N, half, sex, "0", nt, nu), c)
    if Q:
        o["same words (a)"] = cell(Q.others(half, sex, "0", nt, nu), c)
        if nt == 3: o["same words (direct)" if nu == 3 else "same words (b)"] = cell(Q.pairs(half, sex, "loud", 3), c, True, None if nu == 3 else nu)
    return {k: v for k, v in o.items() if v}
def moved(half, sex, c, nu, sign, nt=3):
    v = f"{10 * sign:+d}"; o = {}
    if W: o["home"] = cell(plain(W, half, sex, v, nt, nu), c); o["home, other maker"] = cell(plain(W, half, sex, v + "w", nt, nu), c); o["home, webcam"] = cell(plain(W, half, sex, "web" + v, nt, nu), c)
    if N: o["sitting"] = cell(plain(N, half, sex, v, nt, nu), c)
    if Q:
        o["same words (a)"] = cell(Q.others(half, sex, "0" + v, nt, nu), c)
        if nt == 3: o["same words (direct)" if nu == 3 else "same words (b)"] = cell(Q.pairs(half, sex, "loud" + v, 3), c, True, None if nu == 3 else nu)
    return {k: v for k, v in o.items() if v}
SAME = lambda k: k.startswith("same")


def smallest(c, nu, only=lambda k: True):
    """the smallest limit at which unchanged voices are called changed in at most 4 %, women and men, in every set"""
    L = [v for x in SEX for k, v in unchanged("choice", x, c, nu).items() if only(k)]
    return next((float(T) for T in GRID if all(share(v, c, T, EITHER).mean() <= .04 for v in L)), None)
def finds(c, nu, T, only=lambda k: True): return min(share(v, c, T, UP if s > 0 else DOWN).mean() for x in SEX for s in (1, -1) for k, v in moved("choice", x, c, nu, s).items() if only(k))


def choose():
    rule = {}
    for scope, only in (("all", lambda k: True), ("same", SAME)):
        for nu in NU:
            R = []
            for c in CANDS:
                T = smallest(c, nu, only)
                if T: R.append((finds(c, nu, T, only), T, c))
            if not R: rule[f"{scope}{nu}"] = None; print(f"{scope} {nu}: no candidate has a limit"); continue
            top = max(r[0] for r in R); best = next(r for r in R if r[0] >= top - .01); rule[f"{scope}{nu}"] = dict(best[2], T=best[1]); print(f"\n{'every set' if scope == 'all' else 'same words only'}, {nu} usual: chosen {short(best[2])}, T {best[1]}, finds {100 * best[0]:.1f} % of 10 % changes in the worst cell (best of all {100 * top:.1f})")
            for f, T, c in sorted(R, key=lambda r: -r[0])[:4] + [next(r for r in R if r[2] == CANDS[0])]: print(f"    {short(c):44s} T {T:4.1f}  finds {100 * f:5.1f}")
    return rule


def limits(rule, half, nu, only, show=print):
    """L1 to L5 for one number of usual takes -> {limit: ok}, with the figures"""
    c, T, ok = rule, rule["T"], {}
    def line(tag, name, V, lim, least=False):
        v = [100 * share(V.get(x, []), c, T, w).mean() for x, w in zip(SEX, name[1])]; I = [between(100 * share(V.get(x, []), c, T, w)) for x, w in zip(SEX, name[1])]; good = all(q >= lim for q in v) if least else all(q <= lim for q in v); ok.setdefault(tag, []).append(good)
        show(f"  {tag} {name[0]:38s} {v[0]:5.1f} [{I[0][0]:.0f}, {I[0][1]:.0f}] / {v[1]:5.1f} [{I[1][0]:.0f}, {I[1][1]:.0f}]   n {len(V.get('F', []))} / {len(V.get('M', []))}{'' if good else '   MISSED'}")
    sets = {x: unchanged(half, x, c, nu) for x in SEX}
    for k in sets["F"]:
        if only(k): line("L1", (f"unchanged, {k}", (EITHER, EITHER)), {x: sets[x].get(k, []) for x in SEX}, 5)
    for s in (1, -1):
        M = {x: moved(half, x, c, nu, s) for x in SEX}
        for k in M["F"]:
            if only(k): line("L2", (f"{10 * s:+d} %, {k}", ((UP if s > 0 else DOWN),) * 2), {x: M[x].get(k, []) for x in SEX}, 90, True); line("L3", (f"{10 * s:+d} % the other way, {k}", ((DOWN if s > 0 else UP),) * 2), {x: M[x].get(k, []) for x in SEX}, 1)
    if W:
        for v in (5, -5, 15, -15): line("L3", (f"{v:+d} % the other way, home", ((DOWN if v > 0 else UP),) * 2), {x: cell(plain(W, half, x, f"{v:+d}", 3, nu), c) for x in SEX}, 1)
        for v in ("pitch+4", "pitch-4"): line("L4", (f"{v} semitones, home", (EITHER, EITHER)), {x: cell(plain(W, half, x, v, 3, nu), c) for x in SEX}, 5)
        for v in ("louder", "nearer"): # louder by 6 dB or more: the page says so and nothing else
            f = lambda x, rule6: [(k, (np.where(rule6 & (X[..., 4].mean(1) - U[..., 4].mean(1) >= 6), 0, J[0]), *J[1:])) for k, X, U in plain(W, half, x, v, 3, nu) for J in [judged(X, U, c)]]; line("L5", (f"{v}, home", (EITHER, EITHER)), {x: f(x, True) for x in SEX}, 5)
            show("       (without the rule for loudness " + " / ".join(f"{100 * share(f(x, False), c, T, EITHER).mean():.1f}" for x in SEX) + "; louder by " + " / ".join(f"{np.median(np.concatenate([X[..., 4].mean(1) - U[..., 4].mean(1) for _, X, U in plain(W, half, x, v, 3, nu)])):.1f} dB" for x in SEX) + ")")
    if N and only("sitting"): line("L4", ("pitch+4 semitones, sitting", (EITHER, EITHER)), {x: cell(plain(N, half, x, "pitch+4", 3, nu), c) for x in SEX}, 5)
    return {k: all(v) for k, v in ok.items()}


def more(rule, half, nu):
    """everything else that is counted with the rule"""
    c, T = rule, rule["T"]
    def row(name, f, ways):
        v = []
        for x in SEX: L = list(f(x)); v.append((L, [100 * share(L, c, T, w).mean() for w in ways], np.concatenate([J[0] for _, J in L]) if L else np.array([np.nan])))
        print(f"  {name:34s} " + "   ".join(f"{NAME[x]} n {len(L):2d}: brighter {s[0]:5.1f}, darker {s[1]:5.1f} %, D {np.nanmedian(d):+5.1f} ({np.nanpercentile(d, 5):+.1f} .. {np.nanpercentile(d, 95):+.1f})" for x, (L, s, d) in zip(SEX, v)))
    B = (UP, DOWN); print(f"\n{nu} usual, {short(rule)}, T {T}, three tries, {half} half; without the rule for loudness")
    if W:
        for v in ("0", "-15", "-10", "-10w", "-5", "+5", "+10", "+10w", "+15", "+2/+8", "-2/-8", "pitch+4", "pitch-4", "louder", "far0", "nearer", "breathy", "breathy2", "creaky", "web+0", "web+10", "web-10"): row("home " + v, lambda x: cell(plain(W, half, x, v, 3, nu), c), B)
    if N:
        for v in ("0", "+10", "-10", "pitch+4"): row("sitting " + v, lambda x: cell(plain(N, half, x, v, 3, nu), c), B)
    if F_:
        for v in ("0", "+10", "-10"): row("free talk " + v, lambda x: cell(plain(F_, None, x, v, 3, nu), c), B)
def sizes(rule_of, half):
    print("\nhow many tries, how many usual takes: unchanged called changed, and the limit's finds of +10 / -10 % (home; same words (a)); women / men")
    for nt, nu in itertools.product((1, 3), NU):
        c = rule_of(nu)
        if not c: continue
        o = []
        for name, gen in (("home", lambda x, v: plain(W, half, x, v, nt, nu)), ("same words (a)", lambda x, v: Q.others(half, x, "0" + v if v != "0" else "0", nt, nu))):
            if (name == "home" and not W) or (name != "home" and not Q): continue
            u, a, b = ([100 * share(cell(gen(x, v), dict(c, two=c["two"] if nt == 3 else 0)), dict(c, two=c["two"] if nt == 3 else 0), c["T"], w).mean() for x in SEX] for v, w in (("0", EITHER), ("+10", UP), ("-10", DOWN))); s = [np.sqrt(np.nanmean(np.concatenate([(J[0]) ** 2 for _, J in cell(gen(x, "0"), CANDS[0])]))) for x in SEX]
            o.append(f"{name}: false {u[0]:4.1f} / {u[1]:4.1f}, finds up {a[0]:3.0f} / {a[1]:3.0f}, down {b[0]:3.0f} / {b[1]:3.0f}; scatter of D {s[0]:.1f} / {s[1]:.1f}")
        print(f"  {nt} against {nu} (T {c['T']}): " + " | ".join(o))
def shorter(rule_of, half):
    print("\nonly the first seconds of every take, home, three tries")
    for i, s in enumerate((1.5, 2, 2.5, 3)):
        w = World("home", ROWS["home"], i)
        for nu in (1, 3):
            c = rule_of(nu)
            if c: u, a, b = ([100 * share(cell(plain(w, half, x, v, 3, nu), c), c, c["T"], q).mean() for x in SEX] for v, q in (("0", EITHER), ("+10", UP), ("-10", DOWN))); print(f"  {s} s, {nu} usual: false {u[0]:4.1f} / {u[1]:4.1f}, finds up {a[0]:3.0f} / {a[1]:3.0f}, down {b[0]:3.0f} / {b[1]:3.0f}")


def playback(rule):
    rows = load("playback"); c, T = rule, rule["T"]; by = {}
    if not rows: return
    for r in rows: by.setdefault(r["person"], {})[(r["cond"], r["dB"], r.get("flag"))] = (r["sex"], r["example"], table([t for t in r["takes"] if t["k"] == "usual"]), table([t for t in r["takes"] if t["k"] == "try"]))
    print(f"\nthe example before each try: three tries against the three usual takes, {short(c)}, T {T}; shift = the tries' mean against the same without a playback, + towards the example")
    for cond, way in (("play+0", EITHER), ("play+10", UP), ("play-10", DOWN)):
        for dB, flag in ((None, None), *itertools.product((0, 10, 20), ("on", "off"))):
            o = []
            for x in SEX:
                L, S = [], []
                for k, d in by.items():
                    if d[(cond, None, None)][0] != x: continue
                    _, ex, U, X = d[(cond, dB, flag)]; L.append((k, judged(X[None], U[None], c))); S.append((X[:, 0].mean() - d[(cond, None, None)][3][:, 0].mean()) * np.sign(ex))
                o.append(f"{NAME[x]} n {len(L)}: {'called changed' if cond == 'play+0' else 'found'} {100 * share(L, c, T, way).mean():5.1f} %, shift {np.median(S):+5.2f} (largest {max(S, key=abs):+.1f})")
            print(f"  {cond:8s} {'none' if dB is None else f'+{dB} dB':6s} flag {flag or '-':4s} " + "   ".join(o))


def real(rule_of):
    """people's own mouths. No limit"""
    print("\nthe second ruler (no network): the same words, usual against the computer's changes and the other styles; women / men")
    med = lambda v: (np.median(v), *np.percentile(v, [10, 90]))
    for cond in ("0+10", "0-10", "loud", "loud+10", "loud-10", "highpitch", "lowpitch"):
        o = []
        for x in SEX: v = np.array([q[1] for _, p in Q.people(None, x) for q in p["M"][cond].values() if q[1] is not None]); n = np.array([p["S"][cond][j][0] - p["S"]["0"][j][0] for _, p in Q.people(None, x) for j in p["S"][cond] if j in p["S"]["0"] and p["M"][cond][j][1] is not None]); o.append(f"{NAME[x]} ruler {med(v)[0]:+5.1f} ({med(v)[1]:+.1f} .. {med(v)[2]:+.1f}), network {med(n)[0]:+5.1f} ({med(n)[1]:+.1f} .. {med(n)[2]:+.1f}), pieces {len(v)}, together r {np.corrcoef(v, n)[0, 1]:.2f}")
        print(f"  {cond:10s} " + "   ".join(o))
    c = rule_of(3)
    if c:
        print(f"\nwhat the page would say of people's own changes: three tries against the same three pieces as usual, {short(c)}, T {c['T']}; louder = 6 dB or more")
        for cond in ("loud", "highpitch", "lowpitch"):
            for x in SEX:
                n = dict(bright=0., dark=0., louder=0., agree=[], against=0, said=0, p=0, some=0)
                for k, p in Q.people(None, x):
                    J = [j for j in p["S"][cond] if j in p["S"]["0"]]; i = picks((k, cond, 3, "pairs"), len(J), 3); X, U = (np.array([p["S"][q][j] for j in J]) for q in (cond, "0")); s = said(judged(X[i], U[i], c, True), c, c["T"]); d = np.array([p["M"][cond][j][0] for j in J])[i].mean(1); m = np.array([p["M"][cond][j][1] if p["M"][cond][j][1] is not None else np.nan for j in J])[i]; m = np.array([np.nanmean(v) if np.isfinite(v).any() else np.nan for v in m]); loud = d >= 6; s = np.where(loud, 0, s); n["p"] += 1; n["bright"] += (s > 0).mean(); n["dark"] += (s < 0).mean(); n["louder"] += loud.mean(); n["agree"] += list((np.sign(m) == s)[(s != 0) & np.isfinite(m)]); n["against"] += int(((m * s) < -3).sum()); n["said"] += int((s != 0).sum()); n["some"] += (s != 0).mean() > .5
                print(f"  {cond:10s} {NAME[x]:5s} {n['p']} people: brighter {100 * n['bright'] / n['p']:4.1f} %, darker {100 * n['dark'] / n['p']:4.1f} %, louder {100 * n['louder'] / n['p']:4.1f} %; the ruler on the same side in {100 * np.mean(n['agree']) if n['agree'] else np.nan:.0f} % of {n['said']} statements, 3 % or more against it in {n['against']}")
    R = load("teachers"); print("\nthree teachers (women, feminine targets): one take a setting, network and ruler against the low setting; what they meant, not a measured truth")
    for sp in sorted({r["person"] for r in R}):
        for q in ("med", "high"):
            d, m = [], []
            for r in R:
                if r["person"] != sp: continue
                t = {v["res"]: v for v in r["takes"]}
                if "low" in t and q in t: d.append(of(t[q])[0] - of(t["low"])[0]); m.append(t[q]["ruler"])
            print(f"  {sp} low -> {q:4s} n {len(d)}: network {np.median(d):+5.1f} ({min(d):+.1f} .. {max(d):+.1f}), upward {np.sum(np.array(d) > 0)}; ruler {np.nanmedian(np.array(m, float)):+5.1f}")
        if c:
            o = []
            for q in ("med", "high"):
                for a in ("low", "med", "high"):
                    L = [{v["res"]: of(v) for v in r["takes"]} for r in R if r["person"] == sp and r["pitch"] == a]; L = [t for t in L if "low" in t and q in t]
                    if len(L) == 3: J = judged(np.array([[t[q] for t in L]]), np.array([[t["low"] for t in L]]), c, True); o.append(f"{q} at {a} pitch: D {J[0][0]:+.1f} {['darker', 'nothing', 'brighter'][int(said(J, c, c['T'])[0]) + 1]}")
            print("      three (light, middle, heavy) against the same three at low: " + "; ".join(o))
    R = load("creak"); print("\nreal creak (AVID, development people): pieces of 3.5 s, creak against the same person's ordinary sentences")
    for x in SEX:
        d, o, E = [], [], []
        for r in R:
            if r["sex"] != x: continue
            u, t = (np.array([of(v)[0] for v in r["takes"] if v["k"] == k]) for k in ("usual", "try")); w = np.array([v["creak"] for v in r["takes"] if v["k"] == "try"])
            if len(u) > 2 and (w > .1).sum(): d.append(t[w > .1].mean() - u.mean()); o.append(np.abs(t[w > .1] - u.mean()) > 8); E.append(w[w > .1].mean())
        print(f"  {NAME[x]} n {len(d)}: pieces with over a tenth creak (on average {100 * np.mean(E):.0f} % of the voice) read {np.median(d):+.1f} ({min(d):+.1f} .. {max(d):+.1f}); one piece more than 8 % away in {100 * np.mean(np.concatenate(o)):.0f} %")


def planted(rule, nu, only):
    """the scorer must see these"""
    c, T = rule, rule["T"]; w = W if W and only("home") else None; print(f"\nplanted faults ({nu} usual, T {T})")
    if w:
        x3 = max(100 * share(cell(plain(w, "choice", x, "-10", 3, nu), c), c, T, DOWN).mean() for x in SEX); print(f"  +10 and -10 exchanged: the other way in {x3:.0f} % (limit 1)")
        G = {x: w.people("choice", x) for x in SEX}; f = []
        for x, y in ("FM", "MF"):
            for (k, p), (_, q) in zip(G[x], G[y] * 9): i = picks((k, "p"), len(p["U"]["usual"]), nu); j = picks((k, "q"), len(q["T"]["0"]), 3); f.append(np.mean(EITHER(said(judged(q["T"]["0"][j], p["U"]["usual"][i], c), c, T))))
        print(f"  the other sex's tries: called changed in {100 * np.mean(f):.0f} % (limit 5)")
        g = np.random.default_rng(2); v = []
        for x in SEX:
            for k, X, U in plain(w, "choice", x, "+10", 3, nu): X, U = X.copy(), U.copy(); X[..., 0] += g.normal(0, 5, X.shape[:2]); U[..., 0] += g.normal(0, 5, U.shape[:2]); v.append(np.mean(UP(said(judged(X, U, c), c, T))))
        print(f"  5 % of random error on every reading: finds {100 * np.mean(v):.0f} % (limit 90)")
    z = np.tile(np.array([0., 2., 1000., 3.5, 0.]), (DRAWS, 3, 1)); u = z[:, :nu]; o = [np.mean(way(said(judged(z + np.array([v, 0, 0, 0, 0]), u, c), c, T))) for v, way in ((0, EITHER), (10, UP), (-10, DOWN), (5, DOWN))]; print(f"  a perfect reader: unchanged {100 * o[0]:.0f}, +10 found {100 * o[1]:.0f}, -10 found {100 * o[2]:.0f}, +5 the other way {100 * o[3]:.0f} %")


ROWS = dict(home=load("home.choice") + (load("home.check") if PART == "check" else []), sitting=load("sitting"), free=load("free") if PART == "check" else [], ears=load("ears"))
W, N, F_ = (World(k, ROWS[k]) if ROWS[k] else None for k in ("home", "sitting", "free")); Q = Same(ROWS["ears"]) if ROWS["ears"] else None
if __name__ == "__main__":
    if PART == "choice":
        rule = choose(); [planted(rule[f"{s}{n}"], n, only) for s, only in (("all", lambda k: True), ("same", SAME)) for n in NU if rule[f"{s}{n}"]]
        if "out" in arg: json.dump(rule, open(arg["out"], "w"), indent=1)
    else:
        rule = json.load(open(arg["rule"])); half = arg.get("half", "check"); of_all, of_same = (lambda n: rule[f"all{n}"]), (lambda n: rule[f"same{n}"])
        for scope, name, only in (("all", "WITH OTHER WORDS TOO", lambda k: True), ("same", "THE SAME WORDS ONLY", SAME)):
            for nu in NU:
                c = rule[f"{scope}{nu}"]; print(f"\n=== {name}: three tries against {nu} usual: " + (f"{short(c)}, T {c['T']}" if c else "no limit was found"))
                if c: ok = limits(c, half, nu, only); print("  -> " + ("all limits hold" if all(ok.values()) else "missed: " + ", ".join(k for k, v in ok.items() if not v)))
        for nu in NU:
            for f in (of_all, of_same): more(f(nu), half, nu) if f(nu) else None
        sizes(of_all, half); shorter(of_all, half); sizes(of_same, half)
        for f in (of_all, of_same): playback(f(3)) if f(3) else None
        real(lambda n: of_same(n) or of_all(n))
