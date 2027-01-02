"""export.py - a trained voice maker (net-*.pt of the training) as the app's file, for src/voice-preview/engine/maker-net.js.
  python -I export.py --net=<net-*.pt> --out=<file.onnx> [--form=<rules>|8|16|32] [--fall=new|taught|<8 numbers>]

The running mean of the weights is taken, every BatchNorm melted into the convolution before it, every block's scale into the layer before it. Nothing else is changed.
--form: how the weights are STORED. All forms are worked out in 32-bit floats: the runtime unfolds them once, when the file is opened, so speed and memory are the same.
  32   as they are            16   16-bit floats            8   8 bits; without --form what the app takes (FORM below)
  or rules "name=bits,name=bits,..", the first one whose name a weight's name begins with counts; "" = all the rest. bits: 8 = whole numbers -127..127 and one 32-bit factor for every value the
  weight gives out; 16, 32 = floats. Vectors (biases, norms, places) are never put into 8 bits; they take the 16 or 32 of their rule, 16 where it says 8.
The names: time.in, time.0..3 (.near, .norm, .wide, .back), time.out; picture.in, picture.place, picture.0..7 (.near, .wide, .back), picture.out.

The file says by itself how the network is to be used (its metadata; factsOf() in maker-net.js reads them, facts_of() here):
  tell   1: it was taught to be told the step (config.tell in the net's file), 0: it was not
  fall   dB an octave, 8 bands: how much less breath a voice moved up is ordered. --fall, else config.fall of the net's file, else FALL of maker-inputs.js ("new"); "taught" = FALL_TAUGHT there, what
         the trainings order. fall_from says which it was. NOT DECIDED: the network was taught with moved voices and nobody has measured which of the two it needs (README.md); make.py --write refuses that

The network looks LOOK = 39 frames to either side. So that a long recording can be made in pieces without working anything out twice, the file is not one pass over everything: the sound's
frames go in one piece after the other, and what every convolution still needs of the last frames comes out and is handed in again with the next piece.
  in    cond   [1, 100, N]      the next N frames
        maps   [1, 6, 256, M]   the picture LATE = 15 frames later than cond: that far does the time part look ahead. M = N less 15 in the first piece, plus 15 in the last
        before [1, K, P]        three frames of zeros in the first piece (P = 3), after that what came out as `after` (P = 6)
        end    [1] int64        3 in the last piece (zeros behind the end, as in the training), else 0
  out   out    [1, 6, 256, R]   39 frames later than cond: R = N - 39 in the first piece, N in between, N + 39 in the last; N in a piece that is both
        after  [1, K, 6]        (fewer after a recording of under three frames)
A recording in one piece: maps whole, before = zeros [1, K, 3], end = 3: the network just as it was trained."""
import hashlib, math, os, re, sys
import numpy as np, onnx
from onnx import TensorProto as TP, helper as H, numpy_helper as NH

FORM = "picture=16,=8"  # all in 8 bits (4.5 MB) was too coarse from step 134,637 of the long run on: measurements/voice-maker-file-2026-12-29.md, section 6
BINS, BANDS, OVER, FROM_TIME, COND, SEE = 256, 4, 4, 8, 100, 3      # net.py's Core: 4 bands of 64 bins, each with 4 of its neighbours at either side; 8 maps from the time part; every convolution sees 3 frames to either side
TIMES, PICTURES = 4, 8; LATE, LOOK = SEE * (1 + TIMES), SEE * (1 + TIMES + PICTURES)
WIDTH = BINS // BANDS; PLACES = WIDTH + 2 * OVER


HERE = os.path.dirname(os.path.abspath(__file__))


def falls():
    """{ new, taught }: the app's own numbers, out of maker-inputs.js"""
    m = re.search(r"export const FALL = \[(.*?)\], FALL_TAUGHT = \[(.*?)\];", open(HERE + "/../../src/voice-preview/engine/maker-inputs.js", encoding="utf-8").read()); return {k: tuple(float(v) for v in t.split(",")) for k, t in zip(("new", "taught"), m.groups())}


