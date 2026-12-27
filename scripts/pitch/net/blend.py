"""blend.py -- a network between networks that were all trained on from the same one, and how much it leans to the higher octave (amendment 16):
  python -I blend.py --out=<pt> --of=<pt>[:<weight>],<pt>[:<weight>],.. [--lean=<nats per octave>]
Between a network and what it became after more training on other sound there are networks that have most of what was learned and little of what was lost: their averaged weights are averaged once more.
--lean: every pitch score gets this much for each octave from 30 Hz up, on the bias of the last layer, so it costs nothing. Where the network is sure it changes nothing; between two octaves that are about even the higher one wins.
Shape and file stay as they are. Only networks with a common start may be blended."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import torch
from common import args
from features import BPO, K


def blend(P, lean=0.):
    """[(checkpoint, weight)] -> checkpoint"""
    W = sum(w for _, w in P); z = P[0][0]; assert all(q["cfg"] == z["cfg"] and q["ema"].keys() == z["ema"].keys() for q, _ in P)
    e = {k: sum(q["ema"][k].double() * w for q, w in P) / W for k in z["ema"]}
    if lean: b = e["out.bias"]; n = (len(b) - 1) // (K + 1); b[:n * K] += lean / BPO * torch.arange(K).repeat(n)
    return dict(cfg=z["cfg"], it=z["it"], ema={k: v.to(z["ema"][k].dtype) for k, v in e.items()})


if __name__ == "__main__":
    a = args(); P = []
    for q in a["of"].split(","): p, _, w = q.rpartition(".pt"); P.append((torch.load(p + ".pt", map_location="cpu", weights_only=True), float(w[1:] or 1)))
    torch.save(blend(P, float(a.get("lean", 0))), a["out"]); print(a["out"], "of", len(P))
