"""fall_sets.py -- the test cells of amendment 14 (measurements/pitch-net-prereg-2026-12-21.md): voice that really falls by an octave, for a rule that waits at such a fall. Tests only: nothing here may be trained on.

  python -I fall_sets.py --out=<dir> --train=<train.json>,<train.i16.npy> readers           205 s of the first 20 women and 20 men that labels.py leaves out of training, as files -> <dir>/readers.json
  python -I fall_sets.py --out=<dir> [--shard=0/2] made                                      F2 switches, F3 slow creak, F4 sung notes, F5 yodels
  python -I fall_sets.py --out=<dir> --speech=<dir of npz> --people=<sex:name,..> real       F1: falls by half in read speech with a laryngograph
  python -I fall_sets.py --out=<dir> [--shard=0/2] place                                     F2-F5 once more through the webcam and in the room of mic_sets.py
  python -I fall_sets.py --out=<dir> list                                                    joins the rows into <dir>/fall.json, counts, and prints the hash that freezes them

F2  running voice that changes between light (180-250 a second) and deep (80-130) every .8 s and more, where a voiced stretch is long enough. Of every eight changes one way four go by an octave from the last cycle to the next (a semitone more or less), four to a free
    place; four come after a pause, two at once, two glide for 30-80 ms. Most of the octaves (three of four) come without a pause, because only there a rule can take them for a fault
F3  slow creak of .15-1 s inside running and held voice, and ends that sink into it; ratios of T1 (even_sets2.py), every second one half (a half semitone more or less)
F4  sung notes of .15-1 s, legato (10-60 ms), many of the steps an octave          F5  an octave down and up every .12-.6 s
Rows are those of even_sets2.py; `turns` names every change. What is a fall near an octave is decided by the truth alone: fall() below. The reader's own cycles are laid at new moments and go through the reader's own filter, as in even_sets2.py.
"""
import glob, hashlib, json, os, sys, zlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from scipy.signal import butter, resample_poly, sosfiltfilt
import even_sets as E, even_sets2 as E2
from closures import rate_track
from common import SR, args, polite
from mic_sets import heard

SEED = 20261225
LIGHT, DEEP = (180, 250), (80, 130)
PAUSES = (.05, .1, .15, .2, .3, .5)
STEPS = 8 * (-12,) + 6 * (12,) + (-7, 7, 5, -5, 4, -4, 3, -3)
between = E2.uniform_log
name = lambda r: "libri-" + r["speaker"]


def fall(c, a):
    """truth (Hz per 10 ms), first moment of a new part -> (semitones from the last 60 ms of voice before it to frames 2-6 of the new part, pause before it in s); nan: too little voice to say"""
    c = np.nan_to_num(c); i = int(np.ceil(100 * a - 1e-6)); v = np.flatnonzero(c[:i] > 0); new = c[i + 2:i + 7]; new = new[new > 0]
    if not len(v): return np.nan, np.nan
    old = c[max(0, v[-1] - 5):v[-1] + 1]; old = old[old > 0]; return (12 * np.log2(np.median(new) / np.median(old)) if len(new) > 2 and len(old) > 2 else np.nan), max(0., a - .01 * v[-1])


def near(c, a): d, gap = fall(c, a); return bool(-13.5 <= d <= -10.5 and gap <= .04)


