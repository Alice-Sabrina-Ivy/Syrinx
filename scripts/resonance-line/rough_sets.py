"""rough_sets.py -- the sounds of measurements/resonance-rough-prereg-2026-12-26.md: a reader as recorded, then another voice, a word said again and again, a held vowel, a whisper, somebody else, or nobody. Tests only.

  python -I rough_sets.py --data=<study folder> --out=<dir> --part=choice|scoring [--sets=clean,voices,meow,held,whisper,others,nobody] [--jobs=2] [--shard=0/2] [--few]

-> <out>/<set>.<shard>.json: rows { id, pack, start, n (16 kHz int16 in <set>.<shard>.i16), res, speaker, sex, grp, live (gave no error constants), kind, percent (of formant change in B), a, b: [from s, to s] of A and B }
The rows are for steady.mjs (--bench=<out> --set=voices.0) and for ../closed-check/replay.mjs (--list=<out>/meow.0.json). Every draw hangs on the seed, the person and the cell."""
import importlib.util, json, math, os, sys
from concurrent.futures import ProcessPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); arg = {k: (v or "1") for k, _, v in (a[2:].partition("=") for a in sys.argv[1:] if a.startswith("--"))}
spec = importlib.util.spec_from_file_location("closed_make", os.path.join(HERE, "..", "closed-check", "make.py")); C = importlib.util.module_from_spec(spec); spec.loader.exec_module(C)
import numpy as np
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt, sosfiltfilt
MK, PR, PS, SR = C.MK, C.PR, C.PS, C.SR; X, SM = C.beside("tone_sets"), C.beside("sampled"); FAN = X.P.fan
SEED = 20261226; GRP = ("deep", "men", "women", "high"); A_S, B_S = 8, 12; PAUSES = (.3, 1., 2.)
KINDS = ("ordinary", "light6", "light0", "thin", "soft", "breathy", "creak", "high", "flute", "room", "webcam"); NOISES = ("room", "fan", "engine", "hum", "instrument", "music")
draw = lambda *k: np.random.default_rng([SEED, *k]); db = lambda v: 10 ** (v / 20); level = lambda x, to=-30.: x / PS.active(x) * db(to); rms = lambda x: np.sqrt(np.mean(np.square(x)) + 1e-20)


def people(part):
    """choice: 10 of each group of `cal`; scoring: all of `live` and 6 others of `cal`"""
    D = C.D; P = f"{D}/work/data/pack2"; J = json.load(open(P + "/more.json")); n = len(json.load(open(f"{D}/train.json"))); S = json.load(open(f"{D}/work/resonet/split.json")); out = []
    for g, name in enumerate(GRP):
        L = [S["cal"][name][k] for k in draw(1, g).permutation(len(S["cal"][name]))]; L = [(i, 0) for i in L[:10]] if part == "choice" else [(i, 1) for i in S["live"][name]] + [(i, 0) for i in L[10:16]]
        for k, (i, live) in enumerate(L[:2] if "few" in arg else L): q = J[i - n]; assert q["sex"] == ("M" if g < 2 else "F"); out.append(dict(i=int(i), k=k, g=g, speaker=f"{part[0]}{name}{k}", sex=q["sex"], grp=name, live=live, file=f"{P}/{q['file']}", start=q["start"], n=q["n"]))
    return out


def sound(q): x = np.fromfile(q["file"], np.int16, q["n"], offset=2 * q["start"]).astype(float) / 32768; return level(x - x.mean())
def at(x, t, s): return x[int(t * SR):int((t + s) * SR)]
def change(x, percent): return PR.change(x, math.exp(percent / 100)).astype(float) if percent else x
def steps(x):
    """pitch at every 20 ms, between the voiced ones a straight line: what the light sources hang on"""
    f = PR.track(x)[1].astype(float); v = np.flatnonzero(f > 0); return np.interp(np.arange(len(f)), v, f[v]) if len(v) else np.full(len(f), 150.)


