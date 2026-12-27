"""bench_test.py -- does the bench measure what it says?

  python -I bench_test.py                                   on made-up voices, about ten seconds:
      the sums per speaker give exactly score.cell(), the definition; the decoder's posts up to T do not change when the scores after T do; with a graphics card: sound in, posts out,
      through features.py, a network with random weights and the decoder, with other sound after T
  python -I bench_test.py --sets=<dir> --base=<dir>         on the development sets: what good and bad lines get (the truth itself, late, shuffled, an octave down, flat, silent), and how many guards they break
"""
import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import bench as B, decode as D, score as SC
from common import args, polite


class Made:
    """a stream like bench.Stream with a made-up truth"""
    worker = None
    def __init__(s, i, rng, set="real", n=1500):
        c = 110 * 2 ** (.5 * np.sin(np.arange(n) / 90 + i) + .15 * np.cumsum(rng.normal(size=n)) / 20); K = rng.integers(0, 6, n // 30 + 1).repeat(30)[:n]; c[K == 1] *= .45; c[(np.arange(n) // 25) % 7 == 0] = 0; c[(np.arange(n) // 10) % 23 == 0] = np.nan
        s.c, s.K, s.sex, s.speaker, s.set, s.cell, s.other = c, K, "FM"[i % 2], f"v{i // 4}", set, {"mics": "webcam", "second": "weak"}.get(set, "creak"), None; s.row = dict(voices="deep", usual=110.); s.filled = SC.filled(c)
    def gate(s, t): return np.ones(len(t), bool)


def noisy(s, H, rng):
    t, p = SC.sampled(s.filled, H); p = p * 2. ** rng.choice([0, 0, 0, 0, -1, 1, .4, .05], len(p)); return t, np.where(rng.random(len(p)) < .1, 0, p)


def sums():
    rng = np.random.default_rng(0); streams = [Made(i, rng, k) for k in ("real", "second", "simulated", "ordinary", "low", "mics", "held") for i in range(16)]; n = worst = 0
    for H in (.0125, .025):
        L = {id(s): noisy(s, H, rng) for s in streams}; T = B.tally(streams, (H, lambda s: L[id(s)]))
        for c in B.CELLS:
            for x in "FM":
                S = [s for s in streams if s.sex == x and c[3](s)]
                if not S or (c[0], x) not in T: continue
                by = {id(s.K): B.frames(c, s) for s in S}; tol = c[5]; z = SC.cell([(s.speaker, *L[id(s)], s.c, s.K) for s in S], lambda K: by[id(K)], tol, H, c[6], c[7]); q = B.combine(T[(c[0], x)][1], c[6]); n += 1
                for k, v in q.items(): e = abs(float(v[0]) - z[k]); worst = max(worst, e); assert e < 1e-6, (c[0], x, H, k, float(v[0]), z[k])
    print(f"sums per speaker = score.cell() in {n} cells, largest difference {worst:.1e}")


def ahead_decoder():
    from decode_test import made_up
    rng = np.random.default_rng(1); S, M = made_up(600, rng); a = D.decode(S, M); hit = 0
    for k in rng.integers(5, 590, 40):
        S2, M2 = S.copy(), M.copy(); S2[k:] = rng.normal(0, 4, S2[k:].shape); M2[k:] = rng.random(M2[k:].shape); b = D.decode(S2, M2); q = a[:, 0] <= .025 * k + 1e-6; assert (a[q] == b[q]).all(), k; hit += (a[~q] != b[~q]).any()
    assert hit == 40; print(f"decoder: 40 cuts, posts before the cut unchanged, after it changed ({hit} of 40)")


def ahead_sound(ckpt=None):
    try: import torch; assert torch.cuda.is_available()
    except Exception: print("no graphics card: the whole chain was not tested"); return
    from features import features; from net import Net, read, split
    torch.manual_seed(0); m = read(ckpt)[0] if ckpt else Net().cuda().eval(); rng = np.random.default_rng(2); n = 16000 * 8; t = np.arange(n) / 16000
    if not ckpt:
        with torch.no_grad(): m.out.weight.mul_(30); m.k2.weight.mul_(10)                      # random weights that decide something
    x = np.float32(.1 * sum(np.sin(2 * np.pi * h * (110 * t + 6 * np.sin(2 * t))) / h for h in range(1, 20)) * (np.sin(5 * t) > -.6) + .002 * rng.normal(size=n))
    def posts(x):
        with torch.no_grad(): X, e, pm = features(torch.from_numpy(x).cuda()[None]); p, v, r = split(m(X, e).float()); y = torch.cat([p, v[:, :, None], r[:, None, None].expand(-1, 5, 1, -1)], 2)[0].permute(2, 0, 1); return y.cpu().numpy(), D.decode(y.cpu().numpy(), pm[0].cpu().numpy())
    y, a = posts(x); w = 0; hit = 0; near = []; steps = sorted(rng.integers(12, 300, 12))
    for k in steps:
        x2 = x.copy(); x2[400 * k:] = rng.normal(0, .2, n - 400 * k); y2, b = posts(x2); q = a[:, 0] <= .025 * k + 1e-6; w = max(w, np.abs(y[:k] - y2[:k]).max()); d = np.abs(a[q] - b[q]); assert d.max() < 1e-2, (k, d.max()); hit += (a[~q] != b[~q]).any()
        x3 = x.copy(); x3[400 * k - 640:400 * k] = 0; near.append(np.abs(y[k - 1] - posts(x3)[0][k - 1]).max())
    late = (a[:, 0] - a[:, 1]); print(f"sound to posts ({'random weights' if not ckpt else os.path.basename(ckpt)}): other sound after T at {len(steps)} places, scores up to T differ by at most {w:.1e} (rounding), posts by at most 1e-2, later posts change in {hit} of {len(steps)}; the last 40 ms before T do count (scores move by {min(near):.2f} or more). Every value is posted {1e3 * late.min():.1f} or {1e3 * late.max():.1f} ms after its sound")


def lines(a):
    """what good and bad lines get"""
    import guards as G
    Z = B.Bench(a["sets"], a["base"], "quick" in a); T = Z.truths(); H = .0125; rng = np.random.default_rng(4); true = lambda s: SC.sampled(s.filled, H); base = Z.baselines()
    def late(ms): return lambda s, gated=True: (true(s)[0], np.r_[np.zeros(int(ms / 12.5)), true(s)[1]][:len(true(s)[1])])
    def shuffled(s, gated=True): t, p = true(s); q = p.copy(); k = q > 0; q[k] = rng.permutation(q[k]); return t, q
    def quiet(s, gated=True): t, p = true(s); i = np.clip(np.round(t * 100).astype(int), 0, len(s.K) - 1); return t, np.where(s.K[i] > 0, 0, p)
    def octave(s, gated=True): t, p = true(s); i = np.clip(np.round(t * 100).astype(int), 0, len(s.K) - 1); return t, np.where(s.K[i] == 4, p / 2, p)
    L = {"truth": lambda s, gated=True: true(s), "truth, 25 ms late": late(25), "truth, 50 ms late": late(50), "truth, 100 ms late": late(100), "truth, +-10 % on every value": lambda s, gated=True: (true(s)[0], true(s)[1] * np.exp(rng.uniform(-.1, .1, len(true(s)[1])))), "truth, silent in creak": quiet, "truth, doubled an octave down": octave, "truth, shuffled": shuffled, "flat line": lambda s, gated=True: SC.sampled(B.flat(s), H), "silent": lambda s, gated=True: (true(s)[0], true(s)[1] * 0)}
    w = G.collect(Z.streams, base["worker"]); print(f"{'':32s}score | women: creak everyday | men: creak everyday | blocking guards broken, voices ruined")
    for n, f in list(L.items()) + [("worker", None)]:
        d = (H, f) if f else base["worker"]; q, g, _ = B.summary(B.tally(Z.streams, d), T[d[0]]); new = G.collect(Z.streams, d); R = G.compare(new, w); print(f"{n:32s}{q:5.1f} | {g['F'][0]:12.1f} {g['F'][1]:8.1f} | {g['M'][0]:10.1f} {g['M'][1]:8.1f} | {sum(r['fail'] and r['block'] for r in R)} of {sum(r['block'] for r in R)}, {len(G.ruined(new, w))}", flush=True)


if __name__ == "__main__":
    a = args(); polite(0); t = time.time(); sums(); ahead_decoder(); ahead_sound(a.get("ckpt"))
    if a.get("sets"): lines(a)
    print(f"bench_test.py passed, {time.time() - t:.0f} s")
