"""decode.py -- the live decoder of measurements/pitch-net-prereg-2026-12-21.md: network scores -> the posted line. Exactly what the browser runs.

Plain loops over numbers on purpose: every function below can be written down in JavaScript line by line (decode.mjs is that port; decode_test.py
compares the two). numba compiles the loops when it is installed; without it the same code runs, only slower.

One step k = 0, 1, ... per 25 ms of sound. At time T = .025 (k + 1) s the network has five heads: scores for the sound at T - 90, - 77.5, - 65, - 52.5
and - 40 ms. A step posts two values, for T - 90 and T - 77.5 ms. So the values of all steps form one even 12.5 ms grid, nothing later than T is
used, and the decoder adds no delay: its look into the future is the three to four later heads of the same step.

  scores S (steps, 5, 182): 180 raw pitch scores, one raw voice score, roughness (unused here)
  power  M (steps, 513) or None: power spectrum of the last 80 ms of 8 kHz sound (Hann, 1024 points), any scale; only for the fine pitch
  lines  L (steps, n, 2) or None: Hz and tolerance (Hz) of the hum lines known at that step, 0 = none; only with cfg.veto
  posts  (2 x steps from FIRST on, 5): t_post, t_sound (s), pitch (Hz, 0 = null), confidence, early (Hz, 0 = none)

pitch is not null exactly when confidence >= .5. `early` stands in the first row of a step and belongs to the sound at T - 52.5 ms, that is 37.5 ms
after that row's own moment: a first answer, posted 37.5 ms before the final one.

cfg.up > 0 (amendment 12, section 3): a line that stands at 90 Hz or higher needs `up` nats more at every moment before it may jump an octave up. Nothing holds it back on the way down, and nothing below 90 Hz. 0 = the decoder without it.
"""
from dataclasses import dataclass
import math
import numpy as np

try:
    from numba import njit
except ImportError:                      # same numbers, about a hundred times slower
    def njit(*a, **k): return a[0] if a and callable(a[0]) else (lambda f: f)

BINS, PER_OCTAVE, LOWEST = 180, 36, 30.0          # f(i) = 30 * 2^(i / 36) Hz, 30-942 Hz
HEADS = (.090, .0775, .065, .0525, .040)          # s before T
STEP, GRID, FIRST = .025, .0125, 3                # the first step whose moments all lie inside the sound
CEILING = 700.0                                   # Hz: above it a value is posted as unvoiced; 400 until 2026-12-23 (measurements/pitch-high-2026-12-23.md)
HOME, HIGHER, FORGET = 57, (31, 41), 80           # cfg.up: the lowest state it holds for (90 Hz); an octave higher, five states either way; posted moments without a pitch (1 s) after which the line's octave is forgotten
FS8, NFFT, WIN = 8000, 1024, 640                  # the power spectrum M


@dataclass(frozen=True)
class Config:
    jump: float = 12.0          # cost of a pitch step, per octave beyond two bins, for each 12.5 ms
    limit: float = 6.0          # and never more than this
    voice: float = 1.0          # cost of voice on or off
    offset: float = 0.0         # added to every voice score
    pull: float = 0.5           # pull toward the last posted value, as a share of the step cost
    veto: bool = False          # drop values on a known hum line or its octave
    up: float = 0.0             # taken from every score an octave above the line, at every moment

    @property
    def name(s): return f"j{s.jump:g}-l{s.limit:g}-v{s.voice:g}-o{s.offset:g}-p{s.pull:g}" + ("-veto" if s.veto else "") + (f"-u{s.up:g}" if s.up > 0 else "")


# the 72 settings of the plan
SETTINGS = [Config(a, c, w, b, k) for a in (6., 12., 24.) for c in (3., 6.) for w in (1., 2.5) for b in (-.5, 0., .5) for k in (0., .5)]


