"""even_real.py -- real read speech with a laryngograph as streams for gen.py --real, with labels only where the sound itself supports them (amendment 9 of the plan).
  python -I even_real.py --in=<dir> --out=<dir> --speakers=08,11,.. --women=08,11,.. [--corpus=ds005403 --licence=CC0 --prefix=neuro- --each=50]; then --out=<dir> --list writes list.json over all of them
<in>/proc-<prefix><speaker>.npz, one per person, all sentences in a row: w (sound, 16 kHz, moved onto the closures), p (closure time in s, strength), c (Hz per 10 ms, NaN undecided), K (kind), irr: closures.py's truth(), each with its lengths
in <name>_n; rows: JSON, one entry per sentence (egg_voiced, both, right: frames voiced by the laryngograph, by Praat too, and equal).
Per person: the `each` sentences with the most doubled or slow voice and as many others, .2 s of a sentence's own quiet after each.
Undecided besides what closures.py leaves open: ordinary voice whose truth is an octave off Praat's value; moments where Praat hears a voice and the laryngograph none; moments where the sound does not support the rate, heard() below.
heard() was held against the final network, which has no part in it, on six of these speakers: where it says yes to doubled voice that repeats itself (2,617 frames), the network is right in 79 % and at half the rate in 15 %, elsewhere in 4 %; where it says
no (736), the network is elsewhere in 77 %: soft closures that the laryngograph missed."""
import glob, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from scipy.ndimage import gaussian_filter1d, maximum_filter1d
from scipy.signal import butter, lfilter, resample_poly, sosfiltfilt
from common import args, polite
from sets import praat

SR = 16000; HIT, EXTRA = .9, .1; LO, HI = butter(4, [60, 1000], "band", fs=SR, output="sos"), butter(4, [1000, 5000], "band", fs=SR, output="sos")


def residual(x, order=16, n=400, h=200):
    from scipy.linalg import solve_toeplitz
    o = np.zeros(len(x)); w = np.hanning(n); p = np.r_[x[0], x[1:] - .97 * x[:-1]]
    for a in range(0, len(x) - n, h): s = p[a:a + n] * w; r = np.correlate(s, s, "full")[n - 1:n + order]; r[0] = r[0] * 1.001 + 1e-9; c = solve_toeplitz(r[:-1], r[1:]); b = max(0, a - order); o[a:a + n] += lfilter(np.r_[1, -c], 1, p[b:a + n])[a - b:] * w
    return o


