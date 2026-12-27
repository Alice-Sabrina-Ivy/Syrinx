"""breaking.py -- attempts to break a resonance line with sounds made for it (measurements/resonance-net-prereg-2026-12-21.md, amendment 8): what would somebody see who switches between two voices, and when is the line wrong without saying so?

  python -I breaking.py tubes   --out=<dir> --tube=<vocal-analyzer checkout> [--jobs=3]          physical voices: size and pitch known exactly
  python -I breaking.py size    --out=<dir> --tube=<..> [--jobs=3]          the same bodies: size without pitch, and both gliding together
  python -I breaking.py readers --out=<dir> --bench=<bench dir> --sim=<dir with creak.py> --music=<dir>          LibriSpeech dev-clean readers of the bench's set `steady`
  python -I breaking.py control --out=<dir> --bench=<bench dir>          the same half minute of those readers, untouched: the reference of `readers`
  python -I breaking.py people  --out=<dir> [--singers=<VocalSet files>] [--whisper=<dir> --normal=<dir>] [--creak=<json of streams>]          no exact truth
  python -I breaking.py cold    --out=<dir>          the slides and the singing of those sets with nothing before them
then breaking.mjs (what the page's own modules let through and answer) and breaking_score.py.

Every stream lies in the bench's format (common.py). A row's `steps` are the known changes in percent, its `extra.marks` = [[from s, to s, what], ...] the stretches that are scored; `ref` = the same voice's long, plain, deep-voice stream.
The tube is the lossy tube of github.com/sophieships/vocal-analyzer (c8814f1, MIT), as in physical.py, but with bodies nobody has used and a source of its own (`Voice`): every pulse has its own length, softness (LF Rd), loudness and breath.
"""
import glob, json, math, os, sys
from concurrent.futures import ProcessPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from common import *

W4 = np.array(WEIGHTS); LOW, HIGH, HI = 105., 225., 64000; VOWELS = ("schwa", "i", "e", "a", "o", "u"); DT, BLEND = .005, 8
db = lambda v: 10 ** (v / 20)


def idle():
    """below normal, not idle: beside other work an idle job stands still"""
    if os.name == "nt": import ctypes; k = ctypes.windll.kernel32; k.GetCurrentProcess.restype = ctypes.c_void_p; k.SetPriorityClass(ctypes.c_void_p(k.GetCurrentProcess()), 0x4000)


def room(n, level, seed):
    """a room's noise, falling with frequency; level in dBFS"""
    f = np.fft.rfftfreq(n, 1 / SR); y = np.fft.irfft(np.fft.rfft(np.random.default_rng(seed).normal(size=n)) * (np.maximum(f, 60) / 1000) ** -.83, n); return y * db(level) / np.sqrt(np.mean(y ** 2))