def used_as(z, asked=None):
    """the opened net's file -> { tell, fall, fall_from }, as the file will say them"""
    q = z.get("config") or {}; own = falls(); f = own.get(asked) or (tuple(float(v) for v in asked.split(",")) if asked else tuple(float(v) for v in q["fall"]) if q.get("fall") else own["new"]); need(len(f) == 8 and all(math.isfinite(v) for v in f), f"--fall={asked}: new, taught or 8 numbers")
    return dict(tell="1" if q.get("tell") else "0", fall=",".join(f"{v:g}" for v in f), fall_from="asked for" if asked else "the net's file" if q.get("fall") else "NOT DECIDED" if "tell" in q else "the app's own")


def facts_of(file):
    """what a finished file says about itself -> (tell, fall), as inputs_for() of the measuring's render.py takes them"""
    p = {q.key: q.value for q in onnx.load(file, load_external_data=False).metadata_props}; return p.get("tell") == "1", tuple(float(v) for v in p["fall"].split(",")) if p.get("fall") else falls()["new"]     # a file from before 2026-12-30 says neither: as in maker-net.js


def need(ok, what):
    if not ok: sys.exit(f"not a voice maker that maker-net.js runs: {what}")


def weights(file, fall=None):
    """net-*.pt -> { name: float32 array }, the graph's own shapes, and what the file says about itself"""
    import torch
    z = torch.load(file, map_location="cpu", weights_only=True) if isinstance(file, str) else file; w = {k.removeprefix("core."): v.double().numpy() for k, v in z.get("mean", z).items() if v.is_floating_point()}
    need({k.split(".")[1] for k in w if k.startswith("b1.")} == set(map(str, range(TIMES))) and {k.split(".")[1] for k in w if k.startswith("b2.")} == set(map(str, range(PICTURES))), f"not {TIMES} and {PICTURES} blocks"); W = {}
    W["time.in.weight"], W["time.in.bias"] = w["i1.weight"], w["i1.bias"]; W["time.out.weight"], W["time.out.bias"] = w["o1.weight"].T, w["o1.bias"]
    for b in range(TIMES):
        p, q, s = f"b1.{b}.", f"time.{b}.", w[f"b1.{b}.scale"]; W[q + "near.weight"], W[q + "near.bias"], W[q + "norm.weight"], W[q + "norm.bias"] = (w[p + k] for k in ("dw.weight", "dw.bias", "norm.weight", "norm.bias"))
        W[q + "wide.weight"], W[q + "wide.bias"], W[q + "back.weight"], W[q + "back.bias"] = w[p + "a.weight"].T, w[p + "a.bias"], (w[p + "b.weight"] * s[:, None]).T, w[p + "b.bias"] * s
    W["picture.in.weight"], W["picture.in.bias"], W["picture.place"], W["picture.out.weight"], W["picture.out.bias"] = (w[k] for k in ("i2.weight", "i2.bias", "pos", "o2.weight", "o2.bias"))
    for b in range(PICTURES):
        p, q = f"b2.{b}.", f"picture.{b}."; k = w[p + "bn.weight"] / np.sqrt(w[p + "bn.running_var"] + 1e-5); W[q + "near.weight"], W[q + "near.bias"] = w[p + "dw.weight"] * k[:, None, None, None], w[p + "bn.bias"] - w[p + "bn.running_mean"] * k
        for a, c in (("a", "wide"), ("b", "back")): W[f"{q}{c}.weight"], W[f"{q}{c}.bias"] = w[f"{p}{a}.weight"], w[f"{p}{a}.bias"]
    W = {k: v.astype(np.float32) for k, v in W.items()}; dim, ch = W["time.in.weight"].shape[0], W["picture.in.weight"].shape[0]
    need(all(np.isfinite(v).all() for v in W.values()), "numbers that are not finite"); need(W["time.in.weight"].shape == (dim, COND, 7) and W["time.out.weight"].shape == (dim, FROM_TIME * PLACES), f"time part {W['time.in.weight'].shape}, {W['time.out.weight'].shape}")
    need(W["picture.in.weight"].shape == (ch, 6 * BANDS + FROM_TIME, 1, 1) and W["picture.place"].shape == (1, ch, PLACES, 1) and W["picture.0.near.weight"].shape == (ch, 1, 7, 7) and W["picture.out.weight"].shape == (6 * BANDS, ch, 1, 1), "picture part")
    return W, {**{k: z[k] for k in ("step", "card_s") if k in z}, **used_as(z, fall)}


