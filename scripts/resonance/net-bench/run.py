"""run.py -- a network's raw answers on every bench set, as live (causal, one pass, 16-bit sound).

  python -I run.py --bench=<bench dir> --raw=<raw outputs dir> --net=<name>[,..] --ckpts=<dir with <name>.pt> [--sets=live,cal,...] [--force]

  python -I run.py --bench=<bench dir> --raw=<raw outputs dir> --shipped=<study dir>      the shipped line's posts that ../desktop/baseline.mjs already made

-> <raw>/<name>/<set>.npy, float32 (3, steps): v (ln), la = ln information, lb = ln lasting variance, rows in the order of <set>.json.
A checkpoint of ../net/model.py answers with all three. T2 (../desktop/net.py) has a value and a certainty: v / its own response .9064, la = certainty, lb = -30.
"""
import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from common import *

HERE = os.path.dirname(os.path.abspath(__file__))
SETS = ("live", "cal", "clean", "steady", "pitch", "switches", "light", "start", "pairs", "background", "moves", "source", "damage", "mics", "ears", "teachers", "place", "gap")
T2_RESPONSE = 0.9064      # T2's slope on an exact +/-12 % (dev readers); its output is divided by it, a network of this study is not


def load(path, dev="cuda"):
    """-> infer(x (B, N) float32 on dev) -> (B, 3, T)"""
    import torch
    c = torch.load(path, map_location="cpu", weights_only=False)
    if "mem" in c["cfg"]:
        sys.path.insert(0, HERE + "/../desktop")
        from net import Net
        m = Net(**{k: tuple(v) if isinstance(v, list) else v for k, v in c["cfg"].items()}).to(dev); m.load_state_dict(c["ema"]); m.eval()

        def infer(x):
            with torch.no_grad(): o = m(x).float()
            return torch.stack([o[:, 0] / T2_RESPONSE, o[:, 1].clamp(-12, 8), torch.full_like(o[:, 0], -30.0)], 1)
        return infer
    sys.path.insert(0, HERE + "/../net")
    import model
    m = model.load(path, dev)
    return lambda x: model.infer(m, x)


def run_set(infer, s, dev="cuda", seconds=640):
    """all rows of a set, batches of about `seconds` of sound, longest first"""
    import torch
    out = np.empty((3, int(s.g0[-1])), np.float32)
    order = np.argsort(-s.n, kind="stable"); a = 0
    while a < len(order):
        n = int(s.n[order[a]]); b = min(len(order), a + max(1, int(seconds * SR // n)))
        x = np.zeros((b - a, n), np.int16)
        for k, i in enumerate(order[a:b]): x[k, :s.n[i]] = s.x(i)
        o = infer(torch.from_numpy(x).to(dev, non_blocking=True).float() / 32767).cpu().numpy()
        for k, i in enumerate(order[a:b]): out[:, s.g0[i]:s.g0[i + 1]] = o[k, :, :s.T[i]]
        a = b
    return out


def save(raw, name, st, o):
    os.makedirs(f"{raw}/{name}", exist_ok=True)
    np.save(f"{raw}/{name}/{st}.part.npy", o); os.replace(f"{raw}/{name}/{st}.part.npy", f"{raw}/{name}/{st}.npy")


def shipped(bench, raw, root):
    """posts of ../desktop/baseline.mjs (real pitch worker, voice detector and resonance worker) -> <raw>/S0/<set>.jsonl"""
    import glob, json
    for st, lists in (("steady", ("dev", "conf")), ("ears", ("ears",)), ("teachers", ("vvd",))):
        if not os.path.exists(f"{bench}/{st}.json"): continue
        row = {r["id"]: i for i, r in enumerate(json.load(open(f"{bench}/{st}.json")))}; out = []
        for f in (f for l in lists for f in sorted(glob.glob(f"{root}/{l}/out/S0fam-{l}-*.jsonl"))):
            for q in map(json.loads, open(f)):
                if q["id"] in row: out.append(json.dumps(dict(i=row[q["id"]], id=q["id"], t=q["t"], u=q["u"]["S0"])))
        os.makedirs(f"{raw}/S0", exist_ok=True)
        open(f"{raw}/S0/{st}.jsonl", "w").write("\n".join(out) + "\n")
        print(st, len(out), "of", len(row), "streams of the shipped line")


if __name__ == "__main__":
    A = args(sets=",".join(SETS)); idle()
    if "shipped" in A: shipped(A["bench"], A["raw"], A["shipped"]); sys.exit()
    sets = [s for s in A["sets"].split(",") if os.path.exists(f"{A['bench']}/{s}.json")]
    import torch
    torch.set_num_threads(2)
    for name in A["net"].split(","):
        t0 = time.time(); infer = None; sec = 0
        for st in sets:
            f = f"{A['raw']}/{name}/{st}.npy"; s = Set(A["bench"], st)
            if os.path.exists(f) and "force" not in A and np.load(f, mmap_mode="r").shape[1] == s.g0[-1]: continue
            infer = infer or load(f"{A['ckpts']}/{name}.pt")
            save(A["raw"], name, st, run_set(infer, s)); sec += s.n.sum() / SR
        print(f"{name}: {sec / 3600:.1f} h of sound in {time.time() - t0:.0f} s, GPU peak {torch.cuda.max_memory_allocated() / 1e9:.1f} GB", flush=True)
