"""pause_sets.py -- the cells of measurements/room-noise-prereg-2026-12-23.md: talk with pauses in a room that is never still, words between pauses, and gates that leave nothing. Tests only.

  python -I pause_sets.py --data=<folder of dev/dev.json and esc/> --out=<dir> [--shard=0/3] made      the 40 readers of the bench, 30-90 s of each, sound that the bench's ordinary cells do not use
  python -I pause_sets.py --data=.. --out=<dir> [--shard=0/3] household                                  every clip of ESC-50's folds 1-4 without human sounds that the bench leaves out: alone, eight of a kind in a row, and
                                                                                                          under talk. For the last step only
  python -I pause_sets.py --out=<dir> list                                                              joins the rows into <dir>/pause.json, gates.json and household.json and prints their hashes

fan, motor   nine phrases of .6-3.5 s, pauses of .3-6 s between them and 6 s before the first, over a made fan that never stops (two of four near the voice's own pitch), 12-34 dB under the voice; motor: its level goes up and down, more room noise
words        14 single words (.12-.7 s of voice) with pauses of .3-5 s in a quiet room; soft: 18 dB softer, 8-18 dB over the room; soft light: a high, flute-like, breathy source (sets.light), 12 dB softer
gate         talk of 12, 15 and 8 s with pauses of 25 and 8 s, knocks and clicks all through, behind a gate that lets nothing at all through under its threshold: chops (12-20 dB under the voice, open for 20-80 ms), nibbles (20-30 dB, 50-200 ms),
             pauses (34-42 dB, .4-.8 s: only silence is cut), none
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import resample_poly
import sets as T
from common import SR, args, polite

FS = 48000
PAUSES = (.3, .5, .8, 1.2, 2, 3, 5)
STEADY = "vacuum_cleaner washing_machine engine airplane helicopter train rain wind sea_waves clock_tick keyboard_typing crackling_fire".split()
GATES = dict(chops=((-20, -12), (.02, .08)), nibbles=((-30, -20), (.05, .2)), pauses=((-42, -34), (.4, .8)), none=((-200, -200), (.1, .1)))
rng = lambda *k: T.rng_of("pause", *k)
db = lambda v: 10 ** (v / 20)
between = lambda g, lo, hi: float(np.exp(g.uniform(np.log(lo), np.log(hi))))
rms = lambda x: np.sqrt(np.mean(x ** 2))
air = lambda n, g, level: T.shaped(n, g, T.room) * db(level)


def pieces(x, c, lo, hi, gap):
    """voiced stretches with .06 s of their own sound around them and at least `gap` s without a voice between them -> [(sound, truth)]"""
    v = np.nan_to_num(c, nan=1) > 0; d = np.diff(np.r_[0, v.astype(int), 0]); runs = []
    for i, j in zip(np.flatnonzero(d == 1), np.flatnonzero(d == -1)):
        if runs and i - runs[-1][1] < gap * 100: runs[-1][1] = j
        else: runs.append([i, j])
    o = []
    for i, j in runs:
        if not lo * 100 <= j - i <= hi * 100 or i < 9 or j > len(v) - 9: continue
        y = x[(i - 6) * 160:(j + 6) * 160].copy(); y[:480] *= np.linspace(0, 1, 480); y[-480:] *= np.linspace(1, 0, 480); o.append((y, c[i - 6:j + 6]))
    return o


def spread(parts, g, pauses, lead=1.):
    y, c = [np.zeros(int(lead * SR))], [np.zeros(int(lead * 100))]
    for x, t in parts: n = int(100 * float(g.choice(pauses))); y += [x, np.zeros(n * 160)]; c += [t, np.zeros(n)]
    return np.concatenate(y), np.concatenate(c)


def fan(n, g, f0):
    """partials that fall by 3-10 dB an octave, a few cents of slow wander"""
    t = np.arange(n) / SR; wander = np.interp(t, np.linspace(0, t[-1], 24), g.normal(0, g.uniform(0, 4), 24)); ph = 2 * np.pi * np.cumsum(f0 * 2 ** (wander / 1200)) / SR; q = g.uniform(.5, 1.7)
    y = sum(np.sin(h * ph + g.uniform(0, 6.3)) * h ** -q * db(g.normal(0, 4)) for h in range(1, int(g.integers(3, 15)) + 1) if h * f0 < 7500); return y / rms(y)


def light(z, g, x):
    """sets.light's source"""
    p = T.praat(z)[1]; to = g.uniform(200, 270) if x == "F" else g.uniform(180, 240); y = T.world(z, to / np.median(p[p > 0]))[0]; c = T.slips(T.praat(y)[0]); s, br = g.uniform(6, 12), g.uniform(-22, -10); f = np.fft.rfftfreq(len(y), 1 / SR)
    y = np.fft.irfft(np.fft.rfft(y) * db(-s * np.log2(np.maximum(f, to) / to)), len(y)); y = y + np.sqrt(uniform_filter1d(y ** 2, 480)) * T.shaped(len(y), g, lambda f: -3 * np.log2(np.maximum(f, 1000) / 1000) - 20 * (f < 500)) * db(br); return y / T.active(y) * .05, c