# ------------------------------------------------------------------ the voice taken apart and laid anew
class Running:
    """a piece of a reader's running voice"""
    def __init__(s, r, t0, dur): s.x = E.reader(r, t0, dur); s.A = E.throat(s.x); s.e = E.source(s.x, s.A); s.runs, s.some, s.rest = E.cycles(s.x, s.e, r["sex"]); s.all = sorted([*s.runs, *s.rest], key=lambda q: q[0]); s.usual = 1 / np.median(np.concatenate([np.diff(q) for q in s.runs])) if s.runs else 0
    def voiceless(s):
        """the source without its voiced stretches"""
        y = s.e.copy()
        for q in s.all: d = np.diff(q); a, b = max(0, int((q[0] - .15 * d[0]) * SR)), min(len(y), int((q[-1] + .85 * d[-1]) * SR)); f = min(16, (b - a) // 4); w = np.zeros(b - a); w[:f] = np.linspace(1, 0, f); w[-f:] = np.linspace(0, 1, f); y[a:b] *= w
        return y
    def melody(s, q):
        """the reader's own in the stretch q, a factor around the usual rate, a little flatter"""
        g = np.convolve(np.pad((1 / np.diff(q) / s.usual) ** .7, 2, "edge"), np.ones(5) / 5, "valid"); return lambda t: float(np.clip(np.interp(t, q[:-1], g), .7, 1.45))
    def cycle(s, q, t):
        """the reader's cycle nearest to t -> (source from a little before its closure on, that little in s)"""
        k = min(len(q) - 2, int(np.argmin(np.abs(q[:-1] - t)))); T = min(q[k + 1] - q[k], .016); lead = .15 * T; i = max(0, int(round((q[k] - lead) * SR))); c = s.e[i:i + int(T * SR)].copy(); f = max(8, len(c) // 7)
        if len(c) < 24: return np.zeros(24), lead
        c[:8] *= np.linspace(0, 1, 8); c[-f:] *= .5 + .5 * np.cos(np.linspace(0, np.pi, f)); return c, lead


def add(y, c, at):
    i = at * SR; k = int(np.floor(i)); w = np.interp(np.arange(len(c) + 1) - (i - k), np.arange(len(c)), c, left=0, right=0)
    if k >= 0 and k + len(w) <= len(y): y[k:k + len(w)] += w


def dull(c, fc): return sosfiltfilt(butter(1, fc, "low", fs=SR, output="sos"), np.pad(c, 300))[300:-300]


def truth(S, runs, pauses=()):
    """closures in the recording's own time, silences put in [(moment, s)] -> Hz per 10 ms, undecided where the reader has a voice that was not touched; closures in the new time"""
    P = sorted(pauses); new = lambda t: t + sum(p for z, p in P if z <= t); F = int((len(S.x) / SR + sum(p for _, p in P)) * 100) + 1; T = np.arange(F) * .01; old = T.copy()
    for z, p in P: u = new(z) - p; old = np.where(T >= u + p, T - u - p + z, np.where(T >= u, -1, old))          # -1: inside a silence
    k = np.clip(np.round(old * 100).astype(int), 0, len(S.some) - 1); c = np.where((old >= 0) & (np.nan_to_num(S.some[k]) > 0), np.nan, 0.)
    for q in S.all: c[(old >= q[0] - .02) & (old <= q[-1] + .03)] = 0
    R = [np.array([new(t) for t in q]) for q in runs]
    for q in R:
        if len(q) > 2: v, _, _ = rate_track(q, F); m = (T >= q[0]) & (T <= q[-1]); c[m] = np.where(v[m] > 0, v[m], np.nan)
    return c, R


class Out(E2.Out):
    def put(s, id, y, c, marks, cells, rng, **row):
        n = np.nan_to_num(c) > 0; y = y * .05 / np.sqrt((y ** 2).mean() / max(.05, n.mean()) + 1e-20) + rng.normal(size=len(y)) * 1e-3; F = len(y) // 160 + 1; c, marks = (np.pad(np.asarray(v, float), (0, F))[:F] for v in (c, marks)); super().put(id, y, c, marks.astype(int), cells, **row)


def closed(turns, end):
    """[[moment, name]] -> [[moment, end of the part, name]]"""
    return [[a, b, n] for (a, n), b in zip(turns, [t[0] for t in turns[1:]] + [end])]


# ------------------------------------------------------------------ F2
def deck(rng):
    """(by an octave?, what: pause, at once, glide) without end, balanced over eight"""
    while True: L = [(1, "once"), (1, "once"), (1, "glide"), (1, "pause"), (0, "glide"), (0, "pause"), (0, "pause"), (0, "pause")]; rng.shuffle(L); yield from ((int(o), str(w)) for o, w in L)


def switches(r, o):
    for v, t0 in enumerate((0, 50, 100, 150)):
        rng = np.random.default_rng((SEED, int(r["speaker"]), 2, v)); S = Running(r, t0, 50)
        if sum(q[-1] - q[0] for q in S.runs) < 5: print(name(r), "F2: too little steady voice in this piece: left out"); continue
        k = v % 2; somewhere = lambda k: between(rng, *(LIGHT if k else DEEP)); base = f = somewhere(k); y = S.voiceless(); fc = between(rng, 900, 2500); jit = between(rng, .003, .012); cards = {0: deck(rng), 1: deck(rng)}; last = -9.; runs, pauses, turns, kinds, plan, glide = [], [], [], [], [], None
        for q in S.all:
            g = S.melody(q); t = q[0]; run = []; lo, hi = max(q[0] + .15, last + .8), q[-1] - .15; cut = rng.uniform(lo, min(hi, lo + .5)) if lo < hi else None
            while t < q[-1]:
                if cut is not None and t >= cut:
                    cut, last, k = None, t, 1 - k; octave, how = next(cards[k]); new = float(np.clip(f * 2 ** ((1 if k else -1) + rng.uniform(-1, 1) / 12) if octave else somewhere(k) * g(t), *(LIGHT if k else DEEP))); base = new / g(t); glide = (t, rng.uniform(.03, .08), f) if how == "glide" else None
                    if how == "pause":
                        z = int(np.ceil(max(t, run[-1] + .016) * SR / E.HOP)) * E.HOP / SR; p = PAUSES[rng.integers(len(PAUSES))]; pauses.append((z, p)); runs.append(run); run = []; t = z + .003
                    turns.append((t, k)); plan.append([octave, how, round(p, 2) if how == "pause" else round(glide[1], 3) if glide else 0])
                    if t >= q[-1]: turns.pop(); plan.pop(); break
                f = float(np.clip(base * g(t), *(LIGHT if k else DEEP)))
                if glide: u = (t - glide[0]) / glide[1]; f = f * (glide[2] / f) ** (1 - u) if u < 1 else f
                c, lead = S.cycle(q, t); add(y, (dull(c, fc) * .9 if k else c) * np.exp(rng.normal(0, .04)), t - lead); run.append(t); kinds.append((t, k)); t += np.exp(rng.normal(0, jit)) / f
            runs.append(run)
        A = S.A; new = lambda t: t + sum(p for z, p in pauses if z <= t)
        for z, p in sorted(pauses)[::-1]: i, n = int(round(z * SR)), int(round(p * SR)); y = np.r_[y[:i], np.zeros(n), y[i:]]; A = np.concatenate([A[:i // E.HOP], np.repeat(A[i // E.HOP:i // E.HOP + 1], n // E.HOP, 0), A[i // E.HOP:]])
        c, _ = truth(S, runs, pauses); T = np.arange(len(c)) * .01; at, kk = np.array([new(t) for t, _ in kinds]), np.array([k for _, k in kinds]); m = 1 + kk[np.clip(np.searchsorted(at, T, "right") - 1, 0, len(at) - 1)]
        o.put(f"f2{v}-{name(r)}", E.spoken(y, A), c, m, {1: ["F2 deep voice"], 2: ["F2 light voice"]}, rng, turns=closed([(new(t), f"F2 into the {'light' if k else 'deep'} voice") for t, k in turns], len(y) / SR), cell="f2", plan=plan, sex=r["sex"], speaker=name(r))


# ------------------------------------------------------------------ F3
def ratio(rng, f, half):
    """slow voice against what ran before it"""
    while True:
        w = .5 * 2 ** (rng.uniform(-.5, .5) / 12) if half else float(np.exp(np.interp(rng.random(), *E2.RATIO)))
        if half or 26 < f * w < 110: return w


def creak(r, V, C, o):
    man = r["sex"] == "M"; row = dict(sex=r["sex"], speaker=name(r))
    rng = np.random.default_rng((SEED, int(r["speaker"]), 3)); S = Running(r, 165, 40); f0 = between(rng, *((88, 140) if man else (150, 215))); n = int(rng.integers(2)); jit = between(rng, .02, .07); y = S.voiceless(); runs, turns, slow = [], [], []
    for j, q in enumerate(S.all):
        L = q[-1] - q[0]; g = S.melody(q); w = None
        if L > .45: a = q[0] + rng.uniform(.15, .25); d = between(rng, .15, 1.); w = (q[-1] - rng.uniform(.15, min(.45, L - .2)), 9e9) if j % 2 or a + .15 > q[-1] - .15 else (a, min(a + d, q[-1] - .12))
        if w: n += 1; w = (*w, ratio(rng, f0, n % 2), rng.uniform(.02, .06) if rng.random() < .5 else 0.); slow.append((w[0], min(w[1], q[-1])))
        t = q[0]; run = []; was = False
        while t < q[-1]:
            on = bool(w) and w[0] <= t < w[1]
            if on != was: turns.append((t, "F3 into slow voice" if on else "F3 out of slow voice")); was = on
            f = f0 * g(t) * (w[2] ** (min(1., (t - w[0]) / w[3]) if w[3] else 1.) if on else 1.); c, lead = S.cycle(q, t); add(y, c * np.exp(rng.normal(0, .04)), t - lead); run.append(t); t += np.exp(rng.normal(0, jit if on else .007)) / f
        runs.append(run)
        if was: turns.append((q[-1], ""))          # the voice ends slow: nothing follows
    c, _ = truth(S, runs); T = np.arange(len(c)) * .01; m = 1 + np.any([(T >= a) & (T <= b) for a, b in slow] or [T < 0], axis=0)
    o.put(f"f3r-{name(r)}", E.spoken(y, S.A), c, m, {1: ["F3 ordinary part"], 2: ["F3 slow part"]}, rng, turns=[t for t in closed(turns, len(y) / SR) if t[2]], cell="f3", **row)
    for v in range(4):
        rng = np.random.default_rng((SEED, int(r["speaker"]), 4, v)); f0 = between(rng, *((85, 140) if man else (140, 220))); ph = rng.uniform(0, 2 * np.pi); jit = between(rng, .003, .012); w = []; a = .3 + rng.uniform(.5, 1.); n = int(rng.integers(2))
        while a < 10.8: n += 1; b = min(11.3, a + between(rng, .15, 1.)); w.append((a, b, ratio(rng, f0, n % 2), rng.uniform(.02, .06) if rng.random() < .5 else 0., between(rng, .02, .07))); a = b + rng.uniform(.5, 1.2)
        t = .3; L = []; turns = []; was = None
        while t < 11.6:
            u = next((u for u in w if u[0] <= t < u[1]), None); f = f0 * 2 ** (.4 * np.sin(2 * np.pi * .4 * t + ph) / 12) * (u[2] ** (min(1., (t - u[0]) / u[3]) if u[3] else 1.) if u else 1.)
            if (u is not None) != bool(was): turns.append((t, "F3 into slow voice" if u else "F3 out of slow voice"))
            was = u; L.append((t, np.exp(rng.normal(0, .05)), u is not None)); t += np.exp(rng.normal(0, u[4] if u else jit)) / f
        y, c, m = note(V, C, L, 12, rng); o.put(f"f3h{v}-{name(r)}", y, c, m, {1: ["F3 ordinary part"], 2: ["F3 slow part"]}, rng, turns=closed(turns, 11.6), cell="f3", **row)


# ------------------------------------------------------------------ held voice: F4, F5
def note(V, C, L, dur, rng, fc=0):
    """one steady cycle of the reader laid at L [(moment, size, second kind?)] through the filter of that place; fc: the second kind is duller -> sound, truth, 1 or 2 per 10 ms"""
    j, k = C[rng.integers(len(C))]; q = V.runs[j]; T = q[k + 1] - q[k]; lead = .15 * T; one = V.cut(V.e, q[k], T, lead); two = dull(one, fc) * .9 if fc else one; n = int(dur * SR); y = np.zeros(n); F = n // 160 + 1; at = np.array([t for t, _, _ in L])
    for t, g, h in L: add(y, (two if h else one) * g, t - lead)
    c, _, _ = rate_track(at, F); return E2.through(y + rng.normal(size=n) * .01 * np.sqrt((one ** 2).mean()), V.filter(q[k])), c, 1 + np.array([int(h) for _, _, h in L])[np.clip(np.searchsorted(at, np.arange(F) * .01, "right") - 1, 0, len(at) - 1)]


def sung(r, V, C, o):
    for v in range(3):
        rng = np.random.default_rng((SEED, int(r["speaker"]), 5, v)); base = between(rng, *((85, 150) if r["sex"] == "M" else (110, 195))); at, S = [.3], [int(rng.choice((0, 12)))]
        while at[-1] < 11: s = int(rng.choice([d for d in STEPS if -1 <= S[-1] + d <= 13])); S.append(S[-1] + s); at.append(at[-1] + between(rng, .15, 1.))
        bend = np.r_[0, rng.uniform(.01, .06, len(S) - 1)]; vib, ph = rng.uniform(0, .6), rng.uniform(0, 2 * np.pi); jit = between(rng, .002, .008); t = .3; L = []; first = {}
        while t < 11.6:
            i = int(np.searchsorted(at, t, "right")) - 1; first.setdefault(i, t); w = .5 - .5 * np.cos(np.pi * min(1., (t - at[i]) / bend[i])) if i else 1.; L.append((t, np.exp(rng.normal(0, .03)), False)); t += np.exp(rng.normal(0, jit)) / (base * 2 ** ((S[max(0, i - 1)] * (1 - w) + S[i] * w + vib * np.sin(2 * np.pi * 5.5 * t + ph)) / 12))
        y, c, m = note(V, C, L, 12, rng); say = lambda i: {-12: "F4 octave down", 12: "F4 octave up"}.get(S[i] - S[i - 1], "F4 other step"); o.put(f"f4{v}-{name(r)}", y, c, m, {1: ["F4 sung notes"]}, rng, turns=closed([(first[i], say(i)) for i in sorted(first) if i], 11.6), cell="f4", sex=r["sex"], speaker=name(r))


def yodel(r, V, C, o):
    for v in range(3):
        rng = np.random.default_rng((SEED, int(r["speaker"]), 6, v)); lo = between(rng, *((85, 150) if r["sex"] == "M" else (110, 180))); h = v % 2; jit = between(rng, .003, .01); t = .3; e = t + between(rng, .12, .6); q = 2 * 2 ** (rng.uniform(-1, 1) / 12); L, turns = [], []
        while t < 7.7:
            if t >= e: h = 1 - h; e = t + between(rng, .12, .6); q = 2 * 2 ** (rng.uniform(-1, 1) / 12) if h else q; turns.append((t, "F5 up" if h else "F5 down"))
            L.append((t, np.exp(rng.normal(0, .04)), h)); t += np.exp(rng.normal(0, jit)) / (lo * (q if h else 1))
        y, c, m = note(V, C, L, 8, rng, between(rng, 900, 2500)); o.put(f"f5{v}-{name(r)}", y, c, m, {1: ["F5 yodel, low part"], 2: ["F5 yodel, high part"]}, rng, turns=closed(turns, 7.7), cell="f5", sex=r["sex"], speaker=name(r))


def made(a):
    n, of = map(int, a.get("shard", "0/1").split("/")); o = Out(a["out"], f"made{n}")
    for r in E.readers(dict(readers=a["out"] + "/readers.json"))[n::of]: V = E2.Voice(r); C = V.places(); assert len(C) >= 30, r["speaker"]; switches(r, o); creak(r, V, C, o); sung(r, V, C, o); yodel(r, V, C, o); print(name(r), r["sex"], flush=True)
    o.done()


def readers(a):
    """every 25th reader of the training pack is in no training list (labels.py)"""
    f, npy = a["train"].split(","); J = [(k, q) for k, q in enumerate(json.load(open(f))) if k % 25 == 0]; X = np.load(npy, mmap_mode="r"); os.makedirs(a["out"] + "/readers", exist_ok=True); L = []
    for x in "FM":
        for k, q in sorted((p for p in J if p[1]["sex"] == x), key=lambda p: int(p[1]["speaker"]))[:20]: p = f"{a['out']}/readers/{q['speaker']}.f32"; resample_poly(np.asarray(X[k, :205 * SR], float) / 32768, 3, 1).astype("<f4").tofile(p); L.append(dict(var="L", sex=x, speaker=str(q["speaker"]), file=p))
    json.dump(L, open(a["out"] + "/readers.json", "w"), indent=0); print(len(L), "readers")


# ------------------------------------------------------------------ F1
def falls(c, w, p):
    """[(first frame, end, what then)] of the falls by half in a sentence: from the median of 30-80 ms before to the lowest place within 50 ms 10.5-13.5 semitones, and the microphone's sound carries the rate on both sides (even_real.py's heard(): a laryngograph misses soft closures)"""
    from even_real import heard as carried
    o = []; i = 8; last = -99; fine = lambda v: np.isfinite(v).all() and (v > 0).all()
    while i < len(c) - 3:
        a, b = c[i - 8:i - 3], c[i:i + 3]
        if fine(a) and fine(b) and i - last > 8 and -17 < 12 * np.log2(np.median(b) / np.median(a)) < -8:
            u = np.median(a); j = i
            while j + 1 < min(len(c), i + 5) and c[j + 1] > 0 and c[j + 1] < c[j] * .97: j += 1
            low = np.median(c[j:j + 3]) if fine(c[j:j + 3]) else c[j]; then, end = "stays", min(len(c), i + 151)
            for x in range(j + 1, end):
                if not c[x] > 0:
                    if not (np.nan_to_num(c[x:x + 7]) > 0).any(): then, end = "ends", x; break
                elif abs(12 * np.log2(c[x] / u)) < 3: then, end = "returns", x; break
            e = min(len(c), j + max(3, min(12, end - i - 3))); q0, q1 = max(0, i - 14), min(len(c), e + 8); ok = carried(w[q0 * 160:q1 * 160], np.nan_to_num(c[q0:q1]), p[(p >= q0 * .01) & (p < q1 * .01)] - q0 * .01)
            if abs(12 * np.log2(low / u) + 12) <= 1.5 and ok[i - 8 - q0:i - 3 - q0].mean() >= .5 and ok[j - q0:e - q0].mean() >= .5: o.append((i, end, then))
            last = i; i = j + 5; continue
        i += 1
    return o


def real(a):
    o = E2.Out(a["out"], "real"); n = {}
    for q in a["people"].split(","):
        sex, who = q.split(":"); z = np.load(f"{a['speech']}/proc-{who}.npz"); cut = lambda k: np.split(z[k], np.cumsum(z[k + "_n"])[:-1])
        for i, (w, p, c, K) in enumerate(zip(*(cut(k) for k in ("w", "p", "c", "K")))):
            w = w.astype(np.float32) / 32768; c = c.astype(float); L = falls(c, w, p.reshape(-1, 2)[:, 0]); n.setdefault(sex, []).extend((who, .01 * (e - b), then) for b, e, then in L)
            if L: y = np.r_[np.zeros(8000), w, np.zeros(3200)]; F = len(y) // 160 + 1; pad = lambda v: np.r_[np.zeros(50), v, np.zeros(F)][:F]; o.put(f"f1-{who}-{i:03d}", y, pad(c), pad(np.nan_to_num(c) > 0), {1: ["F1 read speech with a real fall"]}, kind=pad(K), turns=[(.5 + .01 * b, .5 + .01 * e, "F1 real fall by half") for b, e, _ in L], cell="f1", sex=sex, speaker=who)
    o.done(); [print({"F": "women", "M": "men"}[x], len(L), "falls of", len({q[0] for q in L}), "people, shorter than .2 s", sum(q[1] < .2 - 1e-9 for q in L), "of .2-.4 s", sum(.2 - 1e-9 <= q[1] < .4 - 1e-9 for q in L), {k: sum(q[2] == k for q in L) for k in ("returns", "ends", "stays")}) for x, L in sorted(n.items())]


# ------------------------------------------------------------------ places, list
def place(a):
    n, of = map(int, a.get("shard", "0/1").split("/")); J = [r for f in sorted(glob.glob(a["out"] + "/rows/made*.json")) for r in json.load(open(f))]; R = []
    for r in sorted(J, key=lambda r: r["id"])[n::of]:
        x = np.fromfile(r["file"], "<f4").astype(float)[::3]
        for kind in ("webcam", "room"):
            id = f"{kind}-{r['id']}"; y, plan = heard(x, kind, np.random.default_rng((SEED, 7, zlib.crc32(id.encode())))); p = f"{a['out']}/s/{id}.f32"; resample_poly(y, 3, 1).astype("<f4").tofile(p)
            R.append({**r, "id": id, "file": p, "place": plan, "clean": r["id"], "cells": {k: [f"{kind}: {c}" for c in v] for k, v in r["cells"].items()}, "turns": [[b, e, f"{kind}: {c}"] for b, e, c in r["turns"]]})
    json.dump(R, open(f"{a['out']}/rows/place{n}.json", "w"), indent=0); print("places", len(R), "streams", flush=True)


def join(a):
    R = sorted((r for f in sorted(glob.glob(a["out"] + "/rows/*.json")) for r in json.load(open(f))), key=lambda r: r["id"]); assert len({r["id"] for r in R}) == len(R); h = hashlib.sha256(); N = {}
    for r in R:
        h.update(json.dumps([r["id"], r["sex"], r["speaker"], r["cells"], r.get("turns")], sort_keys=True).encode()); [h.update(open(r[k], "rb").read()) for k in ("file", "truth", "marks")]; c = np.nan_to_num(np.load(r["truth"]).astype(float))
        for b, e, n in r["turns"]: d, gap = fall(c, b); q = N.setdefault((n, r["sex"]), []); q.append((near(c, b), gap > .04, (c[int(np.ceil(100 * b - 1e-6)):int(np.ceil(100 * e - 1e-6))] > 0).sum() * .01, r["speaker"], d))
    json.dump(R, open(a["out"] + "/fall.json", "w"), indent=0)
    for (n, x), q in sorted(N.items()): z, s = np.array([v[:2] for v in q]), np.array([v[2] for v in q]); g = z[:, 0]; print(f"  {n:34s} {'women' if x == 'F' else 'men':6s} {len(q):5d} changes, {len({v[3] for v in q}):2d} persons; near an octave {int(g.sum()):4d} (of them .15-.4 s of voice {int((g & (s >= .15) & (s < .4)).sum()):4d}, .4 s and more {int((g & (s >= .4)).sum()):4d}); after a pause {int(z[:, 1].sum()):4d}; .15-.4 s of voice {int(((s >= .15) & (s < .4)).sum()):4d}")
    print(len(R), "streams,", round(sum(r["seconds"] for r in R) / 60), "min; sha256", h.hexdigest())


if __name__ == "__main__":
    a = args(); polite(int(a.get("cores", 2)), below=True); os.makedirs(a["out"], exist_ok=True); [dict(readers=readers, made=made, real=real, place=place, list=join)[k](a) for k in sys.argv[1:] if not k.startswith("--")]
