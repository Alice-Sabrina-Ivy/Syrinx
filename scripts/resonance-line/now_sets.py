"""now_sets.py -- the voices of measurements/resonance-now-prereg-2026-12-23.md: single words with pauses, and vowels after speech. As voice-rules/sets.py writes them (48 kHz)

  python -I now_sets.py homes --out=<dir> --name=choice --coswara=<folder of the unpacked days> --meta=<combined_data.csv> --labels=<annotations> [--take=0-34]
  (people: of those p1_sets.py would draw, in its order, from..to of the women and of the men)

<name>-words   per person: count (the counting without a break: the usual place); start, then, other: up to eight counted numbers one by one, 1.6 s of silence between them;
               nothing before / 8 s of counting and 2 s of silence before / the same, the words with every formant 12 % away
<name>-vowels  8 s of counting, .6 s, a vowel for 7 s, .4 s, 4 s of counting. hold, slide (an octave up and down in 3.5 s): -0 as it is, -12 with every formant 12 % away
An ordinary voice at -30 dBFS over a room at -60. -> <out>/<name>-words.0.json: rows { id, file, speaker, sex, set, kind, sec, percent, parts: [[name, from s, to s, percent], ...] }, <out>/s/<id>.f32"""
import csv, glob, json, os, sys, zlib
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from scipy.signal import resample_poly
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from p1_sets import F, arg, change, edges, level, low, room, sf, stream

def slide(x):
    """the vowel with its pitch an octave up and down in 3.5 s, 7 s long; its middle forwards and backwards"""
    import pyworld as pw
    x = np.ascontiguousarray(x); f0, t = pw.dio(x, F, f0_floor=60, f0_ceil=500); f0 = pw.stonemask(x, f0, t, F); sp, ap = pw.cheaptrick(x, f0, t, F), pw.d4c(x, f0, t, F); on = np.flatnonzero(f0 > 0)
    if len(on) < 200: return None
    a, z = on[0] + len(on) // 8, on[-1] - len(on) // 8; way = np.r_[a:z, z - 1:a:-1]; way = np.tile(way, 1400 // len(way) + 1)[:1400]; T = np.arange(1400) / 200
    return pw.synthesize(np.median(f0[on]) * .84 * 2 ** (.5 * (1 - np.cos(2 * np.pi * T / 3.5))), sp[way].copy(order="C"), np.minimum(ap[way], .99).copy(order="C"), F)

def held(x):
    """7 s of it: its middle, repeated with soft joints where it is shorter"""
    n, k = 7 * F, int(.05 * F); y = x[int(.1 * len(x)):int(.95 * len(x))]
    while len(y) < n: w = np.linspace(0, 1, k); y = np.concatenate([y[:-k], y[-k:] * (1 - w) + y[:k] * w, y[k:]])
    return y[:n]

def words(x):
    e = np.convolve(x ** 2, np.ones(1600) / 1600, "same"); on = np.r_[False, e > e.max() * 10 ** -2.2, False]; d = np.flatnonzero(np.diff(on.astype(int)))
    return [x[max(0, a - 600):z + 600] for a, z in zip(d[::2], d[1::2]) if .18 * F < z - a < 1.1 * F][:8]

def person(job):
    low(); k, d, sex, out = job; import math
    def read(q): x, sr = sf.read(f"{d}/{q}.wav", always_2d=True); x = x.mean(1); c = math.gcd(sr, F); return resample_poly(x, F // c, sr // c)
    def trim(x): e = np.convolve(x ** 2, np.ones(800) / 800, "same"); p = np.flatnonzero(e > e.max() * 10 ** -2.5); return x[p[0]:p[-1]] if len(p) else x[:0]
    me = f"{arg['name']}{sex}{k}"; rows = {"words": [], "vowels": []}; count = trim(read("counting-normal"))[:16 * F]
    if len(count) < 5 * F: print(me, "too short"); return rows
    count = level(count); said = np.resize(count, 8 * F) if len(count) < 8 * F else count[:8 * F]; W = [level(w) for w in words(count)]; way = 12 if k % 2 else -12
    def add(to, kind, pieces, percent=0, lead=.5, tail=1.5):
        x, parts = stream(pieces, lead, tail); id = f"{me}-{kind}"; x = np.clip(x + room(len(x), zlib.crc32(id.encode())), -1, 1); f = f"{out}/s/{id}.f32"
        resample_poly(x, 3, 1).astype(np.float32).tofile(f); np.save(f"{out}/s/{id}.ref.npy", np.zeros(1, np.float32)) # (no truth of its pitch)
        rows[to].append(dict(id=id, file=f, speaker=me, sex=sex, kind=kind, sec=round(len(x) / F, 2), percent=percent, parts=parts))
    add("words", "count", [("counting", count, 0, 1)])
    if len(W) >= 4:
        add("words", "start", [("word", w, 0, 1.6 if i else 1) for i, w in enumerate(W)]); add("words", "then", [("counting", said, 0, 1)] + [("word", w, 0, 1.6 if i else 2) for i, w in enumerate(W)])
        add("words", "other", [("counting", said, 0, 1)] + [("word", level(change(np.pad(w, F // 5), way)[F // 5:-F // 5]), way, 1.6 if i else 2) for i, w in enumerate(W)], way)
    x = trim(read("vowel-" + "aeo"[k % 3]))[:8 * F]
    if len(x) < 1.5 * F: return rows
    x = level(x)
    for kind, y in (("hold", held(x)), ("slide", slide(x))):
        if y is None: continue
        y = level(y)
        for p in (0, way): add("vowels", f"{kind}-{abs(p)}", [("counting", said, 0, 1), ("vowel", change(y, p) if p else y, p, .6), ("counting", said[:4 * F], 0, .4)], p)
    return rows

def homes():
    M = {r["id"]: r for r in csv.DictReader(open(arg["meta"], encoding="utf-8"))}; good = {}; J = []; out = arg["out"].replace("\\", "/"); os.makedirs(out + "/s", exist_ok=True); a, z = map(int, arg.get("take", "0-34").split("-"))
    for q in ("vowel-a", "vowel-e", "vowel-o", "counting-normal"):
        for r in csv.reader(open(f"{arg['labels']}/{q}_labels.csv")): good.setdefault(r[0].rsplit("_", 1)[0], []).append(r[1].strip()) if len(r) == 2 else None
    for sex, word in (("F", "female"), ("M", "male")):
        D = sorted(d for d in glob.glob(arg["coswara"] + "/*/*") if (m := M.get(os.path.basename(d))) and m["g"] == word and m["covid_status"] == "healthy" and good.get(os.path.basename(d)) == ["2"] * 4 and int(m["a"]) >= 16 and sf.info(d + "/counting-normal.wav").duration >= 5 and min(sf.info(f"{d}/vowel-{v}.wav").duration for v in "aeo") >= 2)
        D = np.random.default_rng(1222).permutation(D).tolist(); print(sex, len(D), "people"); J += [(k, d, sex, out) for k, d in enumerate(D[a:z])]
    with ProcessPoolExecutor(2) as ex: R = list(ex.map(person, J))
    for s in ("words", "vowels"): rows = [dict(r, set=f"{arg['name']}-{s}") for q in R for r in q[s]]; json.dump(rows, open(f"{out}/{arg['name']}-{s}.0.json", "w")); print(s, len(rows), "streams of", {x: len({r["speaker"] for r in rows if r["sex"] == x}) for x in "FM"}, f"{sum(r['sec'] for r in rows) / 60:.0f} min")


if __name__ == "__main__": low(); homes()