def gated(z, g, kind, voice):
    """nothing at all under the threshold, `hold` s after the last sound over it"""
    under, hold = (g.uniform(*GATES[kind][0]), int(g.uniform(*GATES[kind][1]) * SR)); loud = np.sqrt(uniform_filter1d(z ** 2, 160)) > voice * db(under)
    after = np.arange(len(z)) - np.maximum.accumulate(np.where(loud, np.arange(len(z)), -len(z))) <= hold; gain = uniform_filter1d((loud | after).astype(float), 80); gain[gain < .02] = 0; z = z * gain
    y = resample_poly(z, 3, 1); y[np.repeat(maximum_filter1d((z != 0).astype(float), 5) == 0, 3)] = 0; return y


def made(a, o):
    for i, r in enumerate([r for R in T.readers(a).values() for r in R]):
        if i % o.of != o.n: continue
        s, x = r["speaker"], r["sex"]; who = dict(sex=x, speaker=s); z = T.down(T.part(r["file"], 30, 60)); z = z / T.active(z) * .05; c = T.slips(T.praat(z)[0]); c = np.r_[c, np.zeros(max(0, len(z) // 160 - len(c)))]
        g = rng("talk", s); P = pieces(z, c, .6, 3.5, .22); P = [P[k] for k in g.permutation(len(P))[:9]]; pitch = np.nanmedian(np.where(c > 0, c, np.nan))
        for nm in ("fan", "motor"):
            g = rng(nm, s); y, t = spread(P, g, (.3, .5, .8, 1.5, 3, 6), 6.); f0 = between(g, 55, 300) if i // 2 % 2 else float(np.clip(pitch * 2 ** (g.uniform(-3, 3) / 12), 60, 320)); under = g.uniform(12, 34); h = fan(len(y), g, f0)
            if nm == "motor": h = h * (1 + .3 * np.sin(2 * np.pi * g.uniform(.3, 3) * np.arange(len(y)) / SR)) + air(len(y), g, g.uniform(-6, 6))
            o.put(f"{nm}-{s}", y + h / rms(h) * .05 * db(-under), t, cell="talk over a " + nm, under=round(under), hum=round(f0, 1), **who)
        g = rng("words", s); W = pieces(z, c, .12, .7, .1); W = [W[k] for k in g.permutation(len(W))[:14]]; y, t = spread(W, g, PAUSES); o.put(f"words-{s}", y + air(len(y), g, -60), t, cell="words", **who)
        y, t = spread(W, g, PAUSES); o.put(f"softwords-{s}", y * db(-18) + air(len(y), g, -44 - g.uniform(8, 18)), t, cell="soft words", **who)
        g = rng("light", s); y, t = light(z[:30 * SR], g, x); L = pieces(y, np.r_[t, np.zeros(max(0, 3000 - len(t)))], .12, .7, .1); y, t = spread([L[k] for k in g.permutation(len(L))[:14]], g, PAUSES); o.put(f"lightwords-{s}", y * db(-12) + air(len(y), g, -38 - g.uniform(8, 18)), t, cell="soft light words", **who)
        e = np.zeros; y = np.concatenate([e(3 * SR), z[:12 * SR], e(25 * SR), z[12 * SR:27 * SR], e(8 * SR), z[27 * SR:35 * SR], e(12 * SR)]); t = np.concatenate([e(300), c[:1200], e(2500), c[1200:2700], e(800), c[2700:3500], e(1200)])
        for nm in GATES:
            g = rng("gate", nm, s); q = y + air(len(y), g, 20 * np.log10(.05) - 44)
            for _ in range(int(g.poisson(len(y) / SR / 6))): m = int(g.integers(400, 3200)); k = int(g.integers(0, len(y) - m)); q[k:k + m] += T.shaped(m, g, lambda f: -3 * np.log2(np.maximum(f, 200) / 200)) * np.hanning(m) * .05 * db(g.uniform(-22, -6))
            o.put(f"gate-{nm}-{s}", gated(q, g, nm, .05), t, at=FS, cell="gate: " + nm, talk=[[3, 15], [40, 55], [63, 71]], **who)
        print(s, x, len(P), len(W), len(L), flush=True)


def household(a, o):
    D, clip = T.esc(a); left = {}
    for c, f in D.items(): used = set(np.random.default_rng(0).permutation(f)[:8]); left[c] = [n for n in sorted(f) if n not in used]          # sets.silence's choice
    for i, (c, f) in enumerate(sorted(left.items())):
        if i % o.of != o.n: continue
        for k in range(0, len(f), 8): x = np.concatenate([resample_poly(clip(n), 160, 147) for n in f[k:k + 8]]); o.put(f"home-{c}-{k // 8}", x, np.zeros(len(x) // 480 + 1), at=FS, sex="-", speaker=c, cell="household: " + T.GROUPS[c])
    for i, r in enumerate([r for R in T.readers(a).values() for r in R]):
        if i % o.of != o.n: continue
        s, x = r["speaker"], r["sex"]; z = T.down(T.part(r["file"], 30, 60)); z = z / T.active(z) * .05; c = T.slips(T.praat(z)[0]); c = np.r_[c, np.zeros(max(0, len(z) // 160 - len(c)))]; g = rng("household", s); P = pieces(z, c, .6, 3.5, .22)
        y, t = spread([P[k] for k in g.permutation(len(P))[:9]], g, (.3, .5, .8, 1.5, 3, 6), 6.); kind = STEADY[i % len(STEADY)]; h = np.concatenate([resample_poly(clip(n), 160, 441) for n in g.permutation(left[kind])]); h = np.tile(h, 1 + len(y) // len(h))[:len(y)]; under = g.uniform(12, 34)
        o.put(f"over-home-{s}", y + h / rms(h) * .05 * db(-under), t, sex=x, speaker=s, cell="talk over a household noise", under=round(under), noise=kind)


def join(a):
    import glob, hashlib
    rows = {k: sorted((r for f in glob.glob(f"{a['out']}/rows/{k}-*.json") for r in json.load(open(f))), key=lambda r: r["id"]) for k in ("made", "household")}
    for name, R in (("pause", [r for r in rows["made"] if not r["cell"].startswith("gate")]), ("gates", [r for r in rows["made"] if r["cell"].startswith("gate")]), ("household", rows["household"])):
        if not R: continue
        json.dump(R, open(f"{a['out']}/{name}.json", "w"), indent=0); h = hashlib.sha256()
        for r in R: h.update(open(r["file"], "rb").read()); h.update(open(r["truth"], "rb").read())
        n = {}; [n.setdefault((r["cell"], r["sex"]), []).append(r["seconds"]) for r in R]; print(name, len(R), "streams", h.hexdigest()[:16]); [print(f"   {k[0]:34s} {k[1]} {len(v):3d} streams {sum(v) / 60:6.1f} min") for k, v in sorted(n.items())]


if __name__ == "__main__":
    a = args(); polite(below=True); what = next(k for k in sys.argv[1:] if not k.startswith("--"))
    if what == "list": join(a)
    else: n, of = map(int, a.get("shard", "0/1").split("/")); o = T.Out(a["out"], f"{what}-{n}"); o.n, o.of = n, of; dict(made=made, household=household)[what](a, o); o.done()
