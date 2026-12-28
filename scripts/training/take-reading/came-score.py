"""came-score.py -- counts measurements/training-came-along-2026-12-27.md: five tries against five usual sayings, each against each.

  python -I came-score.py --dir=<heard sets> --part=choice --out=<check.json>       which ruler hears another kind of voice, and its Q, on the choice half; then planted faults
  python -I came-score.py --dir=... --part=practice --check=<check.json>            the limits on all home readers, sitting, same words; breath and creak on the check half
  python -I came-score.py --dir=... --part=confirm --check=<check.json>             the confirming run
Women / men throughout; % = 100 ln of the formant position; a person's share is one number, a figure the mean over people. --rows=<json>: the main cells for came-recount.mjs"""
import itertools, json, math, os, sys, zlib
import numpy as np
arg = {k: (v or "1") for k, _, v in (a[2:].partition("=") for a in sys.argv[1:] if a.startswith("--"))}; DIR, PART = arg["dir"], arg["part"]
T, PAIRS, LOUD, SEX, NAME = 5., 21, 6., "FM", {"F": "women", "M": "men"}
A5 = np.array(list(itertools.combinations(range(10), 5))); B5 = np.array([sorted(set(range(10)) - set(a)) for a in A5]); RULERS = {"a": "harmonics against noise", "b": "the same above 1.5 kHz", "c": "told in a second"}
crc = lambda s: zlib.crc32(str(s).encode()); EITHER, UP, DOWN = (lambda s: s != 0), (lambda s: s > 0), (lambda s: s < 0)


def numbers(t):
    """value %, level dB, the three rulers, place in the order they were made"""
    r, c = t["r"], t.get("clear") or [-10., -10.]; return (100 * r["value"], t["dB"], c[0], c[1], math.log(r["told"] / r["seconds"]), t.get("at", -1)) if r else (np.nan,) * 6
def load(*names):
    P = {}
    for n in names:
        for r in json.load(open(f"{DIR}/{n}.read.json")):
            p = P.setdefault(f"{r['person']}", dict(sex=r["sex"], half=r["half"], C={}, clips={})); assert r["cond"] not in p["C"], ("two people in one", r["person"]); L = [t for t in r["takes"] if t["k"] == "ten"]; p["C"][r["cond"]] = np.array([numbers(t) for t in L]); p["clips"][r["cond"]] = [t["clip"] for t in L]; p["ways"] = [t.get("way") for t in L]
    for k, p in P.items(): assert all(c == next(iter(p["clips"].values())) for c in p["clips"].values()), k
    return P
base = lambda c: "far" if c in ("far", "nearer") else "web+0" if c.startswith("web") else "0"


def deals(X, U, ruler=None):
    """X, U (deals, 5, 6) -> the middle of the 25, how many above nothing, louder by, the ruler's fall"""
    d = (X[:, :, None, 0] - U[:, None, :, 0]).reshape(len(X), -1); i = {"a": 2, "b": 3, "c": 4}.get(ruler); return np.median(d, 1), (d > 0).sum(1), (d < 0).sum(1), X[..., 1].mean(1) - U[..., 1].mean(1), X[..., i].mean(1) - U[..., i].mean(1) if i else np.zeros(len(X))
def said(J, Q=np.inf, loud=True, t=T, pairs=PAIRS):
    m, up, down, louder, fall = J; s = np.where((m >= t - 1e-9) & (up >= pairs), 1, np.where((m <= -t + 1e-9) & (down >= pairs), -1, 0)); return np.where((fall < -Q) | (loud & (louder >= LOUD)), 0, s)
def lot(p, c, k): return p["C"][c][B5], p["C"][base(c)][A5]      # every way to deal ten into five usual ones and five tries
def pairs(p, c, k):
    """same words: five pieces usual, the same five loud"""
    g = np.random.default_rng([20261227, crc(f"{k}{c}")]); n = len(p["C"]["0"]); i = np.stack([g.permutation(n)[:5] for _ in range(252)]); return p["C"][c][i], p["C"]["0"][i]