def repeat(x, F, W=640, lo=40, hi=400):
    """per 10 ms: the best similarity of 40 ms with what comes 2.5-25 ms later, and the shortest delay (samples) within 8 % of it"""
    P = np.pad(sosfiltfilt(LO, x), (W // 2, W + hi)); R, L = np.zeros(F), np.zeros(F)
    for i in range(F):
        a = max(i * 160 - hi // 4, 0); s = P[a:a + W + hi]
        if len(s) < W + hi: continue
        E = np.r_[0, np.cumsum(s ** 2)]; q = np.correlate(s, s[:W], "valid")[:hi] / np.sqrt((E[W:W + hi] - E[:hi]) * E[W] + 1e-12); k = np.arange(lo, hi - 1); pk = k[(q[k] >= q[k - 1]) & (q[k] >= q[k + 1])]
        if len(pk): R[i] = q[pk].max(); L[i] = pk[q[pk] >= .92 * R[i]][0]
    return R, L


def heard(x, c, t):
    """x: sound; c: rate per 10 ms; t: closures (s) -> 1 where the sound supports the rate.
    Where the sound repeats itself clearly (over .7), the truth's cycle must be the sound's repeat or half of it (every second closure weaker); two or three of the sound's cycles mean that soft closures were missed. Elsewhere (irregular creak) the
    closures must fall on fresh excitations of the sound, and hardly any equally strong one may lie between them"""
    x = x.astype(float); F = len(c); R, L = repeat(x, F); e = gaussian_filter1d(np.abs(sosfiltfilt(HI, residual(x))), 3); ok = np.zeros(F, int); T = np.asarray(t, float) * SR; top = np.flatnonzero((e >= maximum_filter1d(e, 33)) & (e > 0))
    for i in np.flatnonzero(np.nan_to_num(c) > 0):
        P = SR / c[i]
        if R[i] > .7: ok[i] = abs(np.log(P / L[i])) < .1 or abs(np.log(2 * P / L[i])) < .12; continue
        a, b = i * 160 - 400, i * 160 + 400; q = T[(T >= a) & (T <= b)]
        if len(q) < 2: continue
        g = np.median(e[max(0, a):b]) + 1e-12; h = np.array([e[max(0, int(v) - 16):int(v) + 17].max() for v in q]); z = top[(top >= q[0] - 16) & (top <= q[-1] + 16)]; z = z[np.abs(z[:, None] - q[None]).min(1) > 24]; ok[i] = (h > 2.5 * g).mean() >= HIT and (e[z] > .5 * np.median(h)).sum() <= EXTRA * len(q)
    return ok


def fade(x, n=80): x = x.copy(); x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n); return x


def person(a, s):
    name = a.get("prefix", "neuro-") + s; O = a["out"]; z = np.load(f"{a['in']}/proc-{name}.npz"); rows = json.loads(str(z["rows"])); W, P, C, K, I = (np.split(z[k], np.cumsum(z[k + "_n"])[:-1]) for k in ("w", "p", "c", "K", "irr")); r = np.random.default_rng([9, int(s)]); each = int(a.get("each", 50))
    ok = [i for i, q in enumerate(rows) if q["egg_voiced"] > 50 and q["right"] > .5 * q["both"]]; H = {i: heard(W[i].astype(np.float32) / 32768, np.nan_to_num(C[i]), P[i].reshape(-1, 2)[:, 0]) for i in ok}; score = [((K[i] > 0) & (H[i] > 0) & (np.nan_to_num(C[i]) > 0)).mean() for i in ok]
    top = [ok[j] for j in np.argsort(score)[::-1][:each]]; rest = [i for i in ok if i not in top]; x, cy, ir, kd = [], [], [], []; lost = np.zeros(3)
    for i in sorted(top + list(r.choice(rest, min(each, len(rest)), replace=False))):
        w = W[i].astype(np.float32) / 32768; F = len(w) // 160; w = w[:F * 160]; c, k, q = C[i][:F].astype(np.float32).copy(), K[i][:F], I[i][:F]; p = praat(w.astype(float), 500)[1]; p = np.pad(p, (0, F))[:F]; v = np.nan_to_num(c) > 0; b = v & (p > 0); e = np.abs(np.log2(np.where(b, np.nan_to_num(c), 1) / np.where(b, p, 1)))
        octave, silent = v & (k == 0) & (e > .8) & (e < 1.25), ~v & (p > 0) & ~np.isnan(c); no = v & ~octave & (H[i][:F] == 0); lost += [octave.sum(), silent.sum(), no.sum()]; c[octave | silent | no] = np.nan; j = int(np.argmin(np.convolve(w ** 2, np.ones(3200) / 3200, "valid")[::160])) * 160
        x += [fade(w), fade(w[j:j + 3200])]; cy += [c, np.zeros(20, np.float32)]; ir += [q, np.zeros(20, np.float32)]; kd += [k, np.zeros(20, np.int8)]
    x, cy, ir, kd = (np.concatenate(u) for u in (x, cy, ir, kd)); resample_poly(x, 3, 1).astype(np.float32).tofile(f"{O}/{name}.f32"); np.save(f"{O}/{name}.cycle.npy", cy.astype(np.float32)); np.save(f"{O}/{name}.irr.npy", ir.astype(np.float32)); np.save(f"{O}/{name}.kind.npy", kd.astype(np.int8)); n = lambda m: round(float(m.sum()) / 100, 1)
    json.dump(dict(id=name, split="train", sex="F" if s in a["women"].split(",") else "M", speaker=name, corpus=a.get("corpus", "ds005403"), licence=a.get("licence", "CC0"), train_ok=True, file=f"{O}/{name}.f32", cycle=f"{O}/{name}.cycle.npy", seconds=round(len(x) / SR, 1)), open(f"{O}/{name}.row.json", "w"))
    print(name, round(len(x) / SR), "s, labelled: ordinary", n((kd == 0) & (cy > 0)), "doubled", n((kd == 4) & (cy > 0)), "slow", n((kd == 1) & (cy > 0)), "| undecided", n(np.isnan(cy)), "of it octave, silent, not heard", (lost / 100).round(1), flush=True)


if __name__ == "__main__":
    a = args(); polite(1, below=True); os.makedirs(a["out"], exist_ok=True); [person(a, s) for s in a.get("speakers", "").split(",") if s]
    if "list" in a: L = [json.load(open(p)) for p in sorted(glob.glob(a["out"] + "/*.row.json"))]; json.dump(L, open(a["out"] + "/list.json", "w"), indent=0); print(len(L), "streams")
