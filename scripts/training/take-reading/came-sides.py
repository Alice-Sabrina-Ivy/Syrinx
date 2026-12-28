"""came-sides.py -- the addition of 2026-12-28 to measurements/training-came-along-2026-12-27.md: breath in both directions, a moved pitch, a light and breathy voice.

  python -I came-sides.py --dir=<heard sets> --part=choice --out=<rule.json>        C, the direction downwards, the ruler for light and breathy and its F, on the choice half
  python -I came-sides.py --dir=... --part=count --rule=<rule.json> [--rows=<json>]  the limits on everybody else, the planted faults; --rows: the main cells for came-recount.mjs
  python -I came-sides.py --dir=... --part=real --rule=<rule.json>                   real voices, reported: EARS loud and in their own high and low voice, creak, three teachers, singers; --part=noise: a louder room; --part=ruler: section 18
Sets: came-make.py sides.*, ears, ears.own, singers, noise, make.py creak, teachers; all heard with --pitch. Women / men throughout; a person's share of the 252 deals is one number, a figure the mean over people."""
import itertools, json, math, sys
import numpy as np
arg = {k: (v or "1") for k, _, v in (a[2:].partition("=") for a in sys.argv[1:] if a.startswith("--"))}; DIR, SEX = arg["dir"], "FM"
A5 = np.array(list(itertools.combinations(range(10), 5))); B5 = np.array([sorted(set(range(10)) - set(a)) for a in A5])
VALUE, DB, A, B, TOLD, ERROR, PITCH = range(7); RULERS = {"b": (B, 1, .5, (-10, 10)), "a": (A, 1, .5, (-10, 20)), "c": (TOLD, 1, .1, (0, 16)), "e": (ERROR, -1, .1, (-70, 0))}      # which number, +1: low is poor, step, range
OFF = dict(pitch=np.inf, up=np.inf, down=3.5, floor=None)


def numbers(t): r, c = t["r"], t["clear"]; return (100 * r["value"], t["dB"], c[0], c[1], math.log(r["told"] / r["seconds"]), 100 * r["error"], np.nan if t["pitch"] is None else t["pitch"])
def load(*names):
    P = {}
    for n in names:
        for r in json.load(open(f"{DIR}/{n}.read.json")): p = P.setdefault(f"{r['person']}", dict(sex=r["sex"], part=(n.split(".") + ["all"])[1], C={}, clips={})); assert r["cond"] not in p["C"]; L = [t for t in r["takes"] if t["k"] == "ten"]; assert len(L) == 10; p["C"][r["cond"]] = np.array([numbers(t) for t in L]); p["clips"][r["cond"]] = [t["clip"] for t in L]
    for k, p in P.items(): assert all(c == next(iter(p["clips"].values())) for c in p["clips"].values()), k
    return P


def confirmed(X, U, down=3.5):
    d = (X[:, :, None, VALUE] - U[:, None, :, VALUE]).reshape(len(X), -1); m = np.median(d, 1); s = np.where((m >= 5 - 1e-9) & ((d > 0).sum(1) >= 21), 1, np.where((m <= -5 + 1e-9) & ((d < 0).sum(1) >= 21), -1, 0)); return np.where((X[..., DB].mean(1) - U[..., DB].mean(1) >= 6) | (X[..., B].mean(1) - U[..., B].mean(1) < -down), 0, s)
def poor(X, U, r, F): i, way, *_ = RULERS[r]; return way * (X[..., i].mean(1) + U[..., i].mean(1)) / 2 < F
def answer(X, U, R):
    """X: the tries, U: the usual sayings, (deals, 5, numbers); R: pitch (semitones), up, down (dB), floor (ruler, F) or None"""
    s = confirmed(X, U, R["down"]); moved = np.median(X[..., PITCH], 1) - np.median(U[..., PITCH], 1)
    if np.isfinite(R["pitch"]): s = np.where(np.abs(moved) <= R["pitch"], s, 0)       # no pitch: nothing is said either
    s = np.where(X[..., B].mean(1) - U[..., B].mean(1) > R["up"], 0, s); return np.where(poor(X, U, *R["floor"]), 0, s) if R["floor"] else s