def shares(P, c, way, ck, half=None, sex=None, draw=lot, **k): return np.array([way(said(deals(*draw(p, c, n), ck["ruler"]), ck["Q"], **k)).mean() for n, p in P.items() if c in p["C"] and (sex in (None, p["sex"])) and half in (None, p["half"])])
def between(v): g = np.random.default_rng(1); m = v[g.integers(len(v), size=(2000, len(v)))].mean(1); return np.percentile(m, 5), np.percentile(m, 95)
OFF = dict(ruler=None, Q=np.inf)


# ---------------------------------------------------------------- the check for breath and creak
QUIET = ("0", "+10", "-10", "+10w", "-10w", "pitch+4", "pitch-4", "+2/+8", "-2/-8", "web+0", "web+10", "web-10", "far"); OTHER = ("breathy", "breathy2", "creaky")
stopped = lambda P, c, r, half, sex: np.array([[*deals(*lot(p, c, k), r)[4]] for k, p in P.items() if p["half"] == half and p["sex"] == sex])
def choose(P):
    print("the check for another kind of voice, chosen on the choice half; women / men"); best = None
    for r in RULERS:
        F = {(c, x): stopped(P, c, r, "choice", x) for c in QUIET + OTHER for x in SEX}; steps = np.arange(1, 20.1, .5) if r != "c" else np.arange(.2, 4.01, .1); Q = next(float(q) for q in steps if all((F[c, x] < -q).mean(1).mean() <= .02 for c in QUIET for x in SEX)); ck = dict(ruler=r, Q=round(Q, 2)); left = {c: [100 * shares(P, c, EITHER, ck, "choice", x).mean() for x in SEX] for c in OTHER}; worst = max(max(v) for v in left.values())
        print(f"  {r} {RULERS[r]:26s} Q {ck['Q']:4.1f}: stops " + ", ".join(f"{c} " + " / ".join(f"{100 * (F[c, x] < -Q).mean():.0f}" for x in SEX) for c in OTHER) + "; still called changed " + ", ".join(f"{c} {v[0]:.1f} / {v[1]:.1f}" for c, v in left.items()) + f"; most wrongly stopped {max(100 * (F[c, x] < -Q).mean() for c in QUIET for x in SEX):.1f}"); print("       falls (middle): " + ", ".join(f"{c} " + " / ".join(f"{np.median(F[c, x]):+.1f}" for x in SEX) for c in OTHER + ("0", "+10", "-10", "pitch+4", "pitch-4")))
        if best is None or worst < best[0] - 1: best = (worst, ck)
    print("  without a check: " + ", ".join(f"{c} " + " / ".join(f"{100 * shares(P, c, EITHER, OFF, 'choice', x).mean():.1f}" for x in SEX) for c in OTHER)); print("  chosen:", best[1]); return best[1]


def planted(P, ck):
    print("\nplanted faults, choice half"); H = {k: p for k, p in P.items() if p["half"] == "choice"}; print(f"  +10 and -10 exchanged: the other way in {100 * shares(H, '-10', DOWN, ck).mean():.0f} % (limit 1)"); f = []
    for x, y in ("FM", "MF"):
        for (k, p), (_, q) in zip([(k, p) for k, p in H.items() if p["sex"] == x], [(k, p) for k, p in H.items() if p["sex"] == y]): f.append(EITHER(said(deals(q["C"]["0"][B5], p["C"]["0"][A5]))).mean())
    print(f"  the other sex's tries: called changed in {100 * np.mean(f):.0f} % (limit 5)"); g = np.random.default_rng(2); v = []
    for k, p in H.items(): N = {c: p["C"][c] + np.c_[g.normal(0, 5, 10), np.zeros((10, 5))] for c in ("0", "+10")}; v.append(UP(said(deals(N["+10"][B5], N["0"][A5]))).mean())
    print(f"  5 % of random error on every reading: finds {100 * np.mean(v):.0f} % (limit 90)"); z = np.zeros((252, 5, 6)); o = [100 * way(said(deals(z + np.array([m, 0, 0, 0, 0, 0]), z))).mean() for m, way in ((0, EITHER), (10, UP), (-10, DOWN), (5, UP), (5, DOWN))]; print("  a perfect reader: unchanged {:.0f}, +10 found {:.0f}, -10 found {:.0f}, +5 found {:.0f}, +5 the other way {:.0f} %".format(*o))
    w = {k: 100 * EITHER(said(deals(*lot(p, "0", k)), t=0.)).mean() for k, p in H.items()}; print(f"  21 pairs alone, unchanged, the most uneven person: {max(w.values()):.1f} % (never over 9.6)")


