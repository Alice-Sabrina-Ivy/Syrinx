"""sets.py -- the development sets of measurements/pitch-net-prereg-2026-12-21.md as streams with truth.

  python -I sets.py --data=<study folder> --out=<dir> --creak=<creak.py>,<gen.py>,<creak2.py> --mics=<suppress.py> [--held=<dir of held.mjs>] [--music=<dir of noise_pack.py>] <set> ...
  python -I sets.py --data=... --out=<dir> list          joins everything into <dir>/dev.json (and marks the quick set)

<study folder> holds the public recordings of the earlier studies (LibriSpeech dev-clean streams, EARS, creak lists, damaged microphones, ESC-50, VocalSet,
the Diplophonie part of the Saarbruecken database); --singing=<vocadito folder>. The simulators are given by their files, because they are not part of this repository.

One stream = <out>/s/<id>.f32 (48 kHz float32 mono), <id>.truth.npy (Hz per 10 ms, index i = i * .01 s of the sound; 0 = no voice, NaN = undecided), <id>.kind.npy (0 ordinary,
1 slow, 2 slow and irregular, 3 irregular, 4 doubled) and a row {id, file, truth, kind, other, sex, speaker, set, cell, part}. `other`: the pitch of a sound that is NOT the voice
(second talker, hum line), for the guards; `use`: only the first so many seconds. Rows of the held-out half are never written: part is always "dev".
"""
import glob, io, json, os, sys, zlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from scipy.ndimage import gaussian_filter1d, uniform_filter1d
from scipy.signal import butter, find_peaks, lfilter, resample_poly, sosfiltfilt
from common import SR, args, load, polite

FS = 48000
up = lambda x: resample_poly(x, 3, 1)
rms = lambda x: np.sqrt(np.mean(np.square(x)) + 1e-20)
seed = lambda *k: zlib.crc32("|".join(map(str, k)).encode())
rng_of = lambda *k: np.random.default_rng(seed(*k))


def down(x): return resample_poly(np.asarray(x, float), 1, 3)
def active(x, at=SR):
    """level of the voice: over the moments within 25 dB of the loud ones"""
    n = int(.03 * at); p = uniform_filter1d(np.square(x), n)[::n]; return np.sqrt(p[p > np.percentile(p, 95) * 10 ** -2.5].mean() + 1e-20)


def shaped(n, rng, gain, at=SR):
    """noise with a given spectrum, level 1"""
    f = np.fft.rfftfreq(n, 1 / at); f[0] = f[1]; y = np.fft.irfft(np.fft.rfft(rng.normal(size=n)) * 10 ** (gain(f) / 20), n); return y / rms(y)


room = lambda f: -5 * np.log2(np.clip(f, 60, 1500) / 1500)
rumble = lambda f: -6 * np.log2(np.maximum(f, 25) / 25) - 60 * (f < 15)


def praat(x, ceiling=500):
    """16 kHz -> pitch where Praat's two methods lie within 5 %, 0 where both are silent, NaN else; and where either hears one"""
    import parselmouth
    s = parselmouth.Sound(np.asarray(x, float), SR); q = np.arange(0, len(x) / SR, .01); A, C = (np.nan_to_num([p.get_value_at_time(v) for v in q]) for p in (f(.01, 40, 15, True, .03, .45, .02, .35, .14, ceiling) for f in (s.to_pitch_ac, s.to_pitch_cc)))
    ok = (A > 0) & (C > 0) & (np.abs(np.log(np.maximum(A, 1) / np.maximum(C, 1))) < .05); return np.where(ok, A, np.where((A > 0) | (C > 0), np.nan, 0)), np.where(A > 0, A, C)


def slips(c):
    """values more than an octave from the stream's median are the reference's own errors (ordinary speech only)"""
    v = c[np.nan_to_num(c) > 0]; m = np.median(v) if len(v) else 1; return np.where((np.nan_to_num(c) > 0) & (np.abs(np.log2(np.maximum(np.nan_to_num(c), 1) / m)) > 1), np.nan, c)


def not_doubled(c, x, top=75):
    """A reference an octave low: where a deep voice is doubled the folds close twice as often as Praat says. The sound alone shows it, without any detector: the odd partials (3, 5, 7 f) lie under their even neighbours.
    A voice with that at its values under 75 Hz (median of ten or more of them, 5 dB or more) gets these values undecided. c Hz per 10 ms, x its clean 16 kHz sound"""
    v = np.nan_to_num(c); k = (v > 0) & (v < top); w = np.hanning(2048); f = np.fft.rfftfreq(8192, 1 / SR); o = []
    for i in np.flatnonzero(k):
        z = x[i * 160 - 1024:i * 160 + 1024] if i * 160 >= 1024 else x[:0]
        if len(z) == 2048: p = 20 * np.log10(np.abs(np.fft.rfft(z * w, 8192)) + 1e-9); L = [p[(f > h * v[i] * .965) & (f < h * v[i] * 1.035)].max() for h in range(2, 9)]; o.append(np.mean([L[h] - .5 * (L[h - 1] + L[h + 1]) for h in (1, 3, 5)]))
    return np.where(k, np.nan, c) if len(o) >= 10 and np.median(o) <= -5 else c


