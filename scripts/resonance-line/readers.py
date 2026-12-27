"""readers.py -- streams for the rules of the resonance row (measurements/resonance-row-prereg-2026-12-22.md), in the form of voice-rules/sets.py

  python -I readers.py --out=<dir> --sets=fresh,fresh-swap,video --parquet=<LibriSpeech shards, comma separated> --speakers=<SPEAKERS.TXT>
  python -I readers.py --out=<dir> --sets=turns --bench=<net-bench folder with steady.json, steady.i16>

fresh        every reader of the shards, 90 s unchanged
fresh-swap   the same reader in two voices: 22 s, 20 s, 20 s, formants exactly 12 % apart and the pitch 1.8 times (WORLD), 0.4 s between them
video        ten women and ten men of them: 22 s of the reader, 35 s of a video (a reader of the other sex, 10, 14 or 18 dB softer; or nothing), 23 s of the reader, 1 s between them
turns        the 80 readers of the bench's `steady`, eleven turns of 7 s (unchanged, +12, unchanged, -12, unchanged, ... %), pauses of 0.5, 1, 2, 4 and 8 s in turn between them
--name=<prefix> instead of "fresh". An ordinary voice at -30 dBFS over a room at -60. -> <out>/s/<id>.f32 (48 kHz), <id>.ref.npy (empty: no pitch truth), <out>/<set>.0.json"""
import io, json, os, sys, zlib
import numpy as np, soundfile as sf
from scipy.signal import resample_poly

SR, F = 48000, 16000
arg = {k: v for k, v in (a[2:].split("=", 1) for a in sys.argv[1:])}; OUT = arg["out"].rstrip("/"); NAME = arg.get("name", "fresh"); os.makedirs(OUT + "/s", exist_ok=True)
loud = lambda x: 10 * np.log10(np.mean(x[np.abs(x) > 0.1 * np.sqrt(np.mean(x ** 2))] ** 2) + 1e-20)
level = lambda x: x * 10 ** ((-30 - loud(x)) / 20)
still = lambda s: np.zeros(int(s * F))


def edges(x, n=160): x = x.copy(); x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n); return x


def save(i, x, rows, **more):
    y = resample_poly(x, 3, 1); f = np.fft.rfftfreq(len(y), 1 / SR); r = np.fft.irfft(np.fft.rfft(np.random.default_rng(zlib.crc32(i.encode())).normal(size=len(y))) * (np.clip(f, 60, 1500) / 1500) ** -0.83, len(y))
    y = np.clip(y + r * 10 ** -3 / np.sqrt(np.mean(r ** 2)), -1, 1); p = f"{OUT}/s/{i}"; y.astype("<f4").tofile(p + ".f32"); np.save(p + ".ref.npy", np.zeros(0, np.float32))
    rows.append(dict(id=i, file=p + ".f32", ref=p + ".ref.npy", sec=round(len(y) / SR, 3), **more))


def readers(need):
    import pyarrow.parquet as pq
    sex = {p[0]: p[1] for p in ([q.strip() for q in l.split("|")] for l in open(arg["speakers"], encoding="utf-8") if not l.startswith(";"))}; X = {}
    for f in arg["parquet"].split(","):
        P = pq.ParquetFile(f)
        for g in range(P.num_row_groups):
            for r in P.read_row_group(g, columns=["speaker_id", "audio"]).to_pylist():
                L = X.setdefault(str(r["speaker_id"]), [])
                if sum(map(len, L)) < need * F: x, sr = sf.read(io.BytesIO(r["audio"]["bytes"])); assert sr == F; L.append(x)
    return [(k, sex[k], np.concatenate(X[k])) for k in sorted(X, key=int)]


