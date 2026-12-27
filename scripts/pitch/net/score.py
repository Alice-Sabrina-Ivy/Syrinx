"""score.py -- the scores of measurements/pitch-net-prereg-2026-12-21.md as code. No detector, no file format, no path in here: the bench imports it.

A line = posts in order: t (s, the moment of SOUND a value describes) and p (Hz, 0 = nothing shown), one value every H seconds (.025 or .0125).
The truth = c, Hz per 10 ms, index i = i * .01 s; 0 = no voice, NaN = undecided. K = the kind of voice per 10 ms.

  python score.py        checks itself on made-up lines
"""
import numpy as np
from scipy.ndimage import binary_dilation

CAP = 100      # frames of 10 ms: a speaker with more of them in a cell counts as this many
REGION = 30    # frames on each side of creak that belong to its look score
BRIDGE = .3    # s: a longer pause ends the line; a shorter one is a break in it


def near(p, r, w):
    return np.abs(np.log(np.maximum(p, 1e-3) / np.maximum(r, 1e-3))) < w


def drawn(t, p, n, H):
    """What the graph shows at every 10 ms: the straight line (log axis) between two neighbouring shown values, else the nearest value within H / 2."""
    q = np.arange(n) * .01; i = np.clip(np.searchsorted(t, q, side="right") - 1, 0, len(t) - 2); u = np.clip((q - t[i]) / (t[i + 1] - t[i]), 0, 1)
    a, b = p[i], p[i + 1]; joined = (a > 0) & (b > 0) & (t[i + 1] - t[i] < 1.6 * H); far = np.minimum(np.abs(q - t[i]), np.abs(q - t[i + 1])) > .5 * H + .002
    line = np.exp((1 - u) * np.log(np.maximum(a, 1)) + u * np.log(np.maximum(b, 1))); return np.where(joined, line, np.where(far, 0, np.where(u < .5, a, b)))


def filled(c):
    """the truth with undecided frames inside a voiced stretch bridged (up to 300 ms): what its own line looks like"""
    o = np.nan_to_num(c); v = o > 0; k = np.flatnonzero(v)
    if len(k) < 2: return o
    f = np.exp(np.interp(np.arange(len(c)), k, np.log(o[k]))); e = np.flatnonzero(np.diff(np.r_[0, np.isnan(c).astype(int), 0])).reshape(-1, 2)
    for a, b in e:
        if 0 < a and b < len(c) and v[a - 1] and v[b] and b - a <= 30: o[a:b] = f[a:b]
    return o


def sampled(c, H):
    """a 10 ms track as posts every H seconds"""
    n = len(c); t = np.arange(0, n * .01, H); q = np.clip(t * 100, 0, n - 1); i = np.floor(q).astype(int); j = np.minimum(i + 1, n - 1); u = q - i; a, b = c[i], c[j]
    return t, np.where((a > 0) & (b > 0), np.exp((1 - u) * np.log(np.maximum(a, 1)) + u * np.log(np.maximum(b, 1))), np.where(u < .5, a, b))


def values(d, c, k, tol):
    """Counts over the frames k: [n, right, right within 10 %, half, double, ringing, other wrong, none]"""
    p, r = d[k], c[k]; w = np.maximum(tol, .08); none = p <= 0; right = near(p, r, tol) & ~none; half = near(p, r / 2, w) & ~right & ~none; double = near(p, 2 * r, w) & ~right & ~none
    ring = (p > 1.35 * r) & ~double & ~none & ~right; other = ~(right | half | double | ring | none)
    return np.array([len(p), right.sum(), (near(p, r, np.minimum(tol, .1)) & ~none).sum(), half.sum(), double.sum(), ring.sum(), other.sum(), none.sum()], float)


def look(t, p, inside):
    """What a viewer sees, without any truth; only comparable with another line of the same spacing (the truth's own line).
    [jumps of 8 semitones and more, between neighbours or across a pause up to BRIDGE; steps of 4-8 semitones between neighbours; breaks: pauses of one value up to BRIDGE;
    islands: shorter than 100 ms with nothing on both sides; minutes shown]. inside(t) -> which moments belong to the region."""
    s = np.flatnonzero(p > 0); R = inside(t); H = np.median(np.diff(t)); o = np.zeros(5); o[4] = (R & (p > 0)).sum() * H / 60
    if len(s) < 2: return o
    a, b = s[:-1], s[1:]; gap = t[b] - t[a]; m = R[a] | R[b]; st = 12 * np.abs(np.log2(p[b] / p[a])); joined = gap < 1.6 * H; short = gap <= BRIDGE + H
    o[0] = (m & short & (st >= 8)).sum(); o[1] = (m & joined & (st >= 4) & (st < 8)).sum(); o[2] = (m & ~joined & short).sum()
    e = np.r_[-1, np.flatnonzero(~joined), len(s) - 1]
    for x, y in zip(e[:-1] + 1, e[1:]): o[3] += (y - x + 1) * H < .1 and R[s[x]:s[y] + 1].any()
    return o