# ---------------------------------------------------------------- the limits
def line(tag, name, V, lim, ok, least=False, one=False):
    v = [100 * V[x].mean() if len(V[x]) else np.nan for x in SEX]; I = [between(100 * V[x]) if len(V[x]) else (np.nan, np.nan) for x in SEX]; good = all((q >= lim if least else q <= lim) or (one and V[x].sum() <= 1) for x, q in zip(SEX, v)); ok.setdefault(tag, []).append(good); print(f"  {tag} {name:44s} {v[0]:5.1f} [{I[0][0]:.1f}, {I[0][1]:.1f}] / {v[1]:5.1f} [{I[1][0]:.1f}, {I[1][1]:.1f}]   n {len(V['F'])} / {len(V['M'])}{'' if good else '   MISSED'}")
def limits(P, ck, half, kinds, side=None, only=None, draw=lot, names=None):
    """side: judge only what is called so (section 7, L6)"""
    ok = {}; way = {None: EITHER, "up": UP, "down": DOWN}[side]; S = lambda c, w, h=half: {x: shares(P, c, w, ck, h, x, draw) for x in SEX}; there = {c for p in P.values() for c in p["C"]}; N = names or {}
    for c in ("0", "web+0", "far", "loud"):
        if c in there and not (c == "0" and "loud" in there): line("L1", f"unchanged {N.get(c, c)}", S(c, way), 5, ok)
    for c in ("+10", "+10w", "web+10", "loud+10", "-10", "-10w", "web-10", "loud-10"):
        up = "+" in c
        if c in there and side in (None, "up" if up else "down"): line("L2", f"{c} found", S(c, UP if up else DOWN), 90, ok, True)
    for c in ("+5", "+10", "+15", "+10w", "web+10", "loud+10", "-5", "-10", "-15", "-10w", "web-10", "loud-10"):
        if c in there and side in (None, "down" if "+" in c else "up"): line("L3", f"{c} the other way", S(c, DOWN if "+" in c else UP), 1, ok)
    for c in ("pitch+4", "pitch-4"):
        if c in there: line("L4", f"{c} semitones", S(c, way), 5, ok)
    for c in ("louder", "nearer"):
        if c in there: line("L5", c, S(c, way), 5, ok); print("       without the rule for loudness " + " / ".join(f"{100 * shares(P, c, way, ck, half, x, draw, loud=False).mean():.1f}" for x in SEX))
    for c in OTHER:
        if c in there: line("L6", f"{c}{' (check half)' if kinds == 'check' else ''}", S(c, way, kinds), 5, ok)
    return {k: all(v) for k, v in ok.items()}
def order(P, ck, limit, side=None):
    """one comparison a person, in the order the takes were made"""
    ok = {}; way = {None: EITHER, "up": UP, "down": DOWN}[side]
    def one(c, w, use, tries): return {x: np.array([float(w(said(deals(q[c][tries][None], q["0"][use][None], ck["ruler"]), ck["Q"]))[0]) for p in P.values() if p["sex"] == x and (p["C"]["0"][:, 5] >= 0).all() for q in [{k: v[np.argsort(v[:, 5])] for k, v in p["C"].items() if k in ("0", c)}]]) for x in SEX}
    first, last, odd, even = np.arange(5), np.arange(5, 10), np.arange(0, 10, 2), np.arange(1, 10, 2); show = line if limit else lambda tag, name, V, lim, ok, least=False, one=False: print(f"  {tag} {name:44s} " + " / ".join(f"{100 * V[x].mean():5.1f}" for x in SEX) + f"   n {len(V['F'])} / {len(V['M'])}")
    show("L7", "unchanged, first five against last five", one("0", way, first, last), 5, ok, False, True); print("  also: " + "; ".join(f"{n} " + " / ".join(f"{100 * V[x].mean():.1f}" for x in SEX) for n, V in (("unchanged, in turn", one("0", way, odd, even)), ("+10 found, first against last", one("+10", UP, first, last)), ("-10 found, first against last", one("-10", DOWN, first, last)), ("pitch +4, first against last", one("pitch+4", way, first, last)), ("pitch +4, in turn", one("pitch+4", way, odd, even))))); return {k: all(v) for k, v in ok.items()}


