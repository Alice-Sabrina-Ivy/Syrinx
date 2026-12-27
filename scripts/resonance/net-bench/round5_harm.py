"""round5_harm.py -- the bench's harm lines of round 5 (measurements/resonance-net-prereg-2026-12-21.md, sections 22 and 23) for a candidate beside P1, women / men, each with its limit. The page's lines: round5_page.py.

  python -I round5_harm.py <the arguments of round4.py> --net=V1 --h=2.5 [--json=<file>]      after round4.py has run for the candidate

Every score of the candidate is read at the half-life --h that its file for the page carries (round4.py reads it at the one its own rule picks). A line that P1 keeps has to be kept; where P1 breaks it, the candidate may be no worse than P1 by
more than the plan allows. Judged for women and men each, on the point value.
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from common import args, idle
import round4 as R4, score as SC

SX = "FM"; WORSE = {1: .05, 8: 2., 9: .03, 10: .1, 12: 1., 15: .02}


def at(A, name, h):
    """round 4's measurements at half-life h"""
    f = f"{A['raw']}/{name}/const.json"; c = json.load(open(f))
    if c["h_balanced"] != h: c["h_picked"], c["h_balanced"] = c["h_balanced"], h; json.dump(c, open(f, "w"), indent=1)
    return R4.measure(A, name)