def stream(q, id, kind, B, *, pause=1., percent=0., tail=None, to=-30., **more):
    """.5 s, A, a pause, B (None: nothing), .5 s, over one room noise at -60 -> row, sound"""
    g = draw(9, q["i"], *id.encode()); parts, t = [np.zeros(SR // 2)], .5; row = dict(id=f"{q['speaker']}-{id}", speaker=q["speaker"], sex=q["sex"], grp=q["grp"], live=q["live"], kind=kind, percent=percent, **more)
    def add(y, name):
        nonlocal t
        k = min(len(y) // 2, 160); y = y.copy(); y[:k] *= np.linspace(0, 1, k); y[-k:] *= np.linspace(1, 0, k); row[name] = [round(t, 3), round(t + len(y) / SR, 3)]; parts.append(y); t += len(y) / SR
    def rest(s): nonlocal t; parts.append(np.zeros(int(s * SR))); t += int(s * SR) / SR
    if q.get("x") is not None: add(at(q["x"], 0, A_S), "a"); rest(pause)
    if B is not None: add(B if to is None else level(B, to), "b")
    if tail is not None: rest(1.); add(tail, "c")
    rest(.5); y = np.concatenate(parts); y = y + PS.shaped(len(y), g, PS.room) * db(-60); return row, np.clip(np.round(y * 32768), -32768, 32767).astype(np.int16)


# ---------------------------------------------------------------- B, from a reader
def higher(x, sex, g):
    p = PS.praat(x)[1]; return PS.world(x, g.uniform(*((230, 320) if sex == "F" else (200, 280))) / np.median(p[p > 0]))[0]


def flute(y, g):
    """as make_flute of the closed check: a source that falls faster from the first partial on, with breath"""
    p = PS.praat(y)[1]; hz = np.median(p[p > 0]); f = np.fft.rfftfreq(len(y), 1 / SR); y = np.fft.irfft(np.fft.rfft(y) * 10 ** (-g.uniform(6, 12) * np.log2(np.maximum(f, hz) / hz) / 20), len(y)); env = np.sqrt(PS.uniform_filter1d(y ** 2, 480))
    return y + env * PS.shaped(len(y), g, lambda f: -3 * np.log2(np.maximum(f, 1000) / 1000) - 20 * (f < 500)) * db(g.uniform(-22, -10))


def reverberant(y, g, kinds=("largeroom", "mediumroom")):
    import soundfile as sf
    d = C.D + "/work/rules/rir/real"; F = sorted(f for f in os.listdir(d) if "_rir_" in f and any(k in f for k in kinds)); h, sr = sf.read(f"{d}/{F[g.integers(len(F))]}", always_2d=True); h = resample_poly(h[:, 0], SR, sr) if sr != SR else h[:, 0]; k = np.abs(h).argmax(); return fftconvolve(y, h[max(0, k - 40):])[:len(y)]


def voices(q):
    x, i = q["x"], q["i"]; sign = 1 if q["k"] % 2 else -1; T = MK.torch; T.set_num_threads(1)
    for c, kind in enumerate(KINDS):
        g0 = lambda: draw(2, i, c); t0 = 10 + (q["k"] * 7 + c * 4.3) % (len(x) / SR - 10 - B_S - 1)
        for j, percent in enumerate((0, 6 * sign, 12 * sign)):
            g = g0(); y = change(at(x, t0, B_S), percent)
            if kind in ("high", "flute"): y = higher(y, q["sex"], g); y = flute(y, g) if kind == "flute" else y
            elif kind == "room": y = reverberant(y, g); y = MK.S.noise(T.tensor(y / rms(y) * .05, dtype=T.float32)[None], 10, 50, 8000, gen=T.Generator().manual_seed(int(i)))[0].numpy().astype(float)
            elif kind not in ("ordinary", "soft"): f0 = T.tensor(steps(y), dtype=T.float32)[None]; y = MK.S.condition(T.tensor(y / rms(y) * .05, dtype=T.float32)[None], kind, f0, 1000 + 17 * i + c, T.zeros(1))[0].numpy().astype(float)
            yield stream(q, f"{kind}-{j * 6}", kind, y, pause=PAUSES[(q["k"] + c + j) % 3], percent=percent, to=-42. if kind == "soft" else -30.)


def analysed(y):
    import pyworld as pw
    y = np.ascontiguousarray(y, float); f, t = pw.harvest(y, SR, f0_floor=60, f0_ceil=500); f = pw.stonemask(y, f, t, SR); return f, pw.cheaptrick(y, f, t, SR), pw.d4c(y, f, t, SR)
def spoken(way, sp, ap, f0, percent=0.):
    """the spectra at `way` (frames of 5 ms, not whole ones too), said at the pitch f0, the formants so much away"""
    import pyworld as pw
    a = np.clip(way.astype(int), 0, len(sp) - 1); b = np.minimum(a + 1, len(sp) - 1); w = (way - a)[:, None]; S = np.exp(np.log(sp[a]) * (1 - w) + np.log(sp[b]) * w); P = np.minimum(ap[a] * (1 - w) + ap[b] * w, .99)
    if percent: k = np.arange(S.shape[1]) / math.exp(percent / 100); lo = np.minimum(k.astype(int), S.shape[1] - 2); v = k - lo; S = np.exp(np.log(S[:, lo]) * (1 - v) + np.log(S[:, lo + 1]) * v); P = P[:, lo] * (1 - v) + P[:, lo + 1] * v
    return pw.synthesize(np.asarray(f0, float), S.copy(order="C"), P.copy(order="C"), SR)


def runs(q, lo, hi):
    """voiced stretches of the reader between lo and hi seconds long, the loud ones -> [(from s, to s)]"""
    x = q["x"]; f = PR.pitch10(x) > 0; d = np.flatnonzero(np.diff(np.r_[0, f.astype(int), 0])); L = [(a / 100, b / 100) for a, b in zip(d[::2], d[1::2]) if lo <= (b - a) / 100 <= hi and a > 900]; loud = [rms(at(x, a, b - a)) for a, b in L]; k = np.argsort(loud)[::-1][:max(4, len(L) // 2)]; return [L[j] for j in k]


def meow(q):
    """one short word, or two in turn, again and again, its pitch sliding up and down by 5 to 9 semitones around 240 to 300 Hz"""
    g = draw(3, q["i"]); R = runs(q, .18, .6); W = []
    for j in g.permutation(len(R))[:2]: a, b = R[j]; f, sp, ap = analysed(at(q["x"], a - .05, b - a + .1)); k = np.flatnonzero(f > 0); W.append((sp[k[0]:k[-1] + 1], ap[k[0]:k[-1] + 1]))
    mid, plan, t = np.exp(g.uniform(*np.log((240, 300)))), [], 0
    while t < 14: n, gap = g.uniform(.35, .6), g.uniform(.15, .4); plan.append((n, gap, g.uniform(5, 9), mid * 2 ** (g.normal(0, .7) / 12), g.uniform(.3, .6), db(g.normal(0, 1.5)))); t += n + gap
    for words in (1, 2):
        for percent in (0, 10, 20):
            out = []
            for m, (n, gap, wide, f0, top, loud) in enumerate(plan):
                sp, ap = W[m % words]; N = int(200 * n); s = np.arange(N) / N; up = np.where(s < top, .5 - .5 * np.cos(np.pi * s / top), .5 + .5 * np.cos(np.pi * (s - top) / (1 - top))); y = spoken(s * (len(sp) - 1), sp, ap, f0 * 2 ** (wide * (up - .5) / 12), percent)
                k = 320; y[:k] *= np.linspace(0, 1, k); y[-2 * k:] *= np.linspace(1, 0, 2 * k); out += [y / rms(y) * loud, np.zeros(int(gap * SR))]
            yield stream(q, f"meow{words}-{percent}", f"meow{words}", np.concatenate(out)[:14 * SR], pause=1., percent=percent)


def held(q):
    g = draw(4, q["i"]); a, b = max(runs(q, .2, 1.5), key=lambda r: r[1] - r[0]); f, sp, ap = analysed(at(q["x"], a, b - a)); k = np.flatnonzero(f > 0); lo, hi = np.percentile(k, 30), np.percentile(k, 70); m = 8 * 200; t = np.arange(m) / 200
    way = lo + (hi - lo) * (.5 - .5 * np.cos(2 * np.pi * t / 2.7)); f0 = np.median(f[k]); wob = np.interp(t, np.arange(0, 9, .2), np.convolve(g.normal(0, 12, 49), np.ones(5) / 5 ** .5, "valid")[:45]); tail = at(q["x"], 12, 4)
    hold = spoken(way, sp, ap, f0 * 2 ** (wob / 1200)); slide = spoken(way, sp, ap, f0 * .84 * 2 ** (.5 * (1 - np.cos(2 * np.pi * t / 3.5)))); hum = sosfilt(butter(6, 500, "low", fs=SR, output="sos"), hold)
    for kind, y in (("hold", hold), ("slide", slide), ("hum", hum)): yield stream(q, kind, kind, y, pause=.6, tail=tail)


def whispered(q):
    """the reader's spectrum with noise for a source, 14 dB softer and with less below 1 kHz, as whispering has"""
    import pyworld as pw
    y = at(q["x"], 12, B_S); f, sp, _ = analysed(y); z = pw.synthesize(np.zeros(len(f)), sp, np.full_like(sp, .999), SR); w = np.fft.rfftfreq(len(z), 1 / SR); return np.fft.irfft(np.fft.rfft(z) * db(-12 * np.clip(np.log2(1000 / np.maximum(w, 60)), 0, 2)), len(z))
def whisper(q): yield stream(q, "whisper", "whisper", whispered(q), to=-44.)


def person(job):
    q, sets = job; PS.polite(); q = dict(q, x=sound(q)); out = []
    if "clean" in sets: y = q["x"]; y = y + PS.shaped(len(y), draw(8, q["i"]), PS.room) * db(-60); out.append(("clean", dict(id=f"{q['speaker']}-clean", kind="clean", percent=0, **{k: q[k] for k in ("speaker", "sex", "grp", "live")}), np.clip(np.round(y * 32768), -32768, 32767).astype(np.int16)))
    for s, f in (("voices", voices), ("meow", meow), ("held", held), ("whisper", whisper)):
        if s in sets: out += [(s, *r) for r in f(q)]
    if "others" in sets:
        for j, (o, down) in enumerate(zip(q["others"], (6, 14, 22, 6, 14, 22))): y = at(sound(o), 20, 15); y = reverberant(y, draw(5, q["i"], j)) if j % 2 else y; out.append(("others", *stream(q, f"other-{j}", "other", y, pause=(.5, 2.)[j // 3], to=-30. - down, under=down)))
        tv = television(q["others"], draw(6, q["i"]), 20); out += [("others", *stream(q, "tv-after", "television", tv, to=-44.)), ("others", *stream(dict(q, x=None), "tv-alone", "television alone", tv, to=-36.))]
    return out


# ---------------------------------------------------------------- nobody
def music(g, s):
    m = s * SR; y = sum(SM.tune(TUNES, m, g, f)[0] * db(g.normal(0, 4)) for f in g.uniform(90, 400, 3)); beat = np.zeros(m); t = 0
    while t < m - SR // 2: k = X.knock(g); beat[t:t + len(k)] += k[:m - t]; t += int(g.choice((.25, .5)) * SR)
    return y / rms(y) + .5 * beat / rms(beat)
def television(L, g, s):
    a, b = (at(sound(o), 30, s) for o in L[:2]); t = np.arange(len(a)) / SR; turn = np.interp(t, np.cumsum(np.r_[0, g.uniform(2, 6, 20)]), np.arange(21)) % 2 < 1; y = np.where(turn, a, b); return reverberant(sosfilt(butter(2, (180, 7000), "band", fs=SR, output="sos"), y / rms(y) + db(-15) * music(g, s)[:len(y)]), g)
def noise(kind, k, g, m):
    if kind == "room": y = X.bangs(X.air(m, g, -26.), g) if k % 2 else X.air(m, g, 0.)
    elif kind == "fan": y = FAN(m, g, g.uniform(75, 400)); y = y / rms(y) + X.air(m, g, g.uniform(-24, 6))
    elif kind == "engine": y = X.engine(("revs", "saw", "drone", "creak")[k % 4], g, m)[0]
    elif kind == "hum": y = X.tone(m, g, g.uniform(75, 400))[0]; y = y / rms(y) + X.air(m, g, g.uniform(-40, -15))
    elif kind == "instrument": y = SM.tune(TUNES, m, g, g.uniform(100, 300))[0]; y = y / rms(y) + X.air(m, g, -g.uniform(20, 45))
    else: y = music(g, m // SR)
    return y / rms(y)
TUNES = None
def nobody(job):
    """a minute of it, 26 to 50 dB under full scale; and after 8 s of a reader, 6 to 24 dB softer than the reader"""
    q, kind, k, part = job; PS.polite(); g = draw(7, NOISES.index(kind), k, part == "scoring"); y = noise(kind, k, g, 60 * SR); none = dict(q, x=None, speaker=f"{part[0]}-{kind}{k}", sex="-", grp="-", live=0)
    return [("nobody", *stream(none, "alone", kind, y * db(-g.uniform(26, 50)), to=None)), ("nobody", *stream(dict(q, x=sound(q)), f"{kind}{k}-after", kind, y * db(-30 - g.uniform(6, 24)), to=None))]
def begin():
    global TUNES
    PR.start(); MK.lazy(); MK.S.suppressor = C.suppressor; TUNES = SM.read("C:/Windows/System32/drivers/gm.dls")


if __name__ == "__main__":
    part, out = arg["part"], arg["out"]; os.makedirs(out, exist_ok=True); n, of = map(int, arg.get("shard", "0/1").split("/")); sets = [s for s in arg.get("sets", "clean,voices,meow,held,whisper,others,nobody").split(",") if not os.path.exists(f"{out}/{s}.{n}.json")]
    P = people(part); W, M = [q for q in P if q["sex"] == "F"], [q for q in P if q["sex"] == "M"]
    for k, L in enumerate((W, M)):
        for j, q in enumerate(L): q["others"] = [dict(o) for o in ((W, M)[1 - k][j % len((W, M)[1 - k])], L[(j + 1) % len(L)], L[(j + 3) % len(L)], (W, M)[1 - k][(j + 5) % len((W, M)[1 - k])], (W, M)[1 - k][(j + 7) % len((W, M)[1 - k])], L[(j + 5) % len(L)])]
    F = {s: open(f"{out}/{s}.{n}.i16.part", "wb") for s in sets}; R = {s: [] for s in sets}
    with ProcessPoolExecutor(int(arg.get("jobs", 2)), initializer=begin) as ex:
        jobs = [ex.submit(person, (q, sets)) for q in P[n::of] if set(sets) - {"nobody"}] + [ex.submit(nobody, (P[(6 * k + c) % len(P)], kind, k, part)) for k in range(2 if "few" in arg else 6) for c, kind in enumerate(NOISES) if "nobody" in sets and k % of == n]
        for d, j in enumerate(jobs):
            for s, row, y in j.result(): R[s].append(dict(row, pack=f"{s}.{n}.i16", start=F[s].tell() // 2, n=len(y), res=True, set=s)); y.tofile(F[s])
            if d % 5 == 4: print(d + 1, "of", len(jobs), flush=True)
    for s in sets: F[s].close(); os.replace(f"{out}/{s}.{n}.i16.part", f"{out}/{s}.{n}.i16"); json.dump(R[s], open(f"{out}/{s}.{n}.json", "w")); print(s, len(R[s]), "streams,", round(sum(r["n"] for r in R[s]) / SR / 60), "min")
