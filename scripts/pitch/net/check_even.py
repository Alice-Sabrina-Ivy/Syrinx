"""check_even.py -- does the sound of even.py do what amendments 9 and 12 of the plan ask of it? The checks before a network is trained on it. Without --family the six of amendment 9; with it the five of amendment 12, on shards of one family
(--beats --left, after mix_shards.py --weigh): 1 with --stems, 2-4 with --shards, 5 with --pictures.
  python -I check_even.py --shards=<dir made with --even --beats --left> [--old=<the final run's shards> --mix=1070:1600]            checks 2, 4, 5 and tables of what was drawn
  python -I check_even.py --shards=<dir> --family=held | leaps | wide | turns | triple                                              amendment 12: checks 2 (held, leaps), 3 (all pairs), 4 (leaps)
                             [--chance=20]                                                                                          check 3 with the halves of each pair changed at random, so many times: what chance gives
  python -I check_even.py --whole=<the folder of a training>                                                                        all shards of a mix: complete and finite, loss weights by kind, check 5 of amendment 9, and check 4 over every family
  python -I check_even.py --stems=6 <every argument of gen.py>                                                                      checks 1 and 3, on clips made again with their parts kept; with --even=<family> check 1 of amendment 12
  python -I check_even.py --shards=<dir> --pictures=<png prefix> [--n=20 --ms=140 --seed=1]                                         check 6: twins one above the other, labels drawn on the sound
beats of a shard: clip, time (s), strength, what (0 first pulse, 1 second pulse, 2 pulse of ordinary voice, 3 opening)."""
import glob, json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from common import *
from check_gen import read, shards

T = 801; TT = np.arange(T) * .01; pct = lambda v, q=(5, 25, 50, 75, 95): " ".join(f"{x:.3g}" for x in np.percentile(v, q)) if len(v) else "-"


