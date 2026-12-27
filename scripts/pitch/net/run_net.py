"""run_net.py -- a checkpoint over a list of recordings: scores per 25 ms step, for decode.py.
  python -I run_net.py --ckpt=<pt> --list=<rows.json> --out=<dir> [--confirm] [--gpu=3 --redo --dev=cpu]
Rows: {id, file (48 kHz float32 mono), part, ...}. <out>/post/<id>.npy float16 (steps, 5, 182): the moments 90, 77.5, 65, 52.5, 40 ms before the step's end; 180 raw pitch scores,
the raw voice score, the roughness (the same for all five). <out>/pm/<id>.npy float16 (steps, 513): the 80 ms power spectrum divided by its sum. The network starts every recording with
nothing in memory, and nothing it gives for a step uses later sound. Rows of the closed confirmation sets are refused without --confirm."""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, torch
from concurrent.futures import ThreadPoolExecutor
from scipy.signal import resample_poly
from common import *
from features import features
from net import read, split

STEPS = 9000        # steps in one batch, padding included (about 2 GB)


def sound(r):
    x = np.fromfile(r["file"], "<f4"); return resample_poly(x, 1, 3).astype(np.float32)


@torch.no_grad()
def scores(m, xs, dev="cuda"):
    """list of 16 kHz sounds -> list of (steps, 5, 182) and of (steps, 513)"""
    n = max(map(len, xs)); w = torch.zeros(len(xs), n, device=dev)
    for i, x in enumerate(xs): w[i, :len(x)] = torch.from_numpy(x).to(dev)
    X, e, pm = features(w)
    with torch.autocast(dev, torch.bfloat16, enabled=dev == "cuda"): o = m(X, e)
    p, v, r = split(o.float()); y = torch.cat([p, v[:, :, None], r[:, None, None].expand(-1, 5, 1, -1)], 2).permute(0, 3, 1, 2).half().cpu().numpy(); pm = pm.half().cpu().numpy(); return [y[i, :len(x) // HOP] for i, x in enumerate(xs)], [pm[i, :len(x) // HOP] for i, x in enumerate(xs)]


def main():
    a = args(); polite(below=True); torch.set_num_threads(2); dev = a.get("dev", "cuda"); None if dev == "cpu" else torch.cuda.set_per_process_memory_fraction(float(a.get("gpu", 4)) / gpu()[1]); J = json.load(open(a["list"])); shut = [r["id"] for r in J if r.get("part") == "conf"]
    if shut and "confirm" not in a: sys.exit(f"{len(shut)} recordings belong to the closed confirmation sets")
    m, z = read(a["ckpt"], dev); [os.makedirs(f"{a['out']}/{k}", exist_ok=True) for k in ("post", "pm")]; J = [r for r in J if "redo" in a or not os.path.exists(f"{a['out']}/pm/{r['id']}.npy")]; J.sort(key=lambda r: os.path.getsize(r["file"])); t0 = time.time(); groups = [[]]; steps = 0
    for r in J:
        n = os.path.getsize(r["file"]) // 4 // 1200 + 1
        if groups[-1] and n * (len(groups[-1]) + 1) > (STEPS if dev == "cuda" else 2500): groups.append([])
        groups[-1].append(r); steps += n

    def store(r, y, pm):
        for k, v in (("post", y), ("pm", pm)): np.save(f"{a['out']}/{k}/{r['id']}.tmp.npy", v); os.replace(f"{a['out']}/{k}/{r['id']}.tmp.npy", f"{a['out']}/{k}/{r['id']}.npy")
    with ThreadPoolExecutor(4) as ex:
        nxt = ex.submit(lambda g: [sound(r) for r in g], groups[0]) if J else None; jobs = []
        for i, g in enumerate(groups if J else []):
            xs = nxt.result(); nxt = ex.submit(lambda g: [sound(r) for r in g], groups[i + 1]) if i + 1 < len(groups) else None; Y, M = scores(m, xs, dev); jobs = [j for j in jobs if not j.done()] + [ex.submit(store, r, y, pm) for r, y, pm in zip(g, Y, M)]
            while len(jobs) > 200: jobs.pop(0).result()
        [j.result() for j in jobs]
    print(f"{os.path.basename(a['ckpt'])} (step {z['it']}): {len(J)} recordings, {steps * .025 / 60:.0f} min of sound in {time.time() - t0:.0f} s, card {0 if dev == "cpu" else torch.cuda.max_memory_allocated() / 2 ** 30:.1f} GB", flush=True)


if __name__ == "__main__": main()
