"""look_set.py -- recordings with a laryngograph that the pitch study has used before, as streams for session.mjs: AVID's development speakers and nine people of
OpenNeuro ds005403 that no network was trained on. To see what short stray pieces of the line really are, never to choose or to confirm a rule.
  python -I scripts/line-truth/look_set.py --creak=<lists_real of the creak lists> --egg=<proc-neuro-*.npz of the doubled-voice study> --out=<dir>
-> <out>/rows.json [{ id, file, sex, speaker, group }], <out>/s/<id>.f32 (48 kHz), <out>/s/<id>.truth.npy (Hz per 10 ms, 0 none, NaN undecided), .kind.npy, .closures.npy (s, strength; float32)"""
import glob, json, os, sys
import numpy as np
from scipy.signal import resample_poly
arg = {k: v for k, _, v in (a[2:].partition("=") for a in sys.argv[1:])}; out = arg["out"]; os.makedirs(out + "/s", exist_ok=True); rows = []
SR = 16000


def put(id, x48, truth, kind, t, a, **row):
    p = f"{out}/s/{id}"; x48.astype("<f4").tofile(p + ".f32"); np.save(p + ".truth.npy", np.asarray(truth, np.float32)); np.save(p + ".kind.npy", np.asarray(kind, np.float32)); np.save(p + ".closures.npy", np.c_[t, a].astype(np.float32)); rows.append(dict(id=id, file=p + ".f32", seconds=round(len(x48) / 48000, 2), **row))


for l in ("men_creak", "women_creak", "controls"):
    for r in json.load(open(f"{arg['creak']}/{l}.json", encoding="utf8")):
        if r["split"] != "train" or r["corpus"] != "avid": continue
        b = r["file"][:-4]; q = np.load(b + ".pulses.npy"); put(r["id"], np.fromfile(r["file"], "<f4"), np.load(b + ".cycle.npy"), np.load(b + ".kind.npy"), q[:, 0], q[:, 1], sex=r["sex"], speaker=r["speaker"], group="avid " + r["var"])

SEX = dict(zip([f"{i:02d}" for i in range(1, 33)], "F M M F F F F F M M F M F M F M F F M F M M M F F F M M F M M F".split()))
for s in ("01", "02", "03", "04", "05", "06", "07", "09", "10"):
    z = np.load(f"{arg['egg']}/proc-neuro-{s}.npz"); R = json.loads(str(z["rows"])); w, p, c, K = z["w"].astype(float) / 32000, z["p"], z["c"], z["K"]; at = lambda n: np.r_[0, np.cumsum(z[n])]; W, P, C = at("w_n"), at("p_n"), at("c_n"); rng = np.random.default_rng(int(s)); X, T, KK, TT, A = [], [], [], [], []; n = 0
    # sentences whose laryngograph agrees with Praat wherever both hear a voice (the closures were found, and at the right place); drawn at random
    good = [i for i, r in enumerate(R) if r["both"] > 30 and r["right"] > .85 * r["both"] and r["egg_voiced"] > .75 * r["praat_voiced"] and r["cc"] > .3]
    for i in rng.permutation(good):
        x = w[W[i]:W[i + 1]]; F = len(x) // 160; x = x[:F * 160].copy(); f = np.minimum(1, np.minimum(np.arange(len(x)), np.arange(len(x))[::-1]) / 160); X.append(x * f); T.append(c[C[i]:C[i] + F]); KK.append(K[C[i]:C[i] + F]); q = p[P[i]:P[i + 1]]; q = q[q[:, 0] < F * .01]; TT.append(q[:, 0] + n * .01); A.append(q[:, 1]); n += F
        X.append(np.zeros(160 * 30)); T.append(np.zeros(30)); KK.append(np.zeros(30)); n += 30
        if n > 11000: break
    x = np.concatenate(X); e = np.sqrt(np.convolve(x ** 2, np.ones(480) / 480, "same")[::480]); x = x / np.sqrt(np.mean(e[e > np.percentile(e, 95) * .056] ** 2)) * .05 + rng.normal(0, 10 ** (-72 / 20), len(x)); x = resample_poly(np.r_[np.zeros(SR) + rng.normal(0, 10 ** (-72 / 20), SR), x], 3, 1); x *= min(1, .97 / np.abs(x).max())
    put(f"neuro-{s}", x, np.r_[np.zeros(100), np.concatenate(T)], np.r_[np.zeros(100), np.concatenate(KK)], np.concatenate(TT) + 1, np.concatenate(A), sex=SEX[s], speaker=f"neuro-{s}", group="ds005403 read"); print(s, len(good), n / 100, flush=True)
json.dump(rows, open(out + "/rows.json", "w"), indent=0); print(len(rows), round(sum(r["seconds"] for r in rows) / 60, 1), "min")
