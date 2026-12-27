"""even_sets2.py -- the test cells of amendment 12 (measurements/pitch-net-prereg-2026-12-21.md), beside those of even_sets.py, which keep every byte. Tests only: nothing here may be trained on.

  python -I even_sets2.py --out=<dir> --old=<even.json> strongest                            R1s: which frames of R1 are its strongest fifth -> <dir>/r1s.json (no sound of its own)
  python -I even_sets2.py --out=<dir> --readers=<dev.json> [--shard=0/2] notes               S5: held doubled notes with a second pulse as in real voice; H1: ordinary held notes with natural unevenness; T1: through ordinary, doubled and slow voice; L1: real leaps by an octave
  python -I even_sets2.py --out=<dir> --readers=<dev.json> [--shard=0/2] running             S6: S5's second pulse in running voice; C5: slow voice with a soft opening or an echo between the pulses
  python -I even_sets2.py --out=<dir> --songs=<dir of wav> sung                              H2: real sung notes (VocalSet), truth from Praat
  python -I even_sets2.py --out=<dir> --speech=<dir of npz> --people=<name,..> read          R4: read speech with a laryngograph, a recording no network has heard
  python -I even_sets2.py --out=<dir> list                                                   joins the rows into <dir>/even3.json and prints the hash that freezes them

Rows are those of even_sets.py with three more keys where they apply: `odd` (per 10 ms: level of the odd partials of the slow rate against the even ones, and of the first against the second, dB), `turns`
([moment of a true change, end of the new part, name of the change]) and `cap` (how many frames of one person count in the cells of this row, if not 100). Every draw comes from (20261223, reader, number of the cell).
"""
import glob, hashlib, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from scipy.signal import butter, lfilter, resample_poly, sosfilt, sosfiltfilt
import even_sets as E
from closures import rate_track
from common import SR, args, polite

SEED = 20261223
NUMBER = dict(ordinary=1, ways=3, leaps=4, held=5, running=6, between=7)
STRONG = -7.5                                                                     # dB, odd partials: from here on a doubled frame is "strong"
RATIO = (0, .05, .25, .50, .75, .95, 1), np.log((.20, .24, .34, .47, .58, .77, .80))          # slow voice against what ran before it, quantiles in real speech (ds005403)
LESS = .4                                                                         # the laryngograph's differences in time, made this much smaller: else the first partial is stronger than in real strong doubled voice (check of amendment 12)
PAD = 640                                                                         # samples of room around a pulse for the filter's tails
ALIKE = -12.                                                                      # dB, odd partials: under it a note counts as ordinary
uniform_log = lambda rng, a, b: float(np.exp(rng.uniform(np.log(a), np.log(b))))


def partials(x, t, f):
    """doubled voice with f closures a second, read as partials of f / 2 around the moment t (s): (odd 3, 5, 7 against even 2, 4, 6; partial 1 against 2), dB. Hann window of 12 cycles, 80-160 ms, 32,768 points; the largest power within f / 10"""
    n = int(max(.08, min(.16, 12 / f)) * SR); a = int(t * SR) - n // 2
    if a < 0 or a + n > len(x): return np.nan, np.nan
    X = np.abs(np.fft.rfft(x[a:a + n] * np.hanning(n), 2 ** 15)) ** 2; q = SR / 2 ** 15; P = [X[int(np.floor((k * f / 2 - f / 10) / q)) + 1:int(np.ceil((k * f / 2 + f / 10) / q))].max() + 1e-20 for k in range(1, 8)]
    return 10 * np.log10((P[2] + P[4] + P[6]) / (P[1] + P[3] + P[5])), 10 * np.log10(P[0] / P[1])


def track(x, c, k): o = np.full((len(c), 2), np.nan); [o.__setitem__(i, partials(x, i * .01, c[i])) for i in np.flatnonzero(k & (np.nan_to_num(c) > 0))]; return o


class Out(E.Out):
    def put(s, id, x, truth, marks, cells, odd=None, turns=None, first=None, later=None, **row):
        super().put(id, x, truth, marks, cells, **row); r = s.rows[-1]
        if odd is not None: r["odd"] = f"{s.root}/s/{id}.odd.npy"; np.save(r["odd"], odd.astype(np.float32))
        if first is not None: r["pulses"] = f"{s.root}/s/{id}.pulses.npy"; np.save(r["pulses"], np.r_[np.c_[first, np.zeros(len(first))], np.c_[later, np.ones(len(later))]] if later is not None and len(later) else np.c_[first, np.zeros(len(first))])          # closure times (s), 1 = a second pulse
        if turns is not None: r["turns"] = [[round(float(a), 4), round(float(b), 4), n] for a, b, n in turns]


