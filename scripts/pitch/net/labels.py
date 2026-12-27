"""labels.py -- pitch and voice of the training speech, once, before anything is changed in it. One value per 10 ms.
  python -I labels.py --root=<LibriSpeech pack> --pack=<further pack> --loader=<loader.py> --creak=<creak.py> --out=<dir> --do=voicing      (GPU, minutes)
  ... --do=praat --part=0/2        (processor; as many parts as processes; carries on where it stopped)
  ... --do=vote --ckpt=<pt>        (optional, GPU, 15 minutes: a first network's opinion on octaves, voted() below; join uses it if it is there)
  ... --do=join [--partial]        (writes the arrays below and readers.json; prints how often the methods agree; --partial: readers without a Praat track are left out)

Three methods: Praat's autocorrelation and cross-correlation (floor 40, ceiling 600 Hz) and creak.py's voicing(). A frame gets
  a pitch     where all three hear voice and lie within 5 %, and within 0.65 octaves of the reader's median over +-1.5 s
  "voice"     where all three hear voice but not that pitch: voice known, pitch unknown
  "no voice"  where none hears any
  a guess     else (mostly the edges of words): the majority's, with a small weight
  twice the methods' value, or none, where they agree on half the rate of the voice around it (halves() below)
Out: f0.npy (Hz, 0 = none), wp.npy (0 / 1), voice.npy (0 / 1), wv.npy (0..1), one after the other for all readers; readers.json says where each begins, its median pitch,
and which readers are kept out of training (every 25th of each pack)."""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from common import *

EDGE_WEIGHT, AGREE, FAR = 0.2, 1.05, 0.65


def sources(a):
    """the readers in loader.py's order: [(samples, start, n, row)]"""
    L = json.load(open(a["root"] + "/train.json")); X = np.load(a["root"] + "/train.i16.npy", mmap_mode="r"); w = X.shape[1]; X = X.reshape(-1); out = [(X, q["row"] * w, q["n"], dict(src="ls", speaker=q["speaker"], sex=q["sex"], out=k % 25 == 0)) for k, q in enumerate(L)]; f = {}
    for k, q in enumerate(json.load(open(a["pack"] + "/more.json"))):
        f.setdefault(q["file"], np.memmap(f"{a['pack']}/{q['file']}", np.int16, "r")); out.append((f[q["file"]], q["start"], q["n"], dict(src=q["src"], speaker=q["speaker"], sex=q["sex"] if q["sex"] in ("F", "M") else "", out=k % 25 == 0)))
    return out


