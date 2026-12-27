"""even.py -- voice that is doubled evenly and for a long time, and the voices it must not be taken for. Called by gen.py --even where the other clips get their creak (amendment 9 of the plan, "New training sound").

A shard of 32 clips: 18 = nine pairs of twins (the same reader, place, melody and first pulses, once with the second pulses and once without them: the only thing that tells the rate is the second pulse), 4 deep ordinary voice with an
audible opening of the folds, 3 slow voice with nothing or only a soft opening between its closures (two of them notes), 4 held doubled notes, 3 real speech with a laryngograph (gen.py's own).

How. A voice is a row of double cycles D(t) = 2 / f(t) with a jitter of its own. The first pulse opens each, the second one lies near its middle. States follow each other along a clip: ordinary (two equal pulses), clear and hard
doubled (by how audible the second pulse is), slow (no second pulse; label f / 2).
A pulse is a click and a smooth part, the flow of KLGLOTT88 (flow t^2 - t^3 while the folds are open): S = 1 + b W(open time). Everything is divided by the size of the FIRST pulse's spectrum, so the first pulses keep the reader's own
spectrum whatever their shape, and the second ones differ from them as drawn. Then the reader's own vocal tract (creak.py's linear prediction), breath and an echo. Consonants and pauses stay as recorded; the high band of voiced
fricatives becomes even noise, because the recording's is chopped at the reader's own rate.

Weights (train.py counts kinds 2-4 by 1.5): doubled = kind 2, one pulse with nothing between = kind 3, so both twins weigh the same; ordinary and deep = kind 1. Pitch weight of doubled voice: 1 from -6 dB audibility on, 0 from -15 dB down.

Families of whole shards (gen.py --even=<name>; amendment 12, section 4), counter-examples as twins wherever a twin exists:
  held     8 pairs of held notes that are doubled from end to end, half of them men; their other halves have one pulse at 45-150 a second (men), 65-200 (women). 16 held single notes at 80-180 / 150-350. Half of all notes on a dark place of the voice (oo, oh, m)
  leaps    the same with pairs that go from ordinary into doubled voice and back, so that the other half is a note that leaps down by an octave; and every second single note leaps by an octave every .5-3 s
  wide     16 pairs in running speech, closures 70-200 / 130-320 a second, second pulses mostly 5-16 dB weaker, of another shape, late or early
  turns    16 pairs, slow and doubled voice after each other every .3-3 s
  triple   three pulses to a cycle, the 2nd and 3rd 3-12 dB weaker; kind 2, the label is every closure. 24 running, 8 held
  high     only pairs of twins, at higher rates (amendment 11)
  fade     (amendment 16) 16 pairs whose halves BOTH get second pulses, but at other times: they come and go every .1-4 s by a fade of .02-.6 s, and where one half has them the other has none, so at every moment one half is doubled and the
           other slow over the same first pulses. In every third pair the first half is doubled throughout with dips of .04-.4 s down to -11 to -24 dB, the other slow throughout. Half held notes, half running speech. In half of the pairs both halves have audible openings, in half a strong reflection 4-16 ms later: neither is a second closure. Faded under LOST the label is the slow rate
All but the last write the pitch weight of doubled voice at its full height down to -20 dB, and the audibility per frame into the shard (`aud`); mix_shards.py then puts the ramp on it (full from -9 dB, none from -15 dB down)."""
import math
import numpy as np, torch
from scipy.ndimage import gaussian_filter1d, median_filter
from common import FR, SR

SEC = 8; N, T = SEC * SR, SEC * 100 + 1; TT = np.arange(T) * .01; NF = 131072
BANDS = ((60, 400), (400, 1500), (1500, 5000))         # audibility: the best of these
LAYOUT = ("twin",) * 18 + ("deep",) * 4 + ("slow",) * 3 + ("notes",) * 4 + ("real",) * 3
RATES, TOP = ((70, 130), (130, 260)), 330               # closures a second of doubled voice: men, women; and the highest a melody may reach
CLEAR, GONE = -6.0, -15.0                               # dB: full weight, no weight
FIRST, SECOND, WEAK, OPEN = range(4)                    # what a row of pulses is
FAMILY = ""                                             # which shards are made: "" = the 32 clips above
FAMILIES = dict(high=(("twin",) * 32, ((130, 260), (260, 400)), 480), held=(("twin",) * 16 + ("single",) * 16, ((90, 300), (130, 400)), 480), leaps=(("twin",) * 16 + ("single",) * 16, ((90, 300), (130, 400)), 480),
                wide=(("twin",) * 32, ((70, 200), (130, 320)), 420), fade=(("twin",) * 32, ((70, 220), (130, 360)), 480), turns=(("twin",) * 32, RATES, TOP), triple=(("triple",) * 32, RATES, TOP))
WEIGHED = ("held", "leaps", "wide", "turns", "triple", "fade")  # the weight of doubled voice is set later, from `aud`
HEARD = -20.0                                           # dB: until then it is 1
LOST, NONE, SHUT = -26.0, -60.0, -18.0                  # family fade, dB: a second pulse nobody can hear, no second pulse, the folds open once more before it


