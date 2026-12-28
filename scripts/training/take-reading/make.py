"""make.py -- takes of 3 to 4 s for measurements/training-take-reading-2026-12-27.md: a person's usual takes, then tries, unchanged or changed. Open people who were all used before; tests only.

  python -I make.py --data=<study folder> --out=<dir> --sets=home.choice,home.check,sitting,ears,playback,free,creak,teachers [--few]

-> <out>/<set>.i16 (16 kHz int16) and <set>.json: rows { id, pack, start, n, set, person, sex, half, cond, zero: [[from s, to s]] (the page is speaking), takes: [{ k: usual | try, clip, a, b, ... }] }
The rows are for heard.mjs. Voice at -30 dBFS, a still room at -60, 1.2 s between two takes. Every draw hangs on the person and the condition."""
import importlib.util, io, json, math, os, sys, zlib
HERE = os.path.dirname(os.path.abspath(__file__)); arg = {k: (v or "1") for k, _, v in (a[2:].partition("=") for a in sys.argv[1:] if a.startswith("--"))}
spec = importlib.util.spec_from_file_location("rough_sets", os.path.join(HERE, "..", "..", "resonance-line", "rough_sets.py")); RS = importlib.util.module_from_spec(spec); spec.loader.exec_module(RS)
import numpy as np
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt
C, MK, PS, SR = RS.C, RS.MK, RS.PS, RS.SR; MIC = C.beside("mic_sets"); MK.lazy(); T = MK.torch; T.set_num_threads(1); D, OUT, FEW = arg["data"], arg["out"], "few" in arg
crc = lambda s: zlib.crc32(str(s).encode()); draw = lambda *k: np.random.default_rng([20261227, *map(crc, k)]); db = lambda v: 10 ** (v / 20); level, change, rms = RS.level, RS.change, RS.rms
REST, SAY = 1.2, (3.0, 3.6)


def trim(x, d=30):
    e = np.convolve(x ** 2, np.ones(480) / 480, "same"); p = np.flatnonzero(e > np.percentile(e, 98) * 10 ** (-d / 10)); return x[max(0, p[0] - 400):p[-1] + 400]
def take(x, lo=SAY[0], hi=SAY[1]):
    """from the first sound, cut at the quietest moment between lo + .2 and hi seconds; None: too short"""
    x = trim(np.asarray(x, float))
    if len(x) < lo * SR: return None
    if len(x) > hi * SR: a, b = int((lo + .2) * SR), int(hi * SR); e = np.convolve(x[:b + 480] ** 2, np.ones(480) / 480, "same")[a:b]; x = x[:a + int(e.argmin())]
    return level(x)


