"""gain_test.py -- the limits of amendment 16 (measurements/pitch-net-prereg-2026-12-21.md): a candidate against the network in the page, on the same frozen cells. What the user sees of a line that falls to half: how much time, in how many pieces, how long.

  python -I gain_test.py --rows=<even.json>,<even3.json>,<mic.json>[,<fall.json>,..] --ref=<dir>+<dir>.. --posts=<name>=<dir>+<dir>..[,<name>=..] [--out=<json>] [--brief]

<dir>: posts of even_test.py --decode, <dir>/<id>.npy. Every number of a group is a mean over all its frames (10 ms, nearest post, right / half / twice within 10 %), women and men apart; intervals: 2,000 draws of persons, the same draws for both lines.
  at half     share of the time with a true pitch, %
  pieces      runs of such frames, holes of up to 30 ms bridged, a minute of voice: all, and those of .3 s and more. A run that began before the cell belongs to it where it starts
  steps       octave steps a minute, as in even_test.py
  late        true changes that the line follows more than .5 s late or never, %, as in even_test.py
At the end the limits of amendment 16 that can be read here. The 92 and the 48 limits of amendments 9 to 13 are even_test.py's, the guards bench.py's. --brief: only the limits.
"""
import json, os, pathlib, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from concurrent.futures import ThreadPoolExecutor
import even_test as ET
from common import args, polite

PLACES = ("", "webcam: ", "room: "); W = {"F": "women", "M": "men"}
# doubled voice
DOUBLED = {"real held vowels": (ET.R1,), "real speech": ("R3 regular doubling", "R4 regular doubling"), "running": (ET.S1, ET.S3, ET.S6), "held": (ET.S4, ET.S5), "on the way in and out": ("T1 doubled",)}
# slow voice, where the counter-fault would show; the deep and even voices that a bolder network doubles
SLOW = {"slow, running": (ET.C1, ET.SLOW, "T1 slow"), "slow, even notes": (ET.C2, ET.C3), "slow, real speech": ("R3 slow voice", "R4 slow voice"), "slow with an echo or a soft opening": ("C5 slow, an echo", "C5 slow, soft opening")}
ORDINARY = {"ordinary, running": ("S0 untouched voice", ET.R2, "R3 ordinary", "R4 ordinary", "S3 ordinary part", "T1 ordinary"), "ordinary, held": (ET.H1,), "sung": (ET.H2,), "low part of leaps": ("L1 low part",)}
ALL_SLOW = sum((SLOW[g] for g in ("slow, running", "slow, even notes", "slow, real speech")), ())
GROUPS = {**DOUBLED, **SLOW, "all slow voice": ALL_SLOW, **ORDINARY}
TURNS = {"into the deep voice": ("F2 into the deep voice",), "into slow voice": ("T1 into slow voice", "F3 into slow voice"), "sung or held, an octave down": ("F4 octave down", "L1 down"), "real falls by half": ("F1 real fall by half",),
         "up again": ("F2 into the light voice", "F3 out of slow voice", "F4 octave up", "L1 up", "T1 into ordinary voice")}
COLS = ("frames", "right", "half", "twice", "none", "other", "down", "up", "pieces", "long", "in long")       # sums; long: .3 s and more


def runs(k, gap=3):
    """(first frame, length) of every run of k, holes of up to `gap` frames bridged"""
    i = np.flatnonzero(k); return [(g[0], g[-1] - g[0] + 1) for g in np.split(i, np.flatnonzero(np.diff(i) > gap + 1) + 1)] if len(i) else []


def count(P, c, cells):
    """posts, truth, {group: frames} -> {group: sums}"""
    q = np.nan_to_num(c); every = q > 0; T = np.zeros((len(q), 5)); T[every] = ET.tally(P, c, every); J = runs(T[:, 1] > 0); o = {}
    for g, k in cells.items():
        k = k & every; L = [n for a, n in J if k[a]]
        if k.any(): o[g] = np.r_[k.sum(), T[k].sum(0), ET.octaves(P[:, 1].astype(float), np.nan_to_num(P[:, 2]).astype(float), q, k), len(L), sum(n >= 30 for n in L), sum(n for n in L if n >= 30)]
    return o


