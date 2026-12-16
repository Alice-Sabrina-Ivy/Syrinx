"""prep_cheat.py -- can a learned readout see the formant change in the recording instead of the voice? Streams for score.py:
  ears  clean studio recordings of another corpus (EARS, normal reading; never trained on), changed the same way
  bed   dev readers, the change made first and then every pause and weak moment covered by fresh steady noise (25 dB under the
        voice), so hum, hiss and codec traces that moved with the voice are hidden
  gap   dev readers, the voice never changes: only the background between words does, at 24 s (must read 0)
  vox   the opposite: only the voice changes, the background between words stays (must read in full)
  python -I prep_cheat.py --root=<dir> --wav=<ears wav dir>
-> <root>/<list>/<list>.json for lists cears, bed, gap, vox (48 s streams as prep.py's: L U12 D12 U6 D6 ...)
"""
import glob, json, os, sys, zlib
import numpy as np, soundfile as sf, parselmouth
from parselmouth.praat import call
from scipy.signal import resample_poly
arg = {k: v for k, v in (a[2:].split("=", 1) for a in sys.argv[1:])}; root, wav = arg["root"], arg["wav"]; SR = 48000


def norm(y): return y * 0.05 / np.sqrt(np.mean(y[np.abs(y) > 0.1 * np.sqrt(np.mean(y ** 2))] ** 2))
def gender(x, sr, r): return call(parselmouth.Sound(x, sr), "Change gender", 75, 600, r, 0, 1, 1).values[0][:len(x)]
def join(a, b, at): n = min(len(a), len(b)); w = np.clip((np.arange(n) - at) / 480 + 0.5, 0, 1); return a[:n] * (1 - w) + b[:n] * w
def trim(x): e = np.convolve(x ** 2, np.ones(960) / 960, "same"); i = np.flatnonzero(e > e.max() * 1e-4); return x[max(0, i[0] - 4800):i[-1] + 4800]
def bed(y, seed, db=-25):
    f = np.fft.rfftfreq(len(y), 1 / SR); z = np.fft.irfft(np.fft.rfft(np.random.default_rng(seed).normal(size=len(y))) * 10 ** (-5 * np.log2(np.clip(f, 60, 1500) / 1500) / 20), len(y))
    return y + z / np.sqrt(np.mean(z ** 2)) * 0.05 * 10 ** (db / 20)
def put(lst, rows, s, sex, k, y):
    pk = np.abs(y).max(); f = os.path.abspath(f"{root}/{lst}/streams/{lst}{s}-{k}.f32").replace("\\", "/"); (y * min(1, 0.95 / pk)).astype("<f4").tofile(f); rows.append(dict(id=f"{lst}{s}-{k}", split=lst, sex=sex, speaker=s, var=k, file=f))
R = {"U12": 1.12, "D12": 1 / 1.12, "U6": 1.06, "D6": 1 / 1.06}
for l in ("cears", "bed", "gap", "vox"): os.makedirs(f"{root}/{l}/streams", exist_ok=True)
rows = []; SEX = json.load(open(wav + "/speakers.json"))
for p, sex in SEX.items():
    fs = [f"{wav}/{p}/rainbow_{i:02d}_regular.wav" for i in range(1, 9)]
    if not all(map(os.path.exists, fs)): continue
    S = [trim(x if x.ndim == 1 else x[:, 0]) for x in (sf.read(f)[0] for f in fs)]; y = resample_poly(np.concatenate(S), 1, 3); at = sum(map(len, S[:4])) ; sr = 16000
    N = norm(resample_poly(gender(y, sr, 1.0), 3, 1)); n = 24 * SR
    def two(A, B): # the same passage before and after, 24 s each (repeated to length)
        t = lambda z: np.resize(z, n); return np.concatenate([t(A), t(B)])
    for k, r in R.items(): put("cears", rows, p, sex, k, two(N, norm(resample_poly(gender(y, sr, r), 3, 1))))
    put("cears", rows, p, sex, "L", np.resize(N, 90 * SR))
json.dump(rows, open(f"{root}/cears/cears.json", "w"), indent=0); print("cears", len(rows), flush=True)
B, G, X = [], [], []
for r in json.load(open(f"{root}/dev/dev.json")):
    s, y = r["speaker"], None
    if r["var"] in ("L", "U12", "D12", "U6", "D6"): y = np.fromfile(r["file"], "<f4").astype(float); put("bed", B, s, r["sex"], r["var"], bed(y, zlib.crc32(r["id"].encode())))
    if r["var"] != "L": continue
    b = resample_poly(y[:48 * SR], 1, 3); N = resample_poly(gender(b, 16000, 1.0), 3, 1); n = len(N); late = np.arange(n) >= 24 * SR
    e = np.sqrt(np.convolve(N ** 2, np.ones(1440) / 1440, "same")); q = np.convolve((e < np.percentile(e, 95) * 10 ** (-32 / 20)).astype(float), np.ones(480) / 480, "same")
    for k, f in (("U12", 1.12), ("D12", 1 / 1.12)):
        V = resample_poly(gender(b, 16000, f), 3, 1)[:n]; put("gap", G, s, r["sex"], k, np.where(late, N * (1 - q) + V * q, N)); put("vox", X, s, r["sex"], k, np.where(late, V * (1 - q) + N * q, N))
for l, Q in (("bed", B), ("gap", G), ("vox", X)): json.dump(Q, open(f"{root}/{l}/{l}.json", "w"), indent=0); print(l, len(Q))
