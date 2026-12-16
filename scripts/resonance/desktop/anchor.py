"""anchor.py -- the network's line moved to the shipped line's place: line = N + O, O = the slow average of (shipped - N), pulled to 0
until there is enough of it (prior K seconds). Writes <root>/<list>/out/A<n>-<list>.jsonl for score.py / natural.py / vvd.py (u x 100).
  python -I anchor.py --root=<dir> --lists=dev,ears --net=T2 --hl=0.5 --netjson=<net.json> [--slow=10,20,40 --prior=3]
"""
import glob, json, sys
import numpy as np
arg = {k: v for k, v in (a[2:].split("=", 1) for a in sys.argv[1:])}; root, net, h = arg["root"], arg["net"], arg["hl"]; cal = json.load(open(arg["netjson"])); K = float(arg.get("prior", 3)); SL = [float(v) for v in arg.get("slow", "10,20,40").split(",")]
for l in arg["lists"].split(","):
    rd = lambda n: {j["id"]: j for f in glob.glob(f"{root}/{l}/out/{n}-{l}*.jsonl") for j in map(json.loads, open(f))}; S, N, out = rd("S0fam"), rd(net), []
    for i, n in N.items():
        if i not in S: continue
        t = np.array(n["t"]); x = (np.array([np.nan if v is None else v for v in n["u"][h]], float) / 100 - cal["men"]) / (cal["women"] - cal["men"]); st = np.array(S[i]["t"]); s = np.array([np.nan if v is None else v for v in S[i]["u"]["S0"]], float); k = np.searchsorted(st, t + 1e-6, "right") - 1; y = np.where(k >= 0, s[np.maximum(k, 0)], np.nan); U = {}
        for q in SL:
            d = 0.5 ** (0.1 / q); a = b = 0.0; L = []
            for p, v in zip(x, y):
                if np.isfinite(v) and np.isfinite(p): a = a * d + (v - p) * 0.1; b = b * d + 0.1
                L.append(None if not np.isfinite(p) else round(100 * (p + a / (b + K)), 2))
            U[f"{q:g}"] = L
        out.append(json.dumps(dict(id=i, t=n["t"], u=U)))
    open(f"{root}/{l}/out/A{net}-{l}.jsonl", "w").write("\n".join(out) + "\n"); print(l, len(out))
