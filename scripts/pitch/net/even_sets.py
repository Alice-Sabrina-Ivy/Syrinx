"""even_sets.py -- the test cells of amendment 9 (measurements/pitch-net-prereg-2026-12-21.md): voice that is doubled evenly and for long, and its counter-examples. Tests only: nothing here may be trained on.

  python -I even_sets.py --out=<dir> --vowels=<rows.json> --proc=<dir of npz> [--wrong=<json>] vowels      R1, R2: held vowels with a laryngograph
  python -I even_sets.py --out=<dir> --speech=<dir of npz> --people=<sex:name,..> speech                   R3: read speech with a laryngograph
  python -I even_sets.py --out=<dir> --readers=<dev.json> [--shard=0/4] made                                S0-S3, C1, C4: natural voice, its own source changed cycle by cycle
  python -I even_sets.py --out=<dir> --readers=<dev.json> notes                                             C2, C3: even notes from one natural cycle; S4: the same with second pulses
  python -I even_sets.py --out=<dir> list                                                                   joins the rows into <dir>/even.json and prints the hash that freezes them

A row is a row of sets.py (id, file 48 kHz float32, truth, kind, sex, speaker, set "even", part "dev", seconds) with two more: `marks`, one number per 10 ms, and `cells`, number -> names of the cells that this moment
belongs to; 0 = not scored. bench.py --more=<even.json> prints them as further cells, even_test.py checks the limits.

The maker shares no code with the simulators of the training sound or with the second creak maker; common to all is only the definition of the rate (closures.py). A recording is taken apart by linear prediction,
time-varying; the source of single cycles is made weaker, duller, later, or is taken out; the same filter puts it back. An unchanged source gives the recording back exactly, so whatever differs is the change.
How strong, how late and how long comes from the laryngograph of real regular doubling (Saarbruecken voice database, development persons): the tables below.
"""
import glob, hashlib, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from scipy.linalg import solve_toeplitz
from scipy.ndimage import gaussian_filter1d, uniform_filter1d
from scipy.signal import butter, lfilter, lfiltic, resample_poly, sosfiltfilt
from scipy.special import ndtr
from closures import alternating, rate_track
from common import SR, args, polite

FS, HOP, ORDER = 48000, 80, 18                      # the filter is renewed every 5 ms
SEED = 20261222

# real regular doubling, quantiles 5 / 25 / 50 / 75 / 95 % (474 stretches of 117 women, 529 of 86 men): ln strength strong / weak, ln interval long / short, length in s;
# how often the weak closure is the late one, and how much weaker goes with later (rank correlation)
Q = (0, .05, .25, .50, .75, .95, 1)
REAL = dict(F=dict(strength=(0, .07, .19, .33, .52, 1.03, 1.3), place=(0, .01, .05, .10, .17, .30, .36), length=(.08, .085, .11, .16, .26, .59, 1.0), late=.94, together=.55),
            M=dict(strength=(0, .05, .15, .24, .43, .88, 1.2), place=(0, .014, .05, .10, .16, .35, .40), length=(.08, .087, .12, .19, .31, .63, 1.0), late=.76, together=.37))
BANDS = [butter(4, b, "band", fs=SR, output="sos") for b in ((60, 400), (400, 1500), (1500, 5000))]


