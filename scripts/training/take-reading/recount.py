"""recount.py -- the main cells once more, from the network's own steps (<set>.steps.f32), by code that shares nothing with score.py or takeSums.js.

  python -I recount.py --dir=<heard sets> --rule=rule.json --scope=all1 --half=check --head=<gain,c1,c2>
Mean of the readings only (way = mean); other rules are refused. Every combination or 400 of them, instead of score.py's 60 draws."""
import itertools, json, math, random, sys
from array import array
opt = dict(a[2:].split("=", 1) for a in sys.argv[1:]); rule = json.load(open(opt["rule"]))[opt["scope"]]; nu = int(opt["scope"][-1]); gain, c1, c2 = map(float, opt["head"].split(","))
if rule is None or rule["way"] != "mean": sys.exit("no rule, or not the mean: " + str(rule))
T, E, G, TWO = rule["T"], rule["E"], rule["g"], rule["two"]


def reading(steps, take):
    top = bottom = spread = 0.0; count = 0
    for t, v, la, lb in steps:
        if take["a"] < t - 1e-6 and t <= take["b"] + 0.06 + 1e-6:
            w = math.exp(max(-12, min(12, la))); top += w * gain * max(-.6, min(.6, v)); bottom += w; spread += w * math.exp(max(-11, min(-2, lb))); count += 1
    return None if not count else (100 * top / bottom, 100 * math.sqrt((c1 + c2 * spread) / bottom), bottom, count * .02)


def people(name):
    rows = json.load(open(f"{opt['dir']}/{name}.read.json")); a = array("f"); a.frombytes(open(f"{opt['dir']}/{name}.steps.f32", "rb").read()); P = {}
    for r in rows:
        if r["half"] != opt["half"]: continue
        at, n = r["steps"]; S = [tuple(a[4 * (at + i):4 * (at + i) + 4]) for i in range(n)]; kind = "usual" if r["cond"] in ("usual", "far", "web") else "try"; P.setdefault((r["sex"], r["person"]), {})[r["cond"]] = [reading(S, q) for q in r["takes"] if q["k"] == kind]
    return P


def answer(tries, usual):
    if E is not None: tries, usual = [q for q in tries if q[1] <= E], [q for q in usual if q[1] <= E]
    if len(tries) < 2 or not usual: return 0
    mean = lambda L: sum(L) / len(L); before = mean([q[0] for q in usual]); d = mean([q[0] for q in tries]) - before; side = 1 if d > 0 else -1
    if abs(d) < T - 1e-9: return 0
    if TWO and sum(side * (q[0] - before) >= T / 2 for q in tries) < 2: return 0
    told = lambda L: sum(q[2] for q in L) / sum(q[3] for q in L)
    return 0 if G and told(tries) < told(usual) * math.exp(-G) else side


random.seed(5)
for name in ("home.check", "sitting") if opt["half"] == "check" else ("home.choice", "sitting"):
    P = people(name); print(name, {x: sum(k[0] == x for k in P) for x in "FM"}, "people, rule", opt["scope"], rule)
    for cond in ("0", "+10", "-10", "pitch+4"):
        o = []
        for x in "FM":
            v = []
            for (sex, _), p in P.items():
                if sex != x or cond not in p or len(p["usual"]) < nu: continue
                L = list(itertools.product(itertools.combinations(p[cond], 3), itertools.combinations(p["usual"], nu))); L = L if len(L) <= 400 else random.sample(L, 400); a = [answer(*q) for q in L]; v.append((a.count(1) / len(a), a.count(-1) / len(a)))
            o.append(f"brighter {100 * sum(q[0] for q in v) / len(v):5.1f}, darker {100 * sum(q[1] for q in v) / len(v):5.1f} %")
        print(f"  {cond:8s} women {o[0]}   men {o[1]}")
