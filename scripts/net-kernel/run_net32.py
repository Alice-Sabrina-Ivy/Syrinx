"""run_net32.py -- the study's run_net.py in true 32 bits: the yardstick for what the browser's 8-bit weights cost (the plan: at most 0.3 points of score under 32 bits).
  python -I run_net32.py --ckpt=<pt> --list=<rows.json> --out=<dir> [--confirm] [--redo] [--cpu]
run_net.py calculates in bfloat16 and stores its scores as float16. That is good enough to choose networks by, but it moves the line more than the 8-bit weights do (measurements/
pitch-net-kernel-2026-12-21.md), so it cannot be what they are measured against. Same files here, as float32, one recording at a time; bench.py takes this program with --runner=. The whole comparison, for the frozen network:
  python -I scripts/pitch/net/bench.py --sets=<sets> --base=<base> --ckpt=<pt> --cfg=<decoder setting> --runner=scripts/net-kernel/run_net32.py --out=<A>
  node scripts/net-kernel/run_pitch.mjs --file=<weights.bin> --list=<sets>/dev.json --base=<base> --x16 --out=<B>
  python -I scripts/pitch/net/bench.py --sets=<sets> --base=<base> --posts=bits8=<B> --against=bits32=<A>/posts/<decoder setting>
The last one prints the difference of the selection scores with its interval, and for both the sudden drops and leaps a minute.
The study's folder is scripts/pitch/net beside this one, or the folder this file has been copied to."""
import json, os, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); STUDY = next((d for d in (HERE, os.path.join(HERE, "../pitch/net")) if os.path.exists(d + "/run_net.py")), None)
if not STUDY: sys.exit("the study's run_net.py is neither in ../pitch/net nor beside this file")
sys.path.insert(0, STUDY)
import numpy as np, torch
from common import HOP, args, gpu, polite
from features import features
from net import read, split
from run_net import sound


@torch.no_grad()
def scores(m, x, dev):
    """one 16 kHz sound -> (steps, 5, 182) and (steps, 513), float32"""
    X, e, pm = features(torch.from_numpy(x[:len(x) // HOP * HOP]).to(dev)[None]); p, v, r = split(m(X, e)); return torch.cat([p, v[:, :, None], r[:, None, None].expand(-1, 5, 1, -1)], 2)[0].permute(2, 0, 1).cpu().numpy(), pm[0].cpu().numpy()


def main():
    a = args(); polite(below=True); torch.set_num_threads(2); dev = "cpu" if "cpu" in a else "cuda"; J = json.load(open(a["list"])); shut = [r["id"] for r in J if r.get("part") == "conf"]
    if shut and "confirm" not in a: sys.exit(f"{len(shut)} recordings belong to the closed confirmation sets")
    torch.backends.cudnn.allow_tf32 = torch.backends.cuda.matmul.allow_tf32 = False      # else the card itself rounds convolutions to 10 bits
    if dev == "cuda": torch.cuda.set_per_process_memory_fraction(3 / gpu()[1])
    m, z = read(a["ckpt"], dev); [os.makedirs(f"{a['out']}/{k}", exist_ok=True) for k in ("post", "pm")]; t0 = time.time(); steps = done = 0
    for r in J:
        if "redo" not in a and os.path.exists(f"{a['out']}/pm/{r['id']}.npy"): continue
        q = scores(m, sound(r), dev); steps += len(q[0]); done += 1
        for k, v in zip(("post", "pm"), q): f = f"{a['out']}/{k}/{r['id']}"; np.save(f + ".tmp.npy", v); os.replace(f + ".tmp.npy", f + ".npy")      # pm last: bench.py waits for it
    print(f"{os.path.basename(a['ckpt'])} (step {z['it']}) in 32 bits: {done} recordings, {steps * .025 / 60:.0f} min of sound in {time.time() - t0:.0f} s", flush=True)


if __name__ == "__main__": main()