# ------------------------------------------------------------------ R1s
def strongest(a):
    """the fifth of R1's frames with the loudest odd partials, women and men apart"""
    J = [r for r in json.load(open(a["old"])) if r["cell"] == "even"]; o = {"R1s strongest fifth": {}, "R1s under 130 a second": {}}; h = hashlib.sha256(); L = {}
    for r in J:
        c = np.nan_to_num(np.load(r["truth"]).astype(float)); m = np.load(r["marks"]); k = np.flatnonzero(np.isin(m, [int(j) for j, v in r["cells"].items() if "R1 even doubled vowels" in v]) & (c > 0)); x = np.fromfile(r["file"], "<f4").astype(float)[::3]          # every third sample of the stream is the 16 kHz sound it was made from
        L.setdefault(r["sex"], []).extend((r["id"], int(i), partials(x, i * .01, c[i])[0], c[i], r["speaker"]) for i in k)
    for x, v in sorted(L.items()):
        v = [q for q in v if not np.isnan(q[2])]; at = np.percentile([q[2] for q in v], 80); g = [q for q in v if q[2] >= at]
        for id, i, _, f, _ in g: o["R1s strongest fifth"].setdefault(id, []).append(i); o["R1s under 130 a second"].setdefault(id, []).append(i) if f < 130 else None
        low = [q for q in g if q[3] < 130]; print(np.round(at, 2), "dB and more,", dict(F="women", M="men")[x], len(v), "frames of R1,", len(g), "in the strongest fifth,", len({q[4] for q in g}), "persons; under 130 a second", len(low), "frames,", len({q[4] for q in low}), "persons")
    text = json.dumps(o, sort_keys=True); json.dump(o, open(a["out"] + "/r1s.json", "w"), sort_keys=True); print("r1s.json sha256", hashlib.sha256(text.encode()).hexdigest())


