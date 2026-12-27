"""prep.py -- test streams for measurements/resonance-desktop-prereg-2026-12-15.md.

  python -I prep.py --parquet=<glob,...> --speakers=<SPEAKERS.TXT> --split=dev|conf --n=20 --root=<dir> [--shard=i/n]

Per reader: L (90 s unchanged), steps at 24 s of 48 s (Praat: U12 D12 U6 D6, WORLD: U12w D12w), L's first 45 s soft /
steep / r12 / steep6 (the conditions of scripts/resonance/faint/prep.py) and at +/-4 semitones (Praat, formants kept).
-> <root>/streams/<id>.f32 (48 kHz), <root>/<split>.json. Public data: LibriSpeech (CC BY 4.0).
"""
import glob, io, json, os, sys, zlib
import numpy as np, soundfile as sf, parselmouth, pyworld as pw, pyarrow.parquet as pq
from parselmouth.praat import call
from scipy.signal import resample_poly, stft

SR = 48000
arg = {k: v for k, v in (a[2:].split("=", 1) for a in sys.argv[1:])}
root, split, n_per = arg["root"], arg["split"], int(arg.get("n", 20)); si, sn = map(int, arg.get("shard", "0/1").split("/"))
os.makedirs(f"{root}/streams", exist_ok=True)
EDGES = 800 * np.exp(np.linspace(0, np.log(5000 / 800), 13))


def norm(y): return y * 0.05 / np.sqrt(np.mean(y[np.abs(y) > 0.1 * np.sqrt(np.mean(y ** 2))] ** 2))
def up(x): return resample_poly(x, 3, 1)


def save(i, y):
    pk = np.abs(y).max(); y = y * (0.95 / pk) if pk > 0.95 else y
    f = os.path.abspath(f"{root}/streams/{i}.f32").replace("\\", "/"); np.asarray(y).astype("<f4").tofile(f); return f


def band_db(y):
    F, T, Z = stft(y, SR, nperseg=1536, noverlap=1056, boundary=None); P = np.abs(Z) ** 2
    return T, np.mean([10 * np.log10(P[(F >= a) & (F < b)].mean(0) + 1e-20) for a, b in zip(EDGES[:-1], EDGES[1:])], 0)


def filt(y, g):
    f = np.fft.rfftfreq(len(y), 1 / SR); return np.fft.irfft(np.fft.rfft(y) * 10 ** (g(f) / 20), len(y))


soft = lambda y: filt(y, lambda f: -6 * np.log2(np.maximum(f, 1000) / 1000))
steep = lambda y: filt(y, lambda f: -15 * np.log2(np.clip(f, 900, 2700) / 900))


def over_noise(y, snr, seed):
    T, B = band_db(y); p = parselmouth.Sound(resample_poly(y, 1, 3), SR // 3).to_pitch_ac(0.01, 75, pitch_ceiling=500)
    on = np.interp(T, p.xs(), (p.selected_array["frequency"] > 0).astype(float)) > 0.5
    n = filt(np.random.default_rng(seed).normal(size=len(y)), lambda f: -5 * np.log2(np.clip(f, 60, 1500) / 1500))
    return y + n * 10 ** ((np.median(B[on]) - snr - np.median(band_db(n)[1])) / 20)


def gender(x, sr, r, st=0.0):
    s = parselmouth.Sound(x, sr); m = 0
    if st: m = call(s.to_pitch_ac(0.01, 75, pitch_ceiling=600), "Get quantile", 0, 0, 0.5, "Hertz") * 2 ** (st / 12)
    return call(s, "Change gender", 75, 600, r, m, 1, 1).values[0][:len(x)]


def world(x, sr, r):
    f0, t = pw.harvest(x, sr, f0_floor=70, f0_ceil=500); sp = pw.cheaptrick(x, f0, t, sr); ap = pw.d4c(x, f0, t, sr); k = np.arange(sp.shape[1])
    w = lambda A: np.stack([np.interp(k / r, k, a) for a in A]); return pw.synthesize(f0, np.exp(w(np.log(sp))), np.clip(w(ap), 0, 1), sr)[:len(x)]


def join(a, b, at):
    n = min(len(a), len(b)); w = np.clip((np.arange(n) - at) / 480 + 0.5, 0, 1); return a[:n] * (1 - w) + b[:n] * w


sexes = {p[0]: p[1] for p in ([q.strip() for q in l.split("|")] for l in open(arg["speakers"], encoding="utf-8") if not l.startswith(";"))}
U = {}
for f in sorted(g for p in arg["parquet"].split(",") for g in glob.glob(p)):
    for b in pq.ParquetFile(f).iter_batches(200, columns=["audio", "speaker_id", "id"]):
        for a, s, i in zip(b["audio"].to_pylist(), b["speaker_id"].to_pylist(), b["id"].to_pylist()): U.setdefault(str(s), []).append((i, a["bytes"]))
pick = [s for x in "FM" for s in [k for k in sorted(U, key=int) if sexes[k] == x and sum(len(b) for _, b in U[k]) > 5.5e6 * 0.5][:n_per]]
rows = []
for s in pick[si::sn]:
    xs, dur = [], 0
    for i, b in sorted(U[s]):
        x, sr = sf.read(io.BytesIO(b)); assert sr == 16000; xs.append(x); dur += len(x) / sr
        if dur >= 140: break
    if dur < 139: print("short", s, dur); continue
    x = np.concatenate(xs); L, B = x[:90 * sr], x[90 * sr:138 * sr]; at = 24 * SR; H = norm(up(L)); h = H[:45 * SR]; R = {}
    N = norm(up(gender(B, sr, 1.0))); V = {f"U{p}": gender(B, sr, 1 + p / 100) for p in (6, 12)} | {f"D{p}": gender(B, sr, 1 / (1 + p / 100)) for p in (6, 12)}
    for k, v in V.items(): R[k] = join(N, norm(up(v)), at)
    W = norm(up(world(B, sr, 1.0)))
    for k, r in (("U12w", 1.12), ("D12w", 1 / 1.12)): R[k] = join(W, norm(up(world(B, sr, r))), at)
    R |= {"L": H, "soft": norm(soft(h)), "steep": norm(steep(h)), "r12": norm(over_noise(h, 12, zlib.crc32(s.encode()))), "steep6": norm(over_noise(steep(h), 6, zlib.crc32(s.encode()) + 1))}
    for k, st in (("Pp4", 4), ("Pm4", -4), ("P0", 0)): R[k] = norm(up(gender(L[:45 * sr], sr, 1.0, st)))
    rows += [dict(id=f"{split}{s}-{k}", split=split, sex=sexes[s], speaker=s, var=k, file=save(f"{split}{s}-{k}", y)) for k, y in R.items()]
    print(s, sexes[s], flush=True)
json.dump(rows, open(f"{root}/{split}.{si}.json", "w"), indent=0); print("rows", len(rows))
