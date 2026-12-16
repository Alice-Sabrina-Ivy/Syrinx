"""natural.py -- checks beside score.py. Units: percent of formant change, each method scaled by its own response on the dev set.
  python -I natural.py styles --root=<dir> [--pick=S0fam|S0,T1|0.5]   real high / low / loud voices against measured formants
  python -I natural.py cheat  --root=<dir> --pick=...                 gap (background moves: 0), vox (voice moves: 100), % of the true change
"""
import glob, json, math, sys
import numpy as np
mode = sys.argv[1]; arg = {k: v for k, v in (a[2:].split("=", 1) for a in sys.argv[2:])}; root = arg["root"]; pick = [tuple(p.split("|")) for p in arg.get("pick", "S0fam|S0,T1|0.5").split(",")]
med = lambda a: float(np.nanmedian(a)) if len(a) else math.nan


def load(lst, n, h):
    rows = {r["id"]: r for r in json.load(open(f"{root}/{lst}/{lst}.json"))}; C = {}
    for f in glob.glob(f"{root}/{lst}/out/{n}-{lst}*.jsonl"):
        for l in open(f): j = json.loads(l); r = rows[j["id"]]; C[(r["speaker"], r["var"])] = (np.array(j["t"]), np.array([np.nan if v is None else v for v in j["u"][h]], float), r)
    return C
def lev(C, s, v, lo=-1, hi=1e9): t, u, _ = C[(s, v)]; return med(u[(t > lo) & (t <= hi)])
def unit(n, h): C = load("dev", n, h); return {x: med([lev(C, s, "U12", 36) - lev(C, s, "D12", 36) for s, v in C if v == "L" and C[(s, v)][2]["sex"] == x]) / 24 for x in "FM"}


for n, h in pick:
    c = unit(n, h)
    if mode == "cheat":
        for l in ("gap", "vox"):
            C = load(l, n, h)
            if C: print(n, h, l, {x: round(med([lev(C, s, "U12", 36) - lev(C, s, "D12", 36) for s, v in C if v == "U12" and C[(s, v)][2]["sex"] == x]) / c[x] / 24 * 100) for x in "FM"})
        continue
    C, ref = load("ears", n, h), json.load(open(f"{root}/ears/ref_cal.json")); A, B, B2, sx, st = [], [], [], [], []; T = {"RH": [], "RL": []}
    for s, v in C:
        if v != "R": continue
        x = C[(s, v)][2]["sex"]
        for k in "HLO": A.append((lev(C, s, k, 8) - lev(C, s, "R", 8)) / c[x]); B.append(ref[s][k]["mean"]); B2.append(ref[s][k]["upper"]); sx.append(x); st.append(k)
        for k in T:
            t, u, r = C[(s, k)]; a, b = lev(C, s, k, r["at"] - 10, r["at"]), lev(C, s, k, t[-1] - 12)
            if abs(b - a) / c[x] >= 3: T[k].append([next((tt - r["at"] for tt, uu in zip(t, u) if tt > r["at"] and (uu - a - q * (b - a)) * np.sign(b - a) >= 0), np.inf) for q in (.5, .9)])
    A, B, B2, sx, st = map(np.array, (A, B, B2, sx, st)); ok = np.isfinite(A) & np.isfinite(B); rk = lambda z: np.argsort(np.argsort(z)); rho = lambda m: round(float(np.corrcoef(rk(A[m]), rk(B[m]))[0, 1]), 2)
    print(f"{n} {h}: change against measured formants, rank corr all {rho(ok)} women {rho(ok & (sx == 'F'))} men {rho(ok & (sx == 'M'))} | with F2-F4 {np.corrcoef(rk(A[ok]), rk(B2[ok]))[0, 1]:.2f} | slope {np.polyfit(B[ok], A[ok], 1)[0]:.2f} | median change " + " ".join(f"{k} {med(A[st == k]):+.1f} (F1-F3 {med(B[st == k]):+.1f}, F2-F4 {med(B2[st == k]):+.1f})" for k in "HLO") + " | halfway / 90 % s: " + " ".join(f"{k} {np.median([q[0] for q in v]):.1f} / {np.median([q[1] for q in v]):.1f} (n {len(v)})" for k, v in T.items() if v))