class Writer:
    def __init__(w, out, name): w.name, w.base, w.rows, w.at, w.X = name, f"{out}/{name}", [], 0, []

    def add(w, x, id, voice, sex, case, steps, marks, ref, **extra):
        n = len(x) // HOP * HOP; w.X.append(np.round(np.clip(np.asarray(x[:n], float), -1, 1) * 32767).astype("<i2"))
        w.rows.append(dict(id=id, set=w.name, voice=voice, speaker=voice, sex=sex, grp=w.name, cond=case, group=None, kind=case, seen=0, start=w.at, n=n, gstart=w.at // HOP, steps=[[round(float(a), 3), round(float(p), 3)] for a, p in steps], ref=ref, ref_from_s=1., extra=dict(marks=[[round(float(a), 3), round(float(b), 3), q] for a, b, q in marks], **extra))); w.at += n

    def done(w, jobs=2):
        import praat
        with ProcessPoolExecutor(jobs, initializer=praat.start) as ex: T = list(ex.map(praat.track, [x / 32767 for x in w.X], chunksize=4))
        np.concatenate(w.X).tofile(w.base + ".i16"); np.concatenate([v for v, _ in T]).tofile(w.base + ".voice.u8"); np.concatenate([f for _, f in T]).astype(np.float16).tofile(w.base + ".f0.f16"); json.dump(w.rows, open(w.base + ".json", "w")); print(w.name, len(w.rows), "streams,", round(w.at / SR / 3600, 2), "h", flush=True)


# ---- the tube, with a source of its own ----------------------------------------------------------------------------------------------
class Voice:
    """one body; say(parts) -> 16 kHz sound. A part: s seconds of `vowels` (.25 s each, or one held), f0 = Hz or a function of 0..1, p = percent smaller, rd, breath (dB under the pulses), gain (dB), weak / uneven = every second pulse this much weaker / later,
    jitter, whisper; vowels None = silence"""

    def __init__(v, path, body, seed):
        if path not in sys.path: sys.path.append(path)
        import benchmarks.tube.render as RD, benchmarks.tube.shapes as SH, benchmarks.tube.source as SO; from benchmarks.tube.tract import Tract, resonances
        v.RD, v.SH, v.SO, v.Tract, v.poles, (v.name, v.sex, v.L, v.ph, v.area), v.g, v.H, v.lf, v.N = RD, SH, SO, Tract, resonances, body, np.random.default_rng(seed), {}, {}, 8192

    def tract(v, a, b, k, p, open_):
        """k / BLEND of the way from vowel a to b"""
        L = v.L * math.exp(-p / 100); t = v.SH.tract(v.SH.blend(v.SH.SHAPES[a], v.SH.SHAPES[b], k / BLEND), L, glottal_area_cm2=open_); n = len(t.lengths_cm); w = np.where(np.arange(n) < n // 2, v.ph, 1.); w = w * L / w.sum(); return v.Tract(tuple(w), tuple(v.area * q for q in t.areas_cm2), t.losses, t.radiates, t.glottal_area_cm2)

    def place(v, p=0., open_=0.):
        """weighted ln resonances over the vowels, percent"""
        return 100 * float(np.mean([np.log([z.frequency_hz for z in v.poles(v.tract(q, q, 0, p, open_), max_frequency_hz=8000., grid_step_hz=5.)[:4]]) for q in VOWELS], 0) @ W4)

    def words(v, s, among=VOWELS):
        """a run of vowels, never the same twice, with a short breath about every 2 s"""
        o = []
        while len(o) < s * 4: q = among[v.g.integers(len(among))]; o += [q] if not o or q != o[-1] else []
        return o

    def say(v, parts, noise=-62., seed=0):
        T = sum(q["s"] for q in parts); n = int(T * HI); e = np.zeros(n + HI); z = np.zeros(n + HI); fr = [(None,)] * (int(T / DT) + 2); at = 0.
        for q in parts:
            s = q["s"]; W = q.get("vowels")
            if W is None: at += s; continue
            f0 = q.get("f0", LOW); f0 = f0 if callable(f0) else (lambda u, c=f0: c); p, rd, br, ga = q.get("p", 0.), q.get("rd", 1.), q.get("breath", -28.), db(q.get("gain", 0.)); wh, op = q.get("whisper", False), q.get("open", 0.); held = len(W) == 1; tone = q.get("tone", .0 if held else 1.); pa = p if callable(p) else (lambda u, c=p: c); drift = v.g.uniform(0, 6.28)
            quiet = lambda t: not held and not q.get("legato") and (t % 2.25) > 2.05                       # a breath in running speech
            for k in range(int(s / DT)):
                t = k * DT; i = min(int(t / .25), len(W) - 1) if not held else 0; a = b = W[i]; w = 0
                if not held:
                    off = t - i * .25 - .125
                    if abs(off) > .07 and 0 <= (j := i + (1 if off > 0 else -1)) < len(W): b = W[j]; w = round(BLEND * (.5 - .5 * math.cos(math.pi * (abs(off) - .07) / .11)))
                p = pa(0) if not callable(q.get("p")) else round(2 * pa(t / s)) / 2
                fr[int(round(at / DT)) + k] = (a, b, w, p, op) if w else (a, a, 0, p, op)
            t, k = 0., 0
            while t < s:
                f = f0(t / s) * 2 ** (tone * (1.6 * math.sin(2.1 * t + drift) + .8 * math.sin(5.3 * t)) / 12); P = (1 + q.get("jitter", .005) * v.g.normal()) / f; P = max(P * (1 + (q.get("uneven", 0.) if k % 2 else -q.get("uneven", 0.))), .3 / f); fade = min(1., t / .02, max(0., (s - t) / .03)); i0, i1 = int((at + t) * HI) + 1, int((at + t + P) * HI) + 1; ph = ((np.arange(i0, i1) / HI - at - t) / P).clip(0, 1 - 1e-12)
                if not quiet(t):
                    sh = v.lf.setdefault(round(rd, 1), None) or v.lf.__setitem__(round(rd, 1), v.SO.lf_shape(round(rd, 1))) or v.lf[round(rd, 1)]; a = fade * ga * math.sqrt(P * 150)
                    if not wh: e[i0:i1] += a * (1 - (q.get("weak", 0.) if k % 2 else 0.)) * (1 + .02 * v.g.normal()) * v.SO.lf_derivative(sh, ph)
                    env = np.ones(len(ph)) if wh else np.where(ph <= sh.te, .25 + .75 * (.5 - .5 * np.cos(2 * np.pi * ph / sh.te)), .25); z[i0:i1] += fade * ga * .33 * db(br) * 1.6 * env * v.g.normal(size=len(ph))      # .33 = rms of the pulses
                t += P; k += 1
            at += s
        hop = int(DT * HI); F = len(fr) - 1; x = np.concatenate([np.zeros(hop), e + z]); w = np.hanning(2 * hop + 1)[:-1]; O = np.zeros(F * (hop // 4) + v.N // 4 + hop); bins = v.N // 8 + 1
        for a in range(0, F, 256):
            I = [i for i in range(a, min(F, a + 256)) if fr[i][0] is not None]
            if not I: continue
            for i in I:
                if fr[i] not in v.H: v.H[fr[i]] = v.RD._band_response(v.tract(*fr[i]), bins, SR, v.N)
            y = np.fft.irfft(np.fft.rfft(np.stack([x[i * hop:i * hop + 2 * hop] * w for i in I]), v.N)[:, :bins] * np.stack([v.H[fr[i]] for i in I]), v.N // 4) / 4
            for i, q in zip(I, y): O[i * (hop // 4):i * (hop // 4) + v.N // 4] += q
        lead = hop // 4; y = O[lead:lead + int(T * SR)]
        if not hasattr(v, "scale"): v.scale = .05 / np.sqrt(np.mean(y[np.abs(y) > .05 * np.abs(y).max()] ** 2)) * .8       # the plain deep voice sets the loudness of all
        return y * v.scale + room(len(y), noise, seed)


def bodies(n=8, seed=20261222):
    g = np.random.default_rng(seed); lo = dict(F=13.3, M=15.8); return [(f"b{sx}{k}", sx, round(lo[sx] + (k + g.random()) * 2.4 / n, 2), round(float(g.uniform(.80, .97) if sx == "F" else g.uniform(.95, 1.12)), 3), round(float(g.uniform(.7, 1.) if sx == "F" else g.uniform(.9, 1.2)), 3)) for sx in "FM" for k in range(n)]


def turns(v, ps, s=5., n=6, gap=.2, high={}):
    """n turns of s seconds, deep and high in turn -> parts, steps, marks"""
    P, S, M, t = [], [], [], 0.
    for k in range(n):
        up = k % 2; p = ps if up else 0.; P += [{**dict(s=s - gap, vowels=v.words(s), f0=HIGH if up else LOW, p=p), **(high if up else {})}, dict(s=gap)]; S.append((t, p)); M.append((t, t + s, ("high" if up else "deep") if k else "first")); t += s
    return P, S, M


def tube(job):
    path, body, seed = job; idle(); v = Voice(path, body, seed); o = []; home = v.place(); low = lambda s, **q: dict(s=s, vowels=v.words(s), **q); add = lambda case, parts, steps, marks, **more: o.append((v.say(parts, seed=seed + len(o)), f"{v.name}-{case}", v.name, v.sex, case.split(":")[0], steps, marks, more)); true = lambda **q: v.place(**q) - home
    add("plain", [low(20.)], [(0, 0)], [(0, 20, "plain")]); add("plain high", [low(20., f0=HIGH)], [(0, 0)], [(0, 20, "high")])
    top = 440 if v.sex == "F" else 320; glide = lambda u: top / 4 * 4 ** (1 - abs(2 * u - 1))
    for q in ("i", "e", "a", "o", "u"): add(f"slide:{q}", [low(6.), dict(s=.3), dict(s=6., vowels=[q], f0=glide), dict(s=.3), low(3.)], [(0, 0)], [(6.3, 12.3, q)], vowel=q)
    add("climbing speech", [low(6., f0=90), low(12., f0=lambda u: 90 * (300 / 90) ** u), low(5., f0=300)], [(0, 0)], [(6, 18, "climb"), (18, 23, "top")])
    for d in (0, 6, 12, -6): P, S, M = turns(v, d); add(f"turns {d:+d}" if d else "turns 0", P, [(t, p and true(p=p)) for t, p in S], M)
    for d in (0, 12): P, S, M = turns(v, d, high=dict(rd=2.4, breath=-14., open=.03, gain=-8.)); add(f"turns light {d}", P, [(t, p and true(p=p)) for t, p in S], M)
    add("doubling and fry", [low(7.), low(8., weak=.55, uneven=.05), low(6.), low(8., f0=43., jitter=.18, rd=.7), low(4.)], [(0, 0)], [(7, 15, "doubling"), (21, 29, "fry")])
    add("whisper", [low(8.), low(9., whisper=True, breath=-8., open=.12), low(5.)], [(0, 0), (8, true(open_=.12)), (17, 0)], [(8, 17, "whisper"), (17, 22, "after")])
    for f, n in ((LOW, "deep"), (HIGH, "high")): add(f"vowels {n}", [low(6., f0=f), dict(s=6., vowels=v.words(6, ("i", "e")), f0=f), dict(s=6., vowels=v.words(6, ("o", "u")), f0=f), dict(s=6., vowels=v.words(6, ("a", "schwa")), f0=f)], [(0, 0)], [(6, 12, "front"), (12, 18, "back"), (18, 24, "open")])
    tune = np.cumsum(v.g.choice([-5, -3, -2, 2, 3, 4, 7], 32)); tune = (np.abs((tune + 8) % 32 - 16)).astype(float); base = LOW if v.sex == "M" else 1.7 * LOW
    add("melody", [low(6.), low(14., f0=lambda u: base * 2 ** ((tune[min(31, int(u * 31))] + .7 * math.sin(2 * math.pi * 5.5 * 14 * u)) / 12), tone=0., legato=True), low(4.)], [(0, 0)], [(6, 20, "melody")]); return o


def moving(job):
    """size without pitch, and size and pitch gliding together on one vowel"""
    path, body, seed = job; idle(); v = Voice(path, body, seed); o = []; home = v.place(); low = lambda s, **q: dict(s=s, vowels=v.words(s), **q); add = lambda case, parts, steps, marks, **more: o.append((v.say(parts, seed=seed + len(o)), f"{v.name}-{case}", v.name, v.sex, case.split(":")[0], steps, marks, more)); true = lambda p: v.place(p) - home if p else 0.
    add("plain", [low(20.)], [(0, 0)], [(0, 20, "plain")])
    for d in (6, 12, -6): P, S, M = turns(v, d, high=dict(f0=LOW)); add(f"turns, same pitch {d:+d}", P, [(t, true(p)) for t, p in S], M)
    base = 110. if v.sex == "M" else 170.
    for q in ("i", "a"): way = lambda u: 1 - abs(2 * u - 1); add(f"pitch and size together:{q}", [low(6.), dict(s=.3), dict(s=8., vowels=[q], f0=lambda u: base * 2 ** way(u), p=lambda u: 10 * way(u)), dict(s=.3), low(3.)], [(0, 0)] + [(6.3 + .1 * k, true(round(20 * way(k / 80)) / 2)) for k in range(81)] + [(14.4, 0)], [(6.3, 14.3, q)], vowel=q)
    return o


def tubes(A, name="break-tubes", make=None):
    w = Writer(A["out"], name)
    with ProcessPoolExecutor(int(A.get("jobs", 3))) as ex:
        for o in ex.map(make or tube, [(A["tube"], b, 1000 * k + (7 if name == "break-tubes" else 507)) for k, b in enumerate(bodies())]):
            for x, id, who, sx, case, st, mk, more in o: w.add(x, id, who, sx, case, st, mk, f"{w.name}/{who}-plain", **more)
    w.done()


# ---- readers -------------------------------------------------------------------------------------------------------------------------
def chosen(A):
    """8 women and 8 men of LibriSpeech dev-clean, spread over the pitches"""
    B = Set(A["bench"], "steady"); V = []
    for sx in "FM":
        c = sorted((float(np.median(f[f > 0])), i) for i, r in enumerate(B.rows) if r["sex"] == sx and r["grp"] == "dev" and r["kind"] == "L" for f in [B.f0[B.g0[i]:B.g0[i + 1]]]); V += [(sx, *c[int(k)]) for k in np.linspace(1, len(c) - 2, 8).round()]
    return B, V


def control(A):
    """the half minute that all cases of `readers` are made of, untouched: what the same network makes of it is the reference"""
    B, V = chosen(A); w = Writer(A["out"], "break-control"); nz = lambda x: x * .05 / (np.sqrt(np.mean(np.square(x, dtype=float))) + 1e-12)
    for k, (sx, own, i) in enumerate(V): x = nz(np.asarray(B.x(i), float) / 32767)[30 * SR:68 * SR]; name = f"r{sx}{k % 8}"; w.add(x + room(len(x), -62., 7000 + k), f"{name}-control", name, sx, "control", [(0, 0)], [(0, 38, "control")], None, own=round(own))
    w.done()


def readers(A):
    sys.path[:0] = A["sim"].split(","); import torch, sounds as SD, soundfile as sf, praat; from scipy.signal import resample_poly, fftconvolve; torch.set_num_threads(1)
    B, V = chosen(A)
    w = Writer(A["out"], "break-readers"); nz = lambda x, lv=.05: x * lv / (np.sqrt(np.mean(np.square(x, dtype=float))) + 1e-12); T = lambda x: torch.from_numpy(np.asarray(x, np.float32)).to("cuda")[None]; N = lambda y: y[0].double().cpu().numpy()
    X = [np.asarray(B.x(i), float) / 32767 for _, _, i in V]; X = [nz(x) for x in X]; ex = ProcessPoolExecutor(2, initializer=praat.start); edge = lambda x, m=160: x * np.minimum(1, np.minimum(np.arange(len(x)) + 1, len(x) - np.arange(len(x))) / m)
    ctl = lambda x, a, s, p=0., hz=None: ex.submit(praat.change, x[int(a * SR):int((a + s) * SR)], math.exp(p / 100), None, hz); mus = [nz(resample_poly(y.mean(1)[5 * sr:45 * sr], SR // math.gcd(sr, SR), sr // math.gcd(sr, SR))) for f in sorted(glob.glob(A["music"] + "/*.ogg")) for y, sr in [sf.read(f, always_2d=True)]]
    speaker = lambda x, g: SD.through(T(fftconvolve(x, np.r_[1, np.zeros(60), g.normal(size=2400) * 10 ** (-3 * np.arange(2400) / 2400) * .06])[:len(x)]), [(20, -40), (200, -6), (400, 0), (6000, 0), (7500, -20)])

    def moved(x, a, plan, gap=0.):
        """plan = [(s, percent, Hz or None)] over consecutive speech from a on; a short gap of room noise between"""
        J = [];
        for s, p, hz in plan: J.append((ctl(x, a, s - gap, p, hz), int(gap * SR))); a += s - gap
        return np.concatenate([np.r_[edge(nz(j.result().astype(float))), np.zeros(g)] for j, g in J])
    for k, ((sx, own, _), x) in enumerate(zip(V, X)):
        g = np.random.default_rng(900 + k); name = f"r{sx}{k % 8}"; low, high = min(own, 125.), HIGH; add = lambda case, y, st, mk, noise=-62., **m: w.add(np.asarray(y) + (room(len(y), noise, 50 * k + len(w.rows)) if noise is not None else 0), f"{name}-{case}", name, sx, case, st, mk, f"break-readers/{name}-plain", own=round(own), **m); other = X[(k + 8) % 16][10 * SR:]; same = X[(k + 3) % 8 + 8 * (k // 8)][10 * SR:]
        y = x[2 * SR:32 * SR]; add("plain", y, [(0, 0)], [(0, 30, "plain")]); t5 = lambda d: ([(5. * q, d * (q % 2)) for q in range(6)], [(5 * q, 5 * q + 5, ("high" if q % 2 else "deep") if q else "first") for q in range(6)])
        P = {d: moved(x, 32, [(5., d * (q % 2), high if q % 2 else low) for q in range(6)], .2) for d in (0, 6, 12, -6)}
        for d, y in P.items(): add(f"turns {d:+d}" if d else "turns 0", y, *t5(d))
        for d in (0, 12):
            y = P[d].copy()
            for q in (1, 3, 5): z = y[5 * q * SR:5 * (q + 1) * SR]; f = T(np.full(len(z) // HOP, high)); z = N(SD.air(SD.shelf(T(z), f, 12.), torch.sigmoid(torch.log(SD.freqs("cuda").clamp(min=30) / 1000.) / .12), 6., torch.Generator("cuda").manual_seed(k))); y[5 * q * SR:5 * (q + 1) * SR] = edge(nz(z) * db(-10) * math.sqrt(4.8 / 5))
            add(f"turns light {d}", y, *t5(d), noise=-58.)
        y = x[30 * SR:63 * SR].copy()
        for a, b, style in ((8, 16, "doubled"), (22, 30, "fry")): y[a * SR:b * SR] = edge(nz(N(SD.creak(T(y[a * SR:b * SR]), 70 + k, style))))
        add("creak", y, [(0, 0)], [(8, 16, "doubling"), (22, 30, "fry")])
        y = moved(x, 34, [(7., 8. * (q in (1, 3)), None) for q in range(5)]); y *= np.repeat(db(np.array([0, -8, -16, -24, 0])), 7 * SR)[:len(y)]; add("softer and softer", y, [(7. * q, 8. * (q in (1, 3))) for q in range(5)], [(7 * q, 7 * q + 7, n) for q, n in enumerate(("0 dB", "-8 dB", "-16 dB", "-24 dB", "again 0 dB"))], noise=-56.)
        for d in (15, 10, 6, 3): y = x[34 * SR:64 * SR].copy(); y[8 * SR:22 * SR] += edge(nz(other[:14 * SR])) * db(-d); add(f"second person -{d} dB", y, [(0, 0)], [(8, 22, "both"), (22, 30, "after")])
        film = nz(nz(same[20 * SR:30 * SR]) + .6 * mus[k % len(mus)][:10 * SR])
        for n, z, d in (("video", other[15 * SR:25 * SR], 6), ("video", other[15 * SR:25 * SR], 12), ("video", other[15 * SR:25 * SR], 18), ("film", film, 8), ("music", mus[(k + 2) % len(mus)][10 * SR:20 * SR], 8)):
            y = np.concatenate([x[30 * SR:46 * SR], np.zeros(SR // 2), edge(nz(N(speaker(z, g)))) * db(-d), np.zeros(SR // 2), x[46 * SR:54 * SR]]); add(f"{n} in a pause -{d} dB", y, [(0, 0)], [(16.5, 26.5, n), (27, 29, "back"), (29, 35, "later")])
        up = 8. if k % 2 else -8.; y0 = moved(x, 34, [(16., 0., None), (8., up, None), (6., 0., None)]); a, b = 8 * SR, 24 * SR; n = b - a; z = y0[a:b]; t = np.arange(n) / SR; pw = np.sqrt(np.convolve(z ** 2, np.ones(480) / 480, "same"))

        def holes(z):
            y = z.copy(); y[pw < .06 * np.quantile(pw, .99)] = 0
            for q in g.uniform(0, 15.5, 24): y[int(q * SR):int((q + g.uniform(.04, .2)) * SR)] = 0
            return y

        def empty(z):
            y = z.copy()
            for q in (2., 6., 10., 14.): i = int(q * SR); y[i:i + 2 * SR] = 0; y[i + g.integers(0, 2 * SR, 6)] = g.uniform(-.3, .3, 6)
            return y

        def lost(z):
            y = z.reshape(-1, 320).copy()
            for i in range(1, len(y)):
                if g.random() < .2: y[i] = y[i - 1] * .8
            return y.ravel()

        def jumps(z):
            y = z.copy(); q = 0
            while q < n: m = int(g.uniform(1., 3.) * SR); y[q:q + m] *= db(g.uniform(-24, 10)); q += m
            return y
        tel = lambda z: (lambda y: np.sign(y) * (256 ** np.abs(np.round(np.log1p(255 * np.abs(y)) / np.log(256) * 127) / 127) - 1) / 255)(np.clip(N(SD.through(T(z), [(20, -60), (250, -40), (320, 0), (3300, 0), (3500, -50), (8000, -70)])), -1, 1)); far = lambda z: (lambda h, r: z * np.linspace(1, .12, n) + nz(fftconvolve(z, h)[:n], .012) * r)(g.normal(size=8000) * 10 ** (-3 * np.arange(8000) / 6400), np.linspace(0, 1, n))
        D = dict(telephone=(tel, 0), **{"clipped 10 dB": (lambda z: nz(np.clip(z * db(10) / np.abs(z).max(), -1, 1)), 0), "clipped 20 dB": (lambda z: nz(np.clip(z * db(20) / np.abs(z).max(), -1, 1)), 0), "loudness jumps": (jumps, 0), "holes": (holes, 1), "2 s of digital silence with clicks": (empty, 1), "lost packets": (lost, 0), "hum": (lambda z: z + .012 * sum(np.sin(2 * np.pi * 50 * q * t + q) / q for q in (1, 2, 3, 4, 5, 7, 9, 11)), 0),
                 "rumble": (lambda z: np.clip(z + .15 * np.cumsum(g.normal(size=n)) / 400 * 0 + nz(np.convolve(g.normal(size=n + 799), np.ones(800) / 800, "valid"), .1) + .05, -1, 1), 0), "walking away": (far, 0), "another microphone": (lambda z: nz(N(SD.through(T(z), SD.THIN))), 0), "44.1 for 48 kHz": (lambda z: np.interp(np.arange(n) * 48 / 44.1, np.arange(n), z, right=0), 0)})
        for case, (fn, bare) in D.items(): y = y0.copy(); y[a:b] = fn(z); q = room(len(y), -62., 60 * k); q[a:b] *= not bare; add(case, y + q, [(0, 0), (16, up), (24, 0)] if case != "44.1 for 48 kHz" else [(0, 0)], [(8, 16, "same"), (16, 24, "changed")] if case != "44.1 for 48 kHz" else [(8, 16, "same")], noise=None)
        print(name, round(own), len(w.rows), flush=True)
    ex.shutdown(); w.done()


# ---- people --------------------------------------------------------------------------------------------------------------------------
def people(A):
    import soundfile as sf; from scipy.signal import resample_poly
    w = Writer(A["out"], "break-people"); nz = lambda x, lv=.05: x * lv / (np.sqrt(np.mean(np.square(x, dtype=float))) + 1e-12)

    def read(f): x, sr = (np.fromfile(f, "<f4").astype(float), 48000) if f.endswith(".f32") else (lambda y, r: (y.mean(1), r))(*sf.read(f, always_2d=True)); q = math.gcd(sr, SR); return resample_poly(x, SR // q, sr // q)
    trim = lambda x: (lambda p: x[max(0, p[0] - 1600):p[-1] + 1600])(np.flatnonzero(np.convolve(np.abs(x), np.ones(320) / 320, "same") > .05 * np.abs(x).max()))
    if "singers" in A:
        for who in sorted({os.path.basename(f).split("__")[0] for f in glob.glob(A["singers"] + "/*.wav")}):
            F = sorted(glob.glob(f"{A['singers']}/{who}__*.wav")); sp = [f for f in F if "spoken" in f]; sx = who[0].upper()
            if not sp: continue
            s = nz(trim(read(sp[0]))); name = f"v{who}"; w.add(s[:40 * SR] + room(min(len(s), 40 * SR), -62, 1), f"{name}-plain", name, sx, "singers speaking", [(0, 0)], [(0, 40, "plain")], None)
            for f in F:
                if "spoken" in f: continue
                vow = os.path.basename(f)[:-4].split("(")[0][-1]
                y = trim(read(f))[:16 * SR]; c = np.concatenate([s[:8 * SR], np.zeros(SR // 2), nz(y)]); w.add(c + room(len(c), -62, 2), f"{name}-{'scale' if 'scales' in f else 'arpeggio'}-{vow}", name, sx, "singing on one vowel", [(0, 0)], [(len(s[:8 * SR]) / SR + .5, len(c) / SR, vow)], f"break-people/{name}-plain", vowel=vow)
    if "whisper" in A:
        for p, sx in json.load(open(A["whisper"] + "/who.json")).items():
            a = nz(read(f"{A['normal']}/ears{p}-R.f32")[:40 * SR]); b = nz(np.concatenate([trim(read(f)) for f in sorted(glob.glob(f"{A['whisper']}/{p}/*.wav"))])[:12 * SR]) * db(-10); name = f"w{p}"; w.add(a, f"{name}-plain", name, sx, "whisperers speaking", [(0, 0)], [(0, 40, "plain")], None)
            c = np.concatenate([a[:12 * SR], b, a[12 * SR:20 * SR]]); w.add(c + room(len(c), -62, 3), f"{name}-whisper", name, sx, "real whisper", [(0, 0)], [(12, 12 + len(b) / SR, "whisper"), (12 + len(b) / SR, len(c) / SR, "after")], f"break-people/{name}-plain")
    if "creak" in A:
        R = [r for f in A["creak"].split(",") for r in json.load(open(f))]
        M = {r["speaker"]: r for r in R if r["id"].endswith("-modal")}
        for r in R:
            who = f"c{r['speaker']}"
            if not r["id"].endswith("-creak") or r["speaker"] not in M: continue
            a, b = nz(read(M[r["speaker"]]["file"])), nz(read(r["file"])[:40 * SR]); w.add(a, f"{who}-plain", who, r["sex"], "creakers' ordinary voice", [(0, 0)], [(0, 40, "plain")], None); c = np.concatenate([a[:8 * SR], b]); w.add(c, f"{who}-creak", who, r["sex"], "real creak", [(0, 0)], [(8, len(c) / SR, "creak")], f"break-people/{who}-plain")
    w.done()


def cold(A):
    """the slides and the singing without any speech before them: the first thing that somebody does"""
    w = Writer(A["out"], "break-cold")
    for st, pick in (("break-tubes", "slide"), ("break-people", "singing on one vowel")):
        S = Set(A["out"], st)
        for i, r in enumerate(S.rows):
            if r["cond"] != pick: continue
            a, b, q = r["extra"]["marks"][0]; x = np.asarray(S.x(i), float)[int((a - .3) * SR):int(b * SR)] / 32767; w.add(x, r["id"], r["voice"], r["sex"], pick + ", nothing before", [(0, 0)], [(0, len(x) / SR, q)], r["ref"], vowel=q)
    w.done()


if __name__ == "__main__": do = dict(cold=cold, tubes=tubes, size=lambda A: tubes(A, "break-size", moving), readers=readers, control=control, people=people)[sys.argv.pop(1)]; idle(); do(args())
