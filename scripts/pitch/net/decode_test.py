"""decode_test.py -- decode.mjs gives what decode.py gives, with the rule against jumps an octave up (Config.up) and without it; what the rule does; the JavaScript decoder's CPU time per second of sound
  python -I decode_test.py                                            on 42 made-up streams: a wandering voice, doubled voice (two pitches an octave apart that take turns), leaps by an octave
  python -I decode_test.py --scores=<dir of run_net.py>,.. [--n=<streams of each>]      on a network's answers: <dir>/post/<id>.npy, <dir>/pm/<id>.npy. Here neighbouring states can have the same score to the last digit but one (each is the sum over five
                                                                      bins), and exp() rounds it differently in the two languages: about one value in 6,000 comes from another state of the same top. At most one in 2,000 may, by under
                                                                      8 % (four states) and with the same confidence, and nothing else may differ
      --old=<decode.py of an earlier commit>                          and instead of the JavaScript: does this decode.py without the rule give the same posts, bit for bit, as that one?"""
import glob, os, subprocess, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import numpy as np
from concurrent.futures import ThreadPoolExecutor
from dataclasses import replace
import decode as D
from common import args, load

SETTINGS = (D.Config(), D.Config(6, 3, 2.5, .5, 0), D.Config(24, 6, 1, -.5, .5))


def made_up(n, rng, kind="wander"):
    """scores of a voice with pauses, octave doubts and noise, and spectra that fit it. doubled: the upper octave leads by 1.5 on average, the lower one (90 Hz and more, where the rule holds) often enough; leap: the voice goes an octave up and back every .6-1.6 s"""
    p = 60 + np.cumsum(rng.normal(size=n)) % 80; on = (np.arange(n) % 70) > 15; i = np.arange(D.BINS); S = rng.normal(0, .7, (n, 5, 182)); M = np.zeros((n, 513)); b = np.arange(513); lead = lambda k: rng.uniform(2, 7.5)
    if kind != "wander": p = rng.uniform(58, 90) + np.cumsum(rng.normal(0, .15, n)); on = (np.arange(n) % 200) > 25
    if kind == "doubled": p += 36; slow = np.convolve(rng.normal(size=n + 30), np.ones(31) / 31 ** .5, "valid") * 2.5; lead = lambda k: 5.5 + slow[k] + rng.normal(0, .5)
    if kind == "leap": e = np.cumsum(rng.uniform(24, 64, n)).astype(int); up = np.searchsorted(e, np.arange(n), side="right") % 2; p = p + up * rng.uniform(33, 39)
    for k in range(n):
        for h in range(5): S[k, h, :180] += 7 * np.exp(-.5 * ((i - p[k]) / 1.5) ** 2) + lead(k) * np.exp(-.5 * ((i - p[k] + 36) / 1.5) ** 2); S[k, h, 180] = (4 if on[k] else -4) + 2 * rng.normal()
        f = 30 * 2 ** (p[k] / 36)
        for m in range(1, int(3500 / f)): M[k] += np.exp(-.5 * ((b - m * f / 7.8125) / 1.2) ** 2) / m
        M[k] += 1e-4 * rng.random(513); M[k] /= M[k].sum()
    return S.astype(np.float32), M.astype(np.float32)


def javascript(S, M, c, path):
    """-> posts, CPU ms per second of sound"""
    n = len(S); np.concatenate([[n, c.jump, c.limit, c.voice, c.offset, c.pull, c.up], np.concatenate([S.reshape(n, -1), M], 1).ravel()]).astype(np.float32).tofile(path); r = subprocess.run(["node", HERE + "/decode.mjs", path, path + ".out"], capture_output=True, text=True, check=True); o = np.fromfile(path + ".out", np.float32).reshape(-1, 5); os.remove(path); os.remove(path + ".out"); return o, float(r.stdout)


def octave_steps(p):
    """steps up and down by almost exactly an octave between neighbouring values"""
    a, b = p[:-1, 2], p[1:, 2]; k = (a > 0) & (b > 0); d = np.log2(b[k] / a[k]); return int((np.abs(d - 1) < .1).sum()), int((np.abs(d + 1) < .1).sum())