def family(name):
    """gen.py --even=<name>: from now on this module makes shards of that family"""
    global FAMILY, LAYOUT, RATES, TOP; FAMILY = name; LAYOUT, RATES, TOP = FAMILIES[name]


def lu(r, a, b): return float(np.exp(r.uniform(np.log(a), np.log(b))))
def male(row): return (row["sex"] or ("M" if row["f0"] < 155 else "F")) == "M"


# ---- the shape of a pulse ----------------------------------------------------------------------------------------------------
def flow(f, to):
    """spectrum of the smooth part that ends at the closure after the open time `to`; -1 at 0 Hz, where it takes the click away"""
    a = 2 * math.pi * torch.clamp(f * to, min=1e-3); e = torch.polar(torch.ones_like(a), a); i0 = (e - 1) / (1j * a); return -4 * i0 - 6 * (i0 - e) / (1j * a)


def shapes(f, p):
    """f (1, K) Hz, p: dict of (rows, 1) -> spectra. kind FIRST; SECOND: g is in the pulses; WEAK: the first one's smooth part with a click of g; OPEN: of the other sign and duller"""
    s1 = 1 + p["b1"] * flow(f, p["to1"]); size = s1.abs().clamp(min=.4); lp = (1 / (1 + 1j * f / p["fc"].clamp(min=1))) ** p["n"]; at = torch.where(p["kind"] == SECOND, (1 + (200 / p["fc"].clamp(min=1)) ** 2) ** (p["n"] / 2), 1.0); lp = torch.where(p["fc"] > 0, lp * at, torch.ones_like(lp))
    s = torch.where(p["kind"] == FIRST, s1, torch.where(p["kind"] == SECOND, lp * (1 + p["b"] * flow(f, p["to"])), torch.where(p["kind"] == WEAK, p["g"] + p["b1"] * flow(f, p["to1"]), -lp))); return s / size


_F = torch.tensor(np.exp(np.linspace(np.log(60), np.log(5000), 120)), dtype=torch.float32)[None]


def guess(p):
    """audibility (dB) of a pulse shape before the tract is known"""
    q = {k: torch.tensor([[float(v)]]) for k, v in p.items()}; a = shapes(_F, dict(q, kind=torch.tensor([[FIRST]]))).abs() ** 2; b = shapes(_F, q).abs() ** 2; return max(float(10 * torch.log10(b[:, m].mean() / a[:, m].mean())) for m in ((_F[0] >= lo) & (_F[0] < hi) for lo, hi in BANDS))


# ---- what is drawn ---------------------------------------------------------------------------------------------------------
def jitter(r): return lu(r, .002, .04) if r.random() < .8 else lu(r, .04, .15)


def second(r, b1, to1, want=None):
    """the second pulses of a stretch: strength from g to g2, colour, place, shape; want: clear | hard. Family wide: what is wanted is 5-16 dB weaker, more often of another shape, and three in four are late or early by 2 % and more"""
    wide = FAMILY == "wide"
    for n in range(200):
        g = lu(r, .15, 1.1); g2 = g if r.random() < .5 else float(np.clip(g * lu(r, .4, 2.5), .15, 1.1)); weak = r.random() < .10; like = r.random() < (.2 if wide else .35); p = dict(kind=WEAK if weak else SECOND, g=g if weak else 1.0, b1=b1, to1=to1, b=balance(r), to=to1 * r.uniform(.7, 1.3), fc=0.0 if like or weak else lu(r, 200, 3000), n=float(r.integers(1, 3)))
        d = guess(p) + (0 if weak else 20 * math.log10(math.sqrt(g * g2)))
        if (-16 < d < -5 or n > 150) if wide else want is None or (d >= CLEAR if want == "clear" else GONE < d < CLEAR): break
    off = 0.0 if r.random() < (.25 if wide else .5) else float(r.choice([-1, 1])) * lu(r, .02 if wide else .01, .2); return dict(shape=p, g=(1.0, 1.0) if weak else (g, g2), off=off, guess=d)


def balance(r): return float(r.uniform(0, 1.3))


def course(r, whole=1 / 3):
    """[(start in s, state)]: every state for a while, any order. Family turns: slow and doubled voice after each other every .3-3 s, one time in four with ordinary voice between; leaps: no slow voice"""
    if FAMILY == "turns":
        q, t, last = [], 0.0, None; after = {None: (("slow", "clear", "hard"), (.6, .2, .2)), "slow": (("clear", "hard"), (.55, .45)), "ordinary": (("slow", "clear", "hard"), (.5, .3, .2))}
        while t < SEC: names, p = after.get(last, (("slow", "ordinary"), (.75, .25))); last = str(r.choice(names, p=p)); q.append((t, last)); t += lu(r, .3, 3)
        return q
    if r.random() < whole: return [(0.0, None)]
    names = ("ordinary", "clear", "hard") if FAMILY == "leaps" else ("ordinary", "clear", "hard", "slow"); q, t, last = [], 0.0, None
    while t < SEC: s = str(r.choice([n for n in names if n != last])); q.append((t, s)); t += lu(r, .3, 8) if s in ("clear", "hard") else lu(r, .5, 3 if s == "slow" else 5); last = s
    return q


