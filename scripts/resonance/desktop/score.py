"""score.py -- the measures and guards of measurements/resonance-desktop-prereg-2026-12-15.md for every method in <root>/<list>/out.
  python -I score.py --root=<dir> --list=dev [--names=S0fam,T1] [--full]
Everything in percent of formant change: each method's output is divided by its own response to +/-12 %.
"""
import glob, json, math, sys
import numpy as np
arg = {k: v for k, v in ((a[2:] + "=1").split("=")[:2] for a in sys.argv[1:])}; root, lst = arg["root"], arg["list"]
rows = {r["id"]: r for r in json.load(open(f"{root}/{lst}/{lst}.json"))}; spk = {x: sorted({r["speaker"] for r in rows.values() if r["sex"] == x}) for x in "FM"}
names = arg.get("names"); D = {}
for f in sorted(glob.glob(f"{root}/{lst}/out/*.jsonl")):
    n = f.replace("\\", "/").split("/")[-1].split(f"-{lst}")[0]
    if names and n not in names.split(","): continue
    for l in open(f):
        j = json.loads(l); r = rows[j["id"]]
        for h, u in j["u"].items(): D.setdefault((n, h), {})[(r["speaker"], r["var"])] = (np.array(j["t"]), np.array([np.nan if v is None else v for v in u], float))
med = lambda a: float(np.nanmedian(a)) if len(a) else math.nan


def lev(C, s, v, lo, hi):
    if (s, v) not in C: return math.nan
    t, u = C[(s, v)]; k = (t > lo) & (t <= hi); return med(u[k])
def measure(C):
    o = {}
    for x in "FM":
        S = [s for s in spk[x] if (s, "L") in C]; q = o[x] = {}
        c = med([lev(C, s, "U12", 36, 48) - lev(C, s, "D12", 36, 48) for s in S]) / 24; q["unit"] = c
        def sd(s): t, u = C[(s, "L")]; u = u[t > 15]; return np.nanstd(u) / c
        q["wob"] = med([sd(s) for s in S]); q["wob_mean"] = float(np.mean([sd(s) for s in S]))
        for v in ("U12", "D12", "U6", "D6", "U12w", "D12w"):
            T5, T9 = [], []; sg = 1 if v[0] == "U" else -1
            for s in S:
                if (s, v) not in C: continue
                t, u = C[(s, v)]; a, b = lev(C, s, v, 14, 24), lev(C, s, v, 38, 48)
                for P, lv in ((T5, .5), (T9, .9)): k = np.flatnonzero((t > 24) & ((u - (a + lv * (b - a))) * sg >= 0)); P.append(t[k[0]] - 24 if len(k) and (b - a) * sg > 0 else np.inf)
            q[v] = (float(np.median(T5)), float(np.median(T9))) if T5 else (math.nan, math.nan)
        ch = lambda s, v: (lev(C, s, v, 38, 48) - lev(C, s, v, 14, 24)) * (1 if v[0] == "U" else -1)
        q["sign6"] = float(np.mean([ch(s, v) > 0 for s in S for v in ("U6", "D6")])) * 100; q["ratio6"] = med([lev(C, s, "U6", 36, 48) - lev(C, s, "D6", 36, 48) for s in S]) / (24 * c) * 100
        q["world"] = med([lev(C, s, "U12w", 36, 48) - lev(C, s, "D12w", 36, 48) for s in S]) / (24 * c) * 100
        for v in ("Pp4", "Pm4"): q[v] = med([lev(C, s, v, 10, 45) - lev(C, s, "P0", 10, 45) for s in S]) / c
        for v in ("soft", "steep", "r12", "steep6"): q[v] = float(np.mean([abs(lev(C, s, v, 10, 45) - lev(C, s, "L", 10, 45)) for s in S])) / c
        q["chan"] = float(np.mean([q[v] for v in ("soft", "steep", "r12", "steep6")]))
        q["half"] = float(np.mean([abs(lev(C, s, "L", 8, 45) - lev(C, s, "L", 50, 90)) for s in S])) / c; q["lev"] = [lev(C, s, "L", 8, 90) for s in S]; q["between"] = float(np.std(q["lev"])) / c
    F, M = o["F"]["lev"], o["M"]["lev"]; o["auc"] = float(np.mean([[1.0 if f > m else 0.5 if f == m else 0 for m in M] for f in F])); return o


R = {k: measure(C) for k, C in D.items()}; B = R.get(("S0fam", "S0")); f2 = lambda q, k, n=1: f"{q['F'][k]:.{n}f} / {q['M'][k]:.{n}f}"
EV = ("U12", "D12", "U6", "D6")
print("method | avg | wobble F / M | 12% T50 F / M | T90 | 6% T50 | T90 | sign6 | ratio6 | WORLD | pitch +4 | -4 | soft/noise err | half diff | between | AUC")
for (n, h), q in R.items():
    tm = lambda a, b, i: " / ".join(f"{np.mean([q[x][a][i], q[x][b][i]]):.1f}" for x in "FM")
    print(f"{n} | {h} | {f2(q,'wob',2)} | {tm('U12','D12',0)} | {tm('U12','D12',1)} | {tm('U6','D6',0)} | {tm('U6','D6',1)} | {f2(q,'sign6',0)} | {f2(q,'ratio6',0)} | {f2(q,'world',0)} | {f2(q,'Pp4')} | {f2(q,'Pm4')} | {f2(q,'chan')} | {f2(q,'half')} | {f2(q,'between')} | {q['auc']:.3f}")
if B:
    print("\nspeed at S0's wobble (T50 / T90 in s, ratio to S0; women, men)")
    for n in sorted({k[0] for k in R}):
        fam = [q for (m, _), q in R.items() if m == n and _ != "S0"]; line = []
        for x in "FM":
            fam.sort(key=lambda q: q[x]["wob"]); W = np.log([q[x]["wob"] for q in fam]); w = math.log(B[x]["wob"]); L = []; cell = []
            for v in EV:
                for i in (0, 1):
                    T = np.log(np.clip([q[x][v][i] for q in fam], 0.05, 60)); z = float(np.exp(np.interp(w, W, T))) if len(fam) > 1 else fam[0][x][v][i]; L.append(math.log(z / min(60, B[x][v][i]))); cell.append(f"{z:.1f}")
            edge = "" if W[0] <= w <= W[-1] else " (outside the range tried)"; line.append(f"{x} ratio {math.exp(np.mean(L)):.2f}{edge} [{' '.join(cell)}]")
        print(n, "|", " | ".join(line))
    print("order inside []: " + ", ".join(f"{v} T50 T90" for v in EV))
if "full" in arg: json.dump({f"{a}|{b}": q for (a, b), q in R.items()}, open(f"{root}/{lst}/score.json", "w"))
