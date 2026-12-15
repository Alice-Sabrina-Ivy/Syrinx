"""prep.py -- streams for the edge-drop study (measurements/resonance-edge-drop-2026-12-14.md).

  python -I scripts/resonance/edge/prep.py mn   --src=<AudioMNIST clone>/data  --root=<study dir>
  python -I scripts/resonance/edge/prep.py sc   --src=<speech_commands_v0.02>  --root=<study dir>
  python -I scripts/resonance/edge/prep.py mns  --root=<study dir>   (after mn; needs ffmpeg for afftdn)
  python -I scripts/resonance/edge/prep.py sc2  --src=<speech_commands_v0.02>  --root=<study dir> --exclude=<sc.json>

Writes 48 kHz float32 streams to <root>/streams/ and the lists mn.json, sc.json,
mns.json ({id, sex, set, split, cond, file}). Public data only: AudioMNIST (MIT),
Google Speech Commands v0.02 (CC BY 4.0).
  mn   each speaker says "one two three" over and over (~75 s, takes in a
       seeded random order, 20-120 ms between words, 0.3-0.9 s between rounds)
  sc   the same from each Speech Commands speaker with >= 2 takes of each word;
       sex = "F" when the median F0 is above 165 Hz, else "M" (a pitch group)
  mns  the MN speakers (all women of the split, its first 6 men) through noise
       suppression: sg_N = a hard spectral gate, pink_15 = pink noise at 15 dB
       SNR, afftdn = ffmpeg's FFT denoiser; pink_15 alone is the input of dfn3.mjs
  sc2  the restart-removal study's digits (measurements/resonance-restart-
       removal-prereg-2026-12-14.md): speakers with >= 1 take of each word who
       are not in --exclude, the first 100 by id in each pitch group
Splits: pre-registration, "Data".
"""
import collections, json, os, re, subprocess, sys
import numpy as np, soundfile as sf
from scipy.signal import istft, resample_poly, stft

SR = 48000
WORDS = ["one", "two", "three"]
arg = {k: v for k, v in (a[2:].split("=", 1) for a in sys.argv[2:])}
mode, root, src = sys.argv[1], arg["root"], arg.get("src")
os.makedirs(f"{root}/streams", exist_ok=True)


def save(i, y):
    f = os.path.abspath(f"{root}/streams/{i}.f32").replace("\\", "/")
    np.asarray(y).astype("<f4").tofile(f)
    return f


def split(rows, dev_parity):
    """dev = the 1-based odd (dev_parity 1) or even (0) positions by id within each sex."""
    for s in "FM":
        for n, r in enumerate(sorted((r for r in rows if r["sex"] == s), key=lambda r: r["id"]), 1):
            r["split"] = "dev" if n % 2 == dev_parity else "conf"


