"""pack_pitch.py -- a trained pitch network as the app's weight file, from what the study exports (scripts/pitch/net/export.py: <name>.bin, .json, .features.npz).
  python -I pack_pitch.py --export=<dir>/<name> --net=<name>.json --out=<file.bin>

--net   what belongs to these weights besides the numbers: name, decoder (the settings of the live decoder: jump, limit, voice, offset, pull, veto), regularBelow (pulses are called
        regular under this roughness), training data. It goes into the file's header.
The file is packing.py's, data in pitch.c's order: first the tables of the features (features.py's own numbers, so nothing is worked out twice), then the weights: four convolutions (weights
[out][in][bins][steps], bias, norm gain, norm bias); first dense layer, its inputs row by row and the side inputs last; per block depthwise weights [d][5], bias, two dense layers; output weights
[outputs][d], bias (32-bit); the direct path, a convolution and weights [moments][8], bias. The gain and bias of the norm before a dense or the output layer are folded in.
Stops at anything that is not the network pitch.c runs: other sizes, tables of another form, numbers that are not finite, a file that is not what its .json says.
How exact the result is: check_pitch.mjs, on the export's own recordings."""
import hashlib, json, os, sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from packing import Packer
ROWS, CHANNELS, SIDE, HEADS, SEMI, LAGS = 180, 44, 60, 5, 290, 280       # pitch.c
INPUT = dict(sampleRate=16000, hop=400)


def need(ok, what):
    if not ok: sys.exit(f"not a network for pitch.c: {what}")