def tracks(a, src, names, mode):
    n = [q[2] // FR + 1 for q in src]; at = np.r_[0, np.cumsum(n)]; os.makedirs(a["out"], exist_ok=True); o = {}
    for k, (t, fill) in names.items():
        p = f"{a['out']}/{k}.npy"
        if not os.path.exists(p):       # several processes may start at once: the first complete file stays
            q = f"{p}.{os.getpid()}"; z = np.lib.format.open_memmap(q, "w+", t, (int(at[-1]),)); z[:] = fill; z.flush(); del z
            try: os.rename(q, p)
            except OSError: os.remove(q)
        o[k] = np.load(p, mmap_mode=mode)
        if len(o[k]) != at[-1]: sys.exit(f"{p} belongs to other speech")
    return at, o


def praat(x, F, method, lo=40, hi=600):
    """10 ms track on the grid i * 0.01 s; between two of Praat's frames on a logarithmic line where both have voice, else the nearer one"""
    import parselmouth; s = parselmouth.Sound(x, SR); p = (s.to_pitch_ac if method == "ac" else s.to_pitch_cc)(time_step=.01, pitch_floor=lo, pitch_ceiling=hi); f, t = np.nan_to_num(p.selected_array["frequency"]), p.xs()
    q = (np.arange(F) * .01 - t[0]) / .01; i = np.floor(q).astype(int); w = q - i; g = lambda j: np.where((j >= 0) & (j < len(f)), f[np.clip(j, 0, len(f) - 1)], 0); u, v = g(i), g(i + 1); both = (u > 0) & (v > 0)
    return np.where(both, np.exp((1 - w) * np.log(np.maximum(u, 1)) + w * np.log(np.maximum(v, 1))), np.where(w < .5, u, v)).astype(np.float32)


def centred(f, lo=40):
    """Praat's cross-correlation compares a piece of 1 / lo seconds with the piece one period T later, and starts both where the longest period would need it: the value it gives for a moment
    describes the sound (1 / lo - T) / 2 earlier (8-11 ms at a floor of 40 Hz; checked on pulses with known times). This puts every value at its own moment"""
    k = np.flatnonzero(f > 0); n = np.arange(len(f))
    if len(k) < 2: return f
    l = np.interp(n, k, np.log(f[k])); q = n + 50 * (1 / lo - np.exp(-l)); q = n + 50 * (1 / lo - np.exp(-np.interp(q, n, l))); i = np.floor(q).astype(int); w = q - i; g = lambda j: np.where((j >= 0) & (j < len(f)), f[np.clip(j, 0, len(f) - 1)], 0); a, b = g(i), g(i + 1)
    return np.where((a > 0) & (b > 0), np.exp((1 - w) * np.log(np.maximum(a, 1)) + w * np.log(np.maximum(b, 1))), np.where(w < .5, a, b)).astype(np.float32)


def running_median(f, half=150):
    """median of the known values within +-half frames, in log2; NaN where there are none"""
    l = np.where(f > 0, np.log2(np.maximum(f, 1)), np.nan); T = len(l); g = np.arange(0, T + 25, 25); import warnings
    with warnings.catch_warnings(): warnings.simplefilter("ignore"); m = np.array([np.nanmedian(l[max(0, c - half):c + half]) if np.isfinite(l[max(0, c - half):c + half]).any() else np.nan for c in g])
    ok = np.isfinite(m); return np.interp(np.arange(T), g[ok], m[ok]) if ok.any() else np.full(T, np.nan)


def join(v, fv, ac, cc):
    """one reader's three tracks -> f0, wp, voice, wv"""
    cc = centred(cc); n = (v > 0).astype(int) + (ac > 0) + (cc > 0); hi, lo = np.maximum(np.maximum(ac, cc), fv), np.minimum(np.minimum(ac, cc), fv); f = np.where((n == 3) & (hi <= AGREE * lo), np.sqrt(np.maximum(ac * cc, 0)), 0)
    m = running_median(f); far = (f > 0) & (np.abs(np.log2(np.maximum(f, 1)) - m) > FAR); f = np.where(far, 0, f); return f.astype(np.float32), (f > 0).astype(np.uint8), (n >= 2).astype(np.uint8), np.where((n == 3) | (n == 0), 1, EDGE_WEIGHT).astype(np.float32), n, far


def odd_even(x, f, win=1280, top=2500., n=8):
    """dB by which the even partials of f stand over their two neighbours (mean of the first n even ones up to top, 80 ms window); 0 where f is 0"""
    import torch; dev = "cuda" if torch.cuda.is_available() else "cpu"; k = np.flatnonzero(f > 0); o = np.zeros(len(f)); y = np.pad(x, (win // 2, win)); t = torch.arange(win, device=dev, dtype=torch.float32) - win / 2; w = torch.hann_window(win, device=dev); h = torch.arange(1, 2 * n + 2, device=dev, dtype=torch.float32)
    for a in range(0, len(k), 256):
        q = k[a:a + 256]; X = torch.from_numpy(y[q[:, None] * FR + np.arange(win)].astype(np.float32)).to(dev) * w; g = torch.from_numpy(f[q].astype(np.float32)).to(dev); p = 2 * np.pi / SR * t * (g[:, None] * h)[..., None]
        L = 10 * torch.log10(torch.einsum("bt,bht->bh", X, p.cos()) ** 2 + torch.einsum("bt,bht->bh", X, p.sin()) ** 2 + 1e-12); d = L[:, 1:-1:2] - .5 * (L[:, :-2:2] + L[:, 2::2]); m = (g[:, None] * h[1:-1:2] < top).float(); o[q] = ((d * m).sum(1) / m.sum(1).clamp(min=1)).cpu().numpy()
    return o


def agreed(v, fv, ac, cc):
    """the value on which all three methods agree, 0 where they do not"""
    cc = centred(cc); hi, lo = np.maximum(np.maximum(ac, cc), fv), np.minimum(np.minimum(ac, cc), fv); return np.where((v > 0) & (ac > 0) & (cc > 0) & (hi <= AGREE * lo), np.sqrt(np.maximum(ac * cc, 0)), 0)


def stretches(g):
    """stretches of values without a hole over 50 ms or a step over .3 octaves -> frames, their log2, first and last + 1 of each stretch"""
    k = np.flatnonzero(g > 0); l = np.log2(g[k]); cut = np.flatnonzero((np.diff(k) > 5) | (np.abs(np.diff(l)) > .3)) + 1; return k, l, np.r_[0, cut], np.r_[cut, len(k)]


def halves(x, v, fv, ac, cc):
    """period-doubled voice in the training speech: where every second closure is weak all three methods often agree on HALF the rate (AVID, laryngograph truth: 38 % of doubled frames, a right value in 5 %). The far-from-the-median rule
    of join() left 9 % of them as "half" at full weight, twice as many as right ones: real doubled voice was taught as its half. A stretch (no hole over 50 ms, no step over .3 octaves) that lies under the reader's median and has a neighbour
    within .5 s at least .8 octaves higher gets no pitch (-> low); if it joins a neighbour within 60 ms at twice its rate, is at most 120 ms long, twice its value is near the median and its even partials stand out, twice the value is
    the label (-> f, else 0)"""
    g = agreed(v, fv, ac, cc); out, low = np.zeros(len(g), np.float32), np.zeros(len(g), bool)
    if (g > 0).sum() < 2: return out, low
    med = running_median(g); k, l, S, E = stretches(g); c = []
    for i, (a, b) in enumerate(zip(S, E)):
        if np.median(med[k[a:b]] - l[a:b]) < .15: continue
        z = []                                       # (distance, step at the joint, the same of the three frames beside it)
        if i > 0: z.append((k[a] - k[a - 1], l[a - 1] - l[a], l[max(S[i - 1], a - 3):a].mean() - l[a:min(b, a + 3)].mean()))
        if b < len(k): z.append((k[b] - k[b - 1], l[b] - l[b - 1], l[b:min(E[i + 1], b + 3)].mean() - l[max(a, b - 3):b].mean()))
        if any(d <= 50 and s > .8 for d, s, _ in z): low[k[a:b]] = True
        if 3 <= b - a <= 12 and any(d <= 6 and abs(m - 1) < .15 for d, _, m in z) and abs(np.median(med[k[a:b]] - l[a:b]) - 1) < .35: c.append((a, b))
    if c:
        q = np.zeros(len(g), np.float32)
        for a, b in c: q[k[a:b]] = g[k[a:b]]
        d = odd_even(x, q)
        for a, b in c:
            if np.median(d[k[a:b]]) > 0: out[k[a:b]] = 2 * g[k[a:b]]
    return out, low


DROP, TWICE = .1, .5


def voted(g, q):
    """a first network of this study as a second opinion. q: its share at twice the methods' value, of the share at the value and at twice the value. Trained on simulated doubled voice with known closures, it notices 76 % of the half values that all three
    methods agree on in real doubled voice, long stretches without ordinary voice nearby included, and doubts 0.2 % of the right ones. -> value twice where the stretch's mean is over TWICE, and moments without a pitch (it, or its stretch, over DROP)"""
    two, low = np.zeros(len(g), np.float32), np.zeros(len(g), bool)
    if (g > 0).sum() < 2: return two, low
    k, _, S, E = stretches(g); m = np.zeros(len(g)); m[k] = np.repeat(np.add.reduceat(q[k], S) / (E - S), E - S); two[m > TWICE] = 2 * g[m > TWICE]; return two, (np.maximum(q * (g > 0), m) > DROP) & (two == 0)


def do_vote(a, src):
    """vote.npy: q of voted() for every reader. Pieces of 56 s after 4 s of run-in"""
    import torch; from net import read; from run_net import scores; polite(below=True); torch.cuda.set_per_process_memory_fraction(float(a.get("gpu", 4)) / gpu()[1]); m, z = read(a["ckpt"]); at, o = tracks(a, src, {k: (np.float32, np.nan) for k in ("v", "fv", "ac", "cc")}, "r"); _, w = tracks(a, src, dict(vote=(np.float32, 0)), "r+"); L, M = 56 * SR, 4 * SR; ax = np.arange(180); t0 = time.time(); J = [(k, p) for k, (_, _, n, _) in enumerate(src) for p in range(0, n, L)]; G = {}
    for b in range(0, len(J), 4):
        P = J[b:b + 4]; Y, _ = scores(m, [X[s0 + max(0, p - M):s0 + min(n, p + L + SR)].astype(np.float32) / 32768 for (k, p) in P for X, s0, n, _ in (src[k],)])
        for (k, p), y in zip(P, Y):
            if k not in G: G = {k: agreed(*(np.asarray(o[c][at[k]:at[k + 1]]) for c in ("v", "fv", "ac", "cc")))} | {c: v for c, v in G.items() if c > k - 9}
            g = G[k]; c0 = p // FR; g = g[c0:c0 + L // FR]; j = np.flatnonzero(g > 0)
            if not len(j) or not len(y): continue
            s = y[:, 0, :180].astype(np.float32); s = np.exp(s - s.max(1, keepdims=True)); s /= s.sum(1, keepdims=True); i = np.clip(np.round((j * .01 + min(p, M) / SR + .09) / .025 - 1).astype(int), 0, len(s) - 1); f = 36 * np.log2(g[j] / 30); u, v = (((np.abs(ax[None] - q[:, None]) <= 4) * s[i]).sum(1) for q in (f, f + 36)); w["vote"][at[k] + c0 + j] = v / np.maximum(u + v, 1e-6)
        if b % 800 == 0: print(b, "of", len(J), "pieces", round(time.time() - t0), "s", flush=True)
    w["vote"].flush(); print("DONE", round(time.time() - t0), "s", flush=True)


def do_voicing(a, src):
    import torch; cr = load(a["creak"]); at, o = tracks(a, src, dict(v=(np.uint8, 255), fv=(np.float32, 0)), "r+"); L, M, B = 20 * SR, SR // 2, 48; jobs = []
    for k, (X, s, n, _) in enumerate(src): jobs += [(k, p) for p in range(0, n, L)]
    t0 = time.time()
    for b in range(0, len(jobs), B):
        J = jobs[b:b + B]; x = np.zeros((len(J), L + 2 * M), np.float32)
        for i, (k, p) in enumerate(J): X, s, n, _ = src[k]; u, w = max(0, p - M), min(n, p + L + M); x[i, u - p + M:w - p + M] = X[s + u:s + w]
        z = torch.from_numpy(x).cuda() / 32768; z = z / z.pow(2).mean(1, keepdim=True).sqrt().clamp(min=1e-6) * .05
        with torch.no_grad(): v, f = (q.cpu().numpy() for q in cr.voicing(z, lo=float(a.get("lo", 60)), hi=float(a.get("hi", 400))))
        for i, (k, p) in enumerate(J): c = at[k] + p // FR; m = min(L // FR, at[k + 1] - c); e = M // FR; o["v"][c:c + m] = v[i, e:e + m]; o["fv"][c:c + m] = f[i, e:e + m]
    print("voicing", len(jobs), "pieces", round(time.time() - t0), "s"); [q.flush() for q in o.values()]


def do_praat(a, src):
    polite(int(a.get("cores", 2))); k0, m = map(int, a.get("part", "0/1").split("/")); at, o = tracks(a, src, dict(ac=(np.float32, np.nan), cc=(np.float32, np.nan)), "r+"); G = Guard(patience=float(a.get("patience", 2)), every=4); t0 = time.time(); done = 0; order = np.random.default_rng(0).permutation(len(src))[k0::m]; todo = [k for k in order if np.isnan(o["cc"][at[k + 1] - 1])]; print(len(todo), "readers to do", flush=True)
    for k in todo:
        G.wait(); X, s, n, _ = src[k]; x = X[s:s + n].astype(np.float64) / 32768; F = at[k + 1] - at[k]
        for q in ("ac", "cc"): o[q][at[k]:at[k + 1]] = praat(x, F, q)     # cc is written last: its last value says that this reader is done
        done += 1
        if done % 50 == 0: [q.flush() for q in o.values()]; trim(); print(done, "of", len(todo), round(time.time() - t0), "s, of these waiting", round(G.waited), flush=True)
    [q.flush() for q in o.values()]; print("DONE", round(time.time() - t0), "s", flush=True)


def do_join(a, src):
    at, i = tracks(a, src, {k: (np.float32, np.nan) for k in ("v", "fv", "ac", "cc")}, "r"); _, o = tracks(a, src, dict(f0=(np.float32, 0), wp=(np.uint8, 0), voice=(np.uint8, 0), wv=(np.float32, 0)), "r+"); R = []; C = np.zeros((3, 6), int); from collections import Counter; count = {}; q = np.load(a["out"] + "/vote.npy", mmap_mode="r") if os.path.exists(a["out"] + "/vote.npy") else None
    for k, (X, s0, n, r) in enumerate(src):
        s = slice(at[k], at[k + 1])
        if np.isnan(i["cc"][at[k + 1] - 1]):
            if "partial" in a: R.append(dict(r, k=k, n=int(n), at=int(at[k]), frames=int(at[k + 1] - at[k]), f0=0.0, out=True)); continue
            sys.exit(f"reader {k} has no Praat track yet")
        z = [np.asarray(i[q][s]) for q in ("v", "fv", "ac", "cc")]; f, wp, vo, wv, m, far = join(*z)
        two, low = halves(X[s0:s0 + n].astype(np.float32) / 32768, *z)
        if q is not None: t2, l2 = voted(agreed(*z), np.asarray(q[s])); two, low = np.where(t2 > 0, t2, two), low | l2
        low &= (f > 0) & (two == 0); f = np.where(low, 0, np.where(two > 0, two, f)); wp = (f > 0).astype(np.uint8)
        o["f0"][s], o["wp"][s], o["voice"][s], o["wv"][s] = f, wp, vo, wv; e = f[f > 0]; r = dict(r, k=k, n=int(n), at=int(at[k]), frames=int(at[k + 1] - at[k]), f0=round(float(np.median(e)), 1) if len(e) else 0.0, lo=round(float(np.percentile(e, 5)), 1) if len(e) else 0.0, hi=round(float(np.percentile(e, 95)), 1) if len(e) else 0.0, known=round(float(wp.mean()), 3)); R.append(r)
        c = count.setdefault(r["src"], Counter()); c.update(frames=len(m), none=int((m == 0).sum()), all3=int((m == 3).sum()), pitch=int(wp.sum()), far=int(far.sum()), low=int(low.sum()), two=int((two > 0).sum()), edge=int(((m == 1) | (m == 2)).sum()))
    [q.flush() for q in o.values()]; json.dump(R, open(a["out"] + "/readers.json", "w"), indent=0)
    for s, c in count.items(): print(f"{s}: {c['frames'] / 360000:.1f} h | no voice {100 * c['none'] / c['frames']:.1f} %, all three hear voice {100 * c['all3'] / c['frames']:.1f} (pitch known in {100 * c['pitch'] / max(1, c['all3']):.1f} % of it, dropped as far from the reader's median {100 * c['far'] / max(1, c['all3']):.2f}, as half the rate {100 * c['low'] / max(1, c['all3']):.2f}, given twice the methods' value {100 * c['two'] / max(1, c['all3']):.2f}), undecided {100 * c['edge'] / c['frames']:.1f}")


if __name__ == "__main__":
    a = args(); src = sources(a); src = src[:int(a["first"])] if "first" in a else src; dict(voicing=do_voicing, praat=do_praat, vote=do_vote, join=do_join)[a["do"]](a, src)