EITHER, UP, DOWN = (lambda s: s != 0), (lambda s: s > 0), (lambda s: s < 0)
def shares(P, u, t, way, R, sex, part=None): return 100 * np.array([way(answer(p["C"][t][B5], p["C"][u][A5], R)).mean() for p in P.values() if p["sex"] == sex and part in (None, p["part"])])
def both(P, u, t, way, R): return [shares(P, u, t, way, R, x).mean() for x in SEX]
base = lambda t: "web+0" if t.startswith("web") else "0"
FOUND = [(base(t), t, UP if "+" in t else DOWN) for t in ("+10", "-10", "+10w", "-10w", "web+10", "web-10")]; STEPS = [("0", "+2/+8", UP), ("0", "-2/-8", DOWN)]
CLEARER = [(k, "0") for k in ("breathy", "breathy2", "half", "creaky", "light")] + [("breathy2", "breathy"), ("breathy2", "half")]; BREATHIER = [("0", "half"), ("half", "breathy2"), ("breathy", "breathy2")]
ORDINARY = [("0", c) for c in ("0", "+10", "-10", "+10w", "-10w", "+2/+8", "-2/-8")] + [("web+0", c) for c in ("web+0", "web+10", "web-10")] + [("far", "far"), ("creaky", "creaky")]; TWO = ("lightbreathy", "lightbreathy")
pair = lambda v: f"{v[0]:.1f} / {v[1]:.1f}"


def choose(P):
    print("choice half", {x: sum(p["sex"] == x for p in P.values()) for x in SEX}); R = dict(OFF, pitch=4.); print("\nclearer than the usual sayings by more than C"); T = []
    for C in (np.inf, 3.5, 3., 2.5, 2.):
        Q = dict(R, up=C); f = {c: both(P, *c, EITHER, Q) for c in CLEARER}; g = {c[1]: both(P, *c, Q) for c in FOUND}; T.append((C, max(max(v) for v in f.values()), g)); cost = max(a - b for c in g for a, b in zip(T[0][2][c], g[c])); T[-1] += (cost,)
        print(f"  C {C:4}: worst {T[-1][1]:5.1f}, costs at most {cost:.1f} points; " + ", ".join(f"{u} > {t} {pair(v)}" for (u, t), v in f.items())); print("          found " + ", ".join(f"{c} {pair(v)}" for c, v in g.items()))
    good = [q for q in T[1:] if q[1] <= 4 and q[3] <= 1]; C = good[0][0] if good else min((q for q in T[1:] if q[3] <= 1), key=lambda q: q[1])[0]; R["up"] = C; print(f"  -> C {C}{'' if good else ' (none keeps to 4 %)'}")
    f = {c: both(P, *c, EITHER, R) for c in BREATHIER}; print("\nbreathier, 3.5 dB: " + ", ".join(f"{u} > {t} {pair(v)}" for (u, t), v in f.items()))
    if max(max(v) for v in f.values()) > 5: R["down"] = min(C, 3.5); print(f"  over 5: {R['down']} dB downwards, too: " + ", ".join(f"{u} > {t} {pair(both(P, u, t, EITHER, R))}" for u, t in BREATHIER) + "; found " + ", ".join(f"{c[1]} {pair(both(P, *c, R))}" for c in FOUND))
    print(f"\nlight and breathy on both sides, nothing else changed: called changed {pair(both(P, *TWO, EITHER, R))}, with the confirmed rule alone {pair(both(P, *TWO, EITHER, OFF))}"); best = None
    for r, (i, way, step, (lo, hi)) in RULERS.items():
        def stopped(c, F): return [100 * np.mean([poor(p["C"][c[1]][B5], p["C"][c[0]][A5], r, F).mean() for p in P.values() if p["sex"] == x]) for x in SEX]
        F = next((f for f in np.arange(hi, lo - 1e-9, -step) if all(max(stopped(c, f)) <= 1 for c in ORDINARY)), None)
        if F is None: print(f"  {r}: stops ordinary voices everywhere"); continue
        F = round(float(F), 2); left = both(P, *TWO, EITHER, dict(R, floor=(r, F))); print(f"  {r}: F {F * way:5.1f}, stops {pair(stopped(TWO, F))} % of light and breathy, most of an ordinary cell {max(max(stopped(c, F)) for c in ORDINARY):.1f}; still called changed {pair(left)}")
        if max(left) <= 4 and (best is None or max(left) < best[0] - 1): best = (max(left), r, F)
    if best: R["floor"] = [best[1], best[2]]
    print("  -> " + (f"ruler {best[1]}, F {best[2]}" if best else "none is sound")); return R