def fades(r):
    """family fade: how audible the second pulses of a pair's halves are to be, dB per 10 ms (2, T)"""
    if r.random() < 1 / 3:
        top = r.uniform(-8, 1); a = np.full(T, top); t = r.uniform(0, 1)
        while t < SEC: d = lu(r, .04, .4); a = np.minimum(a, top + (r.uniform(-24, -11) - top) * np.clip(1.5 * np.sin(np.pi * np.clip((TT - t) / d, 0, 1)), 0, 1)); t += d + lu(r, .15, 2)
        return np.stack([a, np.full(T, NONE)])
    t, on = -r.uniform(0, 1), r.random() < .5; at, to = [[0.0], [0.0]], [[], []]; level = lambda q: r.uniform(-10, 1) if q else NONE
    for h in (0, 1): to[h].append(level(on ^ (h == 1)))
    while (t := max(t, 0) + lu(r, .1, 4)) < SEC:
        on = not on
        for h in (0, 1): d = min(lu(r, .02, .6), .1 + .5 * max(0, t - at[h][-1])); a = max(t - d / 2, at[h][-1] + .001); at[h] += [a, a + d]; to[h] += [to[h][-1], level(on ^ (h == 1))]
    return np.stack([np.interp(TT, at[h], to[h]) for h in (0, 1)])


def melody(r, F, wp, target, low, high):
    """the reader's own melody around the median `target`; slips of the tracker do not belong to it"""
    i = np.flatnonzero(wp > 0); f = np.interp(np.arange(T), i, F[i]) if len(i) else np.full(T, 1.0); f = median_filter(f, 9, mode="nearest"); m = np.median(f[i]) if len(i) else 1.0; return np.clip(target * np.exp(gaussian_filter1d(np.log(np.clip(f / m, .62, 1.7)), 6) * r.uniform(.2, .8)), low, high)


def note(r, target, low, high):
    """held notes of .8-7 s, one after the other to the end of the clip: Hz per 10 ms, each note drifting at most a semitone, and their loudness 0..1. Doubled, slow and deep notes alike: with one slow note a clip and three doubled ones, held slow voice was mostly doubled voice"""
    d = lu(r, .8, 7); p = r.uniform(0, .6); lv, l = np.zeros(T), np.zeros(T)
    l += r.uniform(-1, 1) * np.interp(TT, np.sort(r.uniform(0, SEC, 2)), [0, 1]) / 12 * math.log(2) + gaussian_filter1d(r.normal(size=T), 12) * 6 * lu(r, 3, 12) / 1200 * math.log(2)
    while p < SEC - .5:
        a, b = p, min(p + d, SEC - .03); lv = np.maximum(lv, np.clip((TT - a) / lu(r, .01, .2), 0, 1) * np.clip((b - TT) / lu(r, .02, .3), 0, 1)); p = b + r.uniform(.08, .5); d = lu(r, .8, 7); l[TT > b] += math.log(2) / 12 * r.uniform(-3, 3)
    return np.clip(target * np.exp(l), low, high), lv


def leap(r, f, m):
    """a held note (Hz per 10 ms) that goes an octave up, a semitone more or less, and back every .5-3 s"""
    f = np.clip(f * lu(r, *((80, 200) if m else (110, 220))) / np.median(f), 70, 235); w, t = np.zeros(T), r.uniform(0, 1); on = r.random() < .5; q = []
    while t < SEC: e = t + lu(r, .5, 3); w[(TT >= t) & (TT < e)] = on * (1 + r.uniform(-1, 1) / 12); q.append((t, "high" if on else "low")); on = not on; t = e
    return np.clip(f * 2 ** gaussian_filter1d(w, lu(r, .5, 2.5)), 70, 480), q


def pulses(r, v, f2, q, how, uneven, seconds=True, fade=None):
    """the pulses of one clip. v: voiced (T,), f2: rate of the first pulses (Hz per 10 ms), q: states with their second pulses, how: extra loudness in dB per 10 ms for the ordinary state, fade: the second pulses' own loudness, dB per 10 ms.
    -> first pulses t, a, state; second pulses t, a, state; D and the voiced run of every first pulse"""
    ph = np.r_[0, np.cumsum(.005 * (f2[1:] + f2[:-1]))]; n = int(ph[-1] * 1.05) + 16; start = np.array([s["at"] for s in q]); of = lambda t: np.maximum(np.searchsorted(start, t, side="right") - 1, 0); z = r.normal(size=(6, n)).clip(-2.5, 2.5); t0 = np.interp(np.arange(n), ph, TT); jit = np.array([s["jit"] for s in q])[of(t0)]
    p = np.cumsum(1 + jit * z[0]) - r.random(); t = np.interp(p, ph, TT, left=-1, right=99); D = np.diff(t, append=99); s = of(t); on = lambda x: (x > 0) & (x < SEC - .002) & v[np.clip(np.round(x * 100).astype(int), 0, T - 1)]
    shim = np.array([w["shim"] for w in q])[s]; gain = 10 ** (np.array([w["gain"] for w in q])[s] / 20); st = np.array([w["state"] for w in q])[s]; loud = lambda x, m, k: 10 ** (np.where(m, np.interp(x, TT, how) + uneven * z[k], 0) / 20); ordinary = st == "ordinary"
    a = gain * np.exp(shim * z[1]) * loud(t, ordinary | (st == "deep"), 2); off = np.array([w.get("off", 0.0) for w in q])[s]; tb = t + D * (.5 + off + np.where(ordinary, 1, .5) * jit * z[3]); b = np.isin(st, ("ordinary", "clear", "hard", "doubled")); end = np.r_[start[1:], SEC][s]; u = np.clip((t - start[s]) / np.maximum(end - start[s], .01), 0, 1); g = np.array([w.get("g", (1.0, 1.0)) for w in q])[s]
    ab = gain * np.exp(shim * z[4]) * np.where(ordinary, loud(tb, ordinary, 5), np.exp((1 - u) * np.log(g[:, 0]) + u * np.log(g[:, 1]))); A = on(t); B = A & on(tb) & b & (D < .08) & (ordinary | seconds)
    if fade is not None: w = np.interp(tb, TT, fade); ab = ab * 10 ** (w / 20); B &= w > NONE + 15
    return t, a, s, st, A, tb, ab, B, D


