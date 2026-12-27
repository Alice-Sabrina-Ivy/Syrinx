"""mouth_sets.py -- the sounds of measurements/held-notes-2-prereg-2026-12-25.md that held_sets.py does not have: hums that begin with an open mouth, with and without a word before them, and what else may hold
a long tone in a room. Tests only.

  python -I mouth_sets.py --readers=<dir>/readers.json --out=<dir> [--shard=0/4] [--seed=..] hums | plain | grows | takes | theirs | strange

hums      people often begin a hum with an open mouth. Made here: an open vowel of .5-1 s; then the mouth closes: within .1 s the sound falls by 10-20 dB and loses nearly everything over 600 Hz, the pitch goes on without a step (it glides down by
          1-3 semitones in the vowel, then stands). Low (85-130 Hz) and light (200-300 Hz) ones of each reader, the closed part 10-32 dB over the room. rows: five of 5-8 s with 1.5-3 s of breath between them, nobody has
          talked; one: a single one; after: three of them after four phrases; turns: closed-open, closed-open-closed, open-closed-open
plain     nobody has talked: hums that are closed from the first moment on, and open (sung) notes; four of 5-12 s in a row, with breaths
grows     hums (closed all through) that grow straight out of a phrase's last pitch, or begin .2-.6 s after it
takes     the user holds a note, open or hummed, for 2-6 s after talk; a fan, an uneven fan or an engine within .7 semitones of it, 0-10 dB softer, starts under its end or up to 1 s after it and stays 20 s
theirs    the same note, and .5-5 s after it somebody else's long hum (four recordings of each reader) or note (two), 0-12 dB softer, within 4.5 semitones
strange   nobody talks: bowed and blown long notes, one after another; a television that sings; somebody else hums across the room; engines on one pitch
A row is one of sets.py; `parts` = 1 talk, 2 open, 3 closed (or a held note), 5 what is not the user; `voice` = low | light.

Every held voice is made from twelve natural cycles of the reader; the closed part from twelve cycles of a real closed-mouth sound of the same reader (m, n, ng: `Mouth.closed`), laid at the very same moments. A
reader without such a place gets the vowel through a filter (`made`).
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt
import even_sets as E, even_sets2 as E2, held_sets as H, mic_sets as M, pause_sets as P, sets as T, tone_sets as X
from common import SR, args, polite

VOICE, N = .05, 12
rng, db, rms, between = X.rng, P.db, P.rms, P.between
st = lambda s: 2 ** (s / 12)
level = lambda y, to=0.: y / rms(y) * VOICE * db(to)
LOW, LIGHT = (85, 130), (200, 300)


class Mouth:
    """a reader's voice with open places (vowels) and closed ones"""
    def __init__(s, r):
        s.r = r; s.V = V = E2.Voice(r); s.open = V.places(N); x = V.x; loud = np.median([rms(x[int(V.runs[j][k] * SR):int(V.runs[j][k + N] * SR)]) for j, k in s.open]) if len(s.open) else 1; L = []
        for j, q in enumerate(V.runs):
            d = np.log(np.diff(q))
            for k in range(2, len(d) - N, 2):
                y = x[int(q[k] * SR):int(q[k + N] * SR)]; S = np.abs(np.fft.rfft(y * np.hanning(len(y)))) ** 2; f = np.fft.rfftfreq(len(y), 1 / SR); high = 10 * np.log10(S[(f > 80) & (f < 600)].sum() / (S[(f > 700) & (f < 4000)].sum() + 1e-12)); lev = 20 * np.log10(rms(y) / loud)
                h = len(y) // 2; still = abs(20 * np.log10(rms(y[:h]) / rms(y[h:])))
                if high > 15 and -20 < lev < -2 and still < 2.5: L.append((np.abs(np.diff(d[k:k + N])).mean() - .002 * min(high, 25), j, k, high, lev))
        s.shut = [(j, k) for _, j, k, _, _ in sorted(L)[:24]]; s.found = [(round(a, 1), round(b, 1)) for _, _, _, a, b in sorted(L)[:24]]

    def pulses(s, place, beats, L, m, g):
        j, k = place; V = s.V; q = V.runs[j]; d = np.diff(q[k:k + N + 1]); lead = .15 * np.median(d); cut = [V.cut(V.e, q[k + i], d[i], lead) for i in range(N)]; turn = np.r_[np.arange(N), np.arange(N - 2, 0, -1)]
        y = E2.lay(m, beats, L, cut, turn[(np.arange(len(beats)) + g.integers(len(turn))) % len(turn)]); y = E2.through(y + g.normal(size=m) * .01 * rms(np.concatenate(cut)), V.filter(q[k + N // 2])); return y / rms(y) * VOICE

    def hold(s, g, f, shut=None, fall=0.):
        """f: Hz per 10 ms, the pitch as it is meant; shut: per 10 ms 0 open .. 1 closed -> sound at -26 dBFS where it is open, `fall` dB softer where it is closed; truth"""
        n = len(f); m = n * 160; at = np.arange(0, n / 100 + 2, .3); drift = np.convolve(g.normal(size=len(at) + 4), np.ones(5) / 5 ** .5, "valid")[:len(at)] * g.uniform(3, 10); jit = g.uniform(.002, .006); c = f * 2 ** (np.interp(np.arange(n) * .01, at, drift) / 1200); t, L = .02, []
        while t < n / 100 - .02: L.append((t, np.exp(g.normal(0, .03)))); t += 1 / c[min(n - 1, int(100 * t))] * np.exp(g.normal(0, jit))
        L = np.array(L); shut = np.zeros(n) if shut is None else shut; w = np.interp(np.arange(m) / 160, np.arange(n), shut); a = s.pulses(s.open[g.integers(len(s.open))], L[:, 0], L[:, 1], m, g)
        if shut.max() > 0: b = s.pulses(s.shut[g.integers(len(s.shut))], L[:, 0], L[:, 1], m, g) if s.shut else made(a, g); y = a * (1 - w) + b * w * db(-fall)
        else: y = a
        loud = np.interp(np.arange(m) / SR, np.arange(0, n / 100 + 2, .7), g.normal(0, .8, len(np.arange(0, n / 100 + 2, .7)))); y = y * db(loud); k = int(g.uniform(.03, .08) * SR); y[:k] *= np.linspace(0, 1, k); k = int(g.uniform(.1, .5) * SR); y[-k:] *= np.linspace(1, 0, k); c = c.copy(); c[:5] = c[-8:] = np.nan; return y, c


def made(y, g):
    """a closed mouth as a filter: the first partials stay, what lies over 500-800 Hz falls by 20-30 dB"""
    z = sosfilt(butter(2, g.uniform(450, 700), "low", fs=SR, output="sos"), y); z = z / rms(z) + y / rms(y) * db(-g.uniform(26, 32)); return z / rms(z) * VOICE


def hum(w, g, f0, order="oc", long=(5, 8)):
    """one hum; order: o open, c closed, one after the other"""
    first = {"oc": [g.uniform(.5, 1)], "co": [g.uniform(2, 4)], "coc": [g.uniform(1, 2.5), g.uniform(.5, 1.2)], "oco": [g.uniform(.5, 1), g.uniform(2, 4)], "c": []}[order]; last = max(1., g.uniform(*long) - sum(first)); n = int(100 * (sum(first) + last)); shut = np.zeros(n); at = 0
    for o, s in zip(order, [*first, last]): e = at + int(100 * s); shut[at:e if o != order[-1] or s != last else n] = o == "c"; at = e
    k = int(g.integers(4, 10)); shut = np.convolve(np.pad(shut, k, "edge"), np.ones(k) / k, "same")[k:-k]; f = np.full(n, f0)
    if order[0] == "o": m = int(100 * first[0]); f[:m] *= st(g.uniform(1, 3) * np.linspace(1, 0, m))
    fall = g.uniform(10, 20); y, c = w.hold(g, f, shut, fall); return y, c, np.where(shut > .5, 3., 2.), fall


def lay(L, g, lead):
    """[(sound, truth, parts, pause after, breath?)] -> sound, truth, parts"""
    y, d, p = [np.zeros(int(lead * SR))], [np.zeros(int(lead * 100))], [np.zeros(int(lead * 100))]
    for z, c, k, gap, breath in L:
        n = min(len(z) // 160, len(c)); m = int(100 * gap); q = np.zeros(m * 160)
        if breath: b = int(min(.7, .6 * gap) * SR); u = sosfilt(butter(2, (500, 4000), "band", fs=SR, output="sos"), g.normal(size=b)) * np.hanning(b); i = int(.5 * (len(q) - b)); q[i:i + b] = level(u, -g.uniform(20, 36))
        y += [z[:n * 160], q]; d += [c[:n], np.zeros(m)]; p += [np.broadcast_to(np.asarray(k, float), (n,)) if np.ndim(k) == 0 else k[:n], np.zeros(m)]
    return tuple(map(np.concatenate, (y, d, p)))


def put(o, id, y, d, p, g, cell, w, over, mics=("clean", "webcam"), **row):
    """over: the room lies so many dB under -26 dBFS. The level is that of the open voice: nothing is made louder afterwards"""
    y = y + X.air(len(y), g, -26 - over); f = f"{o.root}/s/{id}.parts.npy"; np.save(f, p)
    for mic in mics:
        z = y
        if mic == "webcam": z = M.heard(y, "webcam", g)[0]; v = np.repeat(p, 160)[:len(z)]; z = z * rms(y[:len(v)][(v > 0) & (v < 4)]) / rms(z[:len(v)][(v > 0) & (v < 4)]) if (v > 0).any() and (v < 4).any() and ((v > 0) & (v < 4)).any() else z
        o.put(f"{id}-{mic}", z, d, cell=cell, mic=mic, parts=f, **{**dict(sex=w["sex"], speaker=w["speaker"]), **row})


def people(a, o):
    for i, r in enumerate(E.readers(a)):
        if i % o.of != o.n: continue
        w = Mouth(r)
        if not len(w.open): print("no steady vowel:", r["speaker"]); continue
        print(r["speaker"], r["sex"], len(w.open), "open places,", len(w.shut), "closed", w.found[:3], flush=True); yield i, r, w


talk = lambda r, g, many, gap=.6: [(z, c, 1, gap, False) for z, c in H.talk(r, g, many)]


def hums(a, o):
    for i, r, w in people(a, o):
        s = r["speaker"]
        for voice, F in (("low", LOW), ("light", LIGHT)):
            def row(g, orders, gaps=(1.5, 3)):
                f0 = between(g, *F); L, falls = [], []
                for q in orders: y, c, k, fall = hum(w, g, f0 * st(g.uniform(-1.5, 1.5)), q); L.append((y, c, k, float(g.uniform(*gaps)), g.random() < .6)); falls.append(fall)
                return L, max(falls) + g.uniform(10, 26)
            g = rng("rows", voice, s); L, over = row(g, ["oc"] * 5); put(o, f"rows-{voice}-{s}", *lay(L, g, g.uniform(1.5, 4)), g, "hums that begin open, nobody has talked", r, over, voice=voice, closed=len(w.shut))
            g = rng("one", voice, s); L, over = row(g, ["oc"]); put(o, f"one-{voice}-{s}", *lay(L, g, g.uniform(1.5, 4)), g, "one hum that begins open, nobody has talked", r, over, voice=voice, closed=len(w.shut))
            g = rng("after", voice, s); L, over = row(g, ["oc"] * 3); W = talk(r, g, 4); W[-1] = (*W[-1][:3], float(g.uniform(.8, 3)), False); put(o, f"after-{voice}-{s}", *lay(W + L, g, 2.), g, "hums that begin open, after talk", r, over, voice=voice, closed=len(w.shut))
            g = rng("turns", voice, s); L, over = row(g, ["co", "coc", "oco", "coc"]); put(o, f"turns-{voice}-{s}", *lay(L, g, g.uniform(1.5, 4)), g, "hums that open or close on the way, nobody has talked", r, over, voice=voice, closed=len(w.shut))


def plain(a, o):
    for i, r, w in people(a, o):
        s = r["speaker"]
        for voice, F in (("low", LOW), ("light", LIGHT)):
            for what in ("hummed", "sung"):
                g = rng("plain", what, voice, s); f0 = between(g, *F); L = []
                for _ in range(4): n = int(100 * g.uniform(5, 12)); y, c = w.hold(g, np.full(n, f0 * st(g.uniform(-2, 2))), np.ones(n) if what == "hummed" else None, 0.); L.append((y * db(-g.uniform(0, 6)), c, 3, float(g.uniform(1.5, 3)), g.random() < .6))
                put(o, f"plain-{what}-{voice}-{s}", *lay(L, g, g.uniform(1.5, 4)), g, f"{what} from the first moment on, nobody has talked", r, g.uniform(26, 40), voice=voice, closed=len(w.shut))


def ends(z, c, pause):
    """a phrase cut `pause` s (at most .06) behind its last pitch"""
    v = np.flatnonzero(np.nan_to_num(c) > 0); e = min(len(c), int(v[-1]) + 1 + int(100 * min(pause, .06))); return z[:e * 160], c[:e], float(c[v[-1]])


def grows(a, o):
    for i, r, w in people(a, o):
        s = r["speaker"]
        for late in (False, True):
            g = rng("grows", late, s); L = talk(r, g, 2)
            for z, c, *_ in talk(r, g, 4):
                pause = float(g.uniform(.2, .6)) if late else 0.; z, c, f = ends(z, c, pause); f1 = float(np.clip(f * st(g.uniform(-2, 2)), 80, 380)); n = int(100 * g.uniform(4, 8)); m = int(g.integers(10, 40)); y, d = w.hold(g, np.r_[np.geomspace(f, f1, m), np.full(n, f1)], np.ones(n + m), g.uniform(3, 12)); d[:5] = f
                if not late: k = 320; z = z.copy(); z[-k:] *= np.linspace(1, 0, k)
                L += [(z, c, 1, pause - min(pause, .06), False), (y, d, 3, float(g.uniform(1, 3)), False)]
            put(o, f"grows-{'late' if late else 'straight'}-{s}", *lay(L, g, 2.), g, "hums that begin .2-.6 s after a phrase" if late else "hums that grow straight out of a phrase", r, g.uniform(26, 44))


def far(x, g):
    """from across the room"""
    t = np.arange(int(.9 * SR)) / SR; h = g.normal(size=len(t)) * 10 ** (-3 * t / g.uniform(.3, .7)) * (t > .004); h *= db(g.uniform(-2, 8)) / np.sqrt((h ** 2).sum()); h[0] = 1; return level(sosfilt(butter(1, (150, 4500), "band", fs=SR, output="sos"), fftconvolve(x, h)[:len(x)]))


def machine(kind, g, m, f):
    """on the pitch f: a fan (1-5 cents of wander, wind), an uneven one (8-25 cents), an engine that revs hardly at all"""
    t = np.arange(m) / SR; cents = dict(fan=(1, 5), uneven=(8, 25), engine=(15, 50))[kind]; k = np.arange(0, m / SR + 1, .15); ph = 2 * np.pi * np.cumsum(f * 2 ** (np.interp(t, k, g.normal(0, 1, len(k))) * g.uniform(*cents) / 1200)) / SR
    y = sum(np.sin(h * ph + g.uniform(0, 6.3)) * h ** -g.uniform(.7, 1.6) for h in range(1, 8)) if kind != "engine" else ((ph / (2 * np.pi)) % 1 < .2) * (1 + .3 * np.sin(ph / 2)) * 1.; y = y - y.mean(); z = X.air(m, g, 0); return level(y / rms(y) + z * db(-g.uniform(0, 25)))


def takes(a, o):
    for i, r, w in people(a, o):
        s, sx = r["speaker"], r["sex"]; base = lambda g: between(g, *((85, 190) if sx == "M" else (150, 330)))
        def note(g, f, long): n = int(100 * g.uniform(*long)); shut = g.random() < .5; return w.hold(g, np.full(n, f), np.ones(n) if shut else None, 0.)
        for kind in ("fan", "uneven", "engine"):
            for when in ("under its end", "after it"):
                g = rng("takes", kind, when, s); f = base(g); L = talk(r, g, 4); L[-1] = (*L[-1][:3], 1.5, False); y, c = note(g, f, (2, 6)); L.append((y, c, 3, 21., False)); y, d, p = lay(L, g, 2.); end = len(y) - 21 * SR; on = end - int(g.uniform(.1, .6) * SR) if when == "under its end" else end + int(g.uniform(.05, 1) * SR); m = 20 * SR
                h = machine(kind, g, m, f * st(g.uniform(-.7, .7))) * db(-g.uniform(0, 10)); h[:800] *= np.linspace(0, 1, 800); m = min(m, len(y) - on); y[on:on + m] += h[:m]; p = p.copy(); p[end // 160:] = 5; put(o, f"takes-{kind}-{when.split()[0]}-{s}", y, d, p, g, f"a machine starts {when}, on the note's pitch", r, g.uniform(32, 46), mics=("webcam" if (i + len(kind)) % 3 == 0 else "clean",), what=kind)


def theirs(a, o):
    R = E.readers(a)
    for i, r, w in people(a, o):
        s, sx = r["speaker"], r["sex"]; q = Mouth(R[(i + len(R) // 2 + 1) % len(R)]); base = lambda g: between(g, *((85, 190) if sx == "M" else (150, 330)))
        def note(g, f, long): n = int(100 * g.uniform(*long)); shut = g.random() < .5; return w.hold(g, np.full(n, f), np.ones(n) if shut else None, 0.)
        for what, take in (("hum", 0), ("hum", 1), ("hum", 2), ("hum", 3), ("note", 0), ("note", 1)):
            g = rng("theirs", what, s, *([take] if take else [])); L = talk(r, g, 4); L[-1] = (*L[-1][:3], 1.5, False)
            for _ in range(2):
                f = base(g); y, c = note(g, f, (2, 6)); n = int(100 * g.uniform(8, 18)); f2 = float(np.clip(f * st(g.uniform(-4.5, 4.5)), 80, 380)); z, _ = q.hold(g, np.full(n, f2), np.ones(n) if what == "hum" else None, 0.); L += [(y, c, 3, float(g.uniform(.5, 5)), False), (far(z, g) * db(-g.uniform(0, 12)), np.zeros(n), 5, 3., False)]
            put(o, f"theirs-{what}-{s}" + f"-{take}" * (take > 0), *lay(L, g, 2.), g, f"somebody else's long {what} right after the user's note", r, g.uniform(32, 46), mics=("webcam" if (i + take) % 3 == 0 else "clean",))


def played(kind, g, s, f0):
    """one bowed or blown note: partials with the body's or the pipe's spectrum, vibrato in three of four, bow or breath noise"""
    n = int(s * SR); t = np.arange(n) / SR; k = np.arange(0, s + 1, .06); z = np.interp(t, k, np.convolve(g.normal(size=len(k) + 4), np.ones(5) / 5 ** .5, "valid")) * g.uniform(2, 7); v = (g.uniform(8, 35) if g.random() < .75 else 0) * np.sin(2 * np.pi * g.uniform(4.5, 6.5) * t) * np.clip(t / .7, 0, 1); ph = 2 * np.pi * np.cumsum(f0 * 2 ** ((z + v) / 1200)) / SR; y = np.zeros(n)
    for h in range(1, 40):
        q = h * f0
        if q > 7000: break
        a = h ** -1.1 * (1 + 2 * np.exp(-((q - 230) / 90) ** 2) + 1.5 * np.exp(-((q - 420) / 120) ** 2) + np.exp(-((q - 1100) / 400) ** 2)) if kind == "bowed" else (1, .5, .18, .08, .04, .02)[h - 1] if h < 7 else 0; y += a * np.sin(h * ph + g.uniform(0, 6.3))
    e = X.band(g, n, *((400, 5000) if kind == "bowed" else (500, 6000))); y = y / rms(y) + e / rms(e) * db(-g.uniform(20, 32)); a = g.uniform(.04, .25); return level(y) * np.clip(t / a, 0, 1) * np.clip((t[-1] - t) / .12, 0, 1)


def strange(a, o):
    none = dict(sex="-")
    for i, r, w in people(a, o):
        s, man = r["speaker"], r["sex"] == "M"
        def row(g, one, gaps, seconds=30):
            L, n = [], 0.
            while n < seconds: y = one(); gap = float(g.choice(gaps)); L.append((y, np.zeros(len(y) // 160), 5, gap, False)); n += len(y) / SR + gap
            return lay(L, g, 2.)
        for kind, F in (("bowed", (66, 330)), ("blown", (200, 390))): g = rng("alone", kind, s); f = between(g, *F); put(o, f"strange-{kind}-{s}", *row(g, lambda: played(kind, g, g.uniform(3, 10), f * st(float(g.choice((0, 2, 4, 5, -3, -5))))), (0, .1, 1., 2.)), g, f"nobody: {kind} long notes", r, g.uniform(26, 44), mics=("webcam" if i % 3 == 0 else "clean",), **none)
        g = rng("alone sings", s); F = (110, 260) if man else (200, 390); sung = lambda: (lambda n: w.hold(g, between(g, *F) * 2 ** (g.uniform(10, 60) / 1200 * np.sin(2 * np.pi * 5.5 * np.arange(n) / 100)))[0])(int(100 * g.uniform(1.5, 6))); y, d, p = row(g, sung, (0, .1, .6, 1.5)); put(o, f"strange-sings-{s}", far(y, g), d, p, g, "nobody: a television that sings", r, g.uniform(26, 40), mics=("clean",), **none)
        g = rng("alone hums", s); f = between(g, *((85, 200) if man else (150, 300))); y, d, p = row(g, lambda: hum(w, g, f * st(g.uniform(-2, 2)), "oc" if g.random() < .5 else "c")[0], (1.5, 2.5)); put(o, f"strange-hums-{s}", far(y, g), d, p, g, "nobody: somebody else hums across the room", r, g.uniform(26, 40), mics=("clean",), **none)
        g = rng("alone engine", s); y, d, p = row(g, lambda: machine("engine", g, int(g.uniform(4, 14) * SR), between(g, 75, 300)), (.5, 2.)); put(o, f"strange-engine-{s}", y, d, p, g, "nobody: engines on one pitch", r, g.uniform(26, 44), mics=("webcam" if i % 3 == 1 else "clean",), **none)


if __name__ == "__main__":
    a = args(); polite(); X.SEED = int(a.get("seed", 20261226)); what = next(k for k in sys.argv[1:] if not k.startswith("--")); n, of = map(int, a.get("shard", "0/1").split("/")); o = T.Out(a["out"], f"{what}-{n}"); o.n, o.of = n, of; globals()[what](a, o); o.done()