def pack_tables(p, t):
    """features.tables() -> how many values the three tables of variable size have"""
    need(all(np.isfinite(v).all() for v in t.values()), "tables that are not numbers")
    for k, n in dict(lp=47, bp=63, env=31, hann5=40, wL=1024, wM=640, wS=384).items(): need(t[k].shape == (n,), f"table {k} has {t[k].shape} values, not {n}")
    need(t["fine"].shape == (4, 63), "table fine"); need(np.array_equal(t["wE"], t["wM"]) and np.array_equal(t["rE"], t["rM"]), "the envelope's window is not the 80 ms one")
    for k in ("lp", "bp", "env", "fine", "hann5", "wL", "wM", "wS"): p.f32(t[k])
    p.f32(t["rL"][:LAGS]); p.f32(t["rM"][:LAGS]); p.f32(np.where(np.arange(LAGS) > 128, 0, t["rS"][:LAGS]))          # the 48 ms window says nothing about longer lags
    need(t["cL"].shape == t["bL"].shape == (1025,) and t["cM"].shape == (513,), "tapers"); p.f32(np.r_[t["cL"] * t["bL"] ** 2, 0, 0, 0]); p.f32(np.r_[t["cM"], 0, 0, 0]); size = {}
    for k, bins in (("L", 1025), ("S", 513)):                            # each row from its first bin to its last, filled up to a multiple of 4
        g = t["g" + k]; need(g.shape == (SEMI, bins), f"table g{k} {g.shape}"); spans, values = [], []
        for r in g: i = np.flatnonzero(r); a, n = (i[0], -(-(i[-1] + 1 - i[0]) // 4) * 4) if len(i) else (0, 0); spans += [a, n]; values.append(np.r_[r, 0, 0, 0][a:a + n])
        p.i32(spans); p.f32(np.concatenate(values)); size["spectrum" + k] = sum(map(len, values))
    A, w = t["at"], t["aw"]; need(A.shape == w.shape and A.shape[0] == ROWS and A.shape[2] == 4 and (np.diff(A, axis=2) == 1).all() and A.min() >= 0 and A.max() < LAGS, "table of lags"); count, first, value = [], [], []
    for i in range(ROWS): k = [n for n in range(A.shape[1]) if n == 0 or A[i, n, 0] != A[i, n - 1, 0] or (w[i, n] != w[i, n - 1]).any()]; count.append(len(k)); first += A[i, k, 0].tolist(); value.append(w[i, k])       # rows are filled up with their last lag
    p.i32(count); p.i32(first); p.f32(np.concatenate(value)); size["lags"] = len(first)
    i = np.arange(513); e = [(r.nonzero()[0][0], r.nonzero()[0][-1] + 1) for r in t["e"]]; need(len(e) == 8 and all(np.array_equal(r, (i >= a) & (i < b)) for r, (a, b) in zip(t["e"], e)), "table of bands"); p.i32(e)
    i = np.arange(ROWS); h = t["h"][:, 0]; need(len(h) == 15 and all(np.array_equal(r, np.where(i + a < SEMI, i + a, SEMI)) for r, a in zip(t["h"], h)), "table of partials"); p.i32(h)
    need(np.array_equal(t["o"], [np.where((v >= 0) & (v < ROWS), v, ROWS) for v in (i, i - 36, i + 36)]), "table of octaves"); return size


def main(a):
    j = json.load(open(a["export"] + ".json", encoding="utf8")); meta = json.load(open(a["net"], encoding="utf8")); q = j["shape"]; raw = open(a["export"] + ".bin", "rb").read()
    need([q.get(k) for k in ("rows", "channels", "side", "heads", "other", "stem_steps")] == [ROWS, CHANNELS, SIDE, HEADS, HEADS + 1, 3] and len(q["stem"]) == 4, f"shape {q}")
    need(j["heads_ms"] == [90.0, 77.5, 65.0, 52.5, 40.0], f"moments {j['heads_ms']}")
    c, d = q["stem"], q["d"]; need(all(v > 0 and v % 8 == 0 for v in c) and d % 16 == 0, f"widths {c}, {d}")
    size = sum(int(np.prod(s)) for _, s in j["tensors"]); need(len(raw) == 4 * size == 4 * j["weights"], f"{len(raw)} bytes of weights, its tensors have {4 * size}")
    need(hashlib.sha256(raw).hexdigest() == j["sha256"], "the weights' sha256 is another one than in the .json")
    flat = np.frombuffer(raw, "<f4"); W = {}; at = 0
    for k, s in j["tensors"]: n = int(np.prod(s)); W[k] = flat[at:at + n].reshape(s); at += n
    for k, s in {"s0.c.weight": (c[0], CHANNELS, 1, 1), "s1.c.weight": (c[1], c[0], 5, 3), "s2.c.weight": (c[2], c[1], 5, 3), "s3.c.weight": (c[3], c[2], 5, 3), "lin.weight": (d, 23 * c[3] + SIDE, 1), "out.weight": (HEADS * ROWS + HEADS + 1, d, 1), "k1.c.weight": (8, c[0], 5, 3), "k2.weight": (HEADS, 8, 1, 1)}.items(): need(k in W and W[k].shape == s, f"{k} is {W[k].shape if k in W else 'missing'}, not {s}")
    for k in ("jump", "limit", "voice", "offset", "pull"): need(np.isfinite(meta["decoder"][k]), f"{a['net']}: decoder.{k}")
    need(meta["regularBelow"] > 0, f"{a['net']}: regularBelow")

    p = Packer(W); take = p.take; tables = pack_tables(p, dict(np.load(a["export"] + ".features.npz"))); norm = lambda k: (take(k + ".g"), take(k + ".b"))
    def conv(k): [p.f32(take(f"{k}.{v}")) for v in ("c.weight", "c.bias", "n.g", "n.b")]
    for k in ("s0", "s1", "s2", "s3"): conv(k)
    p.dense("lin", order=np.r_[np.arange(23 * c[3]).reshape(c[3], 23).T.ravel(), 23 * c[3] + np.arange(SIDE)])
    for i in range(len(q["dil"])): k = f"tcn.{i}."; p.f32(take(k + "dw.weight")[:, 0]); p.f32(take(k + "dw.bias")); p.dense(k + "a", *norm(k + "n")); p.dense(k + "b")
    o, b, (g, s) = take("out.weight")[:, :, 0], take("out.bias"), norm("norm"); p.f32(o * g); p.f32(b + o @ s); conv("k1"); p.f32(take("k2.weight")); p.f32(take("k2.bias"))
    shape = dict(rows=ROWS, channels=CHANNELS, side=SIDE, heads=HEADS, stem=c, d=d, dil=q["dil"])
    p.file(a["out"], dict(name=meta["name"], kind="pitch", shape=shape, input=INPUT, tables=tables, **{k: v for k, v in meta.items() if k != "name"}, trained=dict(steps=j["step"], sha256=j["sha256"])))


if __name__ == "__main__": main({k: v for k, v in (x[2:].split("=", 1) for x in sys.argv[1:])})
