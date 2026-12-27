"""features_fixture.py -- input columns of the study's own front end (net/model.py) for a public clip: tests/resonance-net/fixtures/features.json

  python -I features_fixture.py --net=<the study's net folder> --wav=tests/resonance-lab/fixtures/ls_woman_high.wav --out=<json>"""
import json, sys, wave
import numpy as np, torch
a = {k: v for k, v in (q[2:].split("=", 1) for q in sys.argv[1:])}; sys.path.insert(0, a["net"])
import model
with wave.open(a["wav"]) as q: x = np.frombuffer(q.readframes(q.getnframes()), "<i2").astype(np.float32) / 32768
m = model.Net(ch=(8, 8, 8), d=16, dil=(1,), front="level").eval()
with torch.no_grad(): C = m.front(torch.from_numpy(x.copy())[None])[0].numpy()        # (2, bins, frames)
k = list(range(20, C.shape[2], 60)); r = lambda v: [float(f"{q:.5f}") for q in v]
json.dump(dict(note="scripts/resonance-line/features_fixture.py: the study's front end (PyTorch) on a public clip; column = 10 ms frame, shape = the spectrum's bins, level = the level", audio=a["wav"].split("/")[-1], columns=k, shape=[r(C[0, :, i]) for i in k], level=r([C[1, 0, i] for i in k])), open(a["out"], "w"), separators=(",", ":"))
print(C.shape, len(k))
