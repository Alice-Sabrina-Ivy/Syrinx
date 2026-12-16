"""run_net.py -- a trained net.py readout over the streams of prep.py.
  python -I run_net.py --root=<dir> --list=dev --name=T1 [--hl=0.3,0.5,0.8,1.2,2,3,5,8]
-> <root>/<list>/out/<name>-<list>.jsonl: {id, t, u: {"<hl>": [...]}} every 100 ms, in ln units x 100
   (average half-life in seconds; with a memory network: extra smoothing of its own output, 0 = none)
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, torch
from scipy.signal import resample_poly
from net import *
arg = {k: v for k, v in (a[2:].split("=", 1) for a in sys.argv[1:])}; root, lst, dev = arg["root"], arg["list"], "cuda"
rows = json.load(open(f"{root}/{lst}/{lst}.json"))
for name in arg["name"].split(","):
    c = torch.load(f"{root}/ckpt/{name}.pt", map_location=dev); m = Net(**{k: tuple(v) if isinstance(v, list) else v for k, v in c["cfg"].items()}).to(dev); m.load_state_dict(c["ema"]); m.eval()
    hls = [float(h) for h in arg.get("hl", "0,0.2,0.4,0.8,1.6" if c["cfg"]["mem"] else "0.2,0.3,0.5,0.8,1.2,2,3,5").split(",")]; out = []
    for r in rows:
        x = resample_poly(np.fromfile(r["file"], "<f4"), 1, 3).astype(np.float32); x = torch.from_numpy(x[:len(x) // 1600 * 1600])[None].to(dev)
        with torch.no_grad(): o = m(x).float()
        if c["cfg"]["mem"]: P = {f"{h:g}": (o[:, 0] if h == 0 else pool(torch.stack([o[:, 0], torch.zeros_like(o[:, 0])], 1), h)) for h in hls}
        else: P = {f"{h:g}": pool(o, h) for h in hls}
        n = o.shape[2]; s = slice(4, n, 5); out.append(json.dumps(dict(id=r["id"], t=[round((k + 1) * 0.02, 2) for k in range(4, n, 5)], u={h: [round(v, 3) for v in (100 * p[0, s]).tolist()] for h, p in P.items()})))
    os.makedirs(f"{root}/{lst}/out", exist_ok=True); open(f"{root}/{lst}/out/{name}-{lst}.jsonl", "w").write("\n".join(out) + "\n"); print(name, len(out), flush=True)