def rules(form):
    if form in ("8", "16", "32"): return [("", int(form))]
    r = [(a, int(b)) for a, b in (q.split("=") for q in form.split(","))]; need(all(b in (8, 16, 32) for _, b in r) and any(a == "" for a, _ in r), f"--form={form}"); return r


def whole(v, axis):
    """v in whole numbers -127..127 with one factor for every place along axis: the factor with the least square error out of 41 (a few single values cut off may cost less than coarser steps for all)"""
    m = np.moveaxis(v, axis, 0).reshape(v.shape[axis], -1); most = np.maximum(np.abs(m).max(1), 1e-12); best = np.full(len(m), np.inf); f = most / 127
    for c in np.linspace(1, .6, 41): s = c * most / 127; e = ((np.clip(np.rint(m / s[:, None]), -127, 127) * s[:, None] - m) ** 2).sum(1); f = np.where(e < best, s, f); best = np.minimum(e, best)
    f = f.astype(np.float32).reshape([-1 if i == axis else 1 for i in range(v.ndim)]); return np.clip(np.rint(v / f), -127, 127).astype(np.int8), f


class Graph:
    def __init__(s, W, form): s.W, s.rules, s.nodes, s.stored, s.n, s.used = W, rules(form), [], [], 0, {}
    def add(s, op, *a, outs=1, **k):
        s.n += 1; o = [f"v{s.n}" + (f"_{i}" if outs > 1 else "") for i in range(outs)]; s.nodes.append(H.make_node(op, list(a), o, **k)); return o if outs > 1 else o[0]
    def const(s, v, dtype=np.int64): v = np.asarray(v, dtype); n = "c_" + "_".join(map(str, np.ravel(v))).replace("-", "m") + f"_{v.ndim}{v.dtype.char}"; n in s.used or s.stored.append(NH.from_array(v, n)); s.used[n] = v; return n
    def weight(s, name):
        """a stored weight, unfolded to 32-bit floats. The unfolding hangs on nothing but stored numbers: the runtime does it once, while it opens the file"""
        v = s.W[name]; bits = next(b for a, b in s.rules if name.startswith(a)); bits = 16 if bits == 8 and not (name.endswith("weight") and v.ndim > 1) else bits
        if bits == 32: s.stored.append(NH.from_array(v, name)); s.used[name] = v; return name
        if bits == 16: q = v.astype(np.float16); need(np.isfinite(q).all(), f"{name} does not fit into 16 bits"); s.stored.append(NH.from_array(q, name)); s.used[name] = q.astype(np.float32); return s.add("Cast", name, to=TP.FLOAT)
        q, f = whole(v, 1 if v.ndim == 2 else 0); s.stored += [NH.from_array(q, name), NH.from_array(f, name + ".step")]; s.used[name] = q * f; return s.add("Mul", s.add("Cast", name, to=TP.FLOAT), name + ".step")