def evenness(t, span=4):
    """per 10 ms: the median change |ln| from one cycle to the next among the `span` cycles on each side (cycles over 45 ms break it); NaN where there are under three"""
    o = np.full(T, np.nan)
    if len(t) < 5: return o
    D = np.diff(t); L = np.abs(np.diff(np.log(D))); L[(D[1:] > .045) | (D[:-1] > .045)] = np.nan; k = np.searchsorted(t, TT, side="right") - 1; w = np.lib.stride_tricks.sliding_window_view(np.r_[np.full(span, np.nan), L, np.full(span + 1, np.nan)], 2 * span); ok = (k >= 0) & (k < len(D)); ok[ok] = D[k[ok]] < .045
    m = np.sort(w, 1); n = (~np.isnan(w)).sum(1); j = np.arange(len(m)); med = np.where(n >= 3, .5 * (m[j, np.maximum(n - 1, 0) // 2] + m[j, np.maximum(n, 1) // 2]), np.nan); o[ok] = med[k[ok]]
    return o


def firsts(b, i):
    """times of the strong pulses of clip i: in ordinary voice every second one, so that the double cycle goes on through all states"""
    q = b[b[:, 0] == i]; return np.sort(q[(q[:, 3] == 0), 1]), np.sort(q[q[:, 3] == 1, 1])


def auc(p, y): r = np.argsort(np.argsort(p)); n = y.sum(); return (r[y > 0].sum() - n * (n - 1) / 2) / max(1, n * (len(y) - n))


def judge(X, y, group, rounds=5, seed=0):
    """AUC of a small network (two layers) trained on other pairs, five parts"""
    import torch; torch.manual_seed(seed); X = (X - X.mean(0)) / (X.std(0) + 1e-9); part = np.random.default_rng(seed).permutation(group.max() + 1)[group] % rounds; p = np.zeros(len(y))
    for k in range(rounds):
        a, b = part != k, part == k; m = torch.nn.Sequential(torch.nn.Linear(X.shape[1], 32), torch.nn.ReLU(), torch.nn.Linear(32, 1)); o = torch.optim.AdamW(m.parameters(), 3e-3, weight_decay=1e-2); xa, ya = torch.tensor(X[a], dtype=torch.float32), torch.tensor(y[a], dtype=torch.float32)
        for _ in range(300): l = torch.nn.functional.binary_cross_entropy_with_logits(m(xa)[:, 0], ya); o.zero_grad(); l.backward(); o.step()
        p[b] = m(torch.tensor(X[b], dtype=torch.float32))[:, 0].detach().numpy()
    return auc(p, y)


def known(x, z, meta):
    """what a judge may know about each half of a pair: first pulses (rate, jitter, shimmer), length, and all that was drawn after the voice was made. -> rows, with the second pulses or without"""
    b = z["beats"]; X, y = [], []
    for j, m in enumerate(meta):
        if m["type"] != "twin": continue
        q = b[(b[:, 0] == j) & (b[:, 3] == 0)]; t = q[:, 1]; D = np.diff(t); D = D[D < .045]; v = z["cycle"][j] > 0; w = x[j].astype(float); q5 = np.sqrt((w[:N8].reshape(-1, 320) ** 2).mean(1)); soft = m.get("soft", [0, -30, 0])
        X.append([np.log(np.median(D)) if len(D) else 0, np.log(np.median(np.abs(np.diff(np.log(D)))) + 1e-4) if len(D) > 4 else 0, np.log(q[:, 2] + 1e-6).std() if len(q) > 4 else 0, v.sum(), len(t), np.log(q5.max() + 1), np.log(np.percentile(q5, 5) + 1), m.get("snr", 60), m.get("hum_db", 60), m.get("damage", 0), m.get("dead", 0), *soft, m.get("babble", 60), m.get("talker", 60), "noise" in m, m.get("music_db", 60)]); y.append(j % 2 == 0)
    return X, y


def slow_even(z, meta, lim=.02):
    """frames with pitch weight whose strong pulses come evenly: (doubled, one closure per strong pulse) at 38-65 and at 65-130 a second; the same by what the loss counts (pitch weight, kinds 2-4 by 1.5): o[1]"""
    o = np.zeros((2, 2, 2)); f, kd, wv, wp = z["cycle"], z["kind"], z["wv"], z["wp"]
    if "beats" in z and z["beats"].shape[1] == 4:          # even.py's; creak.py's have three columns
        for i, m in enumerate(meta):
            if m["type"] in ("real", "triple"): continue
            q = z["beats"]; q = q[q[:, 0] == i]; e = evenness(np.sort(q[(q[:, 3] == 0) | (q[:, 3] == 2), 1])) if (q[:, 3] == 2).any() and not (q[:, 3] == 0).any() else evenness(np.sort(q[q[:, 3] == 0, 1])); two = kd[i] == 2; one = (kd[i] == 3) | ((kd[i] == 1) & (m["type"] in ("deep", "single"))); s = np.where(two, f[i] / 2, f[i])
            for b, (lo, hi) in enumerate(((38, 65), (65, 130))): k = (s >= lo) & (s < hi) & (e < lim) & (wp[i] > 0); w = wp[i] * np.where((kd[i] >= 2) & (kd[i] <= 4), 1.5, 1); o[:, b] += [[(k & two).sum(), (k & one).sum()], [w[k & two].sum(), w[k & one].sum()]]
        return o, np.zeros((2, 2))
    even = (z["irr"] < 1.18 * lim); one = ((kd == 1) | (kd == 3)) & even; rec = np.zeros((2, 2)); w = wp * np.where((kd >= 2) & (kd <= 4), 1.5, 1); held = np.where(kd == 5, .84, .60)       # recorded voice and held notes: 60 and 84 % of their cycles at 38-65 a second are this even (measured on the sound: 9,037 and 5,968 cycles). Old shards: roughness = the mean change, 1.18 x the median; their doubled voice is never this even (amendment 9)
    for b, (lo, hi) in enumerate(((38, 65), (65, 130))): k = (f >= lo) & (f < hi) & (wp > 0); o[:, b, 1] += [(k & one).sum(), w[k & one].sum()]; r = held * (k & ((kd == 0) | (kd == 5))); rec[:, b] += [r.sum(), (r * w).sum()]
    return o, rec


def drops(z, meta):
    """what the pitch label says after the strong pulses' rate has fallen by an octave inside a voiced run. Two sorts of drop: the change from ordinary into doubled voice, in the halves of pairs with the second pulses (doubled) and
    without (the note leaps down; slow voice counts with these); and the leaps down of single notes. -> [(sort, seconds the lower rate lasts, loss weight that says doubled, all loss weight), ..] over the first .5 s and over the whole of it, up to the next change or pause"""
    o = []
    for i, m in enumerate(meta):
        if m["type"] not in ("twin", "single"): continue
        q = [(t, s != "ordinary") for t, s in m["states"]] if m["type"] == "twin" else [(t, s == "low") for t, s in m.get("leaps", [])]; f, kd = z["cycle"][i], z["kind"][i]; w = z["wp"][i] * np.where((kd >= 2) & (kd <= 4), 1.5, 1.0)
        for n in range(1, len(q)):
            if not q[n][1] or q[n - 1][1]: continue
            a = int(np.ceil(q[n][0] * 100)); b = next((int(t * 100) for t, low in q[n + 1:] if not low), T); r = np.flatnonzero(f[a:b] <= 0); b = a + int(r[0]) if len(r) else b
            if a < 8 or b - a < 8 or (f[a - 8:a] <= 0).any(): continue
            o.append(("pair " + m["half"] if m["type"] == "twin" else "single", (b - a) * .01, *(float(w[a:e][k].sum()) for e in (min(b, a + 50), b) for k in (kd[a:e] == 2, slice(None)))))
    return o


def tables(a):
    P = shards(a["shards"], int(a.get("n", 10 ** 6))); E = {k: [] for k in ("with", "without", "slow", "deep", "notes", "single", "triple")}; fam = a.get("family"); fall = []; X, y, G = [], [], []; pair = 0; C = {}; new = np.zeros((2, 2, 2)); W = {}; S = {k: [] for k in ("f men", "f women", "strength", "colour", "off", "audible", "jitter", "uneven", "tremor", "opening", "stretch")}; states = {}; share = {}
    for p in P:
        x, z, meta = read(p); z = {k: z[k] for k in z.files}; b = z["beats"]; new += slow_even(z, meta)[0]; fall += drops(z, meta) if fam == "leaps" else []
        for i, m in enumerate(meta):
            f, wp, kd, wv, irr = (z[k][i] for k in ("cycle", "wp", "kind", "wv", "irr")); C[m["type"]] = C.get(m["type"], 0) + 1
            if m["type"] == "real": u = share.setdefault("real", np.zeros(4)); u += [(kd == q).sum() for q in range(4)]; continue
            ev = evenness(firsts(b, i)[0]); key = m["half"] if m["type"] == "twin" else m["type"]; d = kd == (2 if key in ("with", "notes", "triple") else 1 if key in ("deep", "single") else 3); E[key].append(ev[d & ~np.isnan(ev)]); u = W.setdefault(key, np.zeros(4)); u += [d.sum(), (d & (wp > 0)).sum(), wp[d].sum(), (wv[d] > 0).sum()]
            if m["type"] != "twin" or m["half"] == "with":
                S["f " + ("men" if m["sex"] == "M" else "women")] += [m["f"]] if m["type"] in ("twin", "notes", "triple") else []; S.setdefault("f single " + ("men" if m["sex"] == "M" else "women"), []).extend([m["f"]] if m["type"] == "single" else []); S["strength"] += [q for g in m["g"] for q in g]; S["colour"] += m["colour"]; S["off"] += [abs(q) for q in m["off"]]; S["audible"] += [q for q in m["audible"] if q is not None]; S["jitter"] += m["jit"]; S["uneven"] += [m["uneven"]] if m["type"] in ("twin", "deep") else []; S["tremor"] += [m["tremor"]] if m["type"] in ("twin", "deep") else []; S["opening"] += [m["opening"]] if m["opening"] else []
                t = [q[0] for q in m["states"]] + [8.0]; [states.__setitem__((a_[1], b_[1]), states.get((a_[1], b_[1]), 0) + 1) for a_, b_ in zip(m["states"], m["states"][1:])] if m["type"] == "twin" else None; S["stretch"] += [t[n + 1] - t[n] for n, q in enumerate(m["states"]) if q[1] in ("clear", "hard", "doubled")] if m["type"] == "twin" else []
        u, v = known(x, z, meta); X += u; y += v; G += [pair + k // 2 for k in range(len(v))]; pair += len(v) // 2
    ev = {k: np.concatenate(v) if v else np.zeros(0) for k, v in E.items()}; print(len(P), "shards;", C); print("frames of the kind a clip is made for: all, with pitch weight, sum of the weights, with voice weight:", {k: [int(q) for q in v] for k, v in W.items()}); print("real speech, frames silent or ordinary / doubled / slow:", [int(q) for q in share.get("real", [0] * 4)][0::2] + [int(share.get("real", [0] * 4)[3])])
    for k, v in S.items(): print(f"  {k:10s} n {len(v):5d}  5/25/50/75/95 %: {pct([abs(q) for q in v] if k == 'off' else v)}" + (f"  ({100 * np.mean(np.array(v) == 0):.0f} % are 0)" if k in ("off", "colour", "uneven", "tremor") else ""))
    print("  changes of state:", {f"{p} > {q}": n for (p, q), n in sorted(states.items())}); print("change of the double cycle (or slow, deep cycle), %, 5/25/50/75/95 %:"); [print(f"  {k:8s} n {len(v):6d}  {pct(100 * v)}") for k, v in ev.items()]; ok2 = np.mean(np.r_[ev["with"], ev["notes"]] < .015) if fam != "triple" else 0
    if fam:
        if fam in ("held", "leaps"): print(f"CHECK 2: {100 * ok2:.0f} % of the doubled frames under 1.5 % (at least 50; n {len(ev['with'])}) ->", "ok" if ok2 >= .5 else "FAILED")
        if len(y): X, y, G = np.array(X, float), np.array(y, int), np.array(G); A = [judge(X, y, G, seed=s) for s in range(3)]; print(f"CHECK 3: AUC {np.mean(A):.3f} ({', '.join(f'{q:.3f}' for q in A)}; at most .55), {len(y) // 2} pairs ->", "ok" if np.mean(A) <= .55 else "FAILED"); print("  each number alone:", " ".join(f"{max(auc(X[:, k], y), 1 - auc(X[:, k], y)):.2f}" for k in range(X.shape[1])))
        if len(y) and "chance" in a: r = np.random.default_rng(0); C = [np.mean([judge(X, y ^ r.integers(0, 2, G.max() + 1)[G], G, seed=s) for s in range(3)]) for _ in range(int(a["chance"]))]; print(f"  chance alone (the halves of each pair changed at random, {len(C)} times): {np.mean(C):.3f}, {min(C):.3f} to {max(C):.3f}")
        if fam == "leaps":
            V = np.array([q[1:] for q in fall]); who = np.array([q[0] for q in fall]); share = lambda k, c: 100 * V[k, c].sum() / max(1e-9, V[k, c + 1].sum()); two = who != "single"
            for nm, k in [(q, who == q) for q in ("pair with", "pair without", "single")] + [("all pairs", two), ("all", two | True)]: print(f"  drops by an octave, {nm:12s} n {k.sum():5d}, the lower rate lasts {np.median(V[k, 0]):.2f} s; loss weight that says doubled: first .5 s {share(k, 1):.0f} % of {V[k, 2].sum():.0f}, all of it {share(k, 3):.0f} % of {V[k, 4].sum():.0f}")
            v = share(two | True, 3), share(two | True, 1); print(f"CHECK 4: after a drop {v[0]:.0f} % of the weight says doubled, in the first .5 s {v[1]:.0f} % (35-65) ->", "ok" if all(35 <= q <= 65 for q in v) else "FAILED")
        return
    print(f"CHECK 2: {100 * ok2:.0f} % of the doubled frames under 1.5 % (at least 50) ->", "ok" if ok2 >= .5 else "FAILED"); X, y, G = np.array(X, float), np.array(y, int), np.array(G); A = [judge(X, y, G, seed=s) for s in range(3)]; print(f"CHECK 4: AUC {np.mean(A):.3f} ({', '.join(f'{q:.3f}' for q in A)}; at most .55), {len(y) // 2} pairs ->", "ok" if np.mean(A) <= .55 else "FAILED"); print("  each number alone:", " ".join(f"{max(auc(X[:, k], y), 1 - auc(X[:, k], y)):.2f}" for k in range(X.shape[1])))
    if "old" in a:
        n1, n0 = map(int, a.get("mix", "1070:1600").split(":")); Q = sorted(glob.glob(a["old"] + "/*.lab.npz")); Q = [Q[i] for i in np.round(np.linspace(0, len(Q) - 1, n0)).astype(int)]; Q = Q[::max(1, n0 // int(a.get("read", 160)))]; o, rec = np.zeros((2, 2, 2)), np.zeros((2, 2))
        for p in Q: z = np.load(p); u, v = slow_even(z, None); o += u; rec += v
        k1, k0 = n1 / len(P), n0 / len(Q); print("CHECK 5: frames whose strong pulses come evenly (< 2 %), in the mix of", n1, "new and", n0, "old shards")
        for h, b, nm in ((h, b, nm) for h in (0, 1) for b, nm in enumerate(("38-65", "65-130"))): d, s1, s0, s2 = new[h, b, 0] * k1, new[h, b, 1] * k1, o[h, b, 1] * k0, rec[h, b] * k0; print("  by loss weight (reported):" if h else "", end=""); print(f"  {nm} a second: doubled {d:.0f}, not doubled: new {s1:.0f}, old simulated {s0:.0f}, old recorded voice and held notes {s2:.0f} -> {100 * d / (d + s1 + s0):.0f} % doubled among the simulated, {100 * d / (d + s1 + s0 + s2):.0f} % among all" + ("" if b or h else "  (35-65) -> " + ("ok" if .35 <= d / (d + s1 + s0) <= .65 and .35 <= d / (d + s1 + s0 + s2) <= .65 else "FAILED")))


def whole(a):
    P = shards(a["whole"], 10 ** 6); bad = 0; W = np.zeros(6); e = np.zeros((2, 2, 2)); rec = np.zeros((2, 2)); D = {}; C = {}; factors = (1.0, 1.4, 2.0)
    for p in P:
        z = np.load(p); z = {k: z[k] for k in z.files}; m = json.loads(str(z["meta"])); bad += os.path.getsize(p[:-8] + ".wav.npy") != 8192128 or not all(np.isfinite(z[k]).all() for k in ("cycle", "wp", "wv", "irr")); u, v = slow_even(z, m); e += u; rec += v; kd = z["kind"]; w = z["wp"] * np.where((kd >= 2) & (kd <= 4), 1.5, 1.0); W += [w[kd == k].sum() for k in range(6)]
        for q in m: k = q["type"] + ("/" + q["none"] if "none" in q else ""); C[k] = C.get(k, 0) + 1
        if "beats" not in z or z["beats"].shape[1] != 4: continue
        for f in factors: y = dict(z, wp=np.where(kd == 2, f * np.minimum(1, 2 * z["wp"].astype(float)), z["wp"])) if f > 1 else z; [D.setdefault((f, "single" if q[0] == "single" else "pair"), []).append(q[1:]) for q in drops(y, m)]
    print(f"{len(P)} shards, {len(P) * 32 * 8 / 3600:.1f} hours, broken: {bad};", dict(sorted(C.items(), key=lambda q: -q[1]))); print("loss weight by kind, millions of frames: recorded %.2f, one pulse %.2f, doubled and triple %.2f, slow %.2f, pairs of pulses %.2f, held %.2f" % tuple(W / 1e6))
    for h, nm in ((0, "frames"), (1, "loss weight")):
        for b, r in enumerate(("38-65", "65-130")): d, o = e[h, b]; print(f"  even strong pulses (< 2 %) at {r} a second, {nm}: doubled {d:.0f}, one pulse a cycle {o:.0f}, recorded voice and held notes {rec[h, b]:.0f} -> {100 * d / (d + o):.0f} % doubled among the simulated, {100 * d / (d + o + rec[h, b]):.0f} % among all")
    for f in factors:
        v = {k: np.array(D[f, k]).sum(0) for k in ("pair", "single") if (f, k) in D}; s = sum(v.values()); print(f"  doubled voice x {f:g}: after a drop of the strong pulses by an octave (n {sum(len(D[f, k]) for k in v)}) the loss weight says doubled in {100 * s[1] / s[2]:.0f} % (first .5 s), {100 * s[3] / s[4]:.0f} % (all of it); in pairs alone {100 * v['pair'][1] / v['pair'][2]:.0f}, {100 * v['pair'][3] / v['pair'][4]:.0f} %")


N8 = 128000


def residual(x, order=18, n=480, h=80):
    """linear prediction by itself (30 ms every 5 ms), not the maker's: what excites the tract"""
    import torch; x = torch.nn.functional.pad(x, (n // 2 + order, n)); w = torch.hann_window(n, device=x.device); F_ = x.unfold(0, n + order, h); s = F_[:, order:] * w; R = torch.fft.irfft(torch.fft.rfft(s, 1024).abs() ** 2, 1024)[:, :order + 1].double(); R[:, 0] = R[:, 0] * 1.0005 + 1e-9; A = torch.zeros_like(R); A[:, 0] = 1; e = R[:, 0].clone()
    for i in range(1, order + 1): k = -(A[:, :i] * R[:, 1:i + 1].flip(1)).sum(1) / e; A[:, 1:i + 1] = A[:, 1:i + 1] + k[:, None] * A[:, :i].flip(1); e = e * (1 - k * k)
    r = (F_.unfold(1, order + 1, 1).flip(2) * A[:, None].float()).sum(2) * w; L = (len(r) - 1) * h + n; return torch.nn.functional.fold(r.T[None], (1, L), (1, n), stride=(1, h))[0, 0, 0][n // 2:]


def stems(a):
    import torch; from gen import Maker
    s = Maker(dict(a, beats="1"), a.get("dev", "cuda")); n = int(a["stems"]); off = {0: [], 1: [], "dull": []}; diff = {"M": [], "F": []}; cnt = []; fc = 100 * 2 ** (np.arange(0, 18) / 3); rates = {"with": [], "without": []}
    fam = a.get("even", "1") not in ("1", "high")
    for k in range(n if fam else 2 * n):         # the first half as it is trained on; the second with the pulses at the reader's own rate, so that their partials lie where the reader's do
        s.ev.own = k >= n; s.ev.stems = []; w, lab, meta = s.batch(int(a.get("seed", 109)) * 1000000 + int(a.get("first", 0)) + k); q = s.ev.stems[0]; b = lab["beats"]
        for m, i in enumerate(q["clips"]):
            p = q["plans"][i]; v = p["v"]
            if s.ev.own != (p["k"] == "twin" and not p["seconds"]) and s.ev.own: continue
            # 1: the residual of the sound (above 1 kHz, so that the smooth part of the pulse does not count) peaks where the label's closures are
            e = np.zeros(N8) if s.ev.own else residual(q["one"][m] + q["two"][m]); f = torch.fft.rfftfreq(len(e) * 2, 1 / SR, device=w.device); e = e if s.ev.own else torch.fft.irfft(torch.fft.rfft(e, 2 * len(e)) * (f > 1000), 2 * len(e))[:len(e)].abs().cpu().numpy(); e = np.convolve(e, [.25, .5, .25], "same"); u = b[b[:, 0] == i] if not s.ev.own else b[:0]
            for what in (0, 1):
                dull = {n_: w_["shape"]["fc"] > 0 for n_, w_ in enumerate(p["Q"]) if "shape" in w_}; starts = np.array([w_["at"] for w_ in p["Q"]])
                for _, t, am, z in u[(u[:, 3] == what) & (u[:, 1] > .1) & (u[:, 1] < 7.9)][::7]:
                    c = int(round(t * SR)); g = e[c - 24:c + 25]; j = int(np.argmax(g)); top = g[j]
                    if top < 1e-6: continue
                    y0, y1, y2 = e[c - 24 + j - 1:c - 24 + j + 2]; d = .5 * (y0 - y2) / (y0 - 2 * y1 + y2 - 1e-12); ms = (c - 24 + j + d) / SR * 1000 - t * 1000; off["dull" if what and dull.get(max(0, int(np.searchsorted(starts, t, side="right")) - 1)) else what].append(ms)
            if p["k"] in ("twin", "notes", "single", "triple") and not s.ev.own:      # the label's rate against closures counted one by one
                h = p["k"] if p["k"] in ("single", "triple") else "with" if p["seconds"] else "without"; rates.setdefault(h, []); two = lab["kind"][i] == dict(single=1, without=3).get(h, 2)
                for x0, x1 in np.flatnonzero(np.diff(np.r_[0, two.astype(int), 0])).reshape(-1, 2):
                    if x1 - x0 < 20 or p["near"][x0:x1].any(): continue
                    t = np.sort(u[(u[:, 3] < 2) & (u[:, 1] >= x0 * .01) & (u[:, 1] < (x1 - 1) * .01), 1])
                    if len(t) > 5: rates[h].append(np.log2(lab["cycle"][i][x0 + 3:x1 - 3].mean() / ((len(t) - 1) / (t[-1] - t[0]))) * 1200) if lab["cycle"][i][x0:x1].min() > 0 else None
            # 3: long-term spectrum in third octaves, voiced moments, first pulses against the reader
            if s.ev.own:
                V = torch.tensor(np.repeat(v[:-1], 160).astype(np.float32), device=w.device); K = 4096; S = [(torch.stft(z, K, 1024, K, torch.hann_window(K, device=w.device), return_complex=True).abs() ** 2).mul(torch.nn.functional.avg_pool1d(torch.nn.functional.pad(V[None, None], (K // 2, K // 2)), K, 1024)[0, 0][None, :] > .9).sum(1).cpu().numpy() for z in (q["one"][m], q["x"][m])]
                hz = np.arange(K // 2 + 1) * SR / K; D = np.array([10 * np.log10((S[0][(hz >= c / 2 ** (1 / 6)) & (hz < c * 2 ** (1 / 6))].sum() + 1e-9) / (S[1][(hz >= c / 2 ** (1 / 6)) & (hz < c * 2 ** (1 / 6))].sum() + 1e-9)) for c in fc]); own = meta[i]["usual"] * meta[i]["ratio"]        # under its own rate a voice has no partial to compare with
               
                if S[0].sum() > 0: D = np.where(fc >= max(100, own), D, np.nan); diff["M" if p["meta"]["sex"] == "M" else "F"].append(D - np.nanmean(D))
    for k, nm in ((0, "first pulses"), (1, "second pulses, as sharp as the first"), ("dull", "second pulses, duller (their low pass delays them by itself)")): v = np.array(off[k]); print(f"  {nm}: n {len(v)}, offset in ms 5/25/50/75/95 % {pct(v)}; within .3 ms {100 * np.mean(np.abs(v) < .3):.0f} %")
    v = np.array(off[0] + off[1]); need = .95 if fam else .9; print("  label's rate against counted closures, cents 5/25/50/75/95 %:", {k: (len(q), pct(q)) for k, q in rates.items()}); print(f"CHECK 1: median offset {np.median(v):.3f} ms, {100 * np.mean(np.abs(v) < .3):.1f} % within .3 ms ->", "ok" if abs(np.median(v)) < .3 and np.mean(np.abs(v) < .3) > need else "FAILED"); worst = 0
    if fam: return
    for k, v in diff.items(): v = np.array(v); m = np.nanmean(v, 0) if len(v) else np.zeros(18); c = np.sum(~np.isnan(v), 0); m = np.where(c >= 10, m, np.nan); worst = max(worst, np.nanmax(np.abs(m))); print(f"  {k} n {len(v)}: first pulses - reader, dB:", " ".join(f"{int(round(h))}:{x:+.1f}" for h, x in zip(fc, m))); print("     single clips, |dB| 50 / 90 % over all bands:", pct(np.abs(v[~np.isnan(v)]), (50, 90)))
    print(f"CHECK 3: largest mean difference {worst:.1f} dB (at most 3) ->", "ok" if worst <= 3 else "FAILED")


def z_changes(m): return [tuple(q) for q in m.get("leaps") or m["states"]][1:]


def pictures(a):
    import matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
    r = np.random.default_rng(int(a.get("seed", 1))); P = shards(a["shards"], 10 ** 6); ms = float(a.get("ms", 140)) / 1000; n = int(a.get("n", 20)); L = []; types = a.get("types", "twin,twin,twin,notes,slow,deep").split(",")
    while len(L) < n:
        p = P[r.integers(len(P))]; x, z, meta = read(p); w = types[len(L) % len(types)]; i = int(r.choice([k for k, m in enumerate(meta) if m["type"] == w and (w != "twin" or k % 2 == 0)])); f, wp, kd = z["cycle"][i], z["wp"][i], z["kind"][i]; k = np.flatnonzero((kd == {"twin": 2, "notes": 2, "slow": 3, "deep": 1, "real": 2, "single": 1, "triple": 2}[w]) & (wp > .3)); k = k[(k > 15) & (k < 780)]; near = [q for q in k if (np.abs(k - q) < 7).sum() > 11]
        if near: c = float(r.choice(near)) * .01; c = next((t for t in r.permutation([t for t, _ in z_changes(meta[i])]) if .1 < t < 7.8 and np.abs(k - 100 * t).min() < 3), c) if "changes" in a else c; L += [(p, i, c)] + ([(p, i + 1, c)] if w == "twin" else [])
    for page in range(0, len(L), 10):
        q = L[page:page + 10]; fig, ax = plt.subplots(len(q), 1, figsize=(16, 1.75 * len(q)), squeeze=False)
        for (p, i, c), h in zip(q, ax[:, 0]):
            x, z, meta = read(p); m = meta[i]; y = x[i].astype(float) / 32768; s, e = int((c - ms / 2) * SR), int((c + ms / 2) * SR); t = np.arange(s, e) / SR; v = y[s:e]; h.plot(t, v / np.abs(v).max(), lw=.7, color="k"); f, wp, kd = z["cycle"][i], z["wp"][i], z["kind"][i]; k = int(round(c * 100))
            if "beats" in z: b = z["beats"]; b = b[(b[:, 0] == i) & (b[:, 1] > s / SR) & (b[:, 1] < e / SR)]; [h.axvline(q_[1], color=("tab:blue", "tab:red", "tab:green", "tab:gray")[int(q_[3])], lw=.9, ls=":" if q_[3] == 3 else "-", alpha=.7) for q_ in b]
            g = np.arange(int(np.ceil(s / 160)), e // 160 + 1); g = g[g < T]; o = h.twinx(); o.plot(g * .01, np.where(f[g] > 0, f[g], np.nan), "o", ms=2.5, color="tab:orange"); o.set_ylim(0, 300); o.tick_params(labelsize=6); h.set_xlim(s / SR, e / SR); h.set_yticks([]); h.tick_params(labelsize=6); info = " ".join(f"{u}={m[u]}" for u in ("g", "colour", "off", "opening", "uneven", "tremor", "soft", "snr", "hum_db", "damage", "mic") if m.get(u))
            h.set_title(f"{os.path.basename(p)[:5]}:{i} {m['type']} {m.get('half') or ''} {m.get('sex') or ''} | label {f[k]:.0f} Hz, weight {wp[k]:.2f}, kind {kd[k]} | audible {(m.get('audible') or [None] * 8)[min(7, int(c))]} | {info}"[:230], fontsize=7.5, loc="left", pad=2)
        fig.tight_layout(pad=.4); out = f"{a['pictures']}{page // 10}.png"; fig.savefig(out, dpi=80); plt.close(fig); print(out, [(os.path.basename(p)[:5], i, round(c, 2)) for p, i, c in q])


if __name__ == "__main__": a = args(); polite(2, below=True); (stems if "stems" in a else whole if "whole" in a else pictures if "pictures" in a else tables)(a)