def steps(t, p, c, k):
    """Semitones between values 25 ms apart, both shown and both in the frames k: the line's, the truth's"""
    q = max(1, int(round(.025 / np.median(np.diff(t))))); t, p = t[::q], p[::q]; i = np.clip(np.round(t * 100).astype(int), 0, len(c) - 1); g = k[i] & (p > 0) & (t * 100 <= len(c)); m = g[1:] & g[:-1]
    return 12 * np.abs(np.log2(p[1:][m] / p[:-1][m])), 12 * np.abs(np.log2(c[i][1:][m] / c[i][:-1][m]))


def drops(t, p, c):
    """Sudden drops and leaps (amendment 2): stretches of the shown line between two steps of 8 semitones or more in opposite directions, less than 1 s apart, while the truth moves less than 4 semitones
    from the value before to the value after. -> [(first moment, last moment, -1 down or +1 up)]. A pause longer than BRIDGE ends the line, so also the stretch. A step belongs to one stretch only;
    where a chain of steps can be read in two ways, the stretch that is 4 semitones or more off the truth is the drop, not the good piece between two of them. Nothing is said without a decided truth on the stretch, nor of a stretch that is right when the truth
    within 300 ms before or after it is undecided: the truth may have moved there."""
    s = np.flatnonzero(p > 0); v = np.flatnonzero(np.nan_to_num(c) > 0)
    if len(s) < 3 or not len(v): return []
    H = np.median(np.diff(t)); a, b = s[:-1], s[1:]; st = 12 * np.log2(p[b] / p[a]); short = t[b] - t[a] <= BRIDGE + H; j = np.flatnonzero((np.abs(st) >= 8) & short); L = []
    for n, (x, y) in enumerate(zip(j[:-1], j[1:])):
        if st[x] * st[y] > 0 or t[b[y]] - t[b[x]] >= 1 or not short[x:y].all(): continue
        i, k = 100 * t[a[x]], 100 * t[b[y]]; w = v[max(0, np.searchsorted(v, i, "right") - 1):np.searchsorted(v, k) + 1]; w = w[(w > i - REGION) & (w < k + REGION)]; q = w[(w >= 100 * (t[b[x]] - H / 2)) & (w <= 100 * (t[a[y]] + H / 2))]
        if not len(q) or 12 * np.log2(c[w].max() / c[w].min()) >= 4: continue
        good = abs(12 * np.log2(np.median(p[b[x]:a[y] + 1]) / np.median(c[q]))) < 4
        if not good or (w[0] < q[0] and w[-1] > q[-1]): L.append((good, n, t[b[x]], t[a[y]], int(np.sign(st[x]))))
    used, o = set(), []
    for _, n, u, e, d in sorted(L):
        if not {n, n + 1} & used: used |= {n, n + 1}; o.append((u, e, d))
    return sorted(o)


def fallen(t, p, c, k):
    """[drops, leaps, frames spent in them] that touch the frames k; a minute of voice = 6,000 of these"""
    o = np.zeros(3); H = np.median(np.diff(t)); m = np.zeros(len(c), bool)
    for u, e, d in drops(t, p, c):
        q = slice(max(0, int(np.ceil(100 * (u - H / 2) - 1e-6))), int(np.floor(100 * (e + H / 2) + 1e-6)) + 1)
        if k[q].any(): o[0 if d < 0 else 1] += 1; m[q] = True
    o[2] = (m & k).sum(); return o


def cell(streams, sel, tol, H, cap=CAP, follow=None):
    """streams: [(speaker, t, p, c, K)]; sel(K) -> the cell's frames; follow(K) -> the frames of the follow test; tol: a number, or tol(K) -> one per frame where a cell mixes kinds. Percent, and per minute of shown line."""
    by, L, S, T, X, D = {}, np.zeros(5), [], [], {}, np.zeros(3)
    for who, t, p, c, K in streams:
        k = sel(K) & (np.nan_to_num(c) > 0); d = drawn(t, p, len(c), H); by[who] = by.get(who, 0) + values(d, c, k, tol(K)[k] if callable(tol) else tol); r = binary_dilation(k, iterations=REGION)
        L += look(t, p, lambda q: r[np.clip(np.round(q * 100).astype(int), 0, len(r) - 1)] & (q * 100 <= len(r))); a, b = steps(t, p, c, k); S.append(a); T.append(b); D += fallen(t, p, c, k)
        if follow is not None: f = follow(K) & (np.nan_to_num(c) > 0) & (d > 0); X.setdefault(who, []).append(np.c_[np.log(d[f]), np.log(c[f])])
    A = np.array(list(by.values())); w = np.minimum(1, cap / np.maximum(A[:, 0], 1)); f = 100 * (A * w[:, None]).sum(0) / max((A[:, 0] * w).sum(), 1e-9); m = max(L[4], 1e-9); S, T = np.concatenate(S), np.concatenate(T)
    z = dict(n=int(A[:, 0].sum()), speakers=int((A[:, 0] > 0).sum()), right=f[1], right10=f[2], half=f[3], double=f[4], ring=f[5], other=f[6], none=f[7], jumps=L[0] / m, small=L[1] / m, breaks=L[2] / m, islands=L[3] / m, step=S.mean() if len(S) else 0., step_truth=T.mean() if len(T) else 0.)
    v = max(z["n"], 1e-9); z.update(down=6000 * D[0] / v, up=6000 * D[1] / v, dropped=100 * D[2] / v)
    X = [np.concatenate(v) for v in X.values()]; X = [x - x.mean(0) for x in X if len(x) >= 10]
    if X: Y = np.concatenate(X); W = np.concatenate([np.full(len(x), min(1, cap / len(x))) for x in X]); q = (W[:, None, None] * Y[:, :, None] * Y[:, None, :]).sum(0); z["follow"] = q[0, 1] / max(np.sqrt(q[0, 0] * q[1, 1]), 1e-12)
    return z