def graph(W, form=FORM, facts=None):
    """-> (the onnx model, { name: the weight as the runtime will have it })"""
    g = Graph(W, form); dim, ch = W["time.in.weight"].shape[0], W["picture.in.weight"].shape[0]; K = COND + TIMES * dim + PICTURES * ch * PLACES; after = []
    parts = g.add("Split", "before", g.const([COND] + [dim] * TIMES + [ch * PLACES] * PICTURES), axis=1, outs=1 + TIMES + PICTURES); beyond = {3: g.add("Concat", g.const([0] * 5), "end", axis=0), 4: g.add("Concat", g.const([0] * 7), "end", axis=0)}
    def near(x, i, name, rank, **k):
        """a convolution over 7 frames, and where the piece it was made from lies: x with its last frames before it (and zeros behind the end)"""
        old = parts[i] if rank == 3 else g.add("Reshape", parts[i], g.const([1, ch, PLACES, -1])); y = g.add("Concat", old, x, axis=rank - 1); keep = g.add("Slice", y, g.const([-2 * SEE]), g.const([2 ** 62]), g.const([rank - 1]))
        after.append(keep if rank == 3 else g.add("Reshape", keep, g.const([1, ch * PLACES, -1]))); y = g.add("Pad", y, beyond[rank]); return g.add("Conv", y, g.weight(name + ".weight"), g.weight(name + ".bias"), **k), g.add("Slice", y, g.const([SEE]), g.const([-SEE]), g.const([rank - 1]))
    dense = lambda x, n: g.add("Add", g.add("MatMul", x, g.weight(n + ".weight")), g.weight(n + ".bias")); point = lambda x, n: g.add("Conv", x, g.weight(n + ".weight"), g.weight(n + ".bias"), kernel_shape=[1, 1])
    x, _ = near("cond", 0, "time.in", 3, kernel_shape=[7])
    for b in range(TIMES):
        n = f"time.{b}"; y, x = near(x, 1 + b, n + ".near", 3, kernel_shape=[7], group=dim); y = g.add("LayerNormalization", g.add("Transpose", y, perm=[0, 2, 1]), g.weight(n + ".norm.weight"), g.weight(n + ".norm.bias"), axis=-1, epsilon=1e-6)
        x = g.add("Add", x, g.add("Transpose", dense(g.add("Gelu", dense(y, n + ".wide")), n + ".back"), perm=[0, 2, 1]))
    t = g.add("Reshape", g.add("Transpose", dense(g.add("Transpose", x, perm=[0, 2, 1]), "time.out"), perm=[0, 2, 1]), g.const([1, FROM_TIME, PLACES, -1]))
    m = g.add("Pad", "maps", g.const([0, 0, OVER, 0, 0, 0, OVER, 0])); y = [g.add("Slice", m, g.const([b * WIDTH]), g.const([b * WIDTH + PLACES]), g.const([2])) for b in range(BANDS)]
    y = g.add("Add", point(g.add("Concat", *y, t, axis=1), "picture.in"), g.weight("picture.place"))
    for b in range(PICTURES): n = f"picture.{b}"; z, y = near(y, 1 + TIMES + b, n + ".near", 4, kernel_shape=[7, 7], pads=[SEE, 0, SEE, 0], group=ch); y = g.add("Add", y, point(g.add("Relu", point(z, n + ".wide")), n + ".back"))
    y = g.add("Slice", point(y, "picture.out"), g.const([OVER]), g.const([OVER + WIDTH]), g.const([2])); y = g.add("Split", y, g.const([6] * BANDS), axis=1, outs=BANDS); g.nodes += [H.make_node("Concat", y, ["out"], axis=2), H.make_node("Concat", after, ["after"], axis=1)]
    f = lambda n, *d: H.make_tensor_value_info(n, TP.FLOAT, d); G = H.make_graph(g.nodes, "voice maker", [f("cond", 1, COND, "N"), f("maps", 1, 6, BINS, "M"), f("before", 1, K, "P"), H.make_tensor_value_info("end", TP.INT64, [1])], [f("out", 1, 6, BINS, "R"), f("after", 1, K, "Q")], g.stored)
    M = H.make_model(G, opset_imports=[H.make_opsetid("", 20)], producer_name="Syrinx, scripts/voice-maker/export.py"); M.ir_version = 9; H.set_model_props(M, {"form": form, "look": str(LOOK), "late": str(LATE), **{k: str(v) for k, v in (facts or {}).items()}}); onnx.checker.check_model(M, full_check=True); return M, {k: g.used[k] for k in W}


def error_db(W, U):
    """how far the stored weights lie from the trained ones, dB under them, the worst first"""
    return sorted(((10 * math.log10(((U[k] - W[k]) ** 2).sum() / (W[k] ** 2).sum() + 1e-30), k) for k in W), reverse=True)


def main():
    a = dict((q[2:].split("=", 1) + [""])[:2] for q in sys.argv[1:]); need("net" in a and "out" in a, "say --net=<net-*.pt> --out=<file.onnx>"); W, facts = weights(a["net"], a.get("fall")); form = a.get("form", FORM); M, U = graph(W, form, facts); os.makedirs(os.path.dirname(os.path.abspath(a["out"])), exist_ok=True)
    data = M.SerializeToString(deterministic=True); open(a["out"], "wb").write(data); e = error_db(W, U); print(f"{os.path.basename(a['out'])}: form {form}, {sum(v.size for v in W.values()) / 1e6:.2f} M weights of step {facts.get('step', '?')}, {len(data)} bytes, sha256 {hashlib.sha256(data).hexdigest()}")
    print(f"  told the step: {'yes' if facts['tell'] == '1' else 'no'}; a higher voice gets less breath by {facts['fall']} dB an octave ({facts['fall_from']})")
    if e[0][0] > -200: print("  coarsest: " + ", ".join(f"{k} {v:.0f} dB" for v, k in e[:4]))
if __name__ == "__main__": main()
