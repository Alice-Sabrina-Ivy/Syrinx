"""scale.py -- the place scale and its bands for women and men (plan, sections 9 and 18), from people no step of the study used: confirm.py's set `scale`.

  python -I scale.py --bench=<confirm dir> --raw=<confirm raw dir> [--net=N3] [--out=<json>]

A reading = the information-weighted mean of 5 s with at least 2 s of voice. Typical place = median over people of a person's median reading; band = 10-90 % of single readings; both kinds of recording (own
microphones, audio books) and every person the same weight. Beside it: how many fresh readings and people fall into the bands frozen before the confirmation. Intervals: 90 %, people drawn with replacement.
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from common import *
import readout as RO
from line import Line, the_set


def people(L, st="scale", n=250):
    """[(sex, kind, readings in percent)] of everybody with two readings or more"""
    S = the_set(L.bench, st); v, la, _ = L.raws(st); w = np.exp(np.clip(la, *RO.LA)) * S.on * S.V; T = w.shape[1] // n; W, X, G = (z[:, :T * n].reshape(len(z), T, n).sum(2) for z in (w, w * v, S.V & S.on)); o = []
    for j, r in enumerate(S.rows):
        k = G[j] > 100
        if k.sum() >= 2: o.append((r["sex"], r["kind"], 100 * X[j, k] / W[j, k]))
    return o


def quantile(val, wt, p):
    i = np.argsort(val); c = np.cumsum(wt[i]); return float(np.interp(p, (c - 0.5 * wt[i]) / c[-1], val[i]))


def scale(P):
    c = {}
    for _, k, _ in P: c[k] = c.get(k, 0) + 1
    val, wt = np.concatenate([q for *_, q in P]), np.concatenate([np.full(len(q), 1 / len(q) / c[k]) for _, k, q in P]); m, mw = np.array([np.median(q) for *_, q in P]), np.array([1 / c[k] for _, k, _ in P])
    return [quantile(m, mw, 0.5), quantile(val, wt, 0.1), quantile(val, wt, 0.9), quantile(m, mw, 0.1), quantile(m, mw, 0.9)]


if __name__ == "__main__":
    a = args(net="N3"); idle(); L = Line(a["bench"], a["raw"], a["net"]); P = people(L); rg = np.random.default_rng(4); o = {}; c = L.c; f = lambda v: " / ".join(f"{q:+.1f}" for q in v)
    for x in "FM":
        Q = [q for q in P if q[0] == x]; r = scale(Q); B = np.array([scale([Q[i] for i in rg.integers(0, len(Q), len(Q))]) for _ in range(400)]); ci = np.quantile(B, (0.05, 0.95), 0).T; kinds = {k: [q for q in Q if q[1] == k] for k in sorted({q[1] for q in Q})}
        o[x] = dict(typical=r[0], band=r[1:3], people=r[3:5], ci=ci.tolist(), n={k: len(q) for k, q in kinds.items()}, by_kind={k: scale(q) for k, q in kinds.items()}, reading_sd=float(np.median([np.std(q) for *_, q in Q])))
        print(f"{'women' if x == 'F' else 'men'}, n {o[x]['n']}: typical {r[0]:+.1f} ({f(ci[0])}); 10-90 % of 5 s readings {f(r[1:3])} (lower edge {f(ci[1])}, upper {f(ci[2])}); 10-90 % of people {f(r[3:5])}; one person's readings SD {o[x]['reading_sd']:.1f}")
        for k, q in o[x]["by_kind"].items(): print(f"    {k:6s} typical {q[0]:+.1f}, readings {f(q[1:3])}")
        b = [100 * v for v in c["band_women" if x == "F" else "band_men"]]; w = np.concatenate([np.full(len(q), 1 / len(q) / o[x]["n"][k]) for _, k, q in Q]); z = np.concatenate([q for *_, q in Q]); inside = float((w * ((z >= b[0]) & (z <= b[1]))).sum() / w.sum())
        print(f"    frozen before: typical {100 * c['women' if x == 'F' else 'men']:+.1f}, band {f(b)}: holds {100 * inside:.0f} % of the fresh readings (made for 80)"); o[x]["inside_frozen"] = inside
    y = {x: np.array([np.median(q) for s, _, q in P if s == x]) for x in "FM"}; mid = (o["F"]["typical"] + o["M"]["typical"]) / 2; print(f"women above men, AUC {auc(y['F'], y['M']):.3f}; between the typical places {o['F']['typical'] - o['M']['typical']:.1f} %; people on the other side of the middle: women {np.sum(y['F'] < mid)} of {len(y['F'])}, men {np.sum(y['M'] > mid)} of {len(y['M'])}; bands overlap from {o['F']['band'][0]:+.1f} to {o['M']['band'][1]:+.1f}")
    if "out" in a: json.dump(o, open(a["out"], "w"), indent=1)