def table(rows, dirs):
    """{(group with its place, sex): {person: sums}}; the changes: {("late", change with its place, sex): {person: [changes, late ones]}}"""
    at = {f[:-4]: os.path.join(d, f) for d in dirs.split("+") for f in os.listdir(d) if f.endswith(".npy")}; D = {}

    def one(r):
        c = np.load(r["truth"]).astype(float); m = np.load(r["marks"]); m = np.pad(m, (0, max(0, len(c) - len(m))))[:len(c)]; names = {n for v in r["cells"].values() for n in v}; on = lambda n: np.isin(m, [int(j) for j, v in r["cells"].items() if n in v]); cells = {}
        for p in PLACES:
            for g, cs in GROUPS.items():
                k = [on(p + n) for n in cs if p + n in names]
                if k: cells[p + g] = np.any(k, axis=0)
        P = np.load(at[r["id"]]); return r, count(P, c, cells), ET.lateness(P, np.nan_to_num(c), r["turns"]) if r.get("turns") else []
    with ThreadPoolExecutor(2) as ex:
        for r, o, L in ex.map(one, rows):
            for n, v in L:
                for g in [p + g for p in PLACES for g, ns in TURNS.items() if n in [p + q for q in ns]]: D.setdefault(("late", g, r["sex"]), {}).setdefault(r["speaker"], np.zeros(2)).__iadd__((1, v > .5))
            for g, v in o.items(): D.setdefault((g, r["sex"]), {}).setdefault(r["speaker"], np.zeros(len(COLS))).__iadd__(v)
    return D


def numbers(A, w=None):
    """(persons, sums) -> % right, half, twice; steps, pieces, long pieces a minute; % of the time in long pieces at half"""
    s = (np.ones((1, len(A))) if w is None else w) @ A; n = np.maximum(s[:, 0], 1e-9); return np.c_[100 * s[:, 1:4] / n[:, None], 6000 * (s[:, 6] + s[:, 7]) / n, 6000 * s[:, 8] / n, 6000 * s[:, 9] / n, 100 * s[:, 10] / n]


N = ("right", "half", "twice", "steps", "pieces", "long", "in long")


def compare(a, b, key):
    """-> numbers of the reference, of the candidate, and the 90 % interval of each difference and of each ratio"""
    who = sorted(a); A, B = (np.array([d[p] for p in who]) for d in (a, b)); assert (A[:, 0] == B[:, 0]).all(); w = ET.draws(len(who), key); x, y = numbers(A, w), numbers(B, w); q = lambda z: np.percentile(z, [5, 95], axis=0); return numbers(A)[0], numbers(B)[0], q(y - x), q(y / np.maximum(x, 1e-9)), len(who), int(A[:, 0].sum())


def read(f):
    """a list of cells; its paths count from any folder above it"""
    q = json.load(open(f)); up = next((d for d in ["", *map(str, pathlib.Path(f).resolve().parents)] if os.path.exists(os.path.join(d, q[0]["truth"]))), ""); return [dict(r, truth=os.path.join(up, r["truth"]), marks=os.path.join(up, r["marks"])) for r in q]