def streams(a):
    """(name, scores, spectra)"""
    if "scores" in a:
        for d in a["scores"].split(","):
            P = sorted(glob.glob(d + "/post/*.npy")); n = int(a.get("n", len(P)))
            for p in P[::max(1, len(P) // n)][:n]: yield p, np.load(p).astype(np.float32), np.load(d + "/pm/" + os.path.basename(p)).astype(np.float32)
    else:
        for q in range(42): kind = ("wander", "doubled", "leap")[q % 3]; yield f"{kind} {q}", *made_up(480, np.random.default_rng(q), kind)


def against(a):
    old = load(a["old"], "decode_old"); n = diff = m = 0; shut = [D.Config(6, 6, 2.5, .5, .5), D.Config(24, 3, 2.5, .5, .5), D.Config(12, 6, 2.5, 0, .5)] + D.SETTINGS[::7]
    for name, S, M in streams(a):
        for x, y in zip(old.decode_many(S, M, None, [old.Config(c.jump, c.limit, c.voice, c.offset, c.pull) for c in shut]), D.decode_many(S, M, None, shut + [replace(shut[0], up=2.0)])): n += len(x); diff += int((x != y).any(1).sum())      # one setting with the rule beside them must not disturb the others
        m += 1
    print(f"without the rule against {a['old']}: {m} streams, {len(shut)} settings, {n} posts, {diff} differ"); assert m and diff == 0


def main():
    a = args()
    if "old" in a: against(a); return
    worst, ms, m, posts, wrong, far = np.zeros(5), [], 0, 0, 0, 0; steps = {}; R = []
    with tempfile.TemporaryDirectory() as t, ThreadPoolExecutor(3) as ex:
        for q, (name, S, M) in enumerate(streams(a)):
            kind = name.split()[0] if "scores" not in a else "network"; c = SETTINGS[q % 3]; m += 1; js = [ex.submit(javascript, S, M, replace(c, up=u), f"{t}/{q}-{u:g}") for u in (0.0, 2.0)]; py = D.decode_many(S, M, None, [c, replace(c, up=2.0)])
            assert np.array_equal(D.decode(S, M, None, replace(c, up=2.0)), py[1]), "a setting alone and beside others"
            for u, x, j in zip((0, 2), py, js):
                y, cpu = j.result(); assert x.shape == y.shape, (x.shape, y.shape); d = np.abs(x - y); w = (d[:, 2:] > 1e-3).any(1); wrong += int(w.sum()); far += int(((d[:, 2] > .08 * x[:, 2]) | (d[:, 4] > .08 * x[:, 4]) | (d[:, 3] > 1e-3)).sum()); worst = np.maximum(worst, d.max(0)); ms.append(cpu); [print("  ", name, x[k], y[k]) for k in np.flatnonzero(d[:, 2] > .02 * x[:, 2])] if "show" in a else None; posts += len(x); s = steps.setdefault((kind, u), np.zeros(4)); s += [*octave_steps(x), len(x), (x[:, 2] > 0).sum()]; assert ((x[:, 2] > 0) == (x[:, 3] >= .5)).all(), "pitch is not null exactly when confidence >= .5"
    print(f"decode.mjs against decode.py: {m} streams, each without the rule and with it, {posts} posts; {wrong} differ, {far} by more than four states; largest differences: times {worst[:2].max():.1e} s, pitch {worst[2]:.1e} Hz, confidence {worst[3]:.1e}, early {worst[4]:.1e} Hz")
    for (k, u), s in steps.items(): print(f"  {k:8s} up = {u}: {int(s[0]):4d} octave steps up, {int(s[1]):4d} down, a pitch in {100 * s[3] / s[2]:.0f} % of {int(s[2])} posts")
    assert far == 0 and worst[:2].max() < 1e-3 and wrong <= posts / 2000 if "scores" in a else worst.max() < 1e-3, (wrong, far, worst)
    if "scores" not in a: assert steps["doubled", 2][0] < .7 * steps["doubled", 0][0], "the rule does nothing in doubled voice"; assert steps["leap", 2][1] >= .9 * steps["leap", 0][1], "the rule hides drops"
    print(f"decode_test.py passed; JavaScript: {min(ms):.1f} ms of CPU per second of sound (best of {len(ms)}, whatever else the PC is doing)")


if __name__ == "__main__": main()