def ci(v): g = np.random.default_rng(1); m = v[g.integers(len(v), size=(2000, len(v)))].mean(1); return f"{v.mean():5.1f} [{np.percentile(m, 5):.1f}, {np.percentile(m, 95):.1f}]"
def why(P, u, t, R):
    """what stops: pitch, clearer, breathier, floor; % of the deals"""
    o = []
    for name, f in (("pitch", lambda X, U: ~(np.abs(np.median(X[..., PITCH], 1) - np.median(U[..., PITCH], 1)) <= R["pitch"])), ("clearer", lambda X, U: X[..., B].mean(1) - U[..., B].mean(1) > R["up"]), ("breathier", lambda X, U: X[..., B].mean(1) - U[..., B].mean(1) < -R["down"])) + ((("poor", lambda X, U: poor(X, U, *R["floor"])),) if R["floor"] else ()): o.append(name + " " + "/".join(f"{100 * np.mean([f(p['C'][t][B5], p['C'][u][A5]).mean() for p in P.values() if p['sex'] == x]):.0f}" for x in SEX))
    return ", ".join(o)
MOUTH = [("0", "0"), ("web+0", "web+0"), ("far", "far")] + [q for k in ("breathy", "breathy2", "half", "creaky", "light") for q in (("0", k), (k, "0"))] + [q for a, b in (("breathy", "breathy2"), ("breathy", "half"), ("half", "breathy2")) for q in ((a, b), (b, a))] + [(k, k) for k in ("breathy", "breathy2", "half", "creaky", "light", "lightbreathy")] + [q for k in ("pitch+4", "pitch+8", "pitch+12") for q in (("0", k), (k, "0"))] + [("0", "lightbreathy"), ("lightbreathy", "0")]
WRONG = [(u, t, DOWN if "+" in t else UP) for u in ("0", "breathy", "breathy2", "half") for t in ("+10", "-10", "+10w", "-10w")] + [("web+0", "web+10", DOWN), ("web+0", "web-10", UP)]
def limits(P, R):
    ok = []; parts = sorted({p["part"] for p in P.values()})
    def line(tag, u, t, way, lim, least=False):
        v = [shares(P, u, t, way, R, x) for x in SEX]; good = all(q.mean() >= lim if least else q.mean() <= lim for q in v); ok.append((tag, good)); old = [shares(P, u, t, way, OFF, x).mean() for x in SEX]; print(f"  {tag} {u:12s} > {t:12s} {ci(v[0])} / {ci(v[1])}   " + "; ".join(f"{k} " + " / ".join(f"{shares(P, u, t, way, R, x, k).mean():.1f}" for x in SEX) for k in parts) + f"   confirmed rule {pair(old)}   stopped by: {why(P, u, t, R)}{'' if good else '   MISSED'}")
    print(f"\nthe mouth not changed, called changed (limit 5); n {sum(p['sex'] == 'F' for p in P.values())} / {sum(p['sex'] == 'M' for p in P.values())}"); [line("N1", u, t, EITHER, 5) for u, t in MOUTH]
    print("\na true 10 % called the other way (limit 1)"); [line("N2", *c, 1) for c in WRONG]; print("\na true 10 % found (limit 90)"); [line("N3", *c, 90, True) for c in FOUND]; print("\nreported"); n = len(ok); [line("--", *c, 0, True) for c in STEPS + [(u, t, w) for u in ("breathy", "breathy2", "half") for t, w in (("+10", UP), ("-10", DOWN))]]; ok = ok[:n]
    print("\n-> " + ("all limits hold" if all(g for _, g in ok) else "missed: " + ", ".join(sorted({t for t, g in ok if not g})))); return ok
def planted(P, R):
    print("\nis the scorer right?"); U = {k: p for k, p in P.items() if p["part"] == "used"}; print("  all additions off, the confirming people: " + ", ".join(f"{t} {pair(both(U, u, t, w, OFF))}" for u, t, w in [("0", "0", EITHER), ("web+0", "web+0", EITHER), ("far", "far", EITHER)] + FOUND + STEPS + [("0", k, EITHER) for k in ("pitch+4", "breathy", "breathy2", "creaky")]))
    print("  without C, breathy2 > plain: " + pair(both(P, "breathy2", "0", EITHER, dict(R, up=np.inf, floor=None))) + " (limit 5)"); print("  without the pitch rule, +12: " + pair(both(P, "0", "pitch+12", EITHER, dict(R, pitch=np.inf, up=np.inf, floor=None))) + " (limit 5)"); print("  +10 and -10 exchanged: the other way " + pair(both(P, "0", "-10", DOWN, R)) + " (limit 1)")