def tables():
    """cosine table for quarter samples: cos(2 pi b lag / 1024) = COS[(4 lag) b mod 4096]; the taper of the correlation maps; the window's own correlation"""
    cos = np.cos(2 * np.pi * np.arange(4096) / 4096)
    hz = np.arange(NFFT // 2 + 1) * FS8 / NFFT
    taper = np.where(hz <= 3000, 1.0, np.where(hz >= 3800, 0.0, .5 + .5 * np.cos(np.pi * (hz - 3000) / 800)))
    taper[1:-1] *= 2                                                        # both halves of the spectrum
    u = np.arange(4 * WIN) / 4 / WIN                                        # lag / window, every quarter sample
    own = (1 - u) * (2 / 3 + np.cos(2 * np.pi * u) / 3) + np.sin(2 * np.pi * u) / (2 * np.pi)
    return cos, taper, np.maximum(own, .08)


COS, TAPER, OWN = tables()


@njit(cache=True)
def spread(f, out, jump, limit, voice):
    """out(j) = max over i of f(i) - cost(i -> j). f, out: BINS pitch states, then "no voice".
    The pitch cost min(limit, jump * max(0, |i - j| - 2) / 36) needs no double loop: best of the five neighbours, then one run up and one down."""
    top = f[0]
    for i in range(1, BINS): top = f[i] if f[i] > top else top
    out[0] = max(f[0], f[1], f[2]); out[1] = max(out[0], f[3]); out[BINS - 1] = max(f[BINS - 1], f[BINS - 2], f[BINS - 3]); out[BINS - 2] = max(out[BINS - 1], f[BINS - 4])
    for i in range(2, BINS - 2):
        a, b, c, d, e = f[i - 2], f[i - 1], f[i], f[i + 1], f[i + 2]
        a = a if a > b else b; c = c if c > d else d; a = a if a > c else c; out[i] = a if a > e else e
    s = jump / PER_OCTAVE; floor = max(top - limit, f[BINS] - voice); a = out[0]
    for i in range(1, BINS): a -= s; a = a if a > out[i] else out[i]; out[i] = a
    out[BINS - 1] = max(a, floor)
    for i in range(BINS - 2, -1, -1): a -= s; a = a if a > out[i] else out[i]; out[i] = a if a > floor else floor
    out[BINS] = max(f[BINS], top - voice)


@njit(cache=True)
def emission(s, offset, P, W, E):
    """one head's 182 scores -> P: probability per pitch, W: the same summed over five neighbours, E: log score per state; returns the voice probability"""
    m = s[0]
    for i in range(1, BINS):
        if s[i] > m: m = s[i]
    z = 0.0
    for i in range(BINS): P[i] = math.exp(s[i] - m); z += P[i]
    for i in range(BINS): P[i] /= z
    v = 1 / (1 + math.exp(-(s[BINS] + offset)))
    for i in range(BINS):
        a = 0.0
        for j in range(max(0, i - 2), min(BINS, i + 3)): a += P[j]
        W[i] = a; E[i] = math.log(v * a + 1e-4)
    E[BINS] = math.log(1 - v + 1e-4)
    return v


@njit(cache=True)
def hertz(P, i):
    """the pitch at state i: mean of ln f over the seven bins around it, weighted by their probability"""
    a = b = 0.0
    for j in range(max(0, i - 3), min(BINS, i + 4)): a += P[j]; b += P[j] * j
    return LOWEST * 2 ** ((b / a if a > 1e-12 else i) / PER_OCTAVE)


@njit(cache=True)
def correlation(m, q, m0):
    """normalised autocorrelation at lag q / 4 samples from a power spectrum"""
    a = 0.0
    for b in range(1, 487): a += m[b] * TAPER[b] * COS[(q * b) & 4095]      # bin 487 = 3805 Hz, the taper's end
    return (a + m[0] * TAPER[0]) / m0 / OWN[q]


@njit(cache=True)
def refine(m, f):
    """ln of the factor that moves f to the top of the autocorrelation nearby (4 %); 0 where the sound does not repeat (creak keeps the network's value)"""
    m0 = m[0] * TAPER[0]
    for b in range(1, 487): m0 += m[b] * TAPER[b]
    if m0 <= 1e-20: return 0.0
    lag = 4 * FS8 / f; a, b = int(math.ceil(lag * .96)), int(math.floor(lag * 1.04))
    if b >= 4 * WIN - 1: return 0.0
    k, r = a, -9.0
    for q in range(a, b + 1, 2):                                            # every second lag, then the two beside the best
        c = correlation(m, q, m0)
        if c > r: r = c; k = q
    if r <= .55: return 0.0
    y0, y2 = correlation(m, k - 1, m0), correlation(m, k + 1, m0)
    if y0 > r and y0 >= y2: k -= 1; y2 = r; r = y0; y0 = correlation(m, k - 1, m0)
    elif y2 > r: k += 1; y0 = r; r = y2; y2 = correlation(m, k + 1, m0)
    if r <= .6 or k <= a or k >= b or y0 > r or y2 > r: return 0.0          # no top inside the range
    d = y0 - 2 * r + y2
    k2 = k + (.5 * (y0 - y2) / d if d < 0 else 0.0)
    return min(1.0, (r - .6) / .25) * math.log(lag / k2)


@njit(cache=True)
def on_line(f, L):
    """is f on a hum line or its octave? L (n, 2): Hz, tolerance in Hz"""
    for n in range(L.shape[0]):
        if L[n, 0] > 0 and (abs(f - L[n, 0]) <= L[n, 1] or abs(f - 2 * L[n, 0]) <= 2 * L[n, 1]): return True
    return False


@njit(cache=True)
def step(k, P, W, E, V, M, L, jump, limit, voice, pull, up, F, last, line, Q, G, H, R, C, D, out):
    """one step of the decoder. Remembered from step to step: F (the best path to every state), the state posted last, which is returned, and line: the pitch state posted last (-1 = none) and how many moments in a row had no pitch since. Q: pitches of this step already worked out, NaN = not yet. G, H, R, C, D: room to work in"""
    N = BINS + 1; T = STEP * (k + 1)
    if up > 0 and line[0] >= HOME:                                          # E is shared by all settings: the scores with the cost go to D
        for h in range(5):
            for i in range(N): D[h, i] = E[h, i]
            for i in range(line[0] + HIGHER[0], min(BINS, line[0] + HIGHER[1] + 1)): D[h, i] -= up
        E = D
    # R[h](i): the best that the later heads of this step can still add to state i at head h
    for i in range(N): R[4, i] = 0
    for h in range(3, -1, -1):
        for i in range(N): G[i] = R[h + 1, i] + E[h + 1, i]
        spread(G, R[h], jump, limit, voice)
    for h in range(4):                                                      # heads 0 and 1 are final and posted; 2 and 3 only lead to the early answer
        if h != 2 and h != 3: spread(F, H, jump, limit, voice)
        else: spread(G, H, jump, limit, voice)
        top = -1e30
        for i in range(N):
            H[i] += E[h, i]
            if H[i] > top: top = H[i]
        for i in range(N): G[i] = H[i] - top
        if h < 2:
            for i in range(N): F[i] = G[i]
        if h == 2: continue
        # the state: past + present + future, and a pull toward the last posted one, because each decision is taken alone
        best, s = -1e30, 0
        if pull > 0 and last >= 0:
            for i in range(N): C[i] = -1e30
            C[last] = 0.0; spread(C, H, jump, limit, voice)
        for i in range(N):
            a = G[i] + R[h, i] + (pull * H[i] if pull > 0 and last >= 0 else 0.0)
            if a > best: best = a; s = i
        if h == 3:                                                          # the early answer, only where it is sure
            f = hertz(P[3], s) if s < BINS and V[3] * W[3, s] >= .8 else 0.0
            out[2 * (k - FIRST), 4] = f if f <= CEILING else 0.0
            continue
        last = s; f = 0.0; c = min(.499, .5 * V[h]); line[1] += 1
        if s < BINS: line[0] = s; line[1] = 0
        elif line[1] > FORGET: line[0] = -1
        if s < BINS:
            f = Q[h, s]
            if f != f:
                f = hertz(P[h], s)
                if M.shape[0] > 0:                                          # the 80 ms spectrum of step k - 2 is centred on T - 90 ms, that of k - 1 on T - 65
                    f *= math.exp(refine(M[k - 2], f) if h == 0 else .5 * (refine(M[k - 2], f) + refine(M[k - 1], f)))
                Q[h, s] = f
            if f > CEILING or (L.shape[0] > 0 and on_line(f, L[k])): f = 0.0
            else: c = .5 + .5 * V[h] * min(1.0, W[h, s])
        j = 2 * (k - FIRST) + h; out[j, 0] = T; out[j, 1] = T - .090 + GRID * h; out[j, 2] = f; out[j, 3] = c
    return last


@njit(cache=True, nogil=True)
def run(S, M, L, offset, cfgs):
    """the whole stream, one step after the other; M with 0 rows = no fine pitch, L with 0 rows = no veto. cfgs (settings, 5): jump, limit, voice, pull, up; the settings know nothing of each other, they only
    share the arithmetic that does not depend on them (a live decoder has one)"""
    n = S.shape[0]; N = BINS + 1; Z = cfgs.shape[0]; out = np.zeros((Z, 2 * max(0, n - FIRST), 5))
    P, W, E = np.zeros((5, BINS)), np.zeros((5, BINS)), np.zeros((5, N)); V = np.zeros(5); Q = np.zeros((2, BINS))
    G, H = np.zeros(N), np.zeros(N); R = np.zeros((5, N)); C = np.zeros(N); F = np.zeros((Z, N)); last = np.full(Z, -1); line = np.zeros((Z, 2), np.int64); line[:, 0] = -1; D = np.zeros((5, N))     # last: the state posted last; line: see step()
    for k in range(FIRST, n):
        for h in range(5): V[h] = emission(S[k, h], offset, P[h], W[h], E[h])
        Q[:] = np.nan
        for z in range(Z): last[z] = step(k, P, W, E, V, M, L, cfgs[z, 0], cfgs[z, 1], cfgs[z, 2], cfgs[z, 3], cfgs[z, 4], F[z], last[z], line[z], Q, G, H, R, C, D, out[z])
    return out


def decode_many(S, M, L, cfgs):
    """scores of one stream -> one array of posts (float32) per setting"""
    S = np.ascontiguousarray(S, np.float64); none = np.zeros((0, 1, 2)); M = np.zeros((0, NFFT // 2 + 1)) if M is None else np.ascontiguousarray(M, np.float64); o = [None] * len(cfgs); J = {}
    for i, c in enumerate(cfgs): J.setdefault((c.offset, c.veto and L is not None), []).append(i)
    for (offset, veto), I in J.items():
        for i, q in zip(I, run(S, M, np.ascontiguousarray(L, np.float64) if veto else none, offset, np.array([(cfgs[i].jump, cfgs[i].limit, cfgs[i].voice, cfgs[i].pull, cfgs[i].up) for i in I], float))): o[i] = q.astype(np.float32)
    return o


def decode(S, M=None, L=None, cfg=Config()):
    """scores of one stream -> posts (float32)"""
    return decode_many(S, M, L, [cfg])[0]