def limits(R):
    """R: {(group with place, sex): row of main()}, {("late", ..): (n, reference %, candidate %)} -> [(kind, what, value, limit, kept?)]"""
    o = []; need = lambda kind, what, v, lim, ok: o.append((kind, what, v, lim, bool(ok))); get = lambda g, x, k: (R[g, x]["ref"][k], R[g, x]["candidate"][k]); say = lambda u, v: f"{u:.2f} -> {v:.2f}"; rat = lambda u, v: max(v, .05) / max(u, .05)
    def kept(g, x, k, lim, down=0):
        """the reading of amendments 10 and 12: broken past twice the allowed difference, or past it when the paired 90 % interval leaves out "no change" """
        u, v = get(g, x, k); d, (a, b) = (u - v if down else v - u), R[g, x]["difference"][k]; return d <= lim + 1e-9 or lim > 0 and d <= 2 * lim + 1e-9 and not (b < 0 if down else a > 0)
    # help: what the user would see
    V = [(p + "real held vowels", x) for p in ("", "room: ") for x in "FM"]; sure = 0
    for g, x in V: u, v = get(g, x, "half"); sure += R[g, x]["difference"]["half"][1] < 0; need("help 1", f"time at half, {g}, {W[x]}", say(u, v), "at most .85 x", v <= .85 * u + 1e-9)
    need("help 1", "of these four, how many surely less (90 % interval under 0)", sure, "at least 3", sure >= 3)
    for g, x in V: u, v = get(g, x, "in long"); need("help 1", f"time in pieces of .3 s and more, {g}, {W[x]}", say(u, v), "not more", v <= u + 1e-9)
    q = float(np.exp(np.mean([np.log(rat(*get(g, x, "pieces"))) for g, x in V]))); need("help 1", "pieces at half a minute, the four together", f"x {q:.2f}", "at most .9 x", q <= .9 + 1e-9)
    z = [R["real speech", x] for x in "FM"]; n = [r["seconds"] for r in z]; u, v = (float(np.average([r[k]["half"] for r in z], weights=n)) for k in ("ref", "candidate")); need("help 2", "time at half, doubled real speech, women and men together", say(u, v), "not more", v <= u + 1e-9)
    M = [(p + g, x) for p in PLACES for g in ("running", "held", "on the way in and out") for x in "FM" if (p + g, x) in R]; Q = {k: rat(*get(*k, "half")) for k in M}; q = float(np.exp(np.mean(np.log(list(Q.values()))))); need("help 3", f"time at half, made voice, {len(M)} values together", f"x {q:.2f}", "at most .85 x", q <= .85 + 1e-9)
    for g, x in M: u, v = get(g, x, "half"); need("harm 3", f"time at half, {g}, {W[x]}", say(u, v), "at most 1 point more", kept(g, x, "half", 1))
    # harm
    for p in PLACES:
        for x in "FM":
            for g, k, lim, down in (("all slow voice", "twice", 0, 0), ("slow, running", "twice", .3, 0), ("slow, even notes", "twice", 1, 0), ("slow, real speech", "twice", .5, 0), ("slow with an echo or a soft opening", "twice", 1, 0), ("all slow voice", "right", .5, 1), ("all slow voice", "steps", 1.5, 0),
                                    ("ordinary, running", "twice", .1, 0), ("ordinary, running", "half", .1, 0), ("ordinary, running", "right", .2, 1), ("ordinary, running", "steps", .5, 0), ("ordinary, held", "twice", .7, 0), ("ordinary, held", "right", .7, 1), ("sung", "twice", .1, 0), ("sung", "right", .3, 1), ("low part of leaps", "twice", .3, 0)):
                if (p + g, x) not in R: continue
                u, v = get(p + g, x, k); need("harm 1" if "slow" in g else "harm 2", f"{k if k != 'steps' else 'octave steps a minute'}, {p + g}, {W[x]}", say(u, v), f"at most {lim:g} {'less' if down else 'more'}" if lim else "not more", kept(p + g, x, k, lim, down))
            for g in TURNS:
                if ("late", p + g, x) in R and (n := R["late", p + g, x][0]) >= 100: _, u, v = R["late", p + g, x]; lim = 1.5 if g == "into slow voice" else 1; need("harm 4", f"followed late, {p + g}, {W[x]} (n {n})", say(u, v), f"at most {lim:g} more", v <= u + lim + 1e-9)
    return o


def main():
    a = args(); polite(below=True); rows = [r for f in a["rows"].split(",") for r in read(f)]; ref = table(rows, a["ref"]); out = {}
    for q in a["posts"].split(","):
        name, d = q.split("=", 1); D = table(rows, d); R = {}; show = (lambda *z: None) if "brief" in a else print; show(f"\n{name} against the network in the page; reference -> candidate (90 % interval of the difference)\n  {'':58s}{'persons, s':>14s} " + "".join(f"{c:>31s}" for c in ("at half %", "pieces a min", "of .3 s and more", "twice %", "right %", "steps a min")))
        for g in [p + g for p in PLACES for g in GROUPS]:
            for x in "FM":
                if (g, x) not in ref: continue
                u, v, dif, rat, n, fr = compare(ref[g, x], D[g, x], (g, x)); out.setdefault(name, []).append(dict(group=g, sex=x, persons=n, seconds=fr / 100, ref=dict(zip(N, u)), candidate=dict(zip(N, v)), difference={k: dif[:, i].tolist() for i, k in enumerate(N)}, ratio={k: rat[:, i].tolist() for i, k in enumerate(N)}))
                R[g, x] = out[name][-1]; show(f"  {g + ', ' + W[x]:58s}{f'{n}, {fr / 100:.0f}':>14s} " + "".join(f"{f'{u[i]:.2f} -> {v[i]:.2f} ({dif[0, i]:+.2f} {dif[1, i]:+.2f})':>31s}" for i in (1, 4, 5, 2, 0, 3)))
        for k in sorted(k for k in ref if k[0] == "late"): (n, u), (_, v) = (np.sum(list(t[k].values()), axis=0) for t in (ref, D)); R[k] = (int(n), 100 * u / n, 100 * v / n); show(f"  late {k[1] + ', ' + W[k[2]]:53s}{int(n):>14d} {R[k][1]:.1f} -> {R[k][2]:.1f} %")
        L = limits(R); print(f"\n{name}: limits of amendment 16 read here, {sum(not l[4] for l in L)} of {len(L)} missed (help {sum(not l[4] for l in L if l[0][:4] == 'help')} of {sum(l[0][:4] == 'help' for l in L)})")
        for l in L:
            if not l[4] or l[0][:4] == "help": print(f"  {'kept  ' if l[4] else 'MISSED'} {l[0]}: {l[1]}: {l[2]} ({l[3]})")
    if "out" in a: json.dump(out, open(a["out"], "w"), indent=1)


if __name__ == "__main__": main()
