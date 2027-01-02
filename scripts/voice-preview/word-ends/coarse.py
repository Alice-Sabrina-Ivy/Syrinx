"""coarse.py: UTMOS of every sound, as an alarm for coarse damage only (.8 or more on one sentence). -> <data>/utmos.json, read by count.py table
  python -I coarse.py --data=<folder> --names=now,C9 --judge=<folder of utmos_net.py: score([(x, rate)], device) -> list> [--rate=44100] [--steps=far,half]"""
import json, os, sys, numpy as np; A = dict(a[2:].split("=", 1) for a in sys.argv[1:]); sys.path.insert(0, A["judge"]); import torch; torch.cuda.set_per_process_memory_fraction(.2); from utmos_net import score
D, f, rate = A["data"], A["data"] + "/utmos.json", int(A.get("rate", 48000)); U = json.load(open(f)) if os.path.exists(f) else {}
for s in json.load(open(D + "/list.json")):
    for step, *_ in s["steps"]:
        i = f"{s['id']}.{step}"; todo = [n for n in A["names"].split(",") if n not in U.get(i, {}) and os.path.exists(f"{D}/out/{i}.{n}.f32") and step in A.get("steps", "far,half,press").split(",")]
        if todo: U.setdefault(i, {}).update(zip(todo, map(float, score([(np.fromfile(f"{D}/out/{i}.{n}.f32", "<f4"), rate) for n in todo], "cuda"))))
json.dump(U, open(f, "w")); print(len(U))