class Out:
    def __init__(s, root, name): s.root, s.name, s.rows = root, name, []; os.makedirs(root + "/s", exist_ok=True); os.makedirs(root + "/rows", exist_ok=True)
    def put(s, id, x, truth, *, at=SR, kind=None, other=None, file=None, **row):
        """x at 16 or 48 kHz, or None with file = a stream that exists"""
        b = f"{s.root}/s/{id}"; r = dict(id=id, file=file or b + ".f32", truth=b + ".truth.npy", kind=None, other=None, set=s.name, part="dev", **row)
        if x is not None: y = np.nan_to_num(up(x) if at == SR else np.asarray(x)); y = y * min(1, .97 / (np.abs(y).max() + 1e-9)); y.astype("<f4").tofile(r["file"])
        np.save(r["truth"], np.asarray(truth, np.float32))
        if kind is not None: r["kind"] = b + ".kind.npy"; np.save(r["kind"], np.asarray(kind, np.int8))
        if other is not None: r["other"] = b + ".other.npy"; np.save(r["other"], np.asarray(other, np.float32))
        r["seconds"] = min(row.get("use", 1e9), round(os.path.getsize(r["file"]) / 4 / FS, 2)); s.rows.append(r); return r
    def done(s): json.dump(s.rows, open(f"{s.root}/rows/{s.name}.json", "w"), indent=0); print(s.name, len(s.rows), "streams,", round(sum(r["seconds"] for r in s.rows) / 60, 1), "min", flush=True)


# ---------------------------------------------------------------- the recordings
def jl(p): return json.load(open(p, encoding="utf8"))
def foreign(path):
    """a simulator that has a common.py of its own beside it"""
    ours = sys.modules.pop("common"); m = load(path); sys.modules["common"] = ours; return m
def readers(a, var="L"): R = [r for r in jl(a["data"] + "/dev/dev.json") if r["var"] == var]; return {x: sorted((r for r in R if r["sex"] == x), key=lambda r: int(r["speaker"])) for x in "FM"}
def part(file, t0, dur): return np.fromfile(file, "<f4", count=int(dur * FS), offset=4 * int(t0 * FS)).astype(float)


def world(x, ratio):
    """another pitch, the same vocal tract (WORLD); ratio: a number or one per 5 ms"""
    import pyworld as pw
    f, t = pw.harvest(x, SR, f0_floor=60, f0_ceil=500); f = pw.stonemask(x, f, t, SR); sp, ap = pw.cheaptrick(x, f, t, SR), pw.d4c(x, f, t, SR); r = np.broadcast_to(ratio, f.shape) if np.ndim(ratio) == 0 else np.asarray(ratio)[:len(f)]; return pw.synthesize(f * r, sp, ap, SR)[:len(x)], f, r


# ---------------------------------------------------------------- creak
def real(a, o):
    """real creak with laryngograph truth, the development half: split "train" without the ARCTIC man (he is training data)"""
    for l in ("men_creak", "women_creak", "controls"):
        for r in jl(f"{a['data']}/work/creak/lists_real/{l}.json"):
            if r["split"] != "train" or r["corpus"] == "arctic": continue
            b = r["file"][:-4]; o.put(r["id"], None, np.load(b + ".cycle.npy"), kind=np.load(b + ".kind.npy"), file=r["file"], sex=r["sex"], speaker=r["speaker"], usual=float(r["usual_rate"]), cell="creak" if l != "controls" else "modal")