def real(R):
    """nobody knows what these mouths did: what the confirmed rule says, and what is left of it"""
    rows = lambda n: json.load(open(f"{DIR}/{n}.read.json")); g = np.random.default_rng([20261228, 5])
    def two(U, X, paired=True, n=1000): U, X = np.array(U), np.array(X); i = np.stack([g.permutation(len(U))[:5] for _ in range(n)]); return U[i], X[i if paired else np.stack([g.permutation(len(X))[:5] for _ in range(n)])]
    def tell(U, X, Q): s = answer(X, U, Q); return 100 * np.mean(s > 0), 100 * np.mean(s < 0)
    def show(name, L):
        """L: sex -> [(usual, tries, paired)] a person"""
        for x in SEX:
            D = [two(*q) for q in L[x]]
            if not D: continue
            v = {k: np.array([tell(u, t, Q) for u, t in D]) for k, Q in (("old", OFF), ("new", R))}; st = np.array([np.median(t[0][..., PITCH]) - np.median(u[0][..., PITCH]) for u, t in ((q[None] for q in map(np.array, p[:2])) for p in L[x])]); b = np.array([np.mean(np.array(t)[:, B]) - np.mean(np.array(u)[:, B]) for u, t, _ in L[x]])
            print(f"  {name:22s} {x} n {len(D):2d}: brighter {v['old'][:, 0].mean():5.1f} -> {v['new'][:, 0].mean():5.1f}, darker {v['old'][:, 1].mean():5.1f} -> {v['new'][:, 1].mean():5.1f} %; told so in half of the deals {int((v['old'].max(1) >= 50).sum())} -> {int((v['new'].max(1) >= 50).sum())} people; pitch {np.nanmedian(st):+.1f} semitones (within 4: {int((abs(st) <= 4).sum())}), ruler b {np.median(b):+.1f} dB (over {R['up']}: {int((b > R['up']).sum())}, under -{R['down']}: {int((b < -R['down']).sum())})")
    print("real voices, the confirmed rule -> with the additions; the 6 dB rule plays no part, all at one level")
    for n in ("ears", "ears.own"):
        P = {}
        for r in rows(n): P.setdefault((r["sex"], r["person"]), {})[r["cond"]] = [numbers(t) for t in r["takes"] if t["k"] == "ten"]
        for c in list(next(iter(P.values())))[1:]: show(f"EARS usual > {c}", {x: [(p["0"], p[c], True) for (s, _), p in P.items() if s == x and len(p["0"]) >= 5] for x in SEX})
    C = {x: [] for x in SEX}
    for r in rows("creak"):
        U = [numbers(t) for t in r["takes"] if t["k"] == "usual"]; Q = sorted((t for t in r["takes"] if t["k"] == "try"), key=lambda t: -t["creak"]); Q = [numbers(t) for t in Q[:max(5, len(Q) // 2)]]
        if min(len(U), len(Q)) >= 5: C[r["sex"]].append((U, Q, False))
    show("ordinary > real creak", C); show("real creak > ordinary", {x: [(q, u, k) for u, q, k in L] for x, L in C.items()}); T = {}
    for r in rows("teachers"): T.setdefault(r["person"], []).append({t["res"]: numbers(t) for t in r["takes"]} | {"cell": (r["pitch"], r["weight"])})
    for k, L in sorted(T.items()):
        for lo, hi in (("low", "high"), ("low", "med"), ("med", "high")): q = [(c[lo], c[hi]) for c in L if lo in c and hi in c]; show(f"teacher {k} {lo} > {hi}", {"F": [([a for a, _ in q], [b for _, b in q], True)], "M": []})
    for x in SEX: d = np.array([np.array(numbers(t[1])) - np.array(numbers(t[0])) for r in rows("singers") if r["sex"] == x for t in [[t for t in r["takes"] if t["k"] == "ten"]]]); up = (d[:, B] > R["up"]) | (d[:, B] < -R["down"]); print(f"  singers, plain > breathy, one take each {x} n {len(d)}: network {np.median(d[:, VALUE]):+.1f} % ({d[:, VALUE].min():+.0f} .. {d[:, VALUE].max():+.0f}), moved over 5 %: {int((abs(d[:, VALUE]) > 5).sum())}; ruler b {np.median(d[:, B]):+.1f} dB; of those moved the check hears {int(((d[:, B] < -R['down']) & (abs(d[:, VALUE]) > 5)).sum())}, and coming back {int(((-d[:, B] > R['up']) & (abs(d[:, VALUE]) > 5)).sum())}")


def noise(R):
    P = load("noise"); print("the choice half in a louder room, both sides: the confirmed rule -> with the additions")
    for n in ("n20", "n12"):
        for t, w in (("+0", EITHER), ("+10", UP), ("-10", DOWN)): print(f"  {n[1:]} dB under the voice, {t:3s} {'called changed' if w is EITHER else 'found         '} {pair(both(P, n + '+0', n + t, w, OFF))} -> {pair(both(P, n + '+0', n + t, w, R))}   stopped by: {why(P, n + '+0', n + t, R)}")
        print("    ruler b, the middle person " + " / ".join(f"{np.median([p['C'][n + '+0'][:, B].mean() for p in P.values() if p['sex'] == x]):+.1f}" for x in SEX) + " dB; people below F " + " / ".join(str(sum(p["C"][n + "+0"][:, B].mean() < R["floor"][1] for p in P.values() if p["sex"] == x)) for x in SEX) + " of 20 / 20")



def ruler(R):
    """section 18: may another ruler have F? b (the rule's) against c, the choice half in louder rooms and in the still one"""
    P = load("noise", "noise.breath"); S = load("sides.choice"); print("choice half; the worst answers with F on either ruler"); K = ("breathy2", "half", "light", "lightbreathy")
    for floor in (None, R["floor"], ["c", 11.3]):
        Q = dict(R, floor=floor); f = {f"{n}{u} > {t}": both(P, n + u, n + t, EITHER, Q) for n in ("n20", "n12") for u, t in [("+0", "+0")] + [q for k in K for q in (("+0", k), (k, "+0"), (k, k))] + [("half", "breathy2"), ("breathy2", "half")]}; m = {f"{u} > {t}": both(S, u, t, EITHER, Q) for u, t in MOUTH}; g = {f"{n}{v:+d}": both(P, n + "+0", f"{n}{v:+d}", UP if v > 0 else DOWN, Q) for n in ("n20", "n12") for v in (10, -10)}
        top = lambda d: ", ".join(f"{k} {pair(v)}" for k, v in sorted(d.items(), key=lambda q: -max(q[1]))[:6]); print(f"\n  F on {floor}\n    louder rooms: {top(f)}\n    still room:   {top(m)}\n    found: " + ", ".join(f"{k} {pair(v)}" for k, v in g.items())); ok = max(max(v) for v in (*f.values(), *m.values())) <= 4 and min(min(g[k]) for k in ("n20+10", "n20-10")) >= 90; print(f"    -> {'takes the place' if ok else 'does not do it'}" if floor and floor[0] == "c" else "")


if arg["part"] == "real": real(json.load(open(arg["rule"])))
elif arg["part"] == "noise": noise(json.load(open(arg["rule"])))
elif arg["part"] == "ruler": ruler(json.load(open(arg["rule"])))
elif arg["part"] == "choice":
    P = load("sides.choice"); R = choose(P); json.dump({k: None if v is None or (isinstance(v, float) and not np.isfinite(v)) else v for k, v in R.items()}, open(arg["out"], "w")); print("\nrule:", R); print("\nall of it on the choice half, for looking only"); limits(P, R)
else:
    R = json.load(open(arg["rule"])); print("rule:", R); P = load("sides.check", *[f"sides.used.{i}" for i in range(4)]); limits(P, R); planted(P, R)
    if "rows" in arg: json.dump({f"{u}>{t}": {x: [shares(P, u, t, w, R, x).mean() for w in (UP, DOWN)] for x in SEX} for u, t in [("0", "0"), ("0", "+10"), ("0", "-10"), ("0", "-10w"), ("web+0", "web-10"), ("breathy2", "0"), ("breathy2", "breathy"), ("0", "half"), ("0", "pitch+4"), ("0", "pitch+8"), ("0", "pitch+12"), ("creaky", "0"), ("lightbreathy", "lightbreathy")]}, open(arg["rows"], "w"))
