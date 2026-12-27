"""pitch_ref.py -- the Python side of pitch_ref.mjs: what the study's own code (scripts/pitch/net: features.py, net.py, decode.py) makes of the tests' sounds, weights and scores.
  python -I pitch_ref.py tables <study> <out>       the features' tables as pack_pitch.py writes them
  python -I pitch_ref.py run <study> <folder>       job.json there says what to run; the arrays go beside it"""
import json, os, struct, sys
import numpy as np
sys.path[:0] = [sys.argv[2], os.path.dirname(os.path.abspath(__file__))]
import torch
import decode as D
from features import features, tables
from net import Net
from pack_pitch import CHANNELS, HEADS, SIDE, pack_tables
from packing import Packer


def pack(out):
    p = Packer({}); sizes = pack_tables(p, tables()); data = b"".join(p.out); h = json.dumps(dict(note="the pitch network's feature tables (scripts/net-kernel/pitch_ref.mjs)", tables=sizes)).encode()
    open(out, "wb").write(b"SYXNET01" + struct.pack("<II", len(h), len(data)) + h + data)


def network(path):
    """a packed weight file -> the float network with exactly its weights; the norms' gains that were folded in stay there"""
    f = open(path, "rb").read(); n, size = struct.unpack("<II", f[8:16]); head = json.loads(f[16:16 + n]); b = f[16 + n:]; p = Packer({}); pack_tables(p, tables()); at = sum(map(len, p.out)); q = head["shape"]; c, d = q["stem"], q["d"]; W = {}
    assert b[:at] == b"".join(p.out), "the file's tables are not features.py's"

    def get(shape, t="<f4"): nonlocal at; k = int(np.prod(shape)); a = np.frombuffer(b, t, k, at).reshape(shape); at += (k * a.itemsize + 3) // 4 * 4; return a.astype(np.float32)
    def conv(name, i, o, kf, kt):
        for k, s in (("c.weight", (o, i, kf, kt)), ("c.bias", (o,)), ("n.g", (o,)), ("n.b", (o,))): W[f"{name}.{k}"] = get(s)
    def dense(name, i, o): s = get((o, 1)); w = get((o, i), "i1"); W[name + ".weight"] = (s * w)[:, :, None]; W[name + ".bias"] = get((o,))
    conv("s0", CHANNELS, c[0], 1, 1); [conv(f"s{i}", c[i - 1], c[i], 5, 3) for i in (1, 2, 3)]; n = 23 * c[3]; dense("lin", n + SIDE, d)
    w = W["lin.weight"]; W["lin.weight"] = np.concatenate([w[:, :n].reshape(d, 23, c[3]).transpose(0, 2, 1).reshape(d, n, 1), w[:, n:]], 1)      # the file has the rows of the axis outside, the channels inside
    for i in range(len(q["dil"])): k = f"tcn.{i}."; W[k + "dw.weight"] = get((d, 5))[:, None]; W[k + "dw.bias"] = get((d,)); W[k + "n.g"], W[k + "n.b"] = np.ones(d, "f4"), np.zeros(d, "f4"); dense(k + "a", d, 2 * d); dense(k + "b", d, d)
    W["norm.g"], W["norm.b"] = np.ones(d, "f4"), np.zeros(d, "f4"); o = HEADS * 180 + HEADS + 1; W["out.weight"] = get((o, d))[:, :, None]; W["out.bias"] = get((o,)); conv("k1", c[0], 8, 5, 3); W["k2.weight"] = get((HEADS, 8))[:, :, None, None]; W["k2.bias"] = get((HEADS,))
    assert at == size, (at, size); m = Net(d=d, ch=tuple(c), dil=tuple(q["dil"])); m.load_state_dict({k: torch.from_numpy(v.copy()) for k, v in W.items()}); return m.eval()


def run(out):
    J = json.load(open(out + "/job.json")); torch.set_num_threads(2); save = lambda name, a: np.ascontiguousarray(a).tofile(f"{out}/{name}")
    x = np.stack([np.fromfile(f"{out}/{c}", "<f4") for c in J["clips"]])
    with torch.no_grad():
        X, e, _ = features(torch.from_numpy(x)); whole = lambda v: np.rint(v.numpy() * 65535).astype("<u2"); save("map", whole(X[:, :, :, J["mapSteps"]].permute(0, 3, 2, 1))); save("side", whole(e.transpose(1, 2)))
        y = [network(f"{out}/{n}")(X, e).transpose(1, 2).numpy() for n in J["nets"]]
    save("scores", np.stack([v[:, J["scoreSteps"], :900] for v in y]).astype("<f4")); save("others", np.stack([v[:, :, 900:] for v in y]).astype("<f4"))
    v = np.fromfile(out + "/decoder", "<f4").reshape(-1, 5 * 182 + 513); S, M = v[:, :910].reshape(-1, 5, 182), v[:, 910:]; L = np.zeros((len(v), len(J["hum"]), 2)); L[J["humFrom"]:] = J["hum"]
    save("posts", np.stack([D.decode(S, M, L if c.get("veto") else None, D.Config(**c))[:, 2:] for c in J["settings"]]).astype("<f4"))


if __name__ == "__main__": dict(tables=pack, run=run)[sys.argv[1]](sys.argv[3])