def two_voices(x, sex):
    """a deep and a light voice of one reader: the reader's own is the deep one for a man, the light one for a woman"""
    import pyworld as pw
    f0, t = pw.dio(x, F, f0_floor=55, f0_ceil=420); f0 = pw.stonemask(x, f0, t, F); sp, ap = np.log(pw.cheaptrick(x, f0, t, F, f0_floor=71)), pw.d4c(x, f0, t, F); K = sp.shape[1]; out, turns, at, n = [], [], 0, 0
    for k, s in enumerate((22, 20, 20)):
        p, d = [(1, 0), (1.8, .12)][k % 2] if sex == "M" else [(1 / 1.8, -.12), (1, 0)][k % 2]
        q = np.clip(np.arange(K) / np.exp(d), 0, K - 1); i = np.minimum(q.astype(int), K - 2); w = q - i; a, z = int(at * 200), int((at + s) * 200); at += s; warp = lambda M: M[a:z][:, i] * (1 - w) + M[a:z][:, i + 1] * w
        y = level(edges(pw.synthesize(f0[a:z] * p, np.ascontiguousarray(np.exp(warp(sp))), np.ascontiguousarray(np.clip(warp(ap), 0, 1)), F))); turns.append(["B" if k % 2 else "A", n / F, (n + len(y)) / F]); out += [y, still(.4)]; n += len(y) + int(.4 * F)
    return np.concatenate(out), turns


sets = arg["sets"].split(",")
if any(s.startswith("fresh") or s == "video" for s in sets):
    R = readers(120)
    for s in sets:
        rows = []
        for i, sex, x in R:
            if s == "video":
                mine, others = ([r for r in R if (r[1] == sex) == same] for same in (True, False)); k = [r[0] for r in mine].index(i)
                if k < 10:
                    y, v = level(x[:45 * F]), level(others[k % len(others)][2][-35 * F:])
                    for down in (None, 10, 14, 18): save(f"video{down or 'none'}-{i}", np.concatenate([y[:22 * F], still(1), v * (0 if down is None else 10 ** (-down / 20)), still(1), y[22 * F:]]), rows, sex=sex, speaker=i, group=s, gain=down and -down, turns=[["user", 0, 22], ["video", 23, 58], ["user", 59, 82]])
            elif s == "fresh": save(f"{NAME}-{i}", level(x[:90 * F]), rows, sex=sex, speaker=i, group=NAME)
            elif len(x) >= 62.5 * F: y, T = two_voices(x[-int(62.5 * F):], sex); save(f"{NAME}-swap-{i}", y, rows, sex=sex, speaker=i, group=NAME, turns=T)
        json.dump(rows, open(f"{OUT}/{s.replace('fresh', NAME)}.0.json", "w")); print(s, len(rows), {q: sum(r["sex"] == q for r in rows) for q in "FM"}, "seconds", round(sum(r["sec"] for r in rows)), flush=True)
if "turns" in sets:
    B = json.load(open(arg["bench"] + "/steady.json")); by = {r["id"]: r for r in B}; fd = open(arg["bench"] + "/steady.i16", "rb"); rows = []; PAUSES = (.5, 1, 2, 4, 8)
    def cut(i, a, s): r = by[i]; fd.seek(2 * (r["start"] + int(a * F))); return np.frombuffer(fd.read(2 * int(s * F)), "<i2").astype(float) / 32767
    for k, v in enumerate(sorted({r["voice"] for r in B})):
        g = 10 ** ((-30 - loud(cut(f"{v}-L", 0, 89)))/ 20); out, T, n, at = [still(.5)], [], .5, {}
        for j, kind in enumerate(("L", "U12", "L", "D12", "L", "L", "U12", "L", "D12", "L", "L")):
            pause = PAUSES[(j - 1 + k) % 5] if j else None
            if j: out.append(still(pause)); n += pause
            a = at.get(kind, 2 if kind == "L" else 24.5); at[kind] = a + 7.5; out.append(edges(cut(f"{v}-{kind}", a, 7) * g)); T.append(dict(kind=kind, change=by[f"{v}-{kind}"]["steps"][-1][1] if kind != "L" else 0, start=n, end=n + 7, pause=pause)); n += 7
        save(f"turns-{v}", np.concatenate(out + [still(.5)]), rows, sex=by[f"{v}-L"]["sex"], speaker=v, group="turns", turns=T)
    json.dump(rows, open(f"{OUT}/turns.0.json", "w")); print("turns", len(rows), "seconds", round(sum(r["sec"] for r in rows)))
