"""unpack.py -- the app's weight file (export.py) back as a checkpoint for the bench, with its int8 weights as they are: does the exported network score the same?

  python -I unpack.py --bin=<file.bin> --out=<pt> [--ckpt=<the float checkpoint>]

What the kernel does beyond this file (layer inputs as int16, stem weights as int16) is far smaller and is seen by kernel-check.mjs. --ckpt prints how far the weights are from the float ones."""
import json, os, struct, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, torch
import pc
from model import LA_0, LB_0, Net


def main():
    a = pc.args(); b = open(a["bin"], "rb").read(); assert b[:8] == b"SYXNET01"; n, size = struct.unpack("<II", b[8:16]); head = json.loads(b[16:16 + n]); data = b[16 + n:]; assert len(data) == size
    s = head["shape"]; second = head["input"].get("second", "level"); g = dict(d=s["d"], ch=tuple(s["stem"]), dil=tuple(s["dil"]), front=second, out=s["outputs"]); m = Net(**g); W = {k: v.clone() for k, v in m.state_dict().items()}; at = 0
    def f32(k, shape=None, by=1.0):
        nonlocal at; shape = shape or W[k].shape; c = int(np.prod(shape)); v = np.frombuffer(data, "<f4", c, at).reshape(shape); at += 4 * c
        if k: W[k] = torch.from_numpy(v * np.float32(by)).reshape(W[k].shape)
        return v
    def dense(k):
        nonlocal at; o, i = W[k + ".weight"].shape[:2]; sc = f32(None, (o,)); q = np.frombuffer(data, "i1", o * i, at).reshape(o, i); at += o * i + -(o * i) % 4; W[k + ".weight"] = torch.from_numpy(q * sc[:, None])[:, :, None]; f32(k + ".bias")
    def plain(k): W[k + ".g"] = torch.ones_like(W[k + ".g"]); W[k + ".b"] = torch.zeros_like(W[k + ".b"])      # gain and shift were folded into the layer after it
    for i in range(len(g["ch"])):
        for k in ("c.weight", "c.bias", "n.g", "n.b"): f32(f"stem.{i}.{k}")
    dense("lin")
    for i in range(len(g["dil"])): f32(f"tcn.{i}.dw.weight"); f32(f"tcn.{i}.dw.bias"); dense(f"tcn.{i}.a"); dense(f"tcn.{i}.b"); plain(f"tcn.{i}.n")
    k = torch.tensor([o["scale"] for o in head["outputs"]], dtype=torch.float32); f32("out.weight"); f32("out.bias"); plain("norm"); assert at == size, "file not read to its end"
    W["out.weight"] /= k[:, None, None]; W["out.bias"] = W["out.bias"] / k - torch.tensor([0., LA_0, LB_0]); m.load_state_dict(W)
    c = torch.load(a["ckpt"], map_location="cpu", weights_only=False) if "ckpt" in a else {}
    if c:
        assert {k: v for k, v in c["cfg"].items()} == {**c["cfg"], **{k: (type(c["cfg"][k])(v) if isinstance(v, tuple) else v) for k, v in g.items()}}, (c["cfg"], g); q = Net(**c["cfg"]); q.load_state_dict(c["ema"]); x = torch.randn(1, 32000) * .05
        with torch.no_grad(): d = (q(x) - m(x)).abs(); print("on noise, float against int8 weights, largest difference of the three outputs:", [round(float(v), 4) for v in d.amax((0, 2))])
    torch.save(dict(cfg=c.get("cfg", g), ema=m.state_dict(), it=head.get("step"), plan=head.get("plan"), log=c.get("log"), arg=c.get("arg")), a["out"]); print("written:", a["out"])


if __name__ == "__main__": main()