def label(t, st, A, D, tb, B, v, seconds):
    """rate of the folds per 10 ms, kind, roughness, and moments near a change of state. Two closures per double cycle where there is a second one; averaged over the neighbouring cycles of the same state and voiced run"""
    n = len(t); run = np.r_[0, np.cumsum(~v[1:] & v[:-1])]; ru = run[np.clip(np.round(t * 100).astype(int), 0, T - 1)]; two = np.isin(st, ("ordinary", "clear", "hard", "doubled")) & ((st == "ordinary") | seconds); d = np.where(np.isin(st, ("slow", "deep")) | ~two, 0, 1); num, den = np.zeros(n), np.zeros(n)
    for o in range(-2, 3):
        j = np.clip(np.arange(n) + o, 0, n - 1); w = np.where(d > 0, (1, .5, 0)[abs(o)], (1, .75, .4)[abs(o)]); ok = (j == np.arange(n) + o) & (st[j] == st) & (ru[j] == ru) & A[j] & (D[j] < .08) & A[np.minimum(j + 1, n - 1)]; num += ok * w; den += ok * w * np.where(ok, D[j], 0)
    rate = np.where(den > 0, num / np.maximum(den, 1e-9), 1 / np.maximum(D, 1e-3)) * (1 + two); k = np.clip(np.searchsorted(t, TT, side="right") - 1, 0, n - 1)
    # frames of a voiced run before its first pulse and after its last one take the nearest pulse of the run
    i = np.flatnonzero(A)
    if len(i): e = i[np.clip(np.searchsorted(t[i], TT, side="right") - 1, 0, len(i) - 1)]; nx = i[np.clip(np.searchsorted(t[i], TT, side="right"), 0, len(i) - 1)]; k = np.where(ru[e] == run, e, nx)
    lone = ~(den > 0)[k] | (ru[k] != run); F = np.where(v, rate[k], 0); kind = np.where(v, np.select([(st[k] == "ordinary") | (st[k] == "deep"), two[k]], [1, 2], 3), 0); c = np.flatnonzero(np.diff(two[k].astype(int)) != 0); near = np.zeros(T, bool)
    for q in c: near[max(0, q):q + 2] |= v[q] & v[q + 1]
    x = np.sort(np.r_[t[A], tb[B]]); I = np.log(np.maximum(np.diff(x), 1e-4)); m = len(I); j = np.clip(np.searchsorted(x, TT, side="right") - 1, 0, max(0, m - 1)); ir, cn = np.zeros(T), np.zeros(T)
    for o in (-2, -1, 0, 1):
        if m > 1: b = j + o; ok = (b >= 0) & (b + 1 < m); b = np.clip(b, 0, m - 2); ok &= (I[b] < math.log(.045)) & (I[b + 1] < math.log(.045)); ir += ok * np.abs(I[b + 1] - I[b]); cn += ok
    return F, kind, np.where(v, ir / np.maximum(cn, 1), 0), near | lone


# ---- sound -----------------------------------------------------------------------------------------------------------------
def level(x, half): return torch.nn.functional.avg_pool1d(torch.nn.functional.pad(x[:, None] ** 2, (half, half)), 2 * half, FR)[:, 0, :T]


def trains(rows, dev):
    """[(t, a)] -> band-limited impulses at exact times, (rows, N)"""
    e = torch.zeros(len(rows) * N, device=dev, dtype=torch.float64); k = np.concatenate([np.full(len(t), i) for i, (t, a) in enumerate(rows)]); t = torch.tensor(np.concatenate([q[0] for q in rows]) * SR, device=dev, dtype=torch.float64); a = torch.tensor(np.concatenate([q[1] for q in rows]), device=dev, dtype=torch.float64); k = torch.tensor(k, device=dev) * N; i = t.floor()
    for j in range(-7, 9): u = t - i - j; n = (i + j).long(); ok = (n >= 0) & (n < N); e.index_add_(0, (k + n)[ok], (a * torch.sinc(u) * (.5 + .5 * torch.cos(math.pi * u / 8)))[ok])
    return e.reshape(len(rows), N).float()


