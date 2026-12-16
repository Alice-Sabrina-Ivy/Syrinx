"""style_calib.py -- how much of a known change does the formant measurement of prep_styles.py report? The normal reading is
played 6 % faster / slower (every formant moves by exactly that) and measured the same way. -> <root>/ears/calib.json: share reported per
formant and sex; ref_cal.json: the styles' changes divided by it."""
import json, sys, types
import numpy as np
from scipy.signal import resample
arg = {k: v for k, v in (a[2:].split("=", 1) for a in sys.argv[1:])}; root, wav = arg["root"], arg["wav"]
src = open(__file__.replace("style_calib", "prep_styles"), encoding="utf-8").read(); ns = types.ModuleType("ps"); exec(src[:src.index("for p, sex in SEX.items():")].replace("sys.argv[1:]", f"['--wav={wav}', '--root={root}']"), ns.__dict__)
ref = json.load(open(root + "/ears/ref.json")); got = {"F": [], "M": []}
for x in "FM":
    for p in [q for q in ref if ns.SEX[q] == x][:8]:
        d = {}
        for i in (1, 4):
            y, sr = ns.sf.read(f"{wav}/{p}/rainbow_0{i}_regular.wav"); y = ns.trim(y if y.ndim == 1 else y[:, 0], sr); A = ns.feats(y, sr, x)
            for s in (1.06, 1 / 1.06):
                B = ns.feats(resample(y, round(len(y) / s)), sr, x); j = np.clip(np.round(np.arange(len(A[0])) / s).astype(int), 0, len(B[0]) - 1); k = (A[2] > 0) & (B[2][j] > 0); d.setdefault(s, []).append(np.log(B[1][j[k]] / A[1][k]))
        m = {s: np.nanmedian(np.concatenate(v), 0) for s, v in d.items()}; got[x].append((m[1.06] - m[1 / 1.06]) / (2 * np.log(1.06)))
c = {x: np.median(v, 0).tolist() for x, v in got.items()}; json.dump(c, open(root + "/ears/calib.json", "w")); print("share of a true change reported, F1-F4:", {x: np.round(v, 2).tolist() for x, v in c.items()})
out = {p: {k: dict(st=v["st"], f=(f := (np.array(v["f"]) / np.array(c[ns.SEX[p]])).tolist()), mean=float(np.mean(f[:3])), upper=float(np.mean(f[1:4]))) for k, v in r.items()} for p, r in ref.items()}; json.dump(out, open(root + "/ears/ref_cal.json", "w"))
for k in "HLO": print(k, "corrected F1-F4:", {x: np.round(np.median([out[p][k]["f"] for p in out if ns.SEX[p] == x], 0), 1).tolist() for x in "FM"}, "mean of F1-F3", round(float(np.median([out[p][k]["mean"] for p in out])), 1), "F2-F4", round(float(np.median([out[p][k]["upper"] for p in out])), 1))