def sung_fry(a, o):
    """VocalSet's vocal fry, two singers: truth where two pulse pickers lie within 8 %"""
    import soundfile as sf
    H = load(a["data"] + "/work/creak/common.py", "creak_common"); band = butter(4, [1500, 7000], "band", fs=SR, output="sos")
    def pick(e): p, _ = find_peaks(20 * np.log10(gaussian_filter1d(np.abs(e), 12)[::4] + 1e-7), prominence=6, distance=18); return p / 4000.
    def rate(p, T): j = np.searchsorted(p, T, side="right"); ok = (j > 1) & (j < len(p) - 1); return np.where(ok, 3 / np.maximum(p[np.clip(j + 1, 0, len(p) - 1)] - p[np.clip(j - 2, 0, len(p) - 1)], 1e-6), np.nan)
    for s in ("male1", "male4"):
        for f in sorted(glob.glob(f"{a['data']}/work/creak/data/vocalset/VocalSet/FULL/{s}/*/vocal_fry/*.wav")):
            x, sr = sf.read(f); x = x if x.ndim == 1 else x[:, 0]; x = resample_poly(x, 160, 441)[:SR * 20]; p, q = pick(sosfiltfilt(band, x)), pick(H.residual(x))
            if len(p) < 5 or len(q) < 5: continue
            T = np.arange(len(x) // 160) * .01; L = 10 * np.log10(gaussian_filter1d(x ** 2, 800)[(T * SR).astype(int)] + 1e-12); L -= np.percentile(L, 95); r1, r2 = rate(p, T), rate(q, T); ok = (L > -25) & (np.abs(np.log(r1 / r2)) < .08)
            c = np.where(ok, np.sqrt(r1 * r2), np.where(L < -50, 0, np.nan)); o.put("vs-" + os.path.basename(f)[:-4], x / active(x) * .05, c, kind=np.where(ok, np.where(c < 71, 1, 3), 0), sex="M", speaker="vs-" + s, cell="fry")


def alternate(a, o):
    """Saarbruecken database, Diplophonie: folds that close alternately; truth from the laryngograph"""
    import csv, zipfile; from closures import closures, noise_level, nsp, polarity, truth
    z = zipfile.ZipFile(a["data"] + "/work/pitchnet/attack/dipl/Diplophonie.zip"); names = z.namelist(); info = {r["AufnahmeID"]: r for r in csv.DictReader(io.StringIO(z.read(next(n for n in names if n.endswith("overview.csv"))).decode("utf-8", "replace")))}; seen = set()
    for i, r in info.items():
        L = sorted(n for n in names if n.startswith(i + "/") and n.endswith(".nsp") and "iau" not in n); quiet = None
        for n in sorted(L, key=lambda n: "phrase" not in n):                      # the sentence first: its pauses give the noise of this person's laryngograph
            x, sr = nsp(z.read(n)); e, _ = nsp(z.read(n.replace(".nsp", "-egg.egg"))); m = min(len(x), len(e)); x, e = (resample_poly(v[:m] / 32768., SR // 1000, sr // 1000) for v in (x, e)); x = x - x.mean()
            if "phrase" in n: quiet = noise_level(e, polarity(e))
            if len(x) < SR * .6 or quiet is None or x[:SR // 2].tobytes() in seen: continue      # the archive holds some recordings twice
            seen.add(x[:SR // 2].tobytes())
            t, w = closures(e, polarity(e), noise=quiet); c, K, _ = truth(x, t, w, praat(x, 600)[1]); y = np.r_[np.zeros(SR // 2), x, np.zeros(SR // 5)]; F = len(y) // 160 + 1; pad = lambda q, v: np.r_[np.full(50, v), q, np.full(F, v)][:F]
            n0 = rng_of(n).normal(size=len(y)) * rms(x) * 10 ** -2.8; o.put(f"dipl-{i}-{os.path.basename(n)[:-4].split('-', 1)[1]}", (y + n0) / active(x) * .05, pad(c, 0), kind=pad(K, 0), sex="F" if r["Geschlecht"] == "w" else "M", speaker="dipl-" + r["SprecherID"], cell="alternate")


SIM = {0: 0, 1: 0, 2: 4, 3: 1, 4: 1}            # the simulator's kinds -> ours (3 single pulses, 4 double pulses)
def _sim(o, id, b, **row): o.put(id, None, np.load(b + ".cycle.npy"), kind=np.vectorize(SIM.get)(np.load(b + ".kind.npy")), file=b + ".f32", **row); return o.rows[-1]


def simulated(a, o):
    """the simulator's three lists, and as many women as men in sustained doubling and sustained fry; `weak`: frames whose weak pulse is under a fifth of the strong one"""
    G = foreign(a["gen"]); os.makedirs(o.root + "/sim", exist_ok=True)
    for r in jl(a["data"] + "/work/creak/lists/creak.json"): b = r["file"][:-4]; q = _sim(o, "sim-" + r["id"], b, sex=r["sex"], speaker=r["speaker"], cell="list-" + r["var"]); q["second"] = b + ".second.npy"
    for x, R in readers(a).items():
        for k, r in enumerate(R[:16]):
            rng = rng_of("sim", r["speaker"]); st = "doubled" if k < 8 else "fry"; b = f"{o.root}/sim/{r['speaker']}-{st}"
            fix = dict(target=float(np.exp(rng.uniform(*np.log((75, 125) if x == "M" else (130, 215))))), p_on=.9) if st == "doubled" else {}
            G.make(r["file"], 45, 30, 9000 + k + 100 * (x == "F"), st, b, room=float(rng.uniform(-62, -50)), **fix); q = _sim(o, f"sim2-{r['speaker']}-{st}", b, sex=x, speaker=r["speaker"], cell="new-" + st); q["second"] = b + ".second.npy"


def simulated_mics(a, o):
    """the same through bad microphones, one kind each"""
    Z = load(a["mics"]); kinds = ("webcam05", "webcam", "wiener", "rnn", "lowcut", "codec", "mix")
    for n, r in enumerate(jl(o.root + "/rows/simulated.json")):
        k = kinds[n % len(kinds)]; x = np.fromfile(r["file"], "<f4"); y = Z.damage(x, seed=4000 + n, kind="webcam" if k == "webcam05" else k, strength=.5 if k == "webcam05" else 1.0); o.put(r["id"] + "~" + k, y, np.load(r["truth"]), at=FS, kind=np.load(r["kind"]), sex=r["sex"], speaker=r["speaker"], cell=k); o.rows[-1]["second"] = r["second"]


def second(a, o):
    """the second creak maker"""
    import parselmouth; from parselmouth.praat import call; from closures import rate_track
    C = load(a["creak2"], "creak2")
    for x, R in readers(a).items():
        for r in R[10:20] if x == "M" else R[6:16]:
            z = down(part(r["file"], 25, 20)); n = len(z) // 160 + 1; pp = call(parselmouth.Sound(z, SR), "To PointProcess (periodic, cc)", 60, 500); t = np.array([call(pp, "Get time from index", i + 1) for i in range(int(call(pp, "Get number of points")))]); ok, some = praat(z); pad = lambda q: np.pad(np.asarray(q, float), (0, n))[:n]; ok, some = pad(ok), pad(some)
            marks = [m for m in np.split(t, np.flatnonzero(np.diff(t) > .02) + 1) if len(m) > 2]
            for nm, f in (("weak", C.weak), ("apart", C.apart)):
                y, P, K = f(z, marks, rng_of(nm, r["speaker"])); K = K[:n]; q = rate_track(np.sort(np.concatenate(P)), n)[0]; ch = K > 0; edge = uniform_filter1d(ch.astype(float), 5); c = np.where(ch, np.where(q > 0, q, np.nan), ok); c = np.where((edge > 0) & (edge < 1), np.nan, c); c = np.where(ch & (some <= 0), np.nan, c)
                rg = rng_of(nm, r["speaker"], "room"); y = y / active(y) * .05 + shaped(len(y), rg, room) * 10 ** (rg.uniform(-62, -52) / 20); o.put(f"second-{r['speaker']}-{nm}", y, c, kind=np.vectorize({0: 0, 2: 4, 3: 1}.get)(K), sex=x, speaker=r["speaker"], cell=nm)


# ---------------------------------------------------------------- everyday voice
def ordinary(a, o):
    for x, R in readers(a).items():
        for r in R:
            y = part(r["file"], 0, 30.012); c, _ = praat(down(y)); c = slips(c)
            for cut in (0, 12): z = y[cut * FS // 1000:][:30 * FS]; q = np.interp(np.arange(3000) + cut / 10, np.arange(len(c)), np.nan_to_num(c)) if cut else c; j = np.minimum(np.arange(3000) + cut // 10, len(c) - 1); j2 = np.minimum(j + (cut % 10 > 0), len(c) - 1); u = cut % 10 / 10; q = np.where((np.nan_to_num(c[j]) > 0) & (np.nan_to_num(c[j2]) > 0), (1 - u) * c[j] + u * c[j2], np.where((c[j] == 0) & (c[j2] == 0), 0, np.nan)); o.put(f"ord-{r['speaker']}-{cut}", z, q, at=FS, sex=x, speaker=r["speaker"], cell=f"cut{cut}")


def mics(a, o):
    """34 voices through 14 kinds of bad microphone; truth from the clean recording"""
    for l in ("deep", "men", "women"):
        J = jl(f"{a['data']}/work/suppress/lists/{l}.json"); T = {r["id"].split("~")[0]: not_doubled(slips(np.load(r["ref"])), down(part(r["file"], 0, 30))) for r in J if r["kind"] == "clean"}
        for r in J: o.put("mic-" + r["id"], part(r["file"], 0, 12), T[r["id"].split("~")[0]], at=FS, sex=r["sex"], speaker=r["speaker"], cell=r["kind"], voices=l)


def mics_real(a, o):
    """as recorded: Common Voice and Samromur readers kept out of training (every 25th), those with the weakest first partial or the hardest noise gates"""
    P = a["data"] + "/work/data/pack2"; J = [r for k, r in enumerate(jl(P + "/more.json")) if k % 25 == 0 and r["sex"] in ("F", "M") and r["n"] > 45 * SR]
    for x in "FM":
        R = [r for r in J if r["sex"] == x]; h = sorted(R, key=lambda r: r["h1"])[:10]; R = h + sorted((r for r in R if r not in h), key=lambda r: -r["zero"])[:10]
        for k, r in enumerate(R): z = np.fromfile(f"{P}/{r['file']}", np.int16, count=30 * SR, offset=2 * (r["start"] + 10 * SR)) / 32768; o.put(f"asis-{x}{k}", z, slips(praat(z)[0]), sex=x, speaker=f"asis-{x}{k}", cell="weak first partial" if k < 10 else "hard gate")


def low(a, o):
    """men lowered to 72 Hz, men and women of EARS in a low voice"""
    L = a["data"] + "/floor/low"
    for r in jl(L + "/low.json"):
        if "user" in r["group"] or r["sex"] != "M": continue
        c = np.load(f"{L}/streams/{r['id']}.npy"); o.put("low-" + r["id"], None, not_doubled(slips(c), down(np.fromfile(r["file"], "<f4"))), file=r["file"], sex="M", speaker=r["id"], cell="lowered" if "shifted" in r["group"] else "low voice")
    for r in jl(a["data"] + "/ears/ears.json"):
        if r["var"] == "L" and r["sex"] == "F": y = part(r["file"], 5, 30); z = down(y); o.put("low-" + r["id"], y, not_doubled(slips(praat(z)[0]), z), at=FS, sex="F", speaker=r["speaker"], cell="low voice")


def quieter(x, rng, db, noise=-60):
    """the voice db softer than a normal one (-26 dBFS) over the same room noise"""
    return x / active(x) * 10 ** ((-26 - db) / 20) + shaped(len(x), rng, room) * 10 ** (noise / 20)


def light(a, o):
    """a flute-like source: the spectrum falls 6-12 dB more per octave from the first partial on, with breath noise, soft, over room noise; and EARS high voices as they are"""
    for x, R in readers(a).items():
        for r in R[:10] if x == "F" else R[10:20]:
            rng = rng_of("light", r["speaker"]); z = down(part(r["file"], 5, 25)); m = np.median(praat(z)[1][praat(z)[1] > 0]); target = rng.uniform(200, 270) if x == "F" else rng.uniform(180, 240); y, _, _ = world(z, target / m); c = slips(praat(y)[0])
            s, br = rng.uniform(6, 12), rng.uniform(-22, -10); f = np.fft.rfftfreq(len(y), 1 / SR); y2 = np.fft.irfft(np.fft.rfft(y) * 10 ** (-s * np.log2(np.maximum(f, target) / target) / 20), len(y)); env = np.sqrt(uniform_filter1d(y2 ** 2, 480)); y2 = y2 + env * shaped(len(y), rng, lambda f: -3 * np.log2(np.maximum(f, 1000) / 1000) - 20 * (f < 500)) * 10 ** (br / 20)
            o.put(f"light-{r['speaker']}", quieter(y2, rng, rng.uniform(5, 18)), c, sex=x, speaker=r["speaker"], cell="flute")
    for r in jl(a["data"] + "/ears/ears.json"):
        if r["var"] == "H": y = part(r["file"], 5, 25); o.put("high-" + r["id"], y, slips(praat(down(y), 600)[0]), at=FS, sex=r["sex"], speaker=r["speaker"], cell="high voice")


def soft(a, o):
    for x, R in readers(a).items():
        for k, r in enumerate(R[:10]):
            z = down(part(r["file"], 30, 20)); p = praat(z)[1]; m = np.median(p[p > 0]); lo, hi = (165, 220) if x == "F" else (80, 130); z = z if lo < m < hi else world(z, np.sqrt(lo * hi) / m)[0]; o.put(f"soft-{r['speaker']}", quieter(z, rng_of("soft", r["speaker"]), 10 if k % 2 else 20), slips(praat(z)[0]), sex=x, speaker=r["speaker"], cell="10 dB" if k % 2 else "20 dB")


# ---------------------------------------------------------------- noise, hum, other people
GROUPS = {"animals": "dog rooster pig cow frog cat hen insects sheep crow chirping_birds crickets", "engines": "helicopter chainsaw engine train airplane vacuum_cleaner washing_machine hand_saw", "alarms and bells": "siren car_horn church_bells clock_alarm",
          "weather and water": "rain sea_waves crackling_fire water_drops wind pouring_water toilet_flush thunderstorm", "household": "door_wood_knock mouse_click keyboard_typing door_wood_creaks can_opening clock_tick glass_breaking fireworks"}
GROUPS = {c: g for g, q in GROUPS.items() for c in q.split()}
def esc(a):
    """ESC-50, folds 1-4 without human sounds: category -> its clips (fold 5 stays closed)"""
    import csv, zipfile, soundfile as sf
    z = zipfile.ZipFile(a["data"] + "/esc/esc50.zip"); m = next(n for n in z.namelist() if n.endswith("esc50.csv")); D = {}
    for r in csv.DictReader(io.StringIO(z.read(m).decode())):
        if r["fold"] != "5" and not 20 <= int(r["target"]) < 30: D.setdefault(r["category"], []).append(r["filename"])
    return D, lambda n: sf.read(io.BytesIO(z.read(m.rsplit("meta/", 1)[0] + "audio/" + n)))[0]


def line(n, rng, f0, partials, wobble=0.0, at=SR):
    """a hum or fan line: partials of f0 falling 1.2 per octave, steady within `wobble` cents"""
    t = np.arange(n) / at; f = f0 * 2 ** (wobble / 1200 * np.sin(2 * np.pi * .3 * t + rng.uniform(0, 6))); ph = 2 * np.pi * np.cumsum(f) / at; y = sum(np.sin(h * ph + rng.uniform(0, 6)) / h ** rng.uniform(.6, 1.6) for h in range(1, partials + 1)); return y / rms(y)


def in_noise(a, o):
    """10 women and 10 men; every condition with 5 and 5 of them"""
    D, clip = esc(a); mach = ["engine", "washing_machine", "vacuum_cleaner", "airplane", "train", "helicopter", "chainsaw"]; C = [(k, db) for k in ("rumble", "room", "machine") for db in (10, 5)] + [(k, db) for k in ("hum", "fan") for db in (20, 10, 0)]
    for x, R in readers(a).items():
        for k, r in enumerate(R[5:15]):
            z = down(part(r["file"], 60, 20)); c = slips(praat(z)[0]); v = active(z)
            for n, (nm, db) in enumerate(C):
                if (n + k) % 2: continue
                rng = rng_of(nm, db, r["speaker"]); other = None
                if nm == "rumble": y = shaped(len(z), rng, rumble) * np.interp(np.arange(len(z)), np.linspace(0, len(z), 40), rng.uniform(.5, 1.5, 40)); y /= rms(y)
                if nm == "room": y = shaped(len(z), rng, room)
                if nm == "machine": q = D[mach[(n + k) % len(mach)]]; y = np.concatenate([resample_poly(clip(q[i]), 160, 441) for i in rng.choice(len(q), 4, replace=False)])[:len(z)]; y = y / (rms(y) + 1e-9)
                if nm in ("hum", "fan"): f0 = float(rng.choice([50., 60., 100., 120.])) if nm == "hum" else float(rng.uniform(75, 240)); y = line(len(z), rng, f0, 8 if nm == "hum" else 6, 0 if nm == "hum" else 1); other = np.full(len(c), f0)
                o.put(f"noise-{r['speaker']}-{nm}{db}", (z + y * v * 10 ** (-db / 20)) / v * .05, c, other=other, sex=x, speaker=r["speaker"], cell=f"{nm} {db} dB")


def whisper(z, rng):
    """the voiced source replaced by noise: prediction filter per 20 ms, noise at the residual's level, less level than voice below 500 Hz"""
    from scipy.linalg import solve_toeplitz
    n, h = 480, 160; w = np.hanning(n); y = np.zeros(len(z) + n); e = rng.normal(size=len(z) + n)
    for i in range(0, len(z) - n, h):
        s = np.append(0, np.diff(z[i:i + n])) * w; r = np.correlate(s, s, "full")[n - 1:n + 18]
        if r[0] < 1e-10: continue
        r[0] *= 1.001; A = np.r_[1, solve_toeplitz(r[:-1], -r[1:])]; y[i:i + n] += lfilter([1], A, e[i:i + n] * w) * np.sqrt(max(1e-12, r[:19] @ A) / n) * w
    b = butter(2, 400, "hp", fs=SR, output="sos"); return sosfiltfilt(b, y[:len(z)])


def others(a, o):
    """a second talker 10 and 20 dB under the voice, music 15 dB under it, music alone, whisper"""
    R = readers(a); mus = [q for q in jl(a["music"] + "/noise.json") if q["kind"] == "music" and not q["train"] and q["n"] > 45 * SR] if a.get("music") else []       # the recordings that noise_pack.py keeps out of training
    tune = lambda q: np.fromfile(a["music"] + "/noise.i16", "<i2", count=20 * SR, offset=2 * (q["start"] + 15 * SR)) / 32768.
    for x in "FM":
        for k, r in enumerate(R[x][:10]):
            z = down(part(r["file"], 8, 20)); c = slips(praat(z)[0]); v = active(z); q = R["FM"[(x == "F") ^ (k % 2)]][19 - k]; w = down(part(q["file"], 40, 20)); cw = slips(praat(w)[0])
            for db in (10, 20): o.put(f"talk-{r['speaker']}-{db}", (z + w / active(w) * v * 10 ** (-db / 20)) / v * .05, c, other=np.nan_to_num(cw), sex=x, speaker=r["speaker"], cell=f"second talker {db} dB")
            if mus: m = tune(mus[(2 * k + (x == "M")) * len(mus) // 20]); m = np.pad(m, (0, len(z)))[:len(z)]; cm = np.nan_to_num(praat(m, 600)[1]); cm = np.pad(cm, (0, len(c)))[:len(c)]; o.put(f"music-{r['speaker']}", (z + m / active(m) * v * 10 ** -.75) / v * .05, c, other=cm, sex=x, speaker=r["speaker"], cell="music 15 dB"); o.put(f"musiconly-{x}{k}", m / active(m) * .03, np.zeros(len(c)), sex="-", speaker=f"music{x}{k}", cell="music alone")
            y = whisper(z, rng_of("whisper", r["speaker"])); y = y / active(y) * .02 + shaped(len(y), rng_of("w", r["speaker"]), room) * 10 ** -3; o.put(f"whisper-{r['speaker']}", y, np.zeros(len(c)), sex=x, speaker=r["speaker"], cell="whisper")


def silence(a, o):
    """no voice at all: ESC-50 in five groups, coloured noise, hum and fans alone"""
    D, clip = esc(a)
    for c, f in D.items(): x = np.concatenate([resample_poly(clip(n), 160, 147) for n in np.random.default_rng(0).permutation(f)[:8]]); o.put("esc-" + c, x, np.zeros(len(x) // 480 + 1), at=FS, sex="-", speaker=c, cell=GROUPS[c])
    n = 30 * SR
    for k, g in {"white": lambda f: 0 * f, "pink": lambda f: -3 * np.log2(f / 1000), "brown": lambda f: -6 * np.log2(np.maximum(f, 30) / 1000), "room": room, "rumble": rumble}.items():
        for db in (-50, -35): o.put(f"col-{k}{db}", shaped(n, rng_of(k, db), g) * 10 ** (db / 20), np.zeros(n // 160 + 1), sex="-", speaker=k, cell="coloured noise")
    for k, (f0, h) in {"hum50": (50, 8), "hum60": (60, 8), "hum100": (100, 5), "hum120": (120, 6), "fan88": (88, 6), "fan143": (143, 5), "fan210": (210, 4), "fan330": (330, 3)}.items():
        g = rng_of(k); o.put(k, (line(n, g, f0, h, 1.0 if "fan" in k else 0) + shaped(n, g, room) * .1) * .01, np.zeros(n // 160 + 1), other=np.full(n // 160 + 1, float(f0)), sex="-", speaker=k, cell="hum alone")


# ---------------------------------------------------------------- held notes, singing, switches
def held(a, o):
    """written by held.mjs from scripts/notch-adversarial"""
    for r in jl(a["held"] + "/held.json"): c = np.load(a["held"] + "/" + r["file"] + ".npy") if os.path.exists(a["held"] + "/" + r["file"] + ".npy") else np.fromfile(a["held"] + "/" + r["file"] + ".truth", "<f4"); o.put(f"held-{r['n']}", np.fromfile(a["held"] + "/" + r["file"] + ".f32", "<f4"), c, at=FS, sex="M" if r["f0"] < 150 else "F", speaker=f"held-{r['n']}", cell=r["family"], name=r["name"])


def singing(a, o):
    import soundfile as sf
    for i in range(1, 41):
        x, sr = sf.read(f"{a['singing']}/Audio/vocadito_{i}.wav"); x = resample_poly(x if x.ndim == 1 else x[:, 0], 160, 441); q = np.loadtxt(f"{a['singing']}/Annotations/F0/vocadito_{i}_f0.csv", delimiter=","); T = np.arange(len(x) // 160 + 1) * .01; j = np.clip(np.searchsorted(q[:, 0], T), 1, len(q) - 1); u, w = q[j - 1, 1], q[j, 1]
        c = np.where((u > 0) & (w > 0), np.where(T - q[j - 1, 0] < q[j, 0] - T, u, w), np.where((u <= 0) & (w <= 0), 0, np.nan)); o.put(f"voc-{i}", x, c, sex="-", speaker=f"voc-{i}", cell="singing")
    for r in readers(a)["F"][:10]:
        g = rng_of("high", r["speaker"]); z = down(part(r["file"], 5, 20)); p = praat(z)[1]; y, f, k = world(z, g.uniform(520, 680) / np.median(p[p > 0])); t = np.nan_to_num(praat(z)[0]) * k[0]; c = praat(z)[0] * k[0]; o.put(f"above-{r['speaker']}", y / active(y) * .05, c, sex="F", speaker=r["speaker"], cell="above 400 Hz")


def switches(a, o):
    """a deep and a high voice in turn every 3 s; one speaker moving 0.8-1.2 octaves in ordinary voice, gaps of 0-400 ms; each also through the webcam"""
    Z = load(a["mics"]); L = [[r for r in jl(f"{a['data']}/work/suppress/lists/{l}_clean.json")] for l in ("deep", "women")]; n = 0
    def both(id, y, c, **row):
        nonlocal n
        o.put(id, y, c, **row); d = Z.damage(up(y), seed=7000 + n, kind="webcam", strength=.5); n += 1; row["cell"] += ", webcam"; o.put(id + "~webcam", d, c, at=FS, **row)
    for i, (p, q) in enumerate(zip(L[0][:10], L[1][:10])):
        xs = [down(np.fromfile(r["file"], "<f4")) for r in (p, q)]; cs = [slips(np.load(r["ref"])) for r in (p, q)]; m = min(6, int(min(map(len, xs)) / SR / 3)); y, c = [], []
        for k in range(m): s = k % 2; y.append(xs[s][k * 3 * SR:(k + 1) * 3 * SR] / active(xs[s]) * .05); c.append(cs[s][k * 300:(k + 1) * 300])
        both(f"sw-two{i}", np.concatenate(y), np.r_[np.concatenate(c), 0], sex="MF"[i % 2], speaker=f"two{i}", cell="two voices", every=3.0)
    for x, R in readers(a).items():
        for r in R[4:14]:
            g = rng_of("switch", r["speaker"]); z = down(part(r["file"], 10, 18)); p = praat(z)[1]; m = np.median(p[p > 0]); base = np.clip(m, 85, 130) if x == "M" else np.clip(m, 170, 240); hi = 2 ** g.uniform(.8, 1.2); lo = 1.0
            if x == "F": hi, lo = 1.0, 1 / hi
            at = np.cumsum(np.r_[0, g.uniform(1.5, 3, 20)]); at = at[at < 18]; k = np.arange(int(18 / .005) + 2) * .005; s = (np.searchsorted(at, k, side="right") - 1) % 2; y, f, _ = world(z, np.where(s == 0, lo, hi) * base / m); T = np.arange(1801) * .01; s10 = (np.searchsorted(at, T, side="right") - 1) % 2
            c = praat(z)[0]; c = np.pad(c, (0, 1801))[:1801] * np.where(s10 == 0, lo, hi) * base / m
            for t in at[1:]:           # a gap of 0-400 ms at most changes
                w = g.choice([0, 0, .1, .2, .4]); i0, i1 = int((t - w / 2) * SR), int((t + w / 2) * SR); e = 160
                if w: h = np.ones(i1 - i0 + 2 * e); h[:e] = np.linspace(1, 0, e); h[e:-e] = 0; h[-e:] = np.linspace(0, 1, e); y[i0 - e:i0 - e + len(h)] *= h[:len(y[i0 - e:i0 - e + len(h)])]; c[(T >= t - w / 2) & (T <= t + w / 2)] = 0
                c[(np.abs(T - t) < .016) | (np.abs(T - t + w / 2) < .02) | (np.abs(T - t - w / 2) < .02)] = np.nan
            both(f"sw-one-{r['speaker']}", y / active(y) * .05 + shaped(len(y), g, room) * 10 ** -3, c, sex=x, speaker=r["speaker"], cell="one voice", changes=[round(float(t), 3) for t in at[1:]])


SETS = dict(real=real, sung_fry=sung_fry, alternate=alternate, simulated=simulated, simulated_mics=simulated_mics, second=second, ordinary=ordinary, mics=mics, mics_real=mics_real, low=low, light=light, soft=soft, in_noise=in_noise, others=others, silence=silence, held=held, singing=singing, switches=switches)
QUICK = dict(real=1, sung_fry=2, alternate=4, simulated=5, simulated_mics=8, second=6, ordinary=16, mics=24, mics_real=8, low=9, light=10, soft=5, in_noise=12, others=9, silence=9, held=17, singing=11, switches=10)     # one stream in so many


def join(a):
    J = []
    for k in SETS:
        f = f"{a['out']}/rows/{k}.json"
        if not os.path.exists(f): print("missing:", k); continue
        R = jl(f); count = {}
        for r in R: c = (r["sex"], r["cell"] if len({q["cell"] for q in R}) < 5 else ""); n = count.get(c, 0); count[c] = n + 1; r["quick"] = n % QUICK[k] == QUICK[k] // 2 if QUICK[k] > 1 else r["cell"] == "creak" or n % 8 == 0
        J += R; print(k.ljust(16), str(len(R)).rjust(4), "streams", str(round(sum(r["seconds"] for r in R) / 60, 1)).rjust(6), "min, quick", sum(r["quick"] for r in R), round(sum(r["seconds"] for r in R if r["quick"]) / 60, 1))
    assert len({r["id"] for r in J}) == len(J), "an id twice"; assert all(r["part"] == "dev" for r in J)
    json.dump(J, open(a["out"] + "/dev.json", "w"), indent=0); print("all", len(J), "streams", round(sum(r["seconds"] for r in J) / 60), "min; quick", round(sum(r["seconds"] for r in J if r["quick"]) / 60, 1), "min")


if __name__ == "__main__":
    a = args(); polite(2)
    if os.name == "nt": import ctypes; ctypes.windll.kernel32.GetCurrentProcess.restype = ctypes.c_int      # the simulators lower their priority themselves and expect the default
    a["creak"], a["gen"], a["creak2"] = (a.get("creak", ",,") + ",,").split(",")[:3]; todo = [v for v in sys.argv[1:] if not v.startswith("--")]
    for k in todo:
        if k == "list": join(a); continue
        import time; t = time.time(); o = Out(a["out"], k); SETS[k](a, o); o.done(); print("  ", round(time.time() - t), "s", flush=True)
