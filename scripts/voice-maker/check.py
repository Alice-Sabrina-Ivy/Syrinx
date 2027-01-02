"""check.py - is the app's file the trained network?
  python -I check.py --net=<net-*.pt> --code=<the measuring's folder: net.py, inputs.py, render.py, measure.py> --file=<file.onnx>[,<file>..] [--voices=p227,m03] [--steps=0/0,6/10] [--keep=<folder>] [--limits=<dB>,..]

Holds the training's own Core (32 bit, in torch, a whole recording at once) against the file in ONNX Runtime on the processor, on the inputs of real voices (the training's measure set), whole and in
pieces. dB: size of the difference under the size of the network's output, over a whole recording. For an 8-bit file the first number is what the rounding does to the output; whole against pieces is never
more than the last digit of a 32-bit float.
--limits: one a file; ends with 1 if a file's worst difference from torch lies over its limit, or pieces and whole differ by more than -100 dB (check.mjs says why).
--keep: inputs and torch's output as cond.f32, maps.f32, out.f32 with cases.json, for check.mjs and bench.mjs (never into the repo: they are made of recordings)."""
import json, math, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from export import LATE, LOOK, SEE, facts_of


def runner(file, threads=1):
    import onnxruntime as ort
    o = ort.SessionOptions(); o.intra_op_num_threads = threads; o.log_severity_level = 3; s = ort.InferenceSession(file, o, providers=["CPUExecutionProvider"]); K = next(i.shape[1] for i in s.get_inputs() if i.name == "before")
    def run(cond, maps, step=None):
        """cond [100, F], maps [6, 256, F] -> [6, 256, F]; step: frames a piece, None = everything at once"""
        F = cond.shape[1]; before = np.zeros((1, K, SEE), np.float32); out = np.empty((6, 256, F), np.float32); step = step or F; took = made = 0
        while made < F:
            to = min(F, made + step + LOOK); last = to == F; m = slice(max(0, took - LATE), F if last else to - LATE)
            y, before = s.run(["out", "after"], dict(cond=cond[None, :, took:to], maps=maps[None, :, :, m], before=before, end=np.array([SEE if last else 0]))); out[..., made:made + y.shape[3]] = y[0]; made += y.shape[3]; took = to
        return out
    return run


def core(net, code):
    import torch; sys.path.insert(0, code); from net import Core
    z = torch.load(net, map_location="cpu", weights_only=True); w = {k.removeprefix("core."): v for k, v in z.get("mean", z).items() if k.startswith("core.")}; c = Core(w["i2.weight"].shape[0]).eval(); c.load_state_dict(w)
    def run(cond, maps):
        with torch.no_grad(): return c(torch.from_numpy(cond[None]), torch.from_numpy(maps[None]))[0].numpy()
    return run


def inputs_of(code, names, steps, tell, fall):
    """[(name, semitones, percent, make_inputs(..))] of voices of the measure set, as render.py makes them"""
    sys.path.insert(0, code); import measure as M, render
    T = [r for r in json.load(open(M.R + "/set.json")) if r["name"] in names]; half = lambda L: [np.asarray(l) / 2 for l in L]
    for r in T:
        _, x24, marks, moved = M.voice(r)
        for st, pct in steps: yield r["name"], st, pct, render.inputs_for(x24, half(marks), half(moved[f"{st:g}"]), st, pct, tell, fall)[0]


def db(a, b): return 10 * math.log10((np.square(a - b, dtype=float).sum() + 1e-30) / (np.square(b, dtype=float).sum() + 1e-30))


def main():
    a = dict((q[2:].split("=", 1) + [""])[:2] for q in sys.argv[1:]); names = a.get("voices", "p227,m03").split(","); steps = [tuple(float(v) for v in s.split("/")) for s in a.get("steps", "0/0,6/10").split(",")]
    said = {facts_of(f) for f in a["file"].split(",") if f}
    if len(said) != 1: sys.exit(f"the files do not say the same about themselves: {said}")
    torch_ = core(a["net"], a["code"]); files = {os.path.basename(f): runner(f) for f in a["file"].split(",") if f}; keep = a.get("keep"); cases = []; worst = {}; join = -999
    for name, st, pct, d in inputs_of(a["code"], names, steps, *said.pop()):
        cond, maps = d["cond"][0].numpy(), d["maps"][0].numpy(); want = torch_(cond, maps); F = cond.shape[1]; k = f"{name}_{st:g}_{pct:g}"
        for f, run in files.items():
            y = run(cond, maps); parts = {s: run(cond, maps, s) for s in (32, 96, 200)}; e = db(y, want); p = max(db(q, y) for q in parts.values()); most = max(np.abs(q - y).max() for q in parts.values()); worst[f] = max(worst.get(f, -999), e); join = max(join, p)
            print(f"{k:12s} {F:4d} frames  {f:24s} against torch {e:7.1f} dB, largest single difference {np.abs(y - want).max():.1e} of {np.abs(want).max():.1f};  pieces against whole {p:7.1f} dB, {most:.1e}")
        if keep: os.makedirs(keep, exist_ok=True); [v.astype("<f4").tofile(f"{keep}/{k}.{n}.f32") for n, v in (("cond", cond), ("maps", maps), ("out", want))]; cases.append(dict(name=k, F=F))
    if keep: json.dump(cases, open(keep + "/cases.json", "w"))
    for f, e in worst.items(): print(f"{f}: worst {e:.1f} dB against the trained network")
    if a.get("limits") and (join > -100 or any(e > float(v) for e, v in zip(worst.values(), a["limits"].split(",")))): sys.exit("over the limit")
if __name__ == "__main__": main()