# ------------------------------------------------------------------ files
class Out:
    def __init__(s, root, name): s.root, s.name, s.rows = root, name, []; [os.makedirs(f"{root}/{d}", exist_ok=True) for d in ("s", "rows")]
    def put(s, id, x, truth, marks, cells, **row):
        """x 16 kHz; truth Hz per 10 ms; marks: numbers of `cells`"""
        b = f"{s.root}/s/{id}"; F = len(truth); marks = np.asarray(marks, np.uint8).copy(); marks[:12] = 0; marks[max(0, len(x) // 160 - 14):] = 0; marks[~(np.nan_to_num(truth) > 0)] = 0          # the last values of a stream are never posted
        np.asarray(resample_poly(x, 3, 1), "<f4").tofile(b + ".f32"); np.save(b + ".truth.npy", np.asarray(truth, np.float32)); np.save(b + ".marks.npy", marks)
        for k in ("kind", "aud"):
            if row.get(k) is not None: np.save(f"{b}.{k}.npy", np.asarray(row[k], np.int8 if k == "kind" else np.float32)); row[k] = f"{b}.{k}.npy"
        s.rows.append(dict(dict(kind=None), id=id, file=b + ".f32", truth=b + ".truth.npy", marks=b + ".marks.npy", cells={str(k): v for k, v in cells.items() if (marks == k).any()}, set="even", part="dev", quick=False, seconds=round(len(x) / SR, 2), **row)); assert F == len(marks)
    def done(s): json.dump(s.rows, open(f"{s.root}/rows/{s.name}.json", "w"), indent=0); print(s.name, len(s.rows), "streams,", round(sum(r["seconds"] for r in s.rows) / 60, 1), "min", flush=True)


# ------------------------------------------------------------------ real voice
def regular(t, a, win=8, stronger=.10, longer=.04, even=.05, least=7):
    """closures t (s) with strengths a -> [(first, last)], the stretches in which every second closure differs in strength or in time while the double cycle stays even (changes by less than 5 %, median)"""
    n = len(t); ok = np.zeros(n, bool)
    if n < least + 2: return []
    T = np.diff(t); la, lt = np.log(np.asarray(a, float) + 1e-9), np.log(T); z = (-1.) ** np.arange(n); sa, st = np.zeros(n), np.zeros(n); sa[1:-1] = la[1:-1] - .5 * (la[:-2] + la[2:]); st[1:-2] = lt[1:-1] - .5 * (lt[:-2] + lt[2:]); seg = np.cumsum(np.r_[True, T > .045])
    for k in range(n):
        w = np.arange(max(0, k - win // 2), min(n, k + win // 2 + 1)); w = w[seg[w] == seg[k]]
        if len(w) < least: continue
        i = w[1:-1]; c, u = np.mean(z[i] * sa[i]), np.mean(z[i[:-1]] * st[i[:-1]]); D = t[w[2:]] - t[w[:-2]]; ok[k] = np.median(np.abs(np.log(D[2:] / D[:-2]))) < even and ((abs(c) > stronger and c * c > .6 * np.mean(sa[i] ** 2)) or (abs(u) > longer and u * u > .6 * np.mean(st[i[:-1]] ** 2)))
    return [(g[0], g[-1]) for p, q in np.flatnonzero(np.diff(np.r_[0, ok.astype(int), 0])).reshape(-1, 2) for g in np.split(np.arange(p, q), np.flatnonzero(np.diff(seg[p:q])) + 1) if len(g) >= least]


def inside(runs, t, F):
    m = np.zeros(F, bool); T = np.arange(F) * .01
    for i, j in runs: m |= (T >= t[i]) & (T <= t[j])
    return m


def vowels(a):
    """R1 even doubled, R2 ordinary: the rows of --vowels {npz, i, at, n, fr, F, sex, speaker, cell even | plain}; --wrong: {row number: why its truth cannot be trusted}. Half a second of quiet before each"""
    o = Out(a["out"], "vowels"); J = json.load(open(a["vowels"])); wrong = json.load(open(a["wrong"])) if a.get("wrong") else {}; Z = {}; rng = np.random.default_rng(0); cells = {1: ["R1 even doubled vowels"], 2: ["R1 even doubled vowels", "R1 under 130 a second"], 3: ["R2 ordinary vowels"], 9: ["left out: truth wrong or recording twice"]}
    for k, r in enumerate(J):
        if r["npz"] not in Z: z = np.load(f"{a['proc']}/{r['npz']}"); Z[r["npz"]] = {q: z[q] for q in ("x", "c", "K", "g")}
        z = Z[r["npz"]]; x = z["x"][r["at"]:r["at"] + r["n"]].astype(np.float32) / 32768; x = np.r_[np.zeros(8000, np.float32), x * .3 / np.abs(x).max(), np.zeros(3200, np.float32)]; x = x + rng.normal(size=len(x)).astype(np.float32) * 1e-4
        s = slice(r["fr"], r["fr"] + r["F"]); F = len(x) // 160 + 1; pad = lambda v, q=0: np.r_[np.full(50, q, float), v, np.full(F, q, float)][:F]; c, K, g = pad(z["c"][s]), pad(z["K"][s]), pad(z["g"][s]) > 0; v = np.nan_to_num(c) > 0
        m = np.where(g & v, np.where(c < 130, 2, 1), 0) if r["cell"] == "even" else np.where((K == 0) & v, 3, 0)
        if str(k) in wrong: m = np.where(m > 0, 9, 0)
        o.put(f"vowel-{k:03d}", x, c, m, cells, kind=K, sex=r["sex"], speaker=r["speaker"], cell=r["cell"])
    o.done()


def speech(a, each=24, first=12):
    """R3: of every person the sentences from the 13th on with the most doubled and slow voice"""
    o = Out(a["out"], "speech"); cells = {1: ["R3 regular doubling"], 2: ["R3 other doubling"], 3: ["R3 slow voice"], 4: ["R3 ordinary"]}
    for w in a["people"].split(","):
        sex, who = w.split(":"); z = np.load(f"{a['speech']}/proc-{who}.npz"); cut = lambda k: np.split(z[k], np.cumsum(z[k + "_n"])[:-1]); L = []
        for n, (x, p, c, K) in enumerate(zip(*(cut(k) for k in ("w", "p", "c", "K")))):
            if n < first: continue
            t, s = p.reshape(-1, 2).astype(float).T; v = np.nan_to_num(c) > 0; K = K.astype(int); g = inside(regular(t, s), t, len(c)) & v; slow = (K > 0) & (K < 4); L.append((-int((g | (K == 4)).sum() + slow.sum()), n, x, c, K, np.where(g, 1, np.where(K == 4, 2, np.where(slow, 3, np.where((K == 0) & v, 4, 0))))))
        for _, n, x, c, K, m in sorted(L, key=lambda q: q[:2])[:each]:
            y = np.r_[np.zeros(8000), x.astype(float) / 32768, np.zeros(3200)]; F = len(y) // 160 + 1; pad = lambda v: np.r_[np.zeros(50), v, np.zeros(F)][:F]; o.put(f"read-{who}-{n:03d}", y, pad(c), pad(m), cells, kind=pad(K), sex=sex, speaker=who, cell="read")
    o.done()


# ------------------------------------------------------------------ the voice taken apart
def throat(x):
    """linear prediction every 5 ms, 30 ms window, pre-emphasis .95 -> (steps, order + 2)"""
    n = 480; w = np.hanning(n); p = np.pad(np.r_[x[0], x[1:] - .95 * x[:-1]], (n // 2, n)); wide = np.exp(-.5 * (2 * np.pi * 30 / SR * np.arange(ORDER + 1)) ** 2); A = np.empty((len(x) // HOP + 1, ORDER + 2))
    for i in range(len(A)): s = p[i * HOP:i * HOP + n] * w; r = np.correlate(s, s, "full")[n - 1:n + ORDER]; r[0] = r[0] * 1.001 + 1e-9; r = r * wide; A[i] = np.convolve(np.r_[1, solve_toeplitz(r[:-1], -r[1:])] * .997 ** np.arange(ORDER + 1), (1, -.95))
    return A


def source(x, A):
    B = A[np.minimum(np.arange(len(x)) // HOP, len(A) - 1)]; e = np.zeros(len(x))
    for j in range(A.shape[1]): e[j:] += B[j:, j] * x[:len(x) - j]
    return e


def spoken(e, A):
    """the source through the same filter, 5 ms by 5 ms with the filter's memory carried over"""
    y = np.zeros(len(e)); p = A.shape[1] - 1
    for i in range(0, len(e), HOP): a = A[min(i // HOP, len(A) - 1)]; past = y[max(0, i - p):i][::-1]; y[i:i + HOP] = lfilter((1.,), a, e[i:i + HOP], zi=lfiltic((1.,), a, past))[0]
    return y


def cycles(x, e, sex):
    """-> [closure times (s)] of the stretches with a steady voice (12 cycles and more, neighbours within 18 %, Praat's own pitch within 10 %, not doubled by the reader himself), Praat's pitch, and the pieces of 4 cycles and more that are not steady: they are changed like their neighbours, so that nothing ordinary stands between, but never scored"""
    import parselmouth; from parselmouth.praat import call; from sets import praat
    p = call(parselmouth.Sound(x.astype(float), SR), "To PointProcess (periodic, cc)", 60 if sex == "M" else 90, 300 if sex == "M" else 450); t = np.array([call(p, "Get time from index", i + 1) for i in range(int(call(p, "Get number of points")))]); f, some = praat(x); E = gaussian_filter1d(np.abs(e), 6); o, rest = [], []
    if len(t) < 12: return [], some, []
    d = np.log(np.diff(t)); bad = (np.diff(t) > .02) | (np.abs(np.r_[0, np.diff(d)]) > .18)
    for r in np.split(t, np.flatnonzero(bad) + 1):
        if len(r) < 4: continue
        T = np.median(np.diff(r)); at = np.arange(-int(.5 * T * SR), int(.5 * T * SR)); lev = [E[np.clip((r * SR).astype(int) + s, 0, len(E) - 1)].mean() for s in at]; r = r + at[int(np.argmax(lev))] / SR          # the closure = where the source is loudest
        i = np.clip(np.round(r * 100).astype(int), 0, len(f) - 1); q = np.nan_to_num(f[i]); w = q > 0; size = np.array([np.sqrt((e[int(u * SR):int(v * SR)] ** 2).mean() + 1e-20) for u, v in zip(r[:-1], r[1:])])
        if len(r) < 12: rest.append(r); continue
        if w.mean() < .5 or abs(np.log(np.median(q[w]) * T)) > .1 or alternating(np.log(size), .35).mean() > .3: rest.append(r); continue
        o.append(r)
    return o, some, rest


def level(second, first):
    """audibility per 10 ms: the sound of the second pulses alone against that of the first ones alone, dB, 80 ms, the best of three bands"""
    a, b = (np.array([uniform_filter1d(sosfiltfilt(q, s) ** 2, 1280)[::160] for q in BANDS]) for s in (second, first)); return (10 * np.log10((a + 1e-12) / (b + 1e-12))).max(0)


def changed(x, e, A, runs, plan, some, rng, rest=()):
    """plan(run) -> per cycle (size, low pass in Hz or 0, delay as a share of the cycle, does the closure count, number of the state, second pulse?).
    -> sound, truth, state per 10 ms, audibility per 10 ms (dB: the second pulses' own sound against the first ones', the best of three bands; -99 where there is none)"""
    y = e.copy(); F = len(x) // 160 + 1; T = np.arange(F) * .01; c = np.where(some[:F] > 0, np.nan, 0.) if len(some) >= F else np.where(np.pad(some, (0, F - len(some))) > 0, np.nan, 0.); st = np.zeros(F, int); two = np.zeros(len(e)); dull = {}
    for r, scored in [(r, True) for r in runs] + [(r, False) for r in rest]:
        P = plan(r); kept = []; d = np.diff(r)
        for k, (size, fc, late, counts, state, second) in enumerate(P):
            T0 = d[min(k, len(d) - 1)]; a = int((r[k] - .15 * T0) * SR); b = int((r[k + 1] - .15 * d[min(k + 1, len(d) - 1)]) * SR) if k + 1 < len(r) else int((r[k] + .85 * T0) * SR); b = min(b, len(e))
            if scored: st[int(np.ceil((r[k] - .15 * T0) * 100)):int((r[k] + .85 * T0) * 100) + 1] = state
            if counts: kept.append(r[k] + late * T0)
            if a < 0 or b - a < 12: continue
            if second: two[a:b] = 1
            if (size, fc, late) == (1, 0, 0): continue
            if fc and fc not in dull: dull[fc] = sosfiltfilt(butter(1, fc, "low", fs=SR, output="sos"), e)          # forwards and backwards: second order, no delay
            g = dull[fc] if fc else e; q = np.interp(np.arange(a, b) - late * T0 * SR, np.arange(max(0, a - 400), min(b + 2, len(g))), g[max(0, a - 400):b + 2]) if late else g[a:b]; w = np.ones(b - a); n = min(8, (b - a) // 6); w[:n], w[-n:] = np.linspace(0, 1, n), np.linspace(1, 0, n)
            if size == 0: n = min(a, int(.3 * (d[min(k, len(d)) - 1] if k else T0) * SR)); y[a - n:a] *= .5 + .5 * np.cos(np.linspace(0, np.pi, n)); w[:8] = 1          # a closure that is taken out begins before its loudest moment: the cycle before it fades out over its last 30 %, so that nothing of it stays
            y[a:b] = y[a:b] * (1 - w) + w * (size * q + (rng.normal(size=b - a) * .03 * np.sqrt((e[a:b] ** 2).mean()) if size == 0 else 0))
        if not scored: continue
        v, _, _ = rate_track(np.array(kept), F); m = (T >= r[0]) & (T <= r[-1]); c[m] = np.where(v[m] > 0, v[m], np.nan)
    z = spoken(y, A); aud = np.full(F, -99.)
    if two.any():
        q = level(spoken(y * two, A), spoken(y * (1 - two), A)); aud[:len(q)] = np.where(uniform_filter1d(two, 1280)[::160][:F] > .1, q, -99)
    return z, c, st, aud


def second_pulse(sex, rng):
    """size, low pass, place (share of the cycle by which the second pulse, or if negative the first, comes late) of one doubled stretch"""
    R = REAL[sex]; a = rng.normal(); b = R["together"] * a + np.sqrt(1 - R["together"] ** 2) * rng.normal(); size = np.exp(-np.interp(ndtr(a), Q, R["strength"])); lam = np.interp(ndtr(b), Q, R["place"])
    if rng.random() < .25: size = np.exp(rng.uniform(np.log(.15), np.log(.45)))
    return size, float(np.exp(rng.uniform(np.log(250), np.log(1500)))) if rng.random() < .5 else 0., np.tanh(lam / 2) * (1 if rng.random() < R["late"] else -1)


def pair(p, k, state):
    """the k-th cycle of a doubled stretch"""
    size, fc, late = p; return (size, fc, max(0, late), True, state, True) if k % 2 else (1, 0, max(0, -late), True, state, False)


AS_IT_IS, OUT = (1, 0, 0, True, 0, False), (0, 0, 0, False, 1, False)


def stretches(sex, rng):
    """S1, S2: a third of the voiced stretches changed from the first cycle to the last (state 5), else changed stretches of real length with .05-.4 s of the reader's own voice between them (state 4)"""
    def plan(r):
        P = [AS_IT_IS] * len(r)                                                     # (the unsteady pieces between them get the same treatment)
        if rng.random() < 1 / 3: p = second_pulse(sex, rng); return [pair(p, k, 5) for k in range(len(r))]
        t = r[0] + rng.uniform(0, .3)
        while t < r[-1]:
            L = np.interp(rng.random(), Q, REAL[sex]["length"]); p = second_pulse(sex, rng); i = np.flatnonzero((r >= t) & (r <= t + L))
            if len(i) >= 6: P[i[0]:i[-1] + 1] = [pair(p, k, 4) for k in range(len(i))]
            t += L + rng.uniform(.05, .4)
        return P
    return plan


def sequence(sex, rng, order):
    """S3: states of 2-5 s one after the other, 1 slow (nothing between), 2 clear, 3 hard, 4 ordinary"""
    S = []; t = 0.; k = int(rng.integers(len(order)))
    while t < 60: L = rng.uniform(2, 5); s = order[k % len(order)]; p = second_pulse(sex, rng); S.append((t, t + L, s, (np.exp(rng.uniform(np.log(.45), np.log(.9))), 0., p[2]) if s == 2 else (np.exp(rng.uniform(np.log(.25), np.log(.8))), float(np.exp(rng.uniform(np.log(250), np.log(500)))), p[2]))); t += L; k += 1
    def plan(r):
        P = []
        for k, t in enumerate(r): a, b, s, p = next(q for q in S if q[0] <= t < q[1]); P.append(pair(p, k, s) if s in (2, 3) else (OUT if k % 2 else (1, 0, 0, True, 1, False)) if s == 1 else (1, 0, 0, True, 4, False))
        return P
    return plan


def uneven(rng, db, hz=0):
    """C4: every cycle louder or softer, at random or as a tremor; nothing is doubled"""
    phase = rng.uniform(0, 2 * np.pi); return lambda r: [(10 ** ((db * np.sin(2 * np.pi * hz * t + phase) if hz else db * rng.normal()) / 20), 0, 0, True, 1, False) for t in r]


def reader(r, t0, dur):
    x = np.fromfile(r["file"], "<f4", count=int(dur * FS), offset=4 * int(t0 * FS)).astype(float); x = resample_poly(x, 1, 3); p = uniform_filter1d(x ** 2, 480)[::480]; return x / np.sqrt(p[p > np.percentile(p, 95) * 10 ** -2.5].mean() + 1e-20) * .05


def readers(a): J = [r for r in json.load(open(a["readers"])) if r["var"] == "L"]; return sorted(J, key=lambda r: int(r["speaker"]))
GRID = dict(clear=-6, hard=-12)


def made(a):
    n, of = map(int, a.get("shard", "0/1").split("/")); o = Out(a["out"], f"made{n}")
    for r in readers(a)[n::of]:
        sex, who = r["sex"], "libri-" + r["speaker"]; row = dict(sex=sex, speaker=who); say = lambda dur, t0: (lambda x: (x, throat(x)))(reader(r, t0, dur)); rng = np.random.default_rng((SEED, int(r["speaker"])))
        x, A = say(20, 30); e = source(x, A); runs, some, rest = cycles(x, e, sex); room = lambda y: y + rng.normal(size=len(y)) * 1e-3
        if sum(q[-1] - q[0] for q in runs) < 2: print(who, "has too little steady voice in this piece: left out"); continue
        back = 20 * np.log10(np.sqrt(((spoken(e, A) - x) ** 2).mean()) / np.sqrt((x ** 2).mean())); assert back < -40, back
        def put(name, plan, mark, cells, src=None):
            X, E, B, Rn, S, left = src or (x, e, A, runs, some, rest); y, c, st, aud = changed(X, E, B, Rn, plan, S, rng, left); o.put(f"{name}-{who}", room(y), c, mark(c, st, aud), cells, kind=np.where(np.isin(st, (2, 3) if name[:2] == "s3" else (4, 5)), 4, 0), aud=aud, cell=name, **row)
        def twofold(c, st, aud): return np.where(st < 4, 0, np.where(aud >= GRID["clear"], st - 3, np.where(aud >= GRID["hard"], 3, 0)))
        put("s0", lambda r: [(1, 0, 0, True, 1, False)] * len(r), lambda c, st, aud: st, {1: ["S0 untouched voice"]})
        for v in range(3): put(f"s1{'abc'[v]}", stretches(sex, rng), twofold, {1: ["S1 own source, clear", "S1 in stretches of real length"], 2: ["S1 own source, clear", "S1 from the first cycle to the last"], 3: ["S2 own source, hard"]})
        put("c1", lambda r: [OUT if k % 2 else (1, 0, 0, True, 1, False) for k in range(len(r))], lambda c, st, aud: st, {1: ["C1 every second cycle out"]})
        half = (x[:SR * 10], e[:SR * 10], A, [q for q in runs if q[-1] < 9.9], some[:1001], [q for q in rest if q[-1] < 9.9])
        for name, db, hz in (("c4a", 1.5, 0), ("c4b", 3, 0), ("c4c", 3, 6), ("c4d", 6, 6)): put(name, uneven(rng, db, hz), lambda c, st, aud: st, {1: ["C4 shimmer and tremor", f"C4 {'tremor' if hz else 'shimmer'} {db} dB"]}, half)
        X, B = say(30, 55); E = source(X, B); Rn, S, left = cycles(X, E, sex)
        for name, order in (("s3a", (1, 2, 3, 4)), ("s3b", (3, 2, 4, 1))):              # slow > clear > hard > ordinary; hard > clear > ordinary > slow
            before = order[order.index(2) - 1]; follows = {1: "slow", 3: "hard"}[before]
            def mark(c, st, aud):
                m = np.zeros(len(st), int); on = np.nan_to_num(c) > 0; t = 9.; last = 0
                for i in np.flatnonzero(on & (st > 0)):                                  # voiced time since the state changed
                    t = 0. if st[i] != last else t + .01; last = st[i]
                    m[i] = {1: 1, 4: 6}.get(st[i], 0) if st[i] in (1, 4) else 0 if st[i] == 2 and aud[i] < GRID["clear"] else (2 if t < .5 else 4) if st[i] == 2 else 5 if GRID["hard"] <= aud[i] < GRID["clear"] else 0
                return m
            put(name, sequence(sex, rng, order), mark, {1: ["S3 slow part"], 2: ["S3 clear part", f"S3 clear, first .5 s after {follows}"], 4: ["S3 clear part", "S3 clear, later"], 5: ["S3 hard part"], 6: ["S3 ordinary part"]}, (X, E, B, Rn, S, left))
        print(who, sex, f"steady voice {sum(q[-1] - q[0] for q in runs):.1f} of 20 s, unchanged source gives the sound back to {back:.0f} dB", flush=True)
    o.done()


def notes(a):
    """C2 even slow notes (40-65 a second), C3 even deep notes (65-95): one natural cycle of the reader's steadiest moment, laid at an even rate through the filter of that moment.
    S4, their twins: the same pulses at the same times and a second, different one in every interval, drawn as in S1; men from C2 (80-130 closures a second), women from C3 (130-190).
    Eight notes of each kind per reader (a and b with two S4 twins, c to h with one), because a note is right or wrong as a whole"""
    o = Out(a["out"], "notes")
    for r in readers(a):
        rng = np.random.default_rng((SEED, int(r["speaker"]), 2)); x = reader(r, 30, 20); A = throat(x); e = source(x, A); runs, _, _ = cycles(x, e, r["sex"]); best = None
        for q in runs:
            d = np.diff(q)
            for k in range(6, len(q) - 7):
                w = abs(np.diff(np.log(d[k - 6:k + 6]))).mean() - .02 * np.log10((x[int(q[k] * SR):int(q[k + 1] * SR)] ** 2).mean() + 1e-9)
                if best is None or w < best[0]: best = (w, q[k], d[k])
        if best is None: continue
        _, at, T0 = best; L = int(T0 * SR); cyc = e[int((at - .15 * T0) * SR):][:L].copy(); f = max(8, L // 7); cyc[:8] *= np.linspace(0, 1, 8); cyc[-f:] *= .5 + .5 * np.cos(np.linspace(0, np.pi, f)); B = A[[int(at * SR) // HOP]]
        for few in ("ab", "cdefgh"):
          for name, (lo, hi), cell in (("c2", (40, 65), "C2 even slow notes"), ("c3", (65, 95), "C3 even deep notes")):
            for v in few:
                f0, jit, bend = np.exp(rng.uniform(np.log(lo), np.log(hi))), np.exp(rng.uniform(np.log(.002), np.log(.01))), rng.uniform(.1, .5); n = 4 * SR; t, P = .5, []; row = dict(sex=r["sex"], speaker="libri-" + r["speaker"])
                while t < 3.6: P.append((t, np.exp(rng.normal(0, .03)))); t += 1 / (f0 * 2 ** (bend * np.sin(2 * np.pi * .4 * t) / 12)) * np.exp(rng.normal(0, jit))
                P = np.array(P); breath, room = rng.normal(size=n) * .01 * np.sqrt((cyc ** 2).mean()), rng.normal(size=n) * 1e-3
                def lay(q, pulse, y):
                    for t, g in q: i = t * SR; j = int(i); y[j:j + L] += np.interp(np.arange(L) - (i - j), np.arange(L), pulse, left=0) * g
                    return y
                first = lay(P, cyc, np.zeros(n + 2000))[:n]; y = spoken(first + breath, B); size = .05 / np.sqrt((y[SR // 2:int(3.6 * SR)] ** 2).mean()); c, _, _ = rate_track(P[:, 0] + .15 * T0, n // 160 + 1); o.put(f"{name}{v}-libri-{r['speaker']}", y * size + room, c, c > 0, {1: [cell]}, cell=name, **row)
                if name != dict(M="c2", F="c3")[r["sex"]]: continue
                for w in "12" if few == "ab" else "1":
                    g, fc, late = second_pulse(r["sex"], rng); half = np.diff(P[:, 0]) / 2; at = P[:-1, 0] + half * (1 + late); dull = sosfiltfilt(butter(1, fc, "low", fs=SR, output="sos"), np.r_[np.zeros(400), cyc, np.zeros(400)])[400:-400] if fc else cyc
                    two = lay(np.c_[at, P[:-1, 1] * g], dull, np.zeros(n + 2000))[:n]; a1, a2 = spoken(first, B), spoken(two, B); aud = level(a2, a1); t = np.sort(np.r_[P[:, 0], at]) + .15 * T0; c, _, _ = rate_track(t, n // 160 + 1); k = min(len(aud), len(c)); u = np.full(len(c), -99.); u[:k] = aud[:k]
                    o.put(f"s4{v}{w}-libri-{r['speaker']}", (spoken(first + two + breath, B)) * size + room, c, np.where(c > 0, np.where(u >= GRID["clear"], 1, np.where(u >= GRID["hard"], 2, 0)), 0), {1: ["S4 held doubled notes, clear"], 2: ["S4 held doubled notes, hard"]}, kind=np.where(c > 0, 4, 0), aud=u, cell="s4", **row)
    o.done()


def join(a):
    """<out>/even.json, and one hash over every sound, truth and mark"""
    R = [r for f in sorted(glob.glob(a["out"] + "/rows/*.json")) for r in json.load(open(f))]; R.sort(key=lambda r: r["id"]); assert len({r["id"] for r in R}) == len(R); h = hashlib.sha256()
    for r in R: h.update(json.dumps([r["id"], r["sex"], r["speaker"], r["cells"]], sort_keys=True).encode()); [h.update(open(r[k], "rb").read()) for k in ("file", "truth", "marks")]
    json.dump(R, open(a["out"] + "/even.json", "w"), indent=0); n = {}
    for r in R:
        m = np.load(r["marks"])
        for k, v in r["cells"].items():
            for c in v: q = n.setdefault((c, r["sex"]), [0, set()]); q[0] += int((m == int(k)).sum()); q[1].add(r["speaker"])
    for (c, x), (k, s) in sorted(n.items()): print(f"  {c:42s} {'women' if x == 'F' else 'men':6s} {k:6d} frames, {len(s):3d} persons")
    print(len(R), "streams,", round(sum(r["seconds"] for r in R) / 60), "min; sha256", h.hexdigest())


if __name__ == "__main__":
    a = args(); polite(2, below=True); [dict(vowels=vowels, speech=speech, made=made, notes=notes, list=join)[k](a) for k in sys.argv[1:] if not k.startswith("--")]
