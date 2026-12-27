"""pack.py -- a trained resonance network as the app's weight file. scripts/resonance/net/export.py calls it.
  python -I pack.py --ckpt=<pt> --net=<name>.json --out=<file.bin>

--net   what belongs to these weights besides the numbers: name, input (how the columns are made), outputs (with the factor the network puts on each),
        calibration, training data. It goes into the file's header.
The file is packing.py's, data in net.c's order: per stem
convolution weights [out][in][5][3], bias, norm gain, norm bias; first dense layer; per block depthwise weights [d][5], bias, two dense layers; output weights
[outputs][d], bias. A dense layer = scale per output, int8 weights [out][in] padded to 4 bytes, bias. The gain and bias of the norm before a dense or the output layer, and
the outputs' factors, are folded in. The output layer stays in float. Prints the size and sha256 for the app's model entry."""
import json, os, sys
import numpy as np, torch

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from packing import Packer
arg = {k: v for k, v in (a[2:].split("=", 1) for a in sys.argv[1:])}
c = torch.load(arg["ckpt"], map_location="cpu", weights_only=False); g = c["cfg"]; meta = json.load(open(arg["net"], encoding="utf8"))
if g.get("mem"): sys.exit("a network with a recurrent layer is not supported")
p = Packer({k: v.numpy() for k, v in c["ema"].items() if not k.startswith("front.")})
for i in range(len(g["ch"])):
    for k in ("c.weight", "c.bias", "n.g", "n.b"): p.f32(p.take(f"stem.{i}.{k}"))
p.dense("lin")
for i in range(len(g["dil"])):
    t = f"tcn.{i}."; p.f32(p.take(t + "dw.weight")[:, 0]); p.f32(p.take(t + "dw.bias")); p.dense(t + "a", p.take(t + "n.g"), p.take(t + "n.b")); p.dense(t + "b")
o, b = p.take("out.weight")[:, :, 0], p.take("out.bias"); factor = np.array([q["scale"] for q in meta["outputs"]])
if len(factor) != len(b): sys.exit(f"the network has {len(b)} outputs, {arg['net']} names {len(factor)}")
b = (b + o @ p.take("norm.b")) * factor; p.f32(o * p.take("norm.g") * factor[:, None]); p.f32(b)
shape = dict(bins=meta["input"]["bins"], channels=p.W["stem.0.c.weight"].shape[1], stem=list(g["ch"]), d=g["d"], dil=list(g["dil"]), outputs=len(b))
p.file(arg["out"], dict(name=meta["name"], shape=shape, **{k: v for k, v in meta.items() if k != "name"}))