def more(P, ck, half=None):
    print("\neverything, brighter / darker in % and the middle of D (5 .. 95 of 100); without the rule for loudness")
    for c in next(iter(P.values()))["C"]:
        o = []
        for x in SEX: d = np.concatenate([deals(*lot(p, c, k))[0] for k, p in P.items() if p["sex"] == x and half in (None, p["half"])]); a = [100 * shares(P, c, w, ck, half, x, loud=False).mean() for w in (UP, DOWN)]; o.append(f"{NAME[x]} {a[0]:5.1f} / {a[1]:5.1f}, D {np.median(d):+5.1f} ({np.percentile(d, 5):+.1f} .. {np.percentile(d, 95):+.1f}), stopped {100 * np.mean([(deals(*lot(p, c, k), ck['ruler'])[4] < -ck['Q']).mean() for k, p in P.items() if p['sex'] == x and half in (None, p['half'])]):4.1f}")
        print(f"  {c:8s} " + "   ".join(o))
    print("\nper person, unchanged called changed / pitch +4 / +10 found / -10 found: how many people over 5 %, over 5 %, under 50 %, under 50 %"); print("  " + "   ".join(f"{NAME[x]} " + ", ".join(str(int(np.sum(f(shares(P, c, w, ck, half, x)))))  for c, w, f in (("0", EITHER, lambda v: v > .05), ("pitch+4", EITHER, lambda v: v > .05), ("+10", UP, lambda v: v < .5), ("-10", DOWN, lambda v: v < .5))) for x in SEX))
    print("\nother numbers of takes with the same 5 %, for comparison (each against each; pairs 9 of 9, 14 of 16, 21 of 25): unchanged / pitch +4 / +10 found / -10 found")
    for n, k in ((3, 9), (4, 14), (5, 21)):
        o = []
        for x in SEX:
            v = {c: [] for c in ("0", "pitch+4", "+10", "-10")}
            for name, p in P.items():
                if p["sex"] != x or half not in (None, p["half"]): continue
                g = np.random.default_rng([3, crc(name)]); i = np.stack([g.permutation(10)[:2 * n] for _ in range(252)])
                for c, w in zip(v, (EITHER, EITHER, UP, DOWN)): v[c].append(w(said(deals(p["C"][c][i[:, n:]], p["C"]["0"][i[:, :n]], ck["ruler"]), ck["Q"], pairs=k)).mean())
            o.append(" / ".join(f"{100 * np.mean(q):.1f}" for q in v.values()))
        print(f"  {n} against {n}: " + "   |   ".join(o))