class Even:
    """one per generator; cr = creak.py (tract, minphase, filt_frames)"""
    def __init__(s, cr, dev): s.cr, s.dev, s.stems, s.own, s.aud = cr, dev, None, False, None       # stems: a list that gets the parts of every batch; own: twins at the reader's own rate (both for check_even.py)
    layout = staticmethod(lambda: np.array(LAYOUT))

    def voices(s, r, S):
        """who speaks: readers as the generator draws them, in five pairs of twins and 2.75 of the held doubled notes a man, else a woman (more men would leave the women out, fewer would leave even strong pulses at 38-65 a second mostly slow: check 5); deep and slow clips mostly men. Also how the recording itself is changed (tempo a little, formants)
        -> rows, ratio, keep, lo, hi"""
        rows = []; x, keep, lo, hi = np.ones(32), np.zeros(32, bool), np.zeros(32), np.zeros(32)
        for i, k in enumerate(LAYOUT):
            if k == "twin" and i % 2: rows.append(rows[-1]); x[i], keep[i], lo[i], hi[i] = x[i - 1], keep[i - 1], lo[i - 1], hi[i - 1]; continue
            men = i < sum(k == "twin" for k in LAYOUT) // 2 + ("deep" in LAYOUT) if k == "twin" else i % 8 < 5 if k in ("single", "triple") else (r.random() < .5 if i == 25 else i % 3 < 2 or r.random() < .25) if k == "notes" else True if r.random() < .8 else None; row = S.draw(r)
            while men is not None and men != male(row): row = S.draw(r)
            rows.append(row)
            if r.random() < .6: x[i], keep[i], lo[i] = lu(r, .8, 1.25), r.random() < .45, r.uniform(-.15, .15); hi[i] = np.clip(lo[i] + r.normal(0, .04), -.18, .18)
        return rows, x, keep, lo, hi

    def where(s, place, S, rows, x, keep):
        """twins: of eight places in a recording the one with the most voice, the same for both"""
        o = []
        for i, q in enumerate(rows): c = [place(q, x[i], keep[i]) for _ in range(8 if LAYOUT[i] == "twin" else 1)]; o.append(o[-1] if LAYOUT[i] == "twin" and i % 2 else max(c, key=lambda p: float((np.asarray(S.tr["voice"][q["at"] + p // FR:q["at"] + p // FR + 800]) > 0).mean())))
        return o

    def plan(s, r, i, row, F, wp, v):
        """everything about clip i but its sound"""
        k = LAYOUT[i]; m = male(row); held = k in ("notes", "single") or (k == "twin" and (FAMILY in ("held", "leaps") or (FAMILY == "fade" and i // 2 % 2 == 0))) or (k == "triple" and i % 4 == 0) or (k == "slow" and i % 2 == 0) or (k == "deep" and i % 4 == 0)
        if k in ("twin", "notes"): f, lo, hi, q = lu(r, *RATES[not m]), 60, TOP, course(r, dict(held=1, leaps=0, fade=1).get(FAMILY, 1 / 3) if k == "twin" else 1)
        elif k in ("single", "triple"): f, lo, hi, q = lu(r, *(((80, 180), (150, 350)) if k == "single" else ((95, 200), (150, 330)))[not m]), 60, 450, [(0.0, "deep")]
        else: f, lo, hi, q = lu(r, *((65, 95) if k == "deep" else (40, 65))), *((60, 105) if k == "deep" else (36, 72)), [(0.0, k)]
        lv = None; leaps = []
        if held: f, lv = note(r, f, lo, hi); v = lv > .06
        else: f = melody(r, F, wp, f, lo, hi)
        if FAMILY == "leaps" and k == "single" and i % 2: f, leaps = leap(r, f, m)
        two = k in ("twin", "notes"); f2 = f / 2 if two else f; f2 = np.interp(np.arange(T), np.flatnonzero(wp > 0), F[wp > 0]) if s.own and k == "twin" and (wp > 0).any() else f2; D = 1 / np.median(f2[v]) if v.any() else .01; share = r.uniform(.3, .7); to1 = share * D / (2 if two else 1); to1 = min(to1, .012); b1 = balance(r); Q = []; jit = jitter(r); steady = r.random() < .5
        for n, (at, state) in enumerate(q):
            z = second(r, b1, to1, state) if state in (None, "clear", "hard") else {}
            if state is None: state = "doubled" if z["guess"] < GONE else "clear" if z["guess"] >= CLEAR else "hard"
            Q.append(dict(at=at, state=state, jit=jit if steady else jitter(r), shim=lu(r, .01, .08), gain=r.uniform(-4, 2) if len(q) > 1 else 0.0, **z))
        fade = None
        if FAMILY == "fade":        # one stretch; each half has second pulses of a shape of its own, at a level of its own
            w = [second(r, b1, to1) for _ in (0, 1)]; fade = fades(r) - np.array([[guess(x["shape"])] for x in w]); Q = [Q[0] | dict(w[0], g=(1.0, 1.0), state="doubled")]; other = [Q[0] | dict(w[1], g=(1.0, 1.0))]
        third = k in ("twin", "deep", "single") and r.random() < 1 / 3; uneven = r.uniform(.5, 3) * (third and r.random() < .7); trem = r.uniform(1, 6) * (third and (uneven == 0 or r.random() < .5)); how = trem * np.sin(2 * np.pi * r.uniform(4, 8) * TT + r.uniform(0, 6))
        opening = dict(db=r.uniform(-22, -9) if k == "deep" else r.uniform(-25, -14), fc=lu(r, 400, 3000), n=float(r.integers(1, 3))) if k == "deep" or (k in ("slow", "single") and r.random() < .5) else None
        if FAMILY == "fade" and r.random() < .5: opening = dict(db=r.uniform(-24, -10), fc=lu(r, 400, 3000), n=float(r.integers(1, 3)), at=r.uniform(.3, .7))        # in both halves, a share of the cycle at hand before the next closure
        three = np.array([1.0, 10 ** (-r.uniform(3, 12) / 20), 10 ** (-r.uniform(3, 12) / 20) if r.random() < .6 else 1.0]) if k == "triple" else None        # the strengths of the three pulses of a cycle
        return dict(fade=fade, other=None if fade is None else other, three=three, k=k, v=v, f2=f2, lv=lv, Q=Q, uneven=uneven, how=how, share=to1 / D, to1=to1, b1=b1, opening=opening, D=D, two=two, seed=int(r.integers(1 << 31)), into=held and r.random() < .5, meta=dict(type=k, f=round(float(np.median(f[v])) if v.any() else 0), held=held, jit=[round(q["jit"], 4) for q in Q], states=[[round(q["at"], 2), q["state"]] for q in Q], g=[[round(x, 2) for x in q["g"]] for q in Q if "g" in q], colour=[round(q["shape"]["fc"]) for q in Q if "g" in q], off=[round(q["off"], 3) for q in Q if "g" in q], uneven=round(uneven, 1), tremor=round(trem, 1), opening=round(opening["db"], 1) if opening else None, sex="M" if m else "F", **(dict(leaps=[[round(a, 2), b] for a, b in leaps]) if leaps else {}), **(dict(three=[round(float(x), 2) for x in three]) if k == "triple" else {})))

    @torch.no_grad()
    def sound(s, seed, g, y, rows, F_, WP, V, WV, IR, KD, meta):
        """s.aud: audibility per frame (dB), 0 where nothing is doubled. Replaces the voiced sound of all clips but the real ones and fills in their labels. -> y, al (how strong the second pulse is, as gen.py's noise rule wants it), median rate per clip (of all closures, the same for both twins), pulses"""
        s.aud = np.zeros((32, T)); dev, cr = s.dev, s.cr; t_ = lambda x: torch.tensor(np.asarray(x), device=dev, dtype=torch.float32); c = [i for i, k in enumerate(LAYOUT) if k != "real"]; P = {}; med = np.zeros(32); al = np.zeros((32, T)); beats = []; R, par, own = [], [], []
        for A in (y := y.clone(), F_, WP, V, WV): A[1:LAYOUT.count("twin"):2] = A[:LAYOUT.count("twin"):2]            # the renderer moves unvoiced pieces at random: twins get the very same recording
        for i in c:
            if LAYOUT[i] == "twin" and i % 2: P[i] = dict(P[i - 1], seconds=False) if FAMILY != "fade" else dict(P[i - 1], Q=P[i - 1]["other"], fade=P[i - 1]["fade"][1:])
            else: P[i] = dict(s.plan(np.random.default_rng([seed, 5, i]), i, rows[i], F_[i], WP[i], V[i] > 0), seconds=True)
            p = P[i]; med[i] = np.median(p["f2"][p["v"]]) * (1 + p["two"]) if p["v"].any() else 100
            t, a, si, st, A, tb, ab, B, D = pulses(np.random.default_rng([p["seed"], 1]), p["v"], p["f2"], p["Q"], p["how"], p["uneven"], p["seconds"], p["fade"] if p["fade"] is None else p["fade"][0]); F, kd, ir, near = label(t, st, A, D, tb, B, p["v"], p["seconds"])
            if p["fade"] is not None: p["slow"] = label(t, st, A, D, tb, B & False, p["v"], False)
            if p["three"] is not None: a = a * p["three"][np.arange(len(a)) % 3]; kd = np.where(kd > 0, 2, 0)
            p.update(F=F, kd=kd, ir=ir, near=near); amp = math.sqrt(SR / med[i]); base = dict(b1=p["b1"], to1=p["to1"], b=0, to=p["to1"], fc=0, n=1, g=1.0)
            o = B & (st == "ordinary"); R.append((np.r_[t[A], tb[o]], np.r_[a[A], ab[o]] * amp)); par.append(dict(base, kind=FIRST)); own.append((i, 0))
            for n, w in enumerate(p["Q"]):
                j = B & (si == n) & (st != "ordinary")
                if "shape" in w and j.any(): R.append((tb[j], ab[j] * amp)); par.append({**base, **w["shape"]}); own.append((i, 1))
            if p["opening"] and p["fade"] is not None:
                w = p["opening"]; j = B & (np.interp(tb, TT, p["fade"][0]) + guess(p["Q"][0]["shape"]) > SHUT); to, q = np.r_[t[A], tb[j]], np.r_[a[A], ab[j]]; k = np.argsort(to); to, q, d = to[k][:-1], q[k][:-1], np.diff(to[k]); k = d < .04
                to, q = (to + d * (1 - w["at"]))[k], q[k]; R.append((to, q * amp * 10 ** (w["db"] / 20))); par.append(dict(base, kind=OPEN, fc=w["fc"], n=w["n"])); own.append((i, 2)); beats.append(np.c_[np.full(len(to), i), to, q, np.full(len(to), 3)])
            elif p["opening"]: w = p["opening"]; j = A & (D < .04); to = t[j] + D[j] * (1 - p["share"]); R.append((to, a[j] * amp * 10 ** (w["db"] / 20))); par.append(dict(base, kind=OPEN, fc=w["fc"], n=w["n"])); own.append((i, 2)); beats.append(np.c_[np.full(len(to), i), to, a[j], np.full(len(to), 3)])
            beats += [np.c_[np.full(A.sum(), i), t[A], a[A], np.where(st[A] == "ordinary", 2, 0)], np.c_[np.full(B.sum(), i), tb[B], ab[B], np.where(st[B] == "ordinary", 2, 1)]]
        # ---- sources: first pulses with ordinary ones and openings; second pulses
        n = len(c); at = {i: j for j, i in enumerate(c)}; f = torch.fft.rfftfreq(NF, 1 / SR, device=dev)[None]; E = torch.zeros(2, n, N, device=dev)
        for a in range(0, len(R), 32):
            q = {k: t_([p[k] for p in par[a:a + 32]])[:, None] for k in par[0]}; e = torch.fft.irfft(torch.fft.rfft(trains(R[a:a + 32], dev), NF) * shapes(f, q), NF)[:, :N]; [E[int(w == 1), at[i]].add_(e[k]) for k, (i, w) in enumerate(own[a:a + 32])]
        # ---- the reader's vocal tract; one place of it for notes
        j = torch.tensor(c, device=dev); x = y[j]; r = np.random.default_rng([seed, 6]); pair = np.array([at[i - 1] if LAYOUT[i] == "twin" and i % 2 else at[i] for i in c]); bw = np.where(r.random(n) < .85, r.uniform(-35, 40, n), r.uniform(40, 130, n))[pair]; usual = np.array([np.clip(rows[i]["f0"], 60, 400) for i in c]); H = cr.tract(x, t_(bw), t_(usual)); lev = level(x, 320).sqrt().cpu().numpy()
        for m, i in enumerate(c):
            if P[i]["lv"] is None: continue
            if not (LAYOUT[i] == "twin" and i % 2):         # both halves of a pair: the same place
                k = np.flatnonzero((WP[i] > 0) & (lev[m] > .03))
                if FAMILY in ("held", "leaps") and len(k) > 20 and r.random() < .5: tone = (H[m, :, 58:257].mean(1) - H[m, :, 4:58].mean(1)).cpu().numpy()[np.minimum((k * .01 * SR / 128).astype(int), H.shape[1] - 1)]; k = k[tone <= np.quantile(tone, .12)]        # the darkest places: least above 900 Hz
                k = int((r.choice(k) if len(k) else 200) * .01 * SR / 128)
            H[m] = H[m, max(0, k - 5):k + 5].mean(0, keepdim=True)
        H = H + t_(r.uniform(0, 7, n)[pair])[:, None, None] / 8.686 / (1 + (torch.linspace(0, SR / 2, H.shape[2], device=dev)[None, None] / (1.4 * t_(usual)[:, None, None])) ** 4)        # linear prediction makes the first partial 2-4 dB too weak
        H = cr.minphase(H); tl = torch.arange(6400, device=dev) / SR; drr, t60 = t_(r.uniform(2, 25, n)[pair])[:, None], t_(np.array([lu(r, .12, .5) for _ in c])[pair])[:, None]; h = torch.randn(n, 6400, device=dev, generator=g) * 10 ** (-3 * tl[None] / t60) * (tl > .002); h = h / h.norm(dim=1, keepdim=True) * 10 ** (-drr / 20); h[:, 0] = 1
        if FAMILY == "fade": q = np.random.default_rng([seed, 7]); wall = np.c_[[lu(q, .004, .016) for _ in c], np.where(q.random(n) < .5, -q.uniform(5, 18, n), NONE)][pair]; h[torch.arange(n, device=dev), t_(wall[:, 0] * SR).long()] += 10 ** (t_(wall[:, 1]) / 20)        # one strong reflection, the same in both halves
        h = torch.fft.rfft(h, 2 * N); echo = lambda z: torch.fft.irfft(torch.fft.rfft(z, 2 * N) * h, 2 * N)[:, :N] / torch.sqrt(1 + 10 ** (-drr / 10))
        breath = 10 ** (t_(r.uniform(-40, -8, n)[pair])[:, None] / 20); noise = torch.randn(n, N, device=dev, generator=g); one, two, air = echo(cr.filt_frames(E[0], H)), echo(cr.filt_frames(E[1], H)), cr.filt_frames(noise, H); z = one + two + air * breath; f = torch.fft.rfftfreq(2 * N, 1 / SR, device=dev)[None]; part = lambda q, m: torch.fft.irfft(torch.fft.rfft(q, 2 * N) * m, 2 * N)[:, :N]
        aud = torch.stack([10 * torch.log10((level(part(two, (f >= a) & (f < b)), 640) + 1e-12) / (level(part(one, (f >= a) & (f < b)), 640) + 1e-12)) for a, b in BANDS]).amax(0).cpu().numpy()
        # ---- into the recording
        up = lambda q: torch.nn.functional.interpolate(q[:, None], size=N + 1, mode="linear", align_corners=True)[:, 0, :N]; lp = 1 / torch.sqrt(1 + (f / 2500) ** 12); xl = part(x, lp); zl = part(z, lp); ma = lambda q: torch.nn.functional.avg_pool1d(torch.nn.functional.pad(q[:, None] ** 2, (200, 200)), 401, 1)[:, 0]; db = lambda q: 10 * torch.log10(q + 1e-10)
        speech = t_([P[i]["lv"] is None for i in c])[:, None]; fric = torch.sigmoid(db(ma(x - xl)) - db(ma(xl)) + 6) * speech; hiss = air - part(air, lp); v = t_([P[i]["v"] for i in c]); w = up(v); lv = t_([P[i]["lv"] if P[i]["lv"] is not None else np.ones(T) for i in c]); z = zl + fric * hiss + (1 - fric) * (z - zl); wide = torch.nn.functional.max_pool1d(v[:, None], 11, 1, 5)[:, 0]; into = t_([P[i]["into"] for i in c])[:, None]
        out = torch.where(speech > 0, x * (1 - w) + z * w, x * (1 - up(wide)) * into + z * up(lv)); out = out / (level(out, 320) * v).sum(1, keepdim=True).div(v.sum(1, keepdim=True).clamp(min=1)).sqrt().clamp(min=1e-7) * .05
        # ---- what of the label can be trusted (creak.py's rule)
        L = 10 * torch.log10(level(out, 200) + 1e-12); top = torch.quantile(L, .95, dim=1, keepdim=True); sounds = (L > top - 25) & (10 * torch.log10(level(part(out, (f < 1200)), 200) + 1e-12) > 10 * torch.log10(level(part(out, f > 2500), 200) + 1e-12) + 3); sounds, weak = sounds.cpu().numpy(), (L < top - 38).cpu().numpy()
        for m, i in enumerate(c):
            p = P[i]; v = p["v"]
            if p["fade"] is not None: lost = (p["kd"] == 2) & (aud[m] < LOST); p.update({k: np.where(lost, b, p[k]) for k, b in zip(("F", "kd", "ir", "near"), p["slow"])})
            e = np.zeros(T, bool); q = np.flatnonzero(np.diff(v.astype(int)) != 0); e[q] = e[np.minimum(q + 1, T - 1)] = True; d = p["kd"] == 2; A = np.where(d, aud[m] if p["three"] is None else 9.0, -99); alone = p["lv"] is not None and not p["into"]
            keep = ~(e | (v & weak[m]) | p["near"]); full = np.where(d, A > HEARD if FAMILY in WEIGHED else np.clip((A - GONE) / (CLEAR - GONE), 0, 1), 1.0); wv = np.where(v, ~e & ~(v & weak[m]), (1.0 if alone else WV[i]) * ~(e | (sounds[m] & ~v & (V[i] <= 0) & (not alone)))); old = (V[i] > 0) & ~v & (p["lv"] is not None) & bool(p["into"]); near = np.convolve(v, np.ones(13), "same") > 0; old &= ~near
            F_[i], KD[i], IR[i] = np.where(v, p["F"], np.where(old, F_[i], 0)), np.where(v, p["kd"], 0), np.where(v, p["ir"], 0); WP[i] = np.where(v, keep * full * (p["F"] > 0), np.where(old, WP[i], 0)); V[i] = (v | old).astype(float); WV[i] = np.where(near & ~v & (p["lv"] is not None) & bool(p["into"]), 0, wv); al[i] = np.where(d, 10 ** (np.clip(A, -60, 20) / 20), 0) if p["three"] is None else 0; s.aud[i] = np.where(d, A, 0)
            meta[i] = dict(meta[i], **p["meta"], half=("with" if p["seconds"] else "without") if p["fade"] is None else "other" if i % 2 else "one", **(dict(fade=[round(float(x)) for x in p["fade"][0][::40]], wall=[round(1000 * float(wall[m][0]), 1), round(float(wall[m][1]), 1)]) if p["fade"] is not None else {}), twin=int(i ^ 1) if p["k"] == "twin" else None, audible=[round(float(np.median(A[k:k + 100][d[k:k + 100]])), 1) if d[k:k + 100].any() else None for k in range(0, 800, 100)])
        out_y = y.clone(); out_y[j] = out
        if s.stems is not None: s.stems.append(dict(clips=c, one=one, two=two, x=x, plans=P, aud=aud, out=out))
        return out_y, al, med, np.concatenate(beats).astype(np.float32)