def main():
    A = args(nets="", beside=""); idle(); h = float(A["h"]); n = A["net"]; T2 = R4.measure(A, "T2"); P, V = R4.measure(A, "P1"), at(A, n, h); out = []

    def line(k, what, limit, p, v, ok, soft=None):
        """p, v: {sex: value}; ok(value, sex): the limit; soft(new, P1's, sex): what is allowed where P1 breaks it, None = nothing is"""
        r = {}
        for x in v:
            a, b = p.get(x), v[x]
            if b is None or not np.isfinite(b): r[x] = None; continue
            r[x] = bool(ok(b, x)) or bool(soft and a is not None and np.isfinite(a) and not ok(a, x) and soft(b, a, x))
        s = lambda q: " / ".join("-" if q[x] is None or not np.isfinite(q[x]) else f"{q[x]:.2f}" for x in q); bad = [x for x in r if r[x] is False]; was = [x for x in p if p[x] is not None and np.isfinite(p[x]) and not ok(p[x], x)]
        print(f"{k:4s}{what:76s}{limit:>14s}{s(p):>17s}{s(v):>17s}{'  P1 breaks it (' + ', '.join(was) + ')' if was else ''}{'  BROKEN ' + ', '.join(bad) if bad else ''}{'  not measured' if None in r.values() else ''}"); out.append(dict(line=k, what=what, limit=limit, P1=p, net=v, broken=bad))
    print(f"{n} at half-life {V['h']} s, P1 at {P['h']} s; women / men, or both\n{'':80s}{'limit':>14s}{'P1':>17s}{n:>17s}")
    B, C = P["bodies"], V["bodies"]; med = lambda q, m, w: {x: R4.med(q.get((m, x), {}).get(w, [])) for x in SX}; two = lambda q, k: {x: (q["M"].get(k) or {}).get(x) for x in SX}; away = lambda b, a, x: abs(b - 1) <= abs(a - 1)
    for m in R4.MAKERS: line("A1b" if m == "readers" else "A1", f"pitch 100 -> 230 Hz, same tract, {m}", "+/-1" if m == "readers" else "+/-2", med(B, m, "leaks"), med(C, m, "leaks"), lambda v, x: abs(v) <= (1 if m == "readers" else 2))
    for k, l in (("pitch clean", 2), ("pitch light12", 3)): line("A2", k, f"+/-{l}", two(P, k), two(V, k), lambda v, x: abs(v) <= l)
    for m in R4.MAKERS: line("B1", f"share of a size step, {m}", ".90-1.10", med(B, m, "shares"), med(C, m, "shares"), lambda v, x: .9 <= v <= 1.1, away)
    F, G = P["follow"]["clean"], V["follow"]["clean"]; I, J = P["ideal"], V["ideal"]
    for k, t, a, b in (("nolag", "all", .9, 1.1), ("up", "steps up", .85, 1.15), ("down", "steps down", .85, 1.15)): line("B2", f"response without the lag, clean, {t}", f"{a:.2f}-{b:.2f}", {x: F[x][k] for x in SX}, {x: G[x][k] for x in SX}, lambda v, x: a <= v <= b)
    line("B3", "response shown, clean, share of an ideal line's", ">= .92 or P1's", {x: F[x]["shown"] / I[x]["shown"] for x in SX}, {x: G[x]["shown"] / J[x]["shown"] for x in SX}, lambda v, x: v >= .92, lambda b, a, x: b >= a)
    g = lambda q: {"both": abs(q["F"] - q["M"])}; line("B4", "share of a step with the pitch kept, women and men apart by", "<= .08", g(med(B, "readers", "shares")), g(med(C, "readers", "shares")), lambda v, x: v <= .08)
    a, b = (SC.verdicts(q["M"], T2["M"], q["name"]) for q in (P, V)); was = {(k, w): r for k, w, _, _, r in a}
    for k, w, key, l, r in b:
        if k == 11: continue
        p = was.get((k, w)) or {x: (None, None) for x in r}; val = lambda q: {x: None if q[x][0] is None else float(q[x][0]) for x in q}; good = {(x, q[x][0]): q[x][1] for q in (p, r) for x in q}; goal = R4.SC.WEIGHTS[int(w[1]) - 1] if k == 9 else 0
        soft = {1: lambda b, a, x: b >= a - .05, 5: lambda b, a, x: "another voice" in w and b <= a + 2, 8: lambda b, a, x: b >= a - 2, 9: lambda b, a, x: abs(b - goal) <= abs(a - goal) + .03, 10: lambda b, a, x: b <= a + .1 if "error" in w else b >= a - .02, 12: lambda b, a, x: b <= a + 1, 15: lambda b, a, x: "rank" in w and b >= a - .02}.get(k)
        line(f"g{k}", w, l, val(p), val(r), lambda v, x: good.get((x, v), good.get((x, r[x][0]))), soft)
    line("C2", "Q (P1's + .15)", "{:.2f} / {:.2f}".format(*(P["M"]["Q"][x] + .15 for x in SX)), two(P, "Q"), two(V, "Q"), lambda v, x: v < P["M"]["Q"][x] + .15)
    held = lambda q, v: {x: q.get(("tube", x), {}).get(f"held {v}") for x in SX}; N3 = R4.measure(A, "N3")["bodies"]
    for v in "iu": lim = {x: abs(held(N3, v)[x]) / 2 for x in SX}; line("D1", f"held /{v}/ of the tube, 100 -> 230 Hz", "{:.0f} / {:.0f}".format(*lim.values()), held(B, v), held(C, v), lambda q, x: abs(q) <= lim[x], lambda b, a, x: abs(b) <= abs(a) + 1)
    for v in "aiu": q = lambda o: {x: o["vowels"][f"{v} {x}"]["value"] for x in SX}; line("D1", f"people low to high /{v}/, read minus measured", "+/-4", q(P), q(V), lambda y, x: abs(y) <= 4, lambda b, a, x: abs(b) <= abs(a) + 1)
    q = lambda o: {x: o["heard"][x]["value"] for x in SX}; line("D2", "listeners' dark - bright, pitch out", ">= .48 / .53", q(P), q(V), lambda v, x: round(v, 2) >= dict(F=.48, M=.53)[x])
    bad = [o for o in out if o["broken"]]; print(f"BENCH harm lines broken: {len(bad)} of {len(out)}" + "".join(f"\n  {o['line']} {o['what']}: P1 " + " / ".join(f"{v:.2f}" for v in o["P1"].values() if v is not None) + " -> " + " / ".join(f"{v:.2f}" for v in o["net"].values() if v is not None) + f", {', '.join(o['broken'])}" for o in bad))
    if "json" in A: json.dump(out, open(A["json"], "w"), indent=1, default=float)


if __name__ == "__main__": main()