def loop(rng, take):
    y, n, i = [np.zeros(SR // 2, np.float32)], 0, 0
    while n < 75 * SR:
        for w in range(3):
            x = take(i, w)
            g = np.zeros(int(rng.uniform(0.02, 0.12) * SR), np.float32)
            y += [x, g]; n += len(x) + len(g)
        g = np.zeros(int(rng.uniform(0.3, 0.9) * SR), np.float32)
        y.append(g); n += len(g); i += 1
    return np.concatenate(y)


if mode == "mn":
    meta = json.load(open(f"{src}/audioMNIST_meta.txt"))
    rows = []
    for spk in sorted(meta):
        rng = np.random.default_rng(int(spk)); reps = rng.permutation(50)
        def take(i, w):
            x, sr = sf.read(f"{src}/{spk}/{w + 1}_{spk}_{reps[i % 50]}.wav", dtype="float32"); assert sr == SR
            return x
        y = loop(rng, take)
        v = y[np.abs(y) > 0]; y = y * (0.05 / np.sqrt(np.mean(v ** 2)))
        pk = np.abs(y).max()
        if pk > 0.98: y *= 0.98 / pk
        y = y + rng.normal(0, 10 ** (-70 / 20), len(y)).astype(np.float32)
        rows.append(dict(id=f"mn{spk}", set="mn", cond="clean", sex="F" if meta[spk]["gender"].lower().startswith("f") else "M", file=save(f"mn{spk}", y)))
    split(rows, 1)
    json.dump(rows, open(f"{root}/mn.json", "w"), indent=0)

elif mode in ("sc", "sc2"):
    def f0(x, sr=16000):
        best = []
        for i in range(0, len(x) - 800, 400):
            s = x[i:i + 800]; s = s - s.mean()
            if np.sum(s * s) < 1e-3: continue
            a = np.correlate(s, s, "full")[799:]; a = a / (a[0] + 1e-12) / (1 - np.arange(800) / 800 + 1e-3)
            l = np.argmax(a[40:214]) + 40
            if a[l] > 0.75: best.append(sr / l)
        return np.median(best) if len(best) >= 5 else None
    def trim(x):
        e = np.convolve(x ** 2, np.ones(400) / 400, "same"); i = np.flatnonzero(e > e.max() * 10 ** -3.5)
        return x[max(0, i[0] - 800):min(len(x), i[-1] + 800)]
    takes = collections.defaultdict(lambda: collections.defaultdict(list))
    for w in WORDS:
        for f in sorted(os.listdir(f"{src}/{w}")):
            m = re.match(r"([0-9a-f]+)_nohash_(\d+)\.wav", f)
            if m: takes[m[1]][w].append(f)
    rows = []
    fresh = mode == "sc2"
    skip = {r["id"][2:] for r in json.load(open(arg["exclude"]))} if fresh else set()
    for k in sorted(k for k in takes if k not in skip and all(len(takes[k][w]) >= (1 if fresh else 2) for w in WORDS)):
        if fresh and min(sum(r["sex"] == g for r in rows) for g in "FM") >= 100: break
        C, fs = [], []
        for w in WORDS:
            c = []
            for f in takes[k][w]:
                x, sr = sf.read(f"{src}/{w}/{f}", dtype="float32"); assert sr == 16000
                if np.abs(x).max() < 0.02: continue
                v = f0(x); fs += [v] if v else []
                c.append(resample_poly(trim(x), 3, 1).astype(np.float32))
            C.append(c)
        if not all(C) or len(fs) < 3: continue
        if fresh and sum(r["sex"] == ("F" if np.median(fs) > 165 else "M") for r in rows) >= 100: continue
        rng = np.random.default_rng(int(k, 16))
        y = loop(rng, lambda i, w: C[w][i % len(C[w])])
        a = y[np.abs(y) > 0.002]; y = y * (0.05 / np.sqrt(np.mean(a ** 2)))
        pk = np.abs(y).max(); y = y * (0.95 / pk) if pk > 0.95 else y
        y = y + rng.normal(0, 10 ** (-75 / 20), len(y)).astype(np.float32)
        F = float(np.median(fs))
        rows.append(dict(id=f"sc{k}", set=mode, cond=mode, sex="F" if F > 165 else "M", f0=F, file=save(f"sc{k}", y)))
    split(rows, 0)
    if fresh:
        for r in rows: r["split"] = "conf"
    json.dump(rows, open(f"{root}/{mode}.json", "w"), indent=0)

elif mode == "mns":
    rows = []
    mn = json.load(open(f"{root}/mn.json"))
    sel = [r for s in ("dev", "conf") for g, n in (("F", 99), ("M", 6)) for r in sorted((r for r in mn if r["split"] == s and r["sex"] == g), key=lambda r: r["id"])[:n]]
    for r in sel:
        x = np.fromfile(r["file"], "<f4").astype(float)
        rms = np.sqrt(np.mean(x[np.abs(x) > 0.002] ** 2))
        for c in ["sg_20", "sg_10", "pink_15+sg_10", "pink_15+ff_afftdn", "pink_15"]:
            rng = np.random.default_rng(int.from_bytes((r["id"] + c).encode(), "little") % 2 ** 32)
            y = x.copy()
            for p in c.split("+"):
                k = p.split("_")
                if k[0] == "pink":
                    W = np.fft.rfft(rng.normal(size=len(y))); f = np.fft.rfftfreq(len(y), 1 / SR); f[0] = f[1]
                    n = np.fft.irfft(W * f ** -0.5 * (f > 30), len(y))
                    y = y + n / np.sqrt(np.mean(n ** 2)) * rms * 10 ** (-float(k[1]) / 20)
                elif k[0] == "sg":  # bins under the threshold are pulled 60 dB down
                    Z = stft(y, SR, nperseg=960, noverlap=720)[2]; m = np.abs(Z); thr = rms * 10 ** (-float(k[1]) / 20) / 8
                    y = istft(Z * np.clip((m - thr) / (m + 1e-12), 0.001, 1), SR, nperseg=960, noverlap=720)[1][:len(x)]
                    y = np.pad(y, (0, len(x) - len(y)))
                elif k[0] == "ff":
                    pk = max(1.0, np.abs(y).max())
                    z = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", "48000", "-ac", "1", "-i", "-", "-af", "afftdn=nr=30:nf=-35:tn=1", "-f", "f32le", "-"],
                                       input=(y / pk).astype("<f4").tobytes(), capture_output=True, check=True).stdout
                    z = np.frombuffer(z, "<f4").astype(float) * pk; y = np.pad(z, (0, max(0, len(y) - len(z))))[:len(y)]
            pk = np.abs(y).max(); y = y * (0.9 / pk) if pk > 0.95 else y
            i = f"{r['id']}~{c}"
            rows.append({**r, "id": i, "speaker": r["id"], "set": "mns", "cond": c, "file": save(i, y)})
    json.dump(rows, open(f"{root}/mns.json", "w"), indent=0)
rows = json.load(open(f"{root}/{mode}.json"))
print(mode, {f"{s}{g}": sum(r["split"] == s and r["sex"] == g for r in rows) for s in ("dev", "conf") for g in "FM"})