def repeated(P):
    """AVID: the scatter of one saying around the person's sentence and the loudness"""
    print("\nAVID, the same words four times in a row, soft to very loud, at one level"); out = {}
    for x in SEX:
        S, W, n, L = [], [], 0, []
        for p in P.values():
            if p["sex"] != x: continue
            v = p["C"]["ways"][:, 0].reshape(-1, 4); a = v - v.mean(1, keepdims=True); L.append(a.mean(0)); e = a - a.mean(0); S.append((e ** 2).sum() / ((len(v) - 1) * 3)); W.append(((v - v.mean(0)) ** 2).sum() / ((len(v) - 1) * 4)); n += 1
        s = np.sqrt(np.mean(S)); out[x] = np.sqrt(S); print(f"  {NAME[x]} n {n}: one saying around the sentence {s:.2f} % (people {np.percentile(np.sqrt(S), 10):.1f} .. {np.percentile(np.sqrt(S), 90):.1f}, most {np.sqrt(max(S)):.1f}); other sentences, same loudness {np.sqrt(np.mean(W)):.2f}; soft, normal, loud, very loud lie at " + ", ".join(f"{q:+.1f}" for q in np.mean(L, 0)))
    g = np.random.default_rng(4); print("  the rule, if that scatter were all of it (made-up takes): " + "; ".join(f"{NAME[x]} unchanged {100 * np.mean([EITHER(said(deals(*(np.pad(g.normal(0, s, (2000, 5, 1)), ((0, 0), (0, 0), (0, 5))) for _ in (0, 1))))).mean() for s in out[x]]):.2f}, a true 8 % found {100 * np.mean([UP(said(deals(*(np.pad(g.normal(m, s, (2000, 5, 1)), ((0, 0), (0, 0), (0, 5))) for m in (8, 0))))).mean() for s in out[x]]):.0f}, 6 % {100 * np.mean([UP(said(deals(*(np.pad(g.normal(m, s, (2000, 5, 1)), ((0, 0), (0, 0), (0, 5))) for m in (6, 0))))).mean() for s in out[x]]):.0f} %" for x in SEX))
def singers(P, ck):
    print("\nsingers, one arpeggio on a, breathy less plain")
    for x in SEX: d = np.array([p["C"]["ways"][1] - p["C"]["ways"][0] for p in P.values() if p["sex"] == x]); print(f"  {NAME[x]} n {len(d)}: network {np.median(d[:, 0]):+.1f} % ({d[:, 0].min():+.1f} .. {d[:, 0].max():+.1f}); rulers a {np.median(d[:, 2]):+.1f} dB, b {np.median(d[:, 3]):+.1f} dB, c {np.median(d[:, 4]):+.2f}; the chosen one falls by more than Q in {int(np.sum(d[:, {'a': 2, 'b': 3, 'c': 4}[ck['ruler']]] < -ck['Q']))}")
def verdict(ok): print("  -> " + ("all limits hold" if all(ok.values()) else "missed: " + ", ".join(k for k, v in ok.items() if not v))); return all(ok.values())


if PART == "choice":
    P = load("home.choice"); print({x: sum(p["sex"] == x for p in P.values()) for x in SEX}); ck = choose(P); json.dump(ck, open(arg["out"], "w")); planted(P, ck)
else:
    ck = json.load(open(arg["check"])); side = arg.get("side"); print("the check:", ck, RULERS[ck["ruler"]], "| side:", side or "both")
    if PART == "practice":
        P = load("home.choice", "home.check"); print("\nHOME, all readers"); all_ok = [verdict(limits(P, ck, None, "check", side))]; print("\nhome, the check half alone (decides nothing but L6)"); verdict(limits(P, ck, "check", "check", side)); print("\nin the order they were made (reported)"); order(P, ck, False, side)
        N = load("sitting"); print("\nSITTING"); all_ok.append(verdict(limits(N, ck, None, None, side))); E = load("ears"); print("\nSAME WORDS, usual against loud"); all_ok.append(verdict(limits(E, ck, None, None, side, draw=pairs))); print("\nPRACTICE", "PASSES" if all(all_ok) else "DOES NOT PASS"); more(P, ck); repeated(load("avid")); singers(load("singers"), ck)
    else:
        P = load(*[f"confirm.{i}" for i in range(4)]); print("\nCONFIRMING RUN", {x: sum(p["sex"] == x for p in P.values()) for x in SEX}); a = limits(P, ck, None, None, side); a |= order(P, ck, True, side); verdict(a); more(P, ck)
    if "rows" in arg: json.dump({c: {x: [100 * shares(P, c, w, k, None, x).mean() for w in (UP, DOWN)] for x in SEX} | {"n": len(P)} for c in ("0", "+10", "-10", "pitch+4", "breathy2", "louder", "web-10") for k in [ck]}, open(arg["rows"], "w"))
