"""run_kalman.py -- the network's values through a filter that moves only as far as the evidence allows (one state, random walk; a
moment's variance = 1 / certainty). hl = its half-life in seconds at the certainty of clear speech (REF).
  python -I run_kalman.py --root=<dir> --lists=dev,ears --name=T2 [--hl=0.3,0.6,1.2] -> <root>/<list>/out/K<name>-<list>.jsonl
"""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, torch
from scipy.signal import resample_poly
from net import *
REF = math.exp(0.5)


def kalman(v, c, hl, ref=REF):
    """v, c: (streams, steps) value and log certainty -> filtered (streams, steps)"""
    k = math.log(2) / (hl / 0.02); q = k * k / ref; w = np.exp(np.clip(c, -12, 2)); x = np.zeros(len(v)); P = np.full(len(v), 1e3); out = np.empty_like(v)
    for t in range(v.shape[1]): P = P + q; g = P * w[:, t] / (1 + P * w[:, t]); x = x + g * (v[:, t] - x); P = P * (1 - g); out[:, t] = x
    return out


if __name__ == "__main__":
    arg = {k: v for k, v in (a[2:].split("=", 1) for a in sys.argv[1:])}; root, name, dev = arg["root"], arg["name"], "cuda"; HL = [float(h) for h in arg.get("hl", "0.15,0.2,0.3,0.45,0.6,0.9,1.2,2").split(",")]
    c = torch.load(f"{root}/ckpt/{name}.pt", map_location=dev); m = Net(**{k: tuple(v) if isinstance(v, list) else v for k, v in c["cfg"].items()}).to(dev); m.load_state_dict(c["ema"]); m.eval()
    for l in arg["lists"].split(","):
        rows = json.load(open(f"{root}/{l}/{l}.json")); O = []
        for r in rows:
            x = resample_poly(np.fromfile(r["file"], "<f4"), 1, 3).astype(np.float32)
            with torch.no_grad(): O.append(m(torch.from_numpy(x[:len(x) // 1600 * 1600])[None].to(dev)).float()[0].cpu().numpy())
        T = max(o.shape[1] for o in O); V, C = (np.stack([np.pad(o[k], (0, T - o.shape[1]), constant_values=z) for o in O]) for k, z in ((0, 0.), (1, -12.))); F = {f"{h:g}": kalman(V, C, h) for h in HL}; os.makedirs(f"{root}/{l}/out", exist_ok=True)
        with open(f"{root}/{l}/out/K{name}-{l}.jsonl", "w") as f:
            for i, (r, o) in enumerate(zip(rows, O)): n = o.shape[1]; f.write(json.dumps(dict(id=r["id"], t=[round((k + 1) * .02, 2) for k in range(4, n, 5)], u={h: [round(float(100 * z), 3) for z in q[i, 4:n:5]] for h, q in F.items()})) + "\n")
        print(l, len(rows), flush=True)
