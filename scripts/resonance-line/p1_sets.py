"""p1_sets.py -- the voices of measurements/resonance-p1-prereg-2026-12-22.md, in the form of the study's bench (steady.mjs --bench)

  python -I p1_sets.py readers --out=<dir> --name=choice --n=36 --parquet=<LibriSpeech train-other-500 shards, comma separated> --speakers=<SPEAKERS.TXT> [--not=<JSON list of speaker numbers: used already>]
  python -I p1_sets.py homes   --out=<dir> --name=choice --coswara=<folder of the unpacked days> --meta=<combined_data.csv> --labels=<annotations>

readers  <name>-readers: starts (ten pieces of 5 s, 2 to 4 s of pause between them), still (90 s), steps-6 / steps-12 (20, 22, 22 s, the middle one 6 or 12 % away), turns-0 / -6 / -12 (20 s, then six turns of 5 s)
homes    <name>-homes: per person counting; per vowel held, sung (an octave up and down in steps, vibrato), after / late (counting, 2.5 / 10 s of pause, the vowel); kept (counting, .3 s, the vowel). Everybody is drawn once, by lot: "choice" 34 women and 34 men, "last" 24 and 24 others
An ordinary voice at -30 dBFS over a room at -60. -> <out>/<name>-<kind>.i16 (16 kHz), .json: rows { id, voice, sex, kind, start, n, parts: [[name, from s, to s, percent], ...] }"""
import csv, glob, io, json, math, os, sys, zlib
from concurrent.futures import ProcessPoolExecutor
import numpy as np, soundfile as sf
from scipy.signal import resample_poly

F = 16000; arg = {k: v for k, v in (a[2:].split("=", 1) for a in sys.argv[2:])}
loud = lambda x: 10 * np.log10(np.mean(x[np.abs(x) > .1 * np.sqrt(np.mean(x ** 2))] ** 2) + 1e-20)
level = lambda x: x * 10 ** ((-30 - loud(x)) / 20)
still = lambda s: np.zeros(int(s * F))
def edges(x, n=160): x = x.copy(); x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n); return x
def low(): import ctypes; k = ctypes.windll.kernel32; k.GetCurrentProcess.restype = ctypes.c_void_p; k.SetPriorityClass(ctypes.c_void_p(k.GetCurrentProcess()), 0x4000)


def room(n, seed):
    f = np.fft.rfftfreq(n, 1 / F); r = np.fft.irfft(np.fft.rfft(np.random.default_rng(seed).normal(size=n)) * (np.clip(f, 60, 1500) / 1500) ** -.83, n); return r * 1e-3 / np.sqrt(np.mean(r ** 2))


def stream(pieces, lead=.5, tail=.5):
    """[(name, sound, percent, pause before it)] -> sound, parts"""
    X, P, n = [still(lead)], [], int(lead * F)
    for name, x, p, pause in pieces: X.append(still(pause)); n += int(pause * F); X.append(edges(x)); P.append([name, round(n / F, 3), round((n + len(x)) / F, 3), p]); n += len(x)
    X.append(still(tail)); return np.concatenate(X), P


