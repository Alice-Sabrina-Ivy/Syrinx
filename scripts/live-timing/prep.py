"""prep.py -- speech streams for the live-timing study (measurements/live-timing-prereg-2026-12-15.md).

  python -I prep.py --split=dev  --libri=<LibriSpeech root with test-clean> --root=<dir>
  python -I prep.py --split=conf --parquet=<shard,shard> --speakers=<SPEAKERS.TXT> --root=<dir>

Per reader: utterances in order with 0.3 s between them until >= 100 s, 48 kHz float32, peak 0.5
(<id>-read.f32), and the same as a very soft voice over room noise (<id>-steep12.f32: the soft-voice
study's steep + room noise 12 dB under the voice, scripts/resonance/faint/prep.py). dev also writes
the jobs file scripts/cue-strip-smoke-wavs.mjs reads. Public data: LibriSpeech (CC BY 4.0).
"""
import glob, io, json, os, sys, zlib
import numpy as np, soundfile as sf, parselmouth
from scipy.signal import resample_poly, stft

arg = {k: v for k, v in (a[2:].split("=", 1) for a in sys.argv[1:])}
root, split, SR = arg["root"], arg["split"], 48000
os.makedirs(f"{root}/streams", exist_ok=True)
EDGES = 800 * np.exp(np.linspace(0, np.log(5000 / 800), 13))


def sexes(path):
    return {p[0]: p[1].lower() for p in ([q.strip() for q in l.split("|")] for l in open(path, encoding="utf-8") if not l.startswith(";"))}


def band_db(y):
    F, T, Z = stft(y, SR, nperseg=1536, noverlap=1056, boundary=None); P = np.abs(Z) ** 2
    return T, np.mean([10 * np.log10(P[(F >= a) & (F < b)].mean(0) + 1e-20) for a, b in zip(EDGES[:-1], EDGES[1:])], 0)


def steep12(y, seed):
    Y = np.fft.rfft(y); f = np.fft.rfftfreq(len(y), 1 / SR)
    y = np.fft.irfft(Y * 10 ** (-15 / 20 * np.log2(np.clip(f, 900, 2700) / 900)), len(y))
    T, B = band_db(y); p = parselmouth.Sound(resample_poly(y, 1, 3), SR // 3).to_pitch_ac(0.01, 75, pitch_ceiling=500)
    on = np.interp(T, p.xs(), (p.selected_array["frequency"] > 0).astype(float)) > 0.5
    g = np.fft.rfftfreq(len(y), 1 / SR); g[0] = g[1]
    n = np.fft.irfft(np.fft.rfft(np.random.default_rng(seed).normal(size=len(y))) * 10 ** (-5 / 20 * np.log2(np.clip(g, 60, 1500) / 1500)), len(y))
    return y + n * 10 ** ((np.median(B[on]) - 12 - np.median(band_db(n)[1])) / 20)


def stream(utts):
    xs, dur = [], 0
    for x in utts:
        xs += [x, np.zeros(4800)]; dur += len(x) / 16000 + 0.3
        if dur >= 100: break
    y = resample_poly(np.concatenate(xs), 3, 1)
    return (0.5 * y / np.abs(y).max()) if dur >= 100 else None


rows, jobs = [], []
def emit(spk, sex, y):
    for cond, z in (("read", y), ("steep12", steep12(y, zlib.crc32(spk.encode())))):
        z = z * min(1, 0.95 / np.abs(z).max()); f = os.path.abspath(f"{root}/streams/{spk}-{cond}.f32").replace("\\", "/")
        z.astype("<f4").tofile(f); rows.append(dict(id=f"{spk}-{cond}", speaker=spk, sex=sex, cond=cond, file=f, dur=len(z) / SR))


if split == "dev":
    sx = sexes(f"{arg['libri']}/SPEAKERS.TXT"); os.makedirs(f"{root}/r1", exist_ok=True)
    for spk in sorted(os.listdir(f"{arg['libri']}/test-clean"), key=int):
        fl = sorted(glob.glob(f"{arg['libri']}/test-clean/{spk}/*/*.flac")); y = stream(sf.read(f)[0] for f in fl)
        if y is None: print("short", spk); continue
        emit(spk, sx[spk], y)
        if spk in ("121", "61"):
            for i, f in enumerate(fl[:25]):
                p = os.path.abspath(f"{root}/r1/{spk}-{i:02d}.f32").replace("\\", "/"); sf.read(f)[0].astype("<f4").tofile(p)
                jobs.append(dict(id=f"{spk}-{i:02d}", speaker=spk, sex=sx[spk], audio=p))
    json.dump(jobs, open(f"{root}/jobs_r1.json", "w"))
else:
    import pyarrow.parquet as pq
    sx, U = sexes(arg["speakers"]), {}
    for p in arg["parquet"].split(","):
        for b in pq.ParquetFile(p).iter_batches(64, columns=["id", "speaker_id", "audio"]):
            for r in b.to_pylist(): U.setdefault(str(r["speaker_id"]), []).append((r["id"], r["audio"]["bytes"]))
    n = {"f": 0, "m": 0}
    for spk in sorted(U, key=int):
        if n[sx[spk]] >= 10: continue
        y = stream(sf.read(io.BytesIO(b))[0] for _, b in sorted(U[spk]))
        if y is None: print("short", spk); continue
        n[sx[spk]] += 1; emit(spk, sx[spk], y)
    print(n)
json.dump(rows, open(f"{root}/streams.json", "w"), indent=0); print(split, len(rows), "streams", sorted({r["speaker"] + r["sex"] for r in rows}))