def excess(z, truth):
    """The look score: what the line does more often than the truth's own line, a minute; a step of 4-8 semitones counts half"""
    return max(0, z["jumps"] - truth["jumps"]) + .5 * max(0, z["small"] - truth["small"]) + max(0, z["breaks"] - truth["breaks"]) + max(0, z["islands"] - truth["islands"])


def Q(z, truth):
    return z["right"] - .5 * (z["half"] + z["double"] + z["ring"] + z["other"]) - .1 * min(excess(z, truth), 500)


if __name__ == "__main__":
    rng = np.random.default_rng(0); n = 6000; c = 100 * 2 ** (.4 * np.sin(np.arange(n) / 70)); c[(np.arange(n) % 200) < 40] = 0; K = (np.arange(n) // 100 % 3 == 1).astype(int); t = np.arange(0, 59.9, .025); i = np.round(t * 100).astype(int); p = c[i]
    al = lambda k: k >= 0; run = lambda q: cell([("a", t, q, c, K)], al, .06, .025, follow=lambda k: k == 1); T = run(p); assert T["right"] > 97 and excess(T, T) == 0 and T["follow"] > .99, T
    z = run(p / 2); assert z["half"] > 97 and z["right"] == 0 and excess(z, T) < 1, z
    z = run(np.where(rng.random(len(p)) < .1, p / 2, p)); assert z["jumps"] > T["jumps"] + 100 and Q(z, T) < Q(T, T) - 20, z
    z = run(np.where(rng.random(len(p)) < .1, 0, p)); assert z["breaks"] > T["breaks"] + 100, z
    z = run(np.where(p > 0, 100, 0)); assert abs(z["follow"]) < .01 and excess(z, T) == 0, z
    z = run(p * np.exp(rng.uniform(-.19, .19, len(p)))); assert z["step"] > z["step_truth"] + 1 and excess(z, T) > 100, z
    q = 100 * 2 ** (.1 * np.sin(np.arange(n) / 70)); one = np.ones(n, bool); y = q[i]; at = np.arange(50, 2300, 100); r = lambda y, c=q: fallen(t, y, c, one); spans = lambda y, f, m=6: [y.__setitem__(slice(k, k + m), f(y[k:k + m])) for k in at]
    a = y.copy(); spans(a, lambda v: v / 2); assert (r(a) == (len(at), 0, 15 * len(at))).all(), r(a)                                          # 150 ms at half, 23 times: 23 drops
    a = y.copy(); spans(a, lambda v: v * 2); assert (r(a)[:2] == (0, len(at))).all(); z = q.copy(); a = y.copy(); [z.__setitem__(slice(int(k * 2.5), int(k * 2.5) + 15), z[int(k * 2.5)] * .45) for k in at]; assert r(z[i], z).sum() == 0      # upwards; the truth goes down itself: none
    a = y.copy(); spans(a, lambda v: v * 0); assert r(a).sum() == 0; a = y.copy(); spans(a, lambda v: v / 2, 44); assert r(a).sum() == 0                                                  # nothing shown is not a drop; 1.1 s at half is no sudden one
    a = y.copy(); [a.__setitem__(slice(k, k + 4), a[k:k + 4] / 2) for k in range(50, 90, 8)]; assert (r(a)[:2] == (5, 0)).all(), r(a)                                                     # a chain: the wrong pieces count, not the good ones between
    a = y.copy(); a[:200] *= 2; a[210:400] *= 2; z = q.copy(); assert (r(a, z)[:2] == (1, 0)).all(); z[522:560] = np.nan; assert r(a, z).sum() == 0                                        # a good piece between two leaps: a drop of the line, but only where the truth around it is known
    print("score.py: 14 checks passed")
