"""prep_styles.py -- real voice changes, no rendering: EARS speakers reading the same passage in their normal, a high, a low and a
loud voice (CC BY-NC 4.0: evaluation only, never training, nothing shipped).
  python -I prep_styles.py --wav=<dir> --root=<dir>
-> streams R H L O (one style), RH RL (normal, then the other) and <root>/ears/ref.json: the formant change of each style against
the normal reading, from Praat formants of the same words (dynamic time warping), percent, mean of F1-F4 and each alone.
"""
import glob, json, os, sys
import numpy as np, soundfile as sf, parselmouth
from scipy.fft import dct
from scipy.signal import stft
arg = {k: v for k, v in (a[2:].split("=", 1) for a in sys.argv[1:])}; wav, root = arg["wav"], arg["root"] + "/ears"; os.makedirs(root + "/streams", exist_ok=True)
SEX = json.load(open(wav + "/speakers.json")); ST = dict(R="regular", H="highpitch", L="lowpitch", O="loud"); rows, ref = [], {}


def trim(x, sr): e = np.convolve(x ** 2, np.ones(960) / 960, "same"); i = np.flatnonzero(e > e.max() * 1e-4); return x[max(0, i[0] - 4800):i[-1] + 4800]
def norm(y): return y * 0.05 / np.sqrt(np.mean(y[np.abs(y) > 0.1 * np.sqrt(np.mean(y ** 2))] ** 2))
def save(i, y): pk = np.abs(y).max(); f = os.path.abspath(f"{root}/streams/{i}.f32").replace("\\", "/"); (y * min(1, 0.95 / pk)).astype("<f4").tofile(f); return f


def feats(x, sr, sex):  # 10 ms: cepstrum for the alignment, formants, voicing
    f, t, Z = stft(x, sr, nperseg=1200, noverlap=720); P = np.abs(Z) ** 2; e = np.geomspace(150, 8000, 33); k = (f[:, None] >= e[None, :-1]) & (f[:, None] < e[None, 1:] + 40)
    C = dct(np.log(P.T @ k + 1e-9), norm="ortho")[:, 1:14]; C = (C - C.mean(0)) / (C.std(0) + 1e-6); s = parselmouth.Sound(x, sr)
    F = s.to_formant_burg(0.01, 5, 5500 if sex == "F" else 5000, 0.025, 50); p = s.to_pitch_ac(0.01, 75, pitch_ceiling=600); v = np.array([p.get_value_at_time(q) or 0 for q in t]); v = np.nan_to_num(v)
    return C, np.array([[F.get_value_at_time(n, q) for n in (1, 2, 3, 4)] for q in t]), v


def dtw(A, B):  # by anti-diagonals
    n, m = len(A), len(B); D = np.sqrt(((A[:, None] - B[None]) ** 2).sum(2)); G = np.full((n + 1, m + 1), np.inf); G[0, 0] = 0
    for d in range(2, n + m + 1): i = np.arange(max(1, d - m), min(n, d - 1) + 1); j = d - i; G[i, j] = D[i - 1, j - 1] + np.minimum(np.minimum(G[i - 1, j], G[i, j - 1]) , G[i - 1, j - 1])
    i, j, P = n, m, []
    while i > 0 and j > 0: P.append((i - 1, j - 1)); k = int(np.argmin([G[i - 1, j - 1], G[i - 1, j], G[i, j - 1]])); i, j = (i - 1, j - 1) if k == 0 else (i - 1, j) if k == 1 else (i, j - 1)
    return np.array(P)


for p, sex in SEX.items():
    S = {}
    for k, st in ST.items():
        fs = sorted(glob.glob(f"{wav}/{p}/rainbow_*_{st}.wav")); S[k] = []
        for f in fs: x, sr = sf.read(f); x = x if x.ndim == 1 else x[:, 0]; assert sr == 48000; S[k].append(trim(x, sr))
    if any(len(v) != 8 for v in S.values()): print("skip", p, {k: len(v) for k, v in S.items()}); continue
    X = {k: norm(np.concatenate(v)) for k, v in S.items()}; FE = {k: [feats(x, 48000, sex) for x in v] for k, v in S.items()}; ref[p] = {}
    for k in "HLO":
        d, f0 = [], []
        for a, b in zip(FE["R"], FE[k]):
            for i, j in dtw(a[0], b[0]):
                if a[2][i] > 0 and b[2][j] > 0: d.append(np.log(b[1][j] / a[1][i])); f0.append(12 * np.log2(b[2][j] / a[2][i]))
        d = 100 * np.nanmedian(np.array(d), 0); ref[p][k] = dict(mean=float(np.mean(d)), f=[float(v) for v in d], st=float(np.median(f0)), n=len(f0))
    X |= {"RH": np.concatenate([X["R"], X["H"]]), "RL": np.concatenate([X["R"], X["L"]])}
    rows += [dict(id=f"ears{p}-{k}", split="ears", sex=sex, speaker=p, var=k, at=len(X["R"]) / 48000, file=save(f"ears{p}-{k}", x)) for k, x in X.items()]
    print(p, sex, {k: (round(v["mean"], 1), round(v["st"], 1)) for k, v in ref[p].items()}, flush=True)
json.dump(rows, open(root + "/ears.json", "w"), indent=0); json.dump(ref, open(root + "/ref.json", "w"), indent=0); print("rows", len(rows))