class Out:
    def __init__(o, name): o.name, o.f, o.rows, o.at = name, open(f"{OUT}/{name}.i16", "wb"), [], 0
    def put(o, id, L, who, cond, rest=REST, room=-60., **more):
        """L: (kind, clip, sound or None: a pause as long, more)"""
        parts, t, takes, zero = [np.zeros(SR)], SR, [], []
        for kind, clip, y, q in L:
            y = np.asarray(y, float).copy(); m = min(160, len(y) // 2); y[:m] *= np.linspace(0, 1, m); y[-m:] *= np.linspace(1, 0, m)
            if kind == "example": zero.append([round(t / SR, 4), round((t + len(y)) / SR + .5, 4)])
            else: takes.append(dict(k=kind, clip=clip, a=round(t / SR, 4), b=round((t + len(y)) / SR, 4), **{"dB": round(20 * math.log10(PS.active(y)), 2)} | {k: v for k, v in q.items() if k != "rest"}))
            r = int(q.get("rest", rest) * SR); parts += [y, np.zeros(r)]; t += len(y) + r
        x = np.concatenate(parts); x = np.pad(x, (0, -len(x) % 1200)); x = x + PS.shaped(len(x), draw(o.name, id), PS.room) * db(room); clipped = float((np.abs(x) > 1).mean())
        o.f.write(np.clip(np.round(x * 32768), -32768, 32767).astype("<i2").tobytes()); o.rows.append(dict(id=id, pack=f"{o.name}.i16", start=o.at, n=len(x), set=o.name, cond=cond, zero=zero, takes=takes, clipped=clipped, **who, **more)); o.at += len(x)
    def done(o): o.f.close(); json.dump(o.rows, open(f"{OUT}/{o.name}.json", "w")); print(o.name, len({r["person"] for r in o.rows}), "people", len(o.rows), "streams", round(o.at / SR / 60, 1), "min", flush=True)


# ---------------------------------------------------------------- the changes
def world(x, percent=0., st=0.): f, sp, ap = RS.analysed(x); y = RS.spoken(np.arange(len(sp)), sp, ap, f * 2 ** (st / 12), percent); return level(y[:len(x)])
def praat(x, percent=0., st=0.): return level(np.asarray(RS.PR.change(np.asarray(x, float), math.exp(percent / 100), semitones=st or None), float))
def simulated(kind):
    def f(x, seed): f0 = T.tensor(RS.steps(x), dtype=T.float32)[None]; return level(MK.S.condition(T.tensor(x / rms(x) * .05, dtype=T.float32)[None], kind, f0, seed % 100000, T.zeros(1))[0].numpy().astype(float))
    return f
def tilted(x, per, at=500): return np.fft.irfft(np.fft.rfft(x) * 10 ** (per * np.log2(np.clip(np.fft.rfftfreq(len(x), 1 / SR), at, 6000) / at) / 20), len(x))
def breath(x, g, part=1.): y = tilted(x, -4 * part); e = np.sqrt(PS.uniform_filter1d(y ** 2, 320)); return level(y + e * PS.shaped(len(y), g, lambda f: -3 * np.log2(np.maximum(f, 1500) / 1500) - 18 * (f < 700)) * db(-16) * part)
def distance(x, person, near):
    """a small room; near: half the distance, so 6 dB more of the voice itself over the same room, and a directional microphone's bass"""
    g = draw(person, "room"); t60, drr = g.uniform(.25, .5), g.uniform(3, 8); t = np.arange(SR // 2) / SR; h = g.normal(size=len(t)) * 10 ** (-3 * t / t60) * (t > .003); h *= db(-drr) / np.sqrt((h ** 2).sum()); x = level(x); tail = fftconvolve(x, h)[:len(x)]
    if near: x = db(6.) * (x + (db(4.) - 1) * sosfilt(butter(1, 200, "low", fs=SR, output="sos"), x))
    return x + tail


def home(part):
    """the readers of the plans for rough values, by their clips"""
    P = f"{D}/work/data/pack2"; clips = {r["start"]: r["clips"] for r in json.load(open(f"{P}/cv22.json"))}; out = []
    for q in RS.people(part):
        x = np.fromfile(q["file"], np.int16, q["n"], offset=2 * q["start"]).astype(float) / 32768; L = [take(x[a - q["start"]:a - q["start"] + m]) for a, m in clips[q["start"]] if a + m <= q["start"] + q["n"]]; L = [y for y in L if y is not None]
        out.append(dict(who=dict(person=q["speaker"], sex=q["sex"], half="choice" if part == "choice" else "check"), L=L, grp=q["grp"]))
    return out[::7] if FEW else out
def pools(p): k = draw(p["who"]["person"], "pools").permutation(len(p["L"])); m = len(k) // 2; return k[:m], k[m:]


def s_home(o, part):
    for p in home(part):
        U, V = pools(p); L, me = p["L"], p["who"]; name = me["person"]
        if len(V) < 4: print("few clips", name, len(L)); continue
        usual = lambda f=lambda y: y, pool=U: [("usual", int(i), f(L[i]), {}) for i in pool]; tries = lambda f: [("try", int(i), f(L[i]), {}) for i in V]; seed = lambda i, c: crc(f"{name}{i}{c}")
        o.put(f"{name}-usual", usual(), me, "usual"); last = U[-1:]
        CONDS = {"0": lambda y: y, **{f"{v:+d}": (lambda y, v=v: praat(y, v)) for v in (-15, -10, -5, 5, 10, 15)}, "+10w": lambda y: world(y, 10), "-10w": lambda y: world(y, -10), "+2/+8": lambda y: praat(y, 8, 2), "-2/-8": lambda y: praat(y, -8, -2), "pitch+4": lambda y: praat(y, 0, 4), "pitch-4": lambda y: praat(y, 0, -4), "louder": lambda y: y * db(10)}
        for c, f in CONDS.items(): o.put(f"{name}-{c}", usual(pool=last) + tries(f), me, c, louder=10 if c == "louder" else 0)
        for c, f in (("breathy", simulated("breathy")), ("creaky", simulated("creak")), ("breathy2", lambda y, s: breath(y, np.random.default_rng(s)))): o.put(f"{name}-{c}", usual(pool=last) + [("try", int(i), f(L[i], seed(i, c)), {}) for i in V], me, c)
        far, near = (lambda y, n=n: distance(y, name, n) for n in (False, True)); o.put(f"{name}-far", usual(far), me, "far"); o.put(f"{name}-far0", usual(far, last) + tries(far), me, "far0"); o.put(f"{name}-nearer", usual(far, last) + tries(near), me, "nearer", louder=6)
        web = lambda y: level(MIC.heard(y, "webcam", draw(name, "webcam"))[0]); o.put(f"{name}-web", usual(web), me, "web")
        for v in (0, 10, -10): o.put(f"{name}-web{v:+d}", usual(web, last) + tries(lambda y: web(praat(y, v) if v else y)), me, f"web{v:+d}")
        print(".", end="", flush=True)


def speaker(): # a small loudspeaker: nothing below 250 Hz
    return lambda y: sosfilt(butter(2, (250, 7000), "band", fs=SR, output="sos"), y)
def s_playback(o):
    """the changed usual sentence out of the loudspeaker before each try: none, or as loud at the microphone as the user, 10 and 20 dB louder"""
    P = home("choice"); P = P if FEW else [p for x in "FM" for p in [q for q in P if q["who"]["sex"] == x][:12]]
    for p in P:
        U, V = pools(p); L, me = p["L"], p["who"]; name = me["person"]; g = draw(name, "playback"); up = 1 if crc(name) % 2 else -1
        for c in (0, 10, -10):
            v = c or 10 * up; ex = [RS.reverberant(speaker()(world(L[i], v)), draw(name, "rir"), ("smallroom", "mediumroom")) for i in U[:3]]; Y = [praat(L[i], c) if c else L[i] for i in V[:3]]
            for dB in (None, 0, 10, 20):
                S = [("usual", int(i), L[i], {}) for i in U[:3]]
                for e, i, y in zip(ex, V[:3], Y): S += [("example", -1, np.zeros(len(e)) if dB is None else level(e, -30. + dB), dict(rest=.5)), ("try", int(i), y, {})]
                o.put(f"{name}-play{c:+d}-{dB}", S, me, f"play{c:+d}", dB=dB, example=v)


def s_sitting(o):
    P = f"{D}/work/data/pack"; J = json.load(open(f"{P}/nst-close.json", encoding="utf-8", errors="replace"))
    for k, r in enumerate(J[::12] if FEW else J):
        x = np.fromfile(f"{P}/nst-close.i16", "<i2", r["n"], offset=2 * r["start"]).astype(float) / 32768; L = [take(x[a - r["start"]:a - r["start"] + m], 2.4) for a, m in r["clips"]]; L = [y for y in L if y is not None]; name = f"n{k}"; me = dict(person=name, sex=r["sex"], half=("choice", "check")[crc(r["speaker"]) % 2]); p = dict(who=me, L=L); U, V = pools(p)
        if len(V) < 4: print("few", name, len(L)); continue
        o.put(f"{name}-usual", [("usual", int(i), L[i], {}) for i in U], me, "usual")
        for c, f in {"0": lambda y: y, "+10": lambda y: praat(y, 10), "-10": lambda y: praat(y, -10), "pitch+4": lambda y: praat(y, 0, 4)}.items(): o.put(f"{name}-{c}", [("usual", int(U[-1]), L[U[-1]], {})] + [("try", int(i), f(L[i]), {}) for i in V], me, c)


def s_free(o):
    P = f"{D}/work/data/pack"; J = json.load(open(f"{P}/spjall.json", encoding="utf-8", errors="replace"))
    for k, r in enumerate(J):
        x = np.fromfile(f"{P}/spjall.i16", "<i2", r["n"], offset=2 * r["start"]).astype(float) / 32768; L = []
        for a, m in r["clips"]:
            y = trim(x[a - r["start"]:a - r["start"] + m])
            while len(y) >= SAY[0] * SR and (z := take(y)) is not None: L.append(z); y = y[len(z):]; y = trim(y) if len(y) >= SAY[0] * SR else y
        name = f"f{k}"; me = dict(person=name, sex=r["sex"], half="all"); U, V = pools(dict(who=me, L=L))
        if len(V) < 4: print("few", name, len(L)); continue
        o.put(f"{name}-usual", [("usual", int(i), L[i], {}) for i in U], me, "usual")
        for c in (0, 10, -10): o.put(f"{name}-{c:+d}", [("usual", int(U[-1]), L[U[-1]], {})] + [("try", int(i), praat(L[i], c) if c else L[i], {}) for i in V], me, f"{c:+d}" if c else "0")


# ---------------------------------------------------------------- the same words in two sayings
def feats(x):
    n = (len(x) - 400) // 320; F = np.abs(np.fft.rfft(np.stack([x[i * 320:i * 320 + 400] * np.hanning(400) for i in range(n)]), 512)) ** 2; e = np.geomspace(150, 7000, 27); f = np.arange(257) * SR / 512; W = np.stack([np.clip(np.minimum((f - e[i]) / (e[i + 1] - e[i]), (e[i + 2] - f) / (e[i + 2] - e[i + 1])), 0, None) for i in range(25)]); L = np.log(F @ W.T + 1e-9); L = np.maximum(L, L.max() - 9); return (L - L.mean(0)) / (L.std(0) + 1e-6)
import numba
@numba.njit(cache=False)
def _path(d):
    n, m = d.shape; c = np.full((n + 1, m + 1), np.inf); c[0, 0] = 0
    for i in range(1, n + 1):
        for j in range(1, m + 1): c[i, j] = d[i - 1, j - 1] + min(c[i - 1, j - 1], c[i - 1, j], c[i, j - 1])
    i, j, L = n, m, [(0, 0)]
    while i and j:
        L.append((i - 1, j - 1)); a, b, e = c[i - 1, j - 1], c[i - 1, j], c[i, j - 1]
        if a <= b and a <= e: i -= 1; j -= 1
        elif b <= e: i -= 1
        else: j -= 1
    return L[1:][::-1]
def along(x, y):
    """pairs of 20 ms steps that say the same"""
    X, Y = feats(x), feats(y); return np.array(_path(np.sqrt(((X[:, None] - Y[None]) ** 2).sum(2))))


GRID = np.linspace(math.log(300), math.log(5000), 181); STEP = GRID[1] - GRID[0]
def envelope(x):
    """the smooth spectrum of every 20 ms step (WORLD's, which knows the pitch), without its mean and its slope, on a log-frequency axis; and whether it is voiced and not soft"""
    import pyworld as pw
    x = np.ascontiguousarray(x, float); f, t = pw.dio(x, SR, f0_floor=60, f0_ceil=600, frame_period=20.); f = pw.stonemask(x, f, t, SR); sp = np.log(pw.cheaptrick(x, f, t, SR) + 1e-12); hz = np.arange(sp.shape[1]) * SR / 2 / (sp.shape[1] - 1); E = np.stack([np.interp(np.exp(GRID), hz, s) for s in sp]); e = E.mean(1); q = GRID - GRID.mean(); E = E - e[:, None]; E -= (E @ q / (q @ q))[:, None] * q
    return E, (f > 0) & (e > np.percentile(e[f > 0], 95) - 6 if (f > 0).any() else False)
def ruler(A, B, pairs):
    """how far B's smooth spectra lie above A's of the same words, in percent: the shift under which they fit best"""
    (a, va), (b, vb) = A, B; i, j = pairs.T; k = (i < len(a)) & (j < len(b)); i, j = i[k], j[k]; k = va[i] & vb[j]
    if k.sum() < 25: return None
    a, b = a[i[k]], b[j[k]]; S = np.arange(-20, 21); r = []
    for s in S: p, q = (a[:, :len(GRID) - s], b[:, s:]) if s >= 0 else (a[:, -s:], b[:, :s]); p, q = p - p.mean(1, keepdims=True), q - q.mean(1, keepdims=True); r.append(float(((p * q).sum(1) / np.sqrt((p ** 2).sum(1) * (q ** 2).sum(1) + 1e-9)).mean()))
    m = int(np.clip(np.argmax(r), 1, len(S) - 2)); u, v, w = r[m - 1:m + 2]; return round(100 * STEP * (S[m] + .5 * (u - w) / (u - 2 * v + w - 1e-12)), 2)


def s_ears(o, part=""):
    """eight passages in the usual voice, cut into pieces of 3 to 4 s, and the same words loud, high and low; usual and loud also 10 % up and down. ears.pitch: only the usual voice and its pitch moved by a computer, 4 semitones up and down"""
    import soundfile as sf
    sex = {r["speaker"]: r["sex"] for r in json.load(open(D + "/ears/ears.json"))}; P = sorted(sex, key=lambda p: crc("take" + p)); half = {}
    for x in "FM":
        for k, p in enumerate(q for q in P if sex[q] == x): half[p] = "choice" if k % 2 else "check"
    for p in P[:3] if FEW else P:
        def get(i, st): y, sr = sf.read(f"{D}/ears/wav/{p}/rainbow_{i:02d}_{st}.wav"); y = y if y.ndim == 1 else y[:, 0]; y = trim(resample_poly(y, 1, sr // SR)); return y - y.mean()
        me = dict(person=p, sex=sex[p], half=half[p]); W = {c: [] for c in (("0", "pitch+4", "pitch-4") if part else ("0", "loud", "highpitch", "lowpitch", "0+10", "0-10", "loud+10", "loud-10"))}
        for i in range(1, 9):
            u = get(i, "regular"); ref = PS.active(u); E = envelope(u); n = max(1, round(len(u) / SR / 3.5)); e = np.convolve(u ** 2, np.ones(480) / 480, "same"); cuts = [0]
            for k in range(1, n): c = int(k * len(u) / n); a, b = max(cuts[-1] + 3 * SR, c - SR // 2), min(len(u) - 3 * SR, c + SR // 2); cuts.append(a + int(e[a:b].argmin()) if b > a + 800 else c)
            cuts.append(len(u)); sounds = {"0": (u, np.c_[np.arange(len(u) // 320), np.arange(len(u) // 320)])}
            if part: sounds |= {f"pitch{v:+d}": (np.pad(praat(u, 0, v), (0, 1600))[:len(u)], sounds["0"][1]) for v in (4, -4)}
            for st in () if part else ("loud", "highpitch", "lowpitch"): y = get(i, st); sounds[st] = (y, along(u, y))
            for st in () if part else ("0", "loud"):
                for v in (10, -10): y, w = sounds[st]; sounds[f"{st}{v:+d}"] = (np.pad(change(y, v), (0, 1600))[:len(y)] * PS.active(y) / PS.active(change(y, v)), w)
            for c, (y, w) in sounds.items():
                Ey = E if c == "0" else envelope(y); at = [int(w[min(len(w) - 1, np.searchsorted(w[:, 0], q / 320)), 1] * 320) if 0 < q < len(u) else (0 if q == 0 else len(y)) for q in cuts]
                for k in range(n):
                    if at[k + 1] - at[k] < 1.5 * SR: continue
                    z = y[at[k]:at[k + 1]]; r = None if c == "0" else ruler(E, Ey, w[(w[:, 0] >= cuts[k] / 320) & (w[:, 0] < cuts[k + 1] / 320)]); W[c].append(("usual" if c == "0" else "try", 10 * i + k, level(z), dict(dB=round(20 * math.log10(PS.active(z) / ref), 2), ruler=r)))
        for c, L in W.items(): lead = W["0"][-1]; o.put(f"{p}-{c}", (L if c == "0" else [("lead", lead[1], lead[2], {})] + L), me, c)
        print(".", end="", flush=True)


def s_teachers(o):
    """one resonance setting after the other, pitch and weight kept; a take = both sentences of a setting"""
    import soundfile as sf
    def get(sp, k):
        L = []
        for f in ("key", "hit"):
            n = f"{D}/vvd/repo/resources/audios/vvd_files/{sp}/{'-'.join(k)}/{f}.wav"
            if not os.path.exists(n): return None
            y, sr = sf.read(n); y = y if y.ndim == 1 else y.mean(1); g = math.gcd(sr, SR); L.append(trim(resample_poly(y, SR // g, sr // g)))
        return level(np.concatenate([L[0], np.zeros(SR // 5), L[1]]))
    V = ("low", "med", "high"); J = []
    for sp in ("001", "002", "003"):
        for a in V:
            for w in V:
                L = [(r, get(sp, (a, r, w))) for r in V]; R = {}
                for r, y in L:
                    if y is not None and L[0][1] is not None and r != "low": x = L[0][1]; R[r] = ruler(envelope(x), envelope(y), along(x, y))
                o.put(f"t{sp}-{a}-{w}", [("take", 0, y, dict(res=r, ruler=R.get(r))) for r, y in L if y is not None], dict(person=sp, sex="F", half="all"), "teachers", pitch=a, weight=w)


def s_creak(o):
    """real creak (AVID, its development people) and the same person's ordinary sentences, in pieces of 3.5 s; creak: its share of the voice there"""
    J = [r for r in json.load(open(f"{D}/work/creak/lists_real/all.json")) if r["corpus"] == "avid" and r["split"] == "train"]; by = {}
    for r in J: by.setdefault(r["speaker"], {})[r["var"]] = r
    for k, (sp, v) in enumerate(sorted(by.items())):
        if len(v) < 2: continue
        L = {}
        for var, r in v.items():
            x = resample_poly(np.fromfile(r["file"], "<f4").astype(float), 1, 3); K = np.nan_to_num(np.load(r["file"][:-4] + ".kind.npy"), nan=0); F = np.nan_to_num(np.load(r["file"][:-4] + ".cycle.npy")); m = int(3.5 * SR); L[var] = []
            for i in range(len(x) // m): q = slice(i * 350, (i + 1) * 350); n = (F[q] > 0).sum(); L[var].append((level(x[i * m:(i + 1) * m]), round(float((K[q] > 0).sum() / max(1, n)), 3)))
        me = dict(person=f"c{k}", sex=v["modal"]["sex"], half="all"); o.put(f"c{k}", [("usual", i, y, dict(creak=c)) for i, (y, c) in enumerate(L["modal"])] + [("try", i, y, dict(creak=c)) for i, (y, c) in enumerate(L["creak"])], me, "creak")


if __name__ == "__main__":
    PS.polite(); os.makedirs(OUT, exist_ok=True)
    try: import ctypes; ctypes.windll.kernel32.SetPriorityClass(ctypes.windll.kernel32.GetCurrentProcess(), 0x4000)
    except Exception: pass
    for s in arg["sets"].split(","): a, _, b = s.partition("."); o = Out(s); globals()["s_" + a](o, *([b] if b else [])); o.done()