# ------------------------------------------------------------------ held voice from the reader's own cycles
class Voice:
    """a reader's 90 s: source, filter, and the steady places where notes are taken from. `after`: how many cycles must follow in the same steady stretch"""
    def __init__(s, r):
        s.x = E.reader(r, 0, 90); s.A = E.throat(s.x); s.e = E.source(s.x, s.A); s.runs, _, _ = E.cycles(s.x, s.e, r["sex"])
    def places(s, after=1):
        """(run, cycle) of the steadier two fifths, nothing under a fifth of the median power"""
        C = []
        for j, q in enumerate(s.runs):
            d = np.log(np.diff(q)); w = max(5, after)
            for k in range(5, len(d) - w): C.append((np.abs(np.diff(d[k - 5:k + w])).mean(), j, k, (s.x[int(q[k] * SR):int(q[k + after] * SR)] ** 2).mean()))
        C = np.array(C); C = C[C[:, 3] > .2 * np.median(C[:, 3])]; C = C[C[:, 0] <= np.quantile(C[:, 0], .4)]; return C[:, 1:3].astype(int)
    def cut(s, src, at, T, lead):
        """one cycle of a source, from `lead` s before its closure on, T s long, with soft ends"""
        i = int(round((at - lead) * SR)); L = int(T * SR); c = src[i:i + L].copy(); f = max(8, L // 7); c[:8] *= np.linspace(0, 1, 8); c[-f:] *= .5 + .5 * np.cos(np.linspace(0, np.pi, f)); return c
    def filter(s, at): return s.A[int(at * SR) // E.HOP]


def through(y, B): return lfilter((1.,), B, y)                                    # one steady place of the voice


def second(one, nxt, shelf):
    """the second pulse of real doubled voice from two neighbouring cycles: below the corner the first one's own low part, above it the next cycle's high part, weaker. Second order, no delay; filtered after they are cut out, so that what is alike stays alike.
    -> PAD samples longer at both ends"""
    fc, db = shelf; n = max(len(one), len(nxt)) + PAD; p, q = (np.r_[np.zeros(PAD), c, np.zeros(n - len(c))] for c in (one, nxt)); low = lambda v: sosfiltfilt(butter(1, fc, "low", fs=SR, output="sos"), v); return low(p) + 10 ** (-db / 20) * (q - low(q))


def lay(n, times, sizes, pulses, which=None):
    """pulses at any times (s), between samples too; which: index of the pulse to use, or the same one always"""
    y = np.zeros(n + 6000)
    for j, (t, g) in enumerate(zip(times, sizes)): p = pulses if which is None else pulses[which[j]]; i = t * SR; k = int(i); y[k:k + len(p)] += np.interp(np.arange(len(p)) - (i - k), np.arange(len(p)), p, left=0) * g
    return y[:n]


def sound(y, B, breath, rng, on, colour=None):
    """source -> 16 kHz sound at .05, floor .001; breath: 1 % of the level of the cycle. on: the voiced samples"""
    z = through(y + breath, B); z = z if colour is None else sosfilt(colour, z); return z * .05 / np.sqrt((z[on] ** 2).mean()) + rng.normal(size=len(z)) * 1e-3


def like_real(sex, rng):
    """the second pulse of real doubled voice: as strong as the first below a corner, 1-20 dB weaker above it, late as the laryngograph has it -> size, (corner, dB), place"""
    return float(np.exp(rng.normal(0, .05))), (uniform_log(rng, 300, 1200), float(rng.uniform(1, 20))), float(LESS * E.second_pulse(sex, rng)[2])


def heard(two, one, B, F): a = np.full(F, -99.); q = E.level(through(two, B), through(one, B)); k = min(F, len(q)); a[:k] = q[:k]; return a
def some(a): n, of = map(int, a.get("shard", "0/1").split("/")); return n, E.readers(a)[n::of]
def start(r, name): return dict(sex=r["sex"], speaker="libri-" + r["speaker"]), np.random.default_rng((SEED, int(r["speaker"]), NUMBER[name]))
def bent(f, t, phase): return f * 2 ** (.25 * np.sin(2 * np.pi * .4 * t + phase) / 12)          # a quarter semitone of drift


def held(r, V, o):
    """S5"""
    n = int(3.6 * SR); F = n // 160 + 1; row, rng = start(r, "held"); C = V.places(); assert len(C) >= 30, r["speaker"]
    for v in range(8):
        j, k = C[rng.integers(len(C))]; q = V.runs[j]; T = q[k + 1] - q[k]; lead = .15 * T; B = V.filter(q[k]); size, shelf, late = like_real(r["sex"], rng); one = V.cut(V.e, q[k], T, lead); two = second(one, V.cut(V.e, q[k + 1], q[k + 2] - q[k + 1], lead), shelf)
        f = uniform_log(rng, *((80, 190) if r["sex"] == "M" else (130, 320))); jit = uniform_log(rng, .002, .012); ph = rng.uniform(0, 2 * np.pi); t = .3; P = []
        while t < 3.3: P.append((t, np.exp(rng.normal(0, .03)))); t += 2 / bent(f, t, ph) * np.exp(rng.normal(0, jit))
        P = np.array(P); D = np.diff(P[:, 0]) / 2; at = P[:-1, 0] + D * (1 + late); g = P[:-1, 1] * size * np.exp(rng.normal(0, .03, len(at)))
        y1, y2 = lay(n, P[:, 0], P[:, 1], one), lay(n, at - PAD / SR, g, two); y = sound(y1 + y2, B, rng.normal(size=n) * .01 * np.sqrt((one ** 2).mean()), rng, slice(SR // 2, int(3.2 * SR))); c, _, _ = rate_track(np.sort(np.r_[P[:, 0], at]) + lead, F); od = track(y, c, c > 0)
        o.put(f"s5{v}-{row['speaker']}", y, c, np.where(c > 0, np.where(od[:, 0] >= STRONG, 1, 2), 0), {1: ["S5 held, real partials", "S5 strong frames"], 2: ["S5 held, real partials"]}, odd=od, first=P[:, 0] + lead, later=at + lead, kind=np.where(c > 0, 4, 0), aud=heard(y2, y1, B, F), cell="s5", plan=dict(f=round(f, 1), jitter=round(jit, 4), size=round(size, 3), corner=round(shelf[0]), weaker=round(shelf[1], 1), late=round(late, 3)), **row)


def twofold(x, e, A, runs, rest, pr, sex, rng):
    """running voice doubled from the first cycle of every stretch to the last: every second cycle becomes the second pulse of the cycle before it (or, where the first is the late one, the first moves). -> sound, truth, 5 where it is scored, audibility, closure times of the first and of the second pulses"""
    F = len(x) // 160 + 1; w = np.arange(F) * .01; y = e.copy(); two = np.zeros(len(e)); c = np.where(np.pad(pr, (0, F))[:F] > 0, np.nan, 0.); st = np.zeros(F, int); T1, T2 = np.zeros(0), np.zeros(0)
    for r, scored in [(r, True) for r in runs] + [(r, False) for r in rest]:
        size, shelf, late = like_real(sex, rng); d = np.diff(r); d = np.r_[d, d[-1]]; at = r.copy()
        def piece(k): a = int(round((r[k] - .15 * d[k]) * SR)); b = int(round((r[k + 1] - .15 * d[k + 1]) * SR)) if k + 1 < len(r) else a + int(d[k] * SR); return a, min(b, len(e))
        for k in range(len(r)):
            a, b = piece(k); move = (late if k % 2 else -late) * d[k]; move = max(0., move); at[k] += move
            if a < PAD or b + 2 * PAD > len(e) or (k % 2 == 0 and not move): continue
            W = np.ones(b - a); n = min(8, (b - a) // 6); W[:n], W[-n:] = np.linspace(0, 1, n), np.linspace(1, 0, n); own = e[a:b] * W; y[a:b] -= own
            if k % 2: u, v = piece(k - 1); q = e[u:v].copy(); q[:n] *= np.linspace(0, 1, n); q[-n:] *= np.linspace(1, 0, n); p = size * second(q, own, shelf); i = a - PAD + move * SR
            else: p = own; i = a + move * SR
            j = int(i); p = np.interp(np.arange(len(p) + 1) - (i - j), np.arange(len(p)), p, left=0, right=0); m = min(len(p), len(e) - j); y[j:j + m] += p[:m]
            if k % 2: two[j:j + m] += p[:m]
        if not scored: continue
        v, _, _ = rate_track(np.sort(at), F); m = (w >= r[0]) & (w <= r[-1]); c[m] = np.where(v[m] > 0, v[m], np.nan); st[m] = 5
        T1, T2 = np.r_[T1, at[::2]], np.r_[T2, at[1::2]]
    aud = np.full(F, -99.); q = E.level(E.spoken(two, A), E.spoken(y - two, A)); aud[:len(q)] = np.where(st[:len(q)] > 0, q, -99.); return E.spoken(y, A), c, st, aud, T1, T2


def running(a):
    n_, R = some(a); o = Out(a["out"], f"running{n_}")
    for r in R:
        row, rng = start(r, "running"); x = E.reader(r, 5, 22); A = E.throat(x); e = E.source(x, A); runs, pr, rest = E.cycles(x, e, r["sex"]); room = lambda y: y + rng.normal(size=len(y)) * 1e-3; steady = sum(q[-1] - q[0] for q in runs)
        if steady < 2: print(r["speaker"], "has too little steady voice in this piece: left out"); continue
        for v in "ab":
            y, c, st, aud, q1, q2 = twofold(x, e, A, runs, rest, pr, r["sex"], rng); y = room(y); od = track(y, c, st > 0); o.put(f"s6{v}-{row['speaker']}", y, c, np.where(st > 0, np.where(od[:, 0] >= STRONG, 1, 2), 0), {1: ["S6 running, real partials", "S6 strong frames"], 2: ["S6 running, real partials"]}, odd=od, first=q1, later=q2, kind=np.where(st > 0, 4, 0), aud=aud, cell="s6", **row)
        # C5: C1's slow voice (every second cycle out), and between its pulses something that is no closure
        rng = np.random.default_rng((SEED, int(r["speaker"]), NUMBER["between"])); out = lambda q: [E.OUT if k % 2 else (1, 0, 0, True, 1, False) for k in range(len(q))]; y, c, st, _ = E.changed(x, e, A, runs, out, pr, rng, rest); soft = np.zeros(len(e))
        for q in [*runs, *rest]:
            g, share, fc = 10 ** (-rng.uniform(14, 20) / 20), rng.uniform(.35, .6), uniform_log(rng, 300, 1000)          # the opening: the reader's own pulse upside down, dull, at 35-60 % of the slow cycle
            for k in range(0, len(q) - 2, 2):
                i, L = int((q[k] - .15 * (q[k + 1] - q[k])) * SR), int((q[k + 1] - q[k]) * SR)
                if i < 0 or i + L > len(e): continue
                p = e[i:i + L] * np.hanning(L); z = sosfiltfilt(butter(1, fc, "low", fs=SR, output="sos"), np.pad(p, 200)); z *= -g * np.sqrt((e[i:i + L] ** 2).sum() / ((z ** 2).sum() + 1e-20)); m = i - 200 + int(share * (q[k + 2] - q[k]) * SR)
                if m > 0 and m + len(z) < len(e): soft[m:m + len(z)] += z
        tau = int(rng.uniform(.008, .012) * SR); names = {1: ["C5 slow, soft opening"]}, {1: ["C5 slow, an echo"]}
        o.put(f"c5a-{row['speaker']}", room(y + E.spoken(soft, A)), c, st, names[0], cell="c5a", **row); o.put(f"c5b-{row['speaker']}", room(y + 10 ** (-12 / 20) * np.r_[np.zeros(tau), y[:-tau]]), c, st, names[1], cell="c5b", plan=dict(echo_ms=round(tau / 16, 1)), **row)
        print(r["speaker"], r["sex"], f"steady voice {steady:.1f} of 22 s", flush=True)
    o.done()


def ordinary(r, V, o):
    """H1"""
    n = int(3.6 * SR); F = n // 160 + 1; M = 12; row, rng = start(r, "ordinary"); C = V.places(M); assert len(C) >= 30, r["speaker"]
    for v in range(9):
      while True:                                                             # a note whose twelve cycles alternate by themselves is doubled voice, not ordinary: drawn again
        j, k = C[rng.integers(len(C))]; q = V.runs[j]; T = np.diff(q[k:k + M + 1]); lead = .15 * np.median(T); P = [V.cut(V.e, q[k + i], T[i], lead) for i in range(M)]; B = V.filter(q[k + M // 2]); turn = np.r_[np.arange(M), np.arange(M - 2, 0, -1)]
        f = uniform_log(rng, *((95, 170) if r["sex"] == "M" else (170, 340))); jit = uniform_log(rng, .002, .015); vib = .3 if v % 4 == 3 else 0.; ph, p2 = rng.uniform(0, 2 * np.pi, 2); t = .3; L = []
        while t < 3.3: L.append((t, np.exp(rng.normal(0, .03)))); t += 1 / (bent(f, t, ph) * 2 ** (vib * np.sin(2 * np.pi * 5 * t + p2) / 12)) * np.exp(rng.normal(0, jit))
        L = np.array(L); kind = v % 3; fc = (0., uniform_log(rng, 1200, 2500), uniform_log(rng, 150, 300))[kind]; colour = (None, butter(4, fc, "low", fs=SR, output="sos") if kind == 1 else None, butter(2, fc, "high", fs=SR, output="sos") if kind == 2 else None)[kind]
        y = lay(n, L[:, 0], L[:, 1], P, turn[(np.arange(len(L)) + rng.integers(len(turn))) % len(turn)]); y = sound(y, B, rng.normal(size=n) * .01 * np.sqrt((np.concatenate(P) ** 2).mean()), rng, slice(SR // 2, int(3.2 * SR)), colour); c, _, _ = rate_track(L[:, 0] + lead, F)
        if np.nanmedian(track(y, c, np.arange(F) % 4 == 0)[:, 0]) < ALIKE: break
      o.put(f"h1{v}-{row['speaker']}", y, c, np.where(c > 0, kind + 1, 0), {i + 1: ["H1 ordinary held notes", f"H1 {w}"] for i, w in enumerate(("as it is", "dark", "thin"))}, first=L[:, 0] + lead, cell="h1", plan=dict(f=round(f, 1), jitter=round(jit, 4), vibrato=vib, filter=round(fc)), **row)


WAYS = {1: ("ordinary", "first .5 s"), 2: ("ordinary", "later"), 3: ("doubled", "first .5 s", "first .5 s after ordinary"), 4: ("doubled", "first .5 s", "first .5 s after slow"), 5: ("doubled", "later"), 6: ("slow", "first .5 s after ordinary, natural"), 7: ("slow", "first .5 s after doubled, natural"), 8: ("slow", "later, natural"),
        16: ("slow", "first .5 s after ordinary, exactly half"), 17: ("slow", "first .5 s after doubled, exactly half"), 18: ("slow", "later, exactly half")}
WAYS = {k: [f"T1 {v[0]}"] + [f"T1 {v[0]}, {w}" for w in v[1:]] for k, v in WAYS.items()}
PART = dict(o="ordinary", d="doubled", s="slow")


def ways(r, V, o):
    """T1, L1"""
    C = V.places(); assert len(C) >= 30, r["speaker"]; man = r["sex"] == "M"
    for name in ("ways", "leaps"):
        row, rng = start(r, name)
        for v in range(8 if name == "ways" else 4):
            j, k = C[rng.integers(len(C))]; q = V.runs[j]; T = q[k + 1] - q[k]; lead = .15 * T; B = V.filter(q[k]); one = V.cut(V.e, q[k], T, lead); jit = uniform_log(rng, .002, .012); ph = rng.uniform(0, 2 * np.pi); m = {}
            if name == "ways":
                S = ("odosodsd", "osdodso")[v % 2]; f = uniform_log(rng, *((82, 150) if man else (150, 250))); half = v % 4 == 3; D = rng.uniform(.8, 2., len(S))
                for i, s in enumerate(S):
                    if s == "d": m[i] = like_real(r["sex"], rng)
                    while s == "s" and i not in m:
                        w = .5 if half else float(np.exp(np.interp(rng.random(), *RATIO)))
                        if half or 26 < f * w < 110: m[i] = w
            else: S = "lhlhlhlh" if v % 2 else "hlhlhlhl"; f = uniform_log(rng, *((88, 185) if man else (110, 185))); half = False; D = rng.uniform(.6, 1.6, len(S)); m = {i: 2 * 2 ** (rng.uniform(-1, 1) / 12) if s == "h" else 1. for i, s in enumerate(S)}
            edge = np.r_[.35, .35 + np.cumsum(D)]; n = int((edge[-1] + .35) * SR); F = n // 160 + 1; t = .35; X, Y, at = [], {}, np.zeros(len(S))
            while t < edge[-1]:
                i = min(len(S) - 1, int(np.searchsorted(edge, t, "right")) - 1); s = S[i]; at[i] = at[i] or t + lead; g = np.exp(rng.normal(0, .03)); fr = bent(f, t, ph); X.append((t, g))
                if s == "d": P = 2 / fr * np.exp(rng.normal(0, jit)); size, _, late = m[i]; Y.setdefault(i, []).append((t + P / 2 * (1 + late), g * size * np.exp(rng.normal(0, .03))))
                else: P = 1 / (fr * m.get(i, 1.)) * np.exp(rng.normal(0, jit * (3 if s == "s" else 1)))          # slow voice is less even than ordinary voice
                t += P
            X = np.array(X); y1 = lay(n, X[:, 0], X[:, 1], one); y2 = np.zeros(n); at = np.r_[at, edge[-1] + lead]
            for i, L in Y.items(): L = np.array(L); y2 += lay(n, L[:, 0] - PAD / SR, L[:, 1], second(one, V.cut(V.e, q[k + 1], q[k + 2] - q[k + 1], lead), m[i][1]))
            y = sound(y1 + y2, B, rng.normal(size=n) * .01 * np.sqrt((one ** 2).mean()), rng, slice(SR // 2, -SR // 2)); c, _, _ = rate_track(np.sort(np.r_[X[:, 0], *[np.array(L)[:, 0] for L in Y.values()]]) + lead, F); w = np.arange(F) * .01; mk = np.zeros(F, int)
            for i, s in enumerate(S):
                u, z = at[i], at[i + 1]; before = S[i - 1] if i else ""; first, later = (w >= u + .03) & (w < min(u + .5, z - .03)), (w >= u + .5) & (w < z - .03); x10 = 10 * (half and s == "s")
                if name == "leaps": mk[first | later] = 1 if s == "l" else 2; continue
                mk[first] = 2 if not i else {"o": 1, "d": 3 if before == "o" else 4, "s": (6 if before == "o" else 7) + x10}[s]; mk[later] = {"o": 2, "d": 5, "s": 8 + x10}[s]
            say = lambda i: ("L1 up" if S[i] == "h" else "L1 down") if name == "leaps" else f"T1 into {PART[S[i]]} voice"; turns = [(at[i], at[i + 1], say(i)) for i in range(1, len(S))]; plan = dict(parts=S, f=round(f, 1), jitter=round(jit, 4), exactly_half=half, edges=[round(float(e), 3) for e in at], what=[np.round(m[i], 3).tolist() if s != "d" and i in m else [round(m[i][0], 3), round(m[i][1][0]), round(m[i][1][1], 1), round(float(m[i][2]), 3)] if s == "d" else None for i, s in enumerate(S)])
            o.put(f"{'t1' if name == 'ways' else 'l1'}{v}-{row['speaker']}", y, c, np.where(c > 0, mk, 0), WAYS if name == "ways" else {1: ["L1 low part"], 2: ["L1 an octave higher"]}, turns=turns, first=X[:, 0] + lead, later=np.concatenate([np.array(L)[:, 0] for L in Y.values()]) + lead if Y else None, kind=None, aud=heard(y2, y1, B, F) if Y else None, cell="t1" if name == "ways" else "l1", plan=plan, **row)


def notes(a):
    n, R = some(a); o = Out(a["out"], f"notes{n}")
    for r in R: V = Voice(r); [make(r, V, o) for make in (held, ordinary, ways)]; print(r["speaker"], r["sex"], len(V.places()), "steady places,", len(V.places(12)), "with twelve steady cycles", flush=True)
    o.done()


# ------------------------------------------------------------------ real voice
SINGERS = [f"female{i}" for i in range(1, 10)] + [f"male{i}" for i in (1, 2, 4, 5, 6, 7, 8, 10)]          # the others are not to be opened: two belong to the closed singers, one has no notes in the range


def sung(a):
    """straight scales and arpeggios. Truth: Praat's autocorrelation where its cross-correlation says the same within 3 %, in runs of .3 s and more; everything else that sounds is undecided"""
    import parselmouth, soundfile; o = Out(a["out"], "sung")
    for who in SINGERS:
        lo, hi = (65, 600) if who[0] == "m" else (110, 1100); rng_ = (95, 170) if who[0] == "m" else (170, 400); got = 0
        for f in sorted(p for w in ("scales", "arpeggios") for p in glob.glob(f"{a['songs']}/{who}__{w}__straight__*.wav") if "(" not in p):          # (a second copy of the same file has "(1)" in its name)
            x, fs = soundfile.read(f); x = x if x.ndim == 1 else x.mean(1); s = parselmouth.Sound(x, fs); g = np.gcd(SR, fs); y = resample_poly(x, SR // g, fs // g); F = len(y) // 160 + 1; at = np.arange(F) * .01
            A, B = (np.array([np.nan_to_num(p.get_value_at_time(t)) for t in at]) for p in (s.to_pitch_ac(time_step=.01, pitch_floor=lo, pitch_ceiling=hi, very_accurate=True, octave_cost=.02), s.to_pitch_cc(time_step=.01, pitch_floor=lo, pitch_ceiling=hi)))
            ok = (A > 0) & (B > 0) & (np.abs(np.log(np.maximum(A, 1) / np.maximum(B, 1))) < .03); e = np.flatnonzero(np.diff(np.r_[0, ok.astype(int), 0])).reshape(-1, 2); [ok.__setitem__(slice(p, q), False) for p, q in e if q - p < 30]; p = E.uniform_filter1d(y ** 2, 480)[::480]; y = y / np.sqrt(p[p > np.percentile(p, 95) * 10 ** -2.5].mean() + 1e-20) * .05
            e = np.flatnonzero(np.diff(np.r_[0, ok.astype(int), 0])).reshape(-1, 2); e = [(p + u, p + v) for p, q in e for J in [np.flatnonzero(np.abs(np.diff(np.log2(A[p:q]))) > 7 / 12) + 1] for u, v in zip(np.r_[0, J], np.r_[J, q - p])]          # notes, or rows of notes without a leap
            for i, (p, q) in enumerate(e):                                          # nobody leaps by 8 semitones in a scale or an arpeggio: a stretch that lies so far under its neighbour, and has the weak first partial of doubled voice when it is read as such, has its closures an octave higher
                step = min(np.log2(A[p] / A[e[i - 1][1] - 1]) if i else 0, np.log2(A[q - 1] / A[e[i + 1][0]]) if i + 1 < len(e) else 0)
                if step < -8 / 12 and np.nanmedian([partials(y, k * .01, 2 * A[k])[1] for k in range(p, q, 5)]) < -14: ok[p:q] = False; print("  octave low, left out:", os.path.basename(f), f"{p * .01:.2f}-{q * .01:.2f} s, {np.median(A[p:q]):.0f} Hz")
            c = np.where(ok, A, np.where((A > 0) | (B > 0), np.nan, 0)); m = ok & (A >= rng_[0]) & (A < rng_[1]); got += int(m.sum()); o.put(f"h2-{os.path.basename(f)[:-4]}", y, c, m, {1: ["H2 real sung notes"]}, cell="h2", cap=1000, sex="F" if who[0] == "f" else "M", speaker="vocalset-" + who)
        print(who, got, "frames in the range", flush=True)
    o.done()


def read(a, each=24, first=12):
    """R4: of every person the sentences of R3's rule (from the 13th on the 24 with the most doubled and slow voice) and every other one with regular doubling; sex by the median rate"""
    o = Out(a["out"], "read"); cells = {1: ["R4 regular doubling"], 2: ["R4 other doubling"], 3: ["R4 slow voice"], 4: ["R4 ordinary"], 5: ["R4 regular doubling", "R4 strong frames"]}
    for who in a["people"].split(","):
        z = np.load(f"{a['speech']}/proc-{who}.npz"); cut = lambda k: np.split(z[k], np.cumsum(z[k + "_n"])[:-1]); f = np.nan_to_num(z["c"]); f = np.median(f[(f > 0) & (z["K"] == 0)]); L = []; n_ = 0
        for n, (x, p, c, K) in enumerate(zip(*(cut(k) for k in ("w", "p", "c", "K")))):
            t, s = p.reshape(-1, 2).astype(float).T; v = np.nan_to_num(c) > 0; K = K.astype(int); g = E.inside(E.regular(t, s), t, len(c)) & v; slow = (K > 0) & (K < 4); L.append((-int((g | (K == 4)).sum() + slow.sum()), n, int(g.sum()), x, c, K, np.where(g, 1, np.where(K == 4, 2, np.where(slow, 3, np.where((K == 0) & v, 4, 0))))))
        take = {q[1] for q in sorted((q for q in L if q[1] >= first), key=lambda q: q[:2])[:each]}
        for _, n, g, x, c, K, m in L:
            if n not in take and not g: continue
            y = np.r_[np.zeros(8000), x.astype(float) / 32768, np.zeros(3200)]; F = len(y) // 160 + 1; pad = lambda v: np.r_[np.zeros(50), v, np.zeros(F)][:F]; c, m = pad(c), pad(m).astype(int); od = track(y, c, m == 1); m[(m == 1) & (od[:, 0] >= STRONG)] = 5; n_ += int(np.isin(m, (1, 5)).sum()); o.put(f"r4-{who}-{n:03d}", y, c, m, cells, odd=od, kind=pad(K), sex="M" if f < 155 else "F", speaker=who, cell="r4")
        print(who, f"{f:.0f} a second,", n_, "frames of regular doubling", flush=True)
    o.done()


def join(a):
    """<out>/even3.json, and one hash over every sound, truth, mark and true change"""
    R = [r for f in sorted(glob.glob(a["out"] + "/rows/*.json")) for r in json.load(open(f))]; R.sort(key=lambda r: r["id"]); assert len({r["id"] for r in R}) == len(R); h = hashlib.sha256()
    for r in R: h.update(json.dumps([r["id"], r["sex"], r["speaker"], r["cells"], r.get("turns"), r.get("cap")], sort_keys=True).encode()); [h.update(open(r[k], "rb").read()) for k in ("file", "truth", "marks")]
    json.dump(R, open(a["out"] + "/even3.json", "w"), indent=0); n, t = {}, {}
    for r in R:
        m = np.load(r["marks"]); [t.setdefault((q[2], r["sex"]), []).append(r["speaker"]) for q in r.get("turns") or ()]
        for k, v in r["cells"].items():
            for c in v: q = n.setdefault((c, r["sex"]), [0, set()]); q[0] += int((m == int(k)).sum()); q[1].add(r["speaker"])
    for (c, x), (k, s) in sorted(n.items()): print(f"  {c:46s} {'women' if x == 'F' else 'men':6s} {k:6d} frames, {len(s):3d} persons")
    for (c, x), s in sorted(t.items()): print(f"  change: {c:38s} {'women' if x == 'F' else 'men':6s} {len(s):6d} changes, {len(set(s)):2d} persons")
    print(len(R), "streams,", round(sum(r["seconds"] for r in R) / 60), "min; sha256", h.hexdigest())


if __name__ == "__main__":
    a = args(); polite(int(a.get("cores", 0)), below=True); os.makedirs(a["out"], exist_ok=True); [dict(strongest=strongest, notes=notes, running=running, sung=sung, read=read, list=join)[k](a) for k in sys.argv[1:] if not k.startswith("--")]
