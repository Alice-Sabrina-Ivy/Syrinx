"""run_pn.py -- candidate PN: the Resonance lab's neural readout (src/resonance-lab/pnml.js: the voice model's embedding and a
linear head) over the streams of prep.py, averaged over several half-lives. Voicing from ../edge/pitch.mjs.
  python -I run_pn.py --root=<dir> --list=dev --model=<model_quantized.onnx> --head=<pnml_head.json> [--hop=0.3 --shard=i/n]
The head was fitted on LibriSpeech dev-clean, the dev readers of this study.
"""
import json, os, sys
import numpy as np, onnx, onnxruntime as ort
from onnx import helper, TensorProto
from scipy.signal import resample_poly
arg = {k: v for k, v in (a[2:].split("=", 1) for a in sys.argv[1:])}; root, lst, hop = arg["root"], arg["list"], float(arg.get("hop", 0.3)); si, sn = map(int, arg.get("shard", "0/1").split("/"))
m = onnx.load(arg["model"]); m.graph.output.append(helper.make_tensor_value_info("relu_33", TensorProto.FLOAT, None)); o = ort.SessionOptions(); o.intra_op_num_threads = 1
S = ort.InferenceSession(m.SerializeToString(), o, providers=["CPUExecutionProvider"]); inp = S.get_inputs()[0].name; h = json.load(open(arg["head"])); w, b = np.array(h["w"], np.float32), h["b"]; HL = [0.2, 0.5, 0.8, 1.2, 2, 3, 5]
rows = json.load(open(f"{root}/{lst}/{lst}.json"))[si::sn]; out = []
for n, r in enumerate(rows):
    x = resample_poly(np.fromfile(r["file"], "<f4"), 1, 3).astype(np.float32); x = np.concatenate([np.zeros(12000, np.float32), x])
    v = np.array(sorted(p[2] for c in json.load(open(f"{root}/{lst}/pitch/{r['id']}.json"))["byChunk"] for p in c if p[0] and p[3] != 0)); T, U = [], {f"{q:g}": [] for q in HL}; acc = {q: [0.0, 0.0] for q in HL}
    for k in range(1, int((len(x) - 12000) / 16000 / hop) + 1):
        te = k * hop; i = np.searchsorted(v, te, "right") - 1; ok = i >= 0 and v[i] > te - 0.5
        s = float(S.run(["relu_33"], {inp: x[round(te * 16000):round(te * 16000) + 12000][None]})[0][0] @ w + b) if ok else 0.0; T.append(round(te, 2))
        for q in HL: d = 0.5 ** (hop / q); a = acc[q]; a[0] = a[0] * d + ok * s; a[1] = a[1] * d + ok; U[f"{q:g}"].append(round(100 * a[0] / a[1], 3) if a[1] > 1e-3 else None)
    out.append(json.dumps(dict(id=r["id"], t=T, u=U)))
    if n % 40 == 0: print(n, len(rows), flush=True)
os.makedirs(f"{root}/{lst}/out", exist_ok=True); open(f"{root}/{lst}/out/PN-{lst}-{si}.jsonl", "w").write("\n".join(out) + "\n"); print("DONE", len(out))