def write(name, made):
    rows, at = [], 0; os.makedirs(arg["out"], exist_ok=True)
    with open(f"{arg['out']}/{name}.i16.part", "wb") as f:
        for lot in made:
            for id, voice, sex, kind, (x, parts) in lot:
                x = x + room(len(x), zlib.crc32(id.encode())); x = x[:len(x) // 320 * 320]; f.write(np.round(np.clip(x, -1, 1) * 32767).astype("<i2").tobytes()); rows.append(dict(id=id, voice=voice, speaker=voice, sex=sex, kind=kind, start=at, n=len(x), parts=parts)); at += len(x)
    os.replace(f"{arg['out']}/{name}.i16.part", f"{arg['out']}/{name}.i16"); json.dump(rows, open(f"{arg['out']}/{name}.json", "w")); print(name, len(rows), "streams", {s: len({r["voice"] for r in rows if r["sex"] == s}) for s in "FM"}, f"{at / F / 60:.0f} min")


def change(x, percent, pitch=1.):
    """Praat's Change gender: formants exactly so much away, the pitch `pitch` times as high"""
    import parselmouth; from parselmouth.praat import call
    s = parselmouth.Sound(np.asarray(x, float), F); m = call(s.to_pitch_ac(.01, 60, pitch_ceiling=500), "Get quantile", 0, 0, .5, "Hertz") * pitch if pitch != 1 else 0
    return level(call(s, "Change gender", 60, 500, math.exp(percent / 100), m, 1, 1).values[0][:len(x)])


def reader(job):
    low(); k, i, sex, x = job; x = level(x); at = lambda a, s: x[int(a * F):int((a + s) * F)]; g = np.random.default_rng(int(i)); up = 1 if sex == "M" else -1; o = []
    add = lambda kind, *a: o.append((f"{i}-{kind}", i, sex, kind, stream(*a)))
    add("starts", [("piece", at(6 * q + 1, 5), 0, float(g.uniform(2, 4)) if q else 1.5) for q in range(10)])
    add("still", [("still", at(0, 90), 0, 0)])
    for d, sign in ((6, 1 if k % 2 else -1), (12, -1 if k % 2 else 1)): p = d * sign; a = 64 if d == 12 else 0; add(f"steps-{d}", [("own", at(a, 20), 0, 0), ("other", change(at(a + 20, 22), p), p, 0), ("own", at(a + 42, 22), 0, 0)])
    for d in (0, 6, 12): a = 20 * (d // 6); add(f"turns-{d}", [("own", at(a, 20), 0, 0)] + [("own", at(a + 20 + 5 * q, 4.8), 0, .2) if q % 2 else ("other", change(at(a + 20 + 5 * q, 4.8), up * d, 1.7 ** up), up * d, .2) for q in range(6)])
    return o


def readers():
    import pyarrow.parquet as pq
    who = {p[0]: p[1] for p in ([q.strip() for q in l.split("|")] for l in open(arg["speakers"], encoding="utf-8") if not l.startswith(";"))}; X = {}; heard = set(json.load(open(arg["not"]))) if "not" in arg else ()
    for f in arg["parquet"].split(","):
        P = pq.ParquetFile(f)
        for g in range(P.num_row_groups):
            for r in P.read_row_group(g, columns=["speaker_id", "audio"]).to_pylist():
                L = X.setdefault(str(r["speaker_id"]), [])
                if sum(map(len, L)) < 130 * F: x, sr = sf.read(io.BytesIO(r["audio"]["bytes"])); assert sr == F; L.append(x)
    J = []
    for sex in "FM": ids = [i for i in sorted(X, key=int) if i not in heard and who[i] == sex and sum(map(len, X[i])) >= 130 * F]; ids = sorted(np.random.default_rng(1222).permutation(ids)[:int(arg["n"])].tolist(), key=int); assert len(ids) == int(arg["n"]), (sex, len(ids)); J += [(k, i, sex, np.concatenate(X[i])) for k, i in enumerate(ids)]
    with ProcessPoolExecutor(2) as ex: write(arg["name"] + "-readers", ex.map(reader, J))


# ---- the home recordings
STEPS = (0, 2, 4, 5, 7, 9, 11, 12, 11, 9, 7, 5, 4, 2, 0)
def sung(x, sex, g):
    """the vowel with a melody: an octave up and down, .45 s a step, vibrato; its middle, forwards and backwards until it is long enough"""
    import pyworld as pw
    x = np.ascontiguousarray(x); f0, t = pw.dio(x, F, f0_floor=60, f0_ceil=500); f0 = pw.stonemask(x, f0, t, F); sp, ap = pw.cheaptrick(x, f0, t, F), pw.d4c(x, f0, t, F); on = np.flatnonzero(f0 > 0)
    if len(on) < 200: return None
    a, z = on[0] + len(on) // 8, on[-1] - len(on) // 8; way = np.r_[a:z, z - 1:a:-1]; n = int(.45 * len(STEPS) * 200); way = np.tile(way, n // len(way) + 1)[:n]; T = np.arange(n) / 200
    note = np.convolve(np.pad(np.array(STEPS, float)[(T / .45).astype(int).clip(0, len(STEPS) - 1)], 8, "edge"), np.ones(17) / 17, "valid"); base = (125 if sex == "M" else 215) * 2 ** (g.uniform(-2, 2) / 12)
    return pw.synthesize(base * 2 ** ((note + .4 * np.sin(2 * np.pi * 5.5 * T)) / 12), sp[way].copy(order="C"), np.minimum(ap[way], .99).copy(order="C"), F)


def home(job):
    low(); k, d, sex, _ = job; name = f"h{k}"; g = np.random.default_rng(k); o = []
    def read(q): x, sr = sf.read(f"{d}/{q}.wav", always_2d=True); x = x.mean(1); c = math.gcd(sr, F); return resample_poly(x, F // c, sr // c)
    def trim(x): e = np.convolve(x ** 2, np.ones(800) / 800, "same"); p = np.flatnonzero(e > e.max() * 10 ** -2.5); return x[p[0]:p[-1]] if len(p) else x[:0]
    add = lambda kind, *a: o.append((f"{name}-{kind}", name, sex, kind, stream(*a))); count = trim(read("counting-normal"))[:15 * F]
    if len(count) < 3 * F: print(name, "says nothing"); return []
    count = level(count); said = count[:8 * F]; add("counting", [("counting", count, 0, 0)], 2)
    for v in "aeo":
        x = trim(read("vowel-" + v))[:7 * F]
        if len(x) < 1.5 * F: continue
        x = level(x); y = sung(x, sex, g)
        if y is None: continue
        add(f"held-{v}", [("vowel", x, 0, 0)], 2, 1); add(f"sung-{v}", [("vowel", level(y), 0, 0)], 2, 1); add(f"after-{v}", [("counting", said, 0, 0), ("vowel", x, 0, 2.5)], 1, 1); add(f"late-{v}", [("counting", said, 0, 0), ("vowel", x, 0, 10)], 1, 1)
        if v == "aeo"[k % 3]: add("kept", [("counting", said, 0, 0), ("vowel", x, 0, .3)], 1, 1)
    return o


def homes():
    M = {r["id"]: r for r in csv.DictReader(open(arg["meta"], encoding="utf-8"))}; good = {}; J = []
    for q in ("vowel-a", "vowel-e", "vowel-o", "counting-normal"):
        for r in csv.reader(open(f"{arg['labels']}/{q}_labels.csv")): good.setdefault(r[0].rsplit("_", 1)[0], []).append(r[1].strip()) if len(r) == 2 else None
    for sex, word in (("F", "female"), ("M", "male")):
        D = sorted(d for d in glob.glob(arg["coswara"] + "/*/*") if (m := M.get(os.path.basename(d))) and m["g"] == word and m["covid_status"] == "healthy" and good.get(os.path.basename(d)) == ["2"] * 4 and int(m["a"]) >= 16 and sf.info(d + "/counting-normal.wav").duration >= 5 and min(sf.info(f"{d}/vowel-{v}.wav").duration for v in "aeo") >= 2)
        D = np.random.default_rng(1222).permutation(D).tolist(); print(sex, len(D), "people"); D = D[:34] if arg["name"] == "choice" else D[34:58]; J += [(k + (100 if sex == "M" else 0) + (0 if arg["name"] == "choice" else 200), d, sex, 0) for k, d in enumerate(D)]
    with ProcessPoolExecutor(2) as ex: write(arg["name"] + "-homes", ex.map(home, J))


if __name__ == "__main__": low(); dict(readers=readers, homes=homes)[sys.argv[1]]()
