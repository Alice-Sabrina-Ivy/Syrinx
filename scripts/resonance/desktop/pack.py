"""pack.py -- training speech for the learned candidates: SEC seconds per reader (LibriSpeech train-clean-100 / -360, CC BY 4.0).
  python -I pack.py --data=<dir with the parquet shards> --speakers=<SPEAKERS.TXT> --out=<dir> [--sec=210]
-> <out>/train.i16.npy (readers x samples, 16 kHz int16, each reader at the same level), <out>/train.json
"""
import glob, io, json, random, sys
import numpy as np, soundfile as sf, pyarrow.parquet as pq
arg = {k: v for k, v in (a[2:].split("=", 1) for a in sys.argv[1:])}
SEC = int(arg.get("sec", 210)); SR = 16000; rng = random.Random(1)
sexes = {p[0]: p[1] for p in ([q.strip() for q in l.split("|")] for l in open(arg["speakers"], encoding="utf-8") if not l.startswith(";"))}
files = sorted(glob.glob(arg["data"] + "/train.clean.*.parquet")); at = {}
for fi, f in enumerate(files):
    p = pq.ParquetFile(f)
    for g in range(p.num_row_groups):
        for r, s in enumerate(p.read_row_group(g, columns=["speaker_id"])["speaker_id"].to_pylist()): at.setdefault(s, []).append((fi, g, r))
spk = sorted(at); want = {}
for s in spk:
    L = at[s][:]; rng.shuffle(L)
    for k, (fi, g, r) in enumerate(L[:36]): want.setdefault((fi, g), []).append((r, s, k))   # ~12 s each: more than enough
print(len(spk), "readers", len(files), "shards", flush=True)
X = np.lib.format.open_memmap(arg["out"] + "/train.i16.npy", "w+", np.int16, (len(spk), SEC * SR)); fill = dict.fromkeys(spk, 0); row = {s: i for i, s in enumerate(spk)}
for n, (fi, g) in enumerate(sorted(want)):
    au = pq.ParquetFile(files[fi]).read_row_group(g, columns=["audio"])["audio"]
    for r, s, _ in want[(fi, g)]:
        if fill[s] >= SEC * SR: continue
        x, sr = sf.read(io.BytesIO(au[r].as_py()["bytes"])); assert sr == SR
        x = x * 0.05 / max(1e-4, np.sqrt(np.mean(x[np.abs(x) > 0.1 * np.sqrt(np.mean(x ** 2))] ** 2))); x = x[:SEC * SR - fill[s]]
        X[row[s], fill[s]:fill[s] + len(x)] = np.clip(x * 32767, -32767, 32767).astype(np.int16); fill[s] += len(x)
    if n % 200 == 0: print(n, len(want), flush=True)
keep = [s for s in spk if fill[s] >= 60 * SR]
json.dump([dict(row=row[s], speaker=str(s), sex=sexes[str(s)], n=fill[s]) for s in keep], open(arg["out"] + "/train.json", "w"))
print("kept", len(keep), "full", sum(v >= SEC * SR for v in fill.values()), {x: sum(sexes[str(s)] == x for s in keep) for x in "FM"})
