"""check_moves.py -- do the movers of the training sound move every formant by what the label says? Three measurements that do not share code or data with the mover's fitted curve.

  python -I check_moves.py --speech=<dir> --more=<dir> --tracks=<dir> --sim=<dir>,<dir> [--n=6 --part=vowels,twins,speech,keep] [--seed=3]

vowels  steady vowels made by Praat's own synthesiser (KlattGrid) with known formants: moved by exchange() against made again with the moved formants, both read by Praat (Burg)
twins   speech rebuilt from known formants (twins.py), n readers per pitch group who were not used for the curve: the formant change whose exact twin is nearest in the network's input, and Praat's reading
speech  real recordings of women and men: Praat's median formants before and after
keep    pitch and tempo changes of remake(): the shift of the weighted reading, which should be 0
"""
import math, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, torch, parselmouth
from parselmouth.praat import call
import pc, sound
from formants import SR, ask_for, best, exchange, smooth
from readers import Readers
from twins import Twin

w4 = np.array((.15, .25, .30, .30)); GROUPS = dict(deep=("M", 60, 98), men=("M", 105, 145), women=("F", 170, 203), high=("F", 212, 270)); np.set_printoptions(precision=2, suppress=True)
# average steady formants of men and women for eight American English vowels (rounded, after Hillenbrand et al. 1995, table V)
VOWELS = dict(M=dict(i=(340, 2320, 3000, 3660), I=(430, 2030, 2680, 3610), E=(580, 1800, 2610, 3680), ae=(590, 1950, 2600, 3620), a=(770, 1330, 2520, 3690), U=(470, 1120, 2430, 3400), u=(380, 1000, 2350, 3360), er=(470, 1380, 1710, 3330)),
              F=dict(i=(440, 2760, 3370, 4350), I=(480, 2360, 3050, 4330), E=(730, 2060, 2950, 4290), ae=(670, 2350, 2970, 4290), a=(940, 1550, 2820, 4300), U=(520, 1220, 2800, 4090), u=(460, 1100, 2730, 4110), er=(520, 1590, 1970, 3910)))
MOVES = [(k, d) for k in range(4) for d in ((-.2, -.08, .08, .2) if k == 0 else (-.1, .1))]


def praat(x, ceil, lo=60, f0=None):
    """Praat's F1-F4 (Burg) in the voiced middle of every 10 ms: ln Hz (4, T), nan where unvoiced"""
    s = parselmouth.Sound(np.asarray(x, float), SR); F = s.to_formant_burg(.01, 5, ceil, .025, 50); p = s.to_pitch_ac(.01, lo, pitch_ceiling=500) if f0 is None else f0; t = np.arange(.05, len(x) / SR - .05, .01); on = np.array([(p.get_value_at_time(q) or 0) > 0 for q in t]); return np.where(on, np.log(np.array([[F.get_value_at_time(k, q) for q in t] for k in (1, 2, 3, 4)])), np.nan), p


def say(name, group, wanted, got, n): print(f"  {name:28s} {group:6s} n {n}: " + "  ".join(f"F{k + 1} {100 * d:+.0f} % -> {100 * np.median(g):+5.1f} [{100 * np.min(g):+.1f} {100 * np.max(g):+.1f}]" for (k, d), g in zip(wanted, got)), flush=True)


def vowels():
    print("steady synthetic vowels (Praat's KlattGrid), eight per sex: change measured by Praat on the moved sound / on the vowel made with the moved formants")
    for sex, lo, hi in (("M", 78, 104), ("M", 108, 145), ("F", 160, 215), ("F", 195, 262)):
        def make(F, name, high):
            g = call("Create KlattGrid", "v", 0, 1.2, 6, 0, 0, 0, 0, 0, 0); call(g, "Add pitch point", 0, lo); call(g, "Add pitch point", 1.2, hi); call(g, "Add voicing amplitude point", 0, 80)
            for k, f in enumerate((*F, 1.3 * high, 1.55 * high)): call(g, "Add oral formant frequency point", k + 1, 0, float(f)); call(g, "Add oral formant bandwidth point", k + 1, 0, (60., 90., 130., 200., 250., 300.)[k])
            x = call(call(g, "To Sound"), "Resample", SR, 50).values[0]; return x / np.sqrt(np.mean(x ** 2)) * .05
        R = {m: [] for m in MOVES}; f0 = torch.full((len(MOVES),), (lo + hi) / 2., device="cuda"); e = torch.zeros(len(MOVES), 4, device="cuda")
        for j, (k, d) in enumerate(MOVES): e[j, k] = d
        for name, F in VOWELS[sex].items():
            ceil = 1.425 * F[3]          # between the fifth and the sixth resonance
            x = torch.tensor(make(F, name, F[3]), dtype=torch.float32, device="cuda")[None]; Fe, We, ok, _ = best(x); Fe, We = smooth(Fe, ok, 3), smooth(We, ok, 5); y = exchange(x.expand(len(MOVES), -1), Fe.expand(len(MOVES), -1, -1), We.expand(len(MOVES), -1, -1), ask_for(e, f0)).cpu().numpy(); base, p = praat(x[0].cpu().numpy(), ceil); base = np.nanmean(base, 1)
            for j, (k, d) in enumerate(MOVES):
                T = np.array(F, float); T[k] *= math.exp(d); a = np.nanmean(praat(y[j], ceil, f0=p)[0], 1) - base; b = np.nanmean(praat(make(T, name, F[3]), ceil, f0=p)[0], 1) - base; R[k, d].append((a[k], b[k], float(np.abs(np.delete(a, k)).max())))
        for k in range(4):
            q = [m for m in MOVES if m[0] == k]; A = np.array([R[m] for m in q])       # moves, vowels, (moved, made, leak)
            print(f"  {'men' if sex == 'M' else 'women'} {lo}-{hi} Hz F{k + 1}: " + "  ".join(f"{100 * d:+.0f} %: {100 * np.median(A[j, :, 0]):+5.1f} / {100 * np.median(A[j, :, 1]):+5.1f}" for j, (_, d) in enumerate(q)) + f" | slope of moved on made {np.sum(A[..., 0] * A[..., 1]) / np.sum(A[..., 1] ** 2):.2f}, largest wrong by {100 * np.abs(A[..., 0] - A[..., 1]).max():.1f} %", flush=True)


def pick(R, n, seed, old=()):
    g = np.random.default_rng(seed); o = []
    for name, (sex, lo, hi) in GROUPS.items(): k = [i for i in range(len(R)) if R.sex[i] == sex and lo <= R.f0[i] < hi and R.share[i] > 0 and R.frames[i] > 3000]; o += [(name, int(i)) for i in g.permutation(k)[:n]]
    return o


def stretch_of(R, i, n, seed, CK):
    """n samples of reader i with a good share of voice, its tracks (holes filled) and pitch"""
    g = np.random.default_rng([seed, i])
    for _ in range(20):
        a = int(g.integers(0, R.frames[i] - n // 160 - 2)); x = R.sound(i, a * 160, n).astype(np.float32); x = x / np.sqrt(np.mean(x ** 2) + 1e-9) * .05; v, f = (q[0].cpu().numpy() for q in CK.voicing(torch.from_numpy(x)[None].cuda()))
        if v.mean() > .45: break
    q = R.track(i, a, n // 160 + 1).astype(np.float32); return x, np.maximum(q[:4], 90), np.maximum(q[4:], 30), v, f


def twins(R, CK, n, seed):
    print("speech rebuilt from known formants: wanted -> achieved % (median [lowest highest] over readers), by the nearest exact twin in the network's input; then Praat's slope of moved on exact"); G = {}
    for name, i in pick(R, n, seed):
        t = Twin(*stretch_of(R, i, 8 * SR, seed, CK)); x = t.sound([[0] * 4], n=8 * SR - 320); N = 5 * SR; F, W, ok, ceil = best(x); F, W = smooth(F, ok, 3), smooth(W, ok, 5); m = MOVES + [("all", .1), ("all", -.1)]; e = torch.tensor([[d * (k == j or k == "all") for j in range(4)] for k, d in m], dtype=torch.float32, device="cuda")
        y = exchange(x.expand(len(m), -1), F.expand(len(m), -1, -1), W.expand(len(m), -1, -1), ask_for(e, torch.full((len(m),), t.pitch, device="cuda")))[:, :N]; y = y * (x[0, :N].pow(2).mean() / y.pow(2).mean(1, keepdim=True)).sqrt(); f = np.array([t.fit(v, q)[0] for v, q in zip(y, e.cpu().numpy())]); c = 5000 if name in ("deep", "men") else 5600
        base, p = praat(x[0, :N].cpu().numpy(), c); true = t.sound(e.cpu().numpy(), n=N).cpu().numpy(); P = np.array([[np.nanmedian(praat(v, c, f0=p)[0] - base, 1) for v in z] for z in (y.cpu().numpy(), true)]); G.setdefault(name, []).append((f, P, t.pitch))
    for name, Q in G.items():
        f = np.array([q[0] for q in Q]); P = np.array([q[1] for q in Q]); own = [[(k, d) for k, d in MOVES if k == j] for j in range(4)]
        for j in range(4): say("one formant alone", name, own[j], [f[:, MOVES.index(m), j] for m in own[j]], len(Q))
        leak = max(abs(np.median(f[:, a, b])) / abs(d) for a, (k, d) in enumerate(MOVES) for b in range(4) if b != k); al = f[:, len(MOVES):]; w = al @ w4; s = [np.sum(P[:, 0, [MOVES.index(m) for m in own[j]], j] * P[:, 1, [MOVES.index(m) for m in own[j]], j]) / np.sum(P[:, 1, [MOVES.index(m) for m in own[j]], j] ** 2) for j in range(4)]
        label = np.array([[(f[r, a] - np.array([d * (j == k) for j in range(4)])) @ w4 for a, (k, d) in enumerate(MOVES)] for r in range(len(Q))]); print(f"  {name}: median pitch {np.median([q[2] for q in Q]):.0f} Hz | all four +/-10 %: weighted {100 * np.median(w[:, 0]):+.1f} {100 * np.median(w[:, 1]):+.1f} | largest median leak {leak:.2f} of the move | label error SD {100 * label.std():.2f} %, worst {100 * np.abs(label).max():.1f} % | Praat, moved on exact, F1-F4: " + " ".join(f"{v:.2f}" for v in s), flush=True)


def speech(R, CK, n, seed):
    print("real recordings, Praat's median formants after - before in % (median over readers; nothing but Praat's own errors separates it from the wanted move)")
    for name in GROUPS:
        D = []
        for g, i in pick(R, 2 * n, seed + 1):
            if g != name: continue
            x, F, W, v, f = stretch_of(R, i, 8 * SR, seed, CK); T = lambda q: torch.tensor(q, device="cuda")[None].expand(len(MOVES), *q.shape); e = torch.tensor([[d * (k == j) for j in range(4)] for k, d in MOVES], dtype=torch.float32, device="cuda"); y = exchange(T(x), T(F), T(W), ask_for(e, torch.full((len(MOVES),), float(np.median(f[v > 0])), device="cuda"))).cpu().numpy()
            c = 5000 if name in ("deep", "men") else 5600; base, p = praat(x, c); D.append([np.nanmedian(praat(z, c, f0=p)[0] - base, 1)[k] for z, (k, d) in zip(y, MOVES)])
        D = np.array(D); print(f"  {name:6s} n {len(D)}: " + " | ".join(f"F{j + 1} " + " ".join(f"{100 * d:+.0f} -> {100 * np.median(D[:, a]):+.1f}" for a, (k, d) in enumerate(MOVES) if k == j) for j in range(4)), flush=True)


def keep(R, CK, n, seed):
    print("remake(): pitch and tempo changed, formants kept: shift of the weighted reading in % (mean, worst reader), and of F1-F4"); CH = [(-.75, 0), (-.35, 0), (.35, 0), (.8, 0), (0, -.38), (0, .38), (-.6, .3), (.6, -.3)]; O = {}
    for name, i in pick(R, n, seed + 2):
        t = Twin(*stretch_of(R, i, 9 * SR, seed, CK)); x = t.sound([[0] * 4], n=9 * SR - 320); N = 5 * SR
        for r, c in CH: q = float(np.clip(r, math.log(62 / t.pitch), math.log(400 / t.pitch))); z = sound.remake(x, torch.tensor([math.exp(q)], device="cuda"), torch.tensor([math.exp(c)], device="cuda"), N)[0]; true = t.sound([[0] * 4], q, c, N)[0]; z = z * (true.pow(2).mean() / z.pow(2).mean()).sqrt(); O.setdefault((r, c), []).append((name, t.fit(z, [0] * 4, q, c)[0]))
    for k, Q in O.items(): f = np.array([q[1] for q in Q]); w = 100 * f @ w4; print(f"  pitch {k[0]:+.2f} tempo {k[1]:+.2f}: {w.mean():+.1f}, worst {w[np.abs(w).argmax()]:+.1f} (n {len(w)}) | F1-F4 " + " ".join(f"{v:+.1f}" for v in 100 * f.mean(0)) + " | men " + f"{np.mean([v for v, q in zip(w, Q) if q[0] in ('deep', 'men')]):+.1f} women {np.mean([v for v, q in zip(w, Q) if q[0] in ('women', 'high')]):+.1f}", flush=True)


if __name__ == "__main__":
    a = pc.args(); pc.priority("idle"); torch.set_num_threads(1); torch.cuda.set_per_process_memory_fraction(3 / 24); part = a.get("part", "vowels,twins,speech,keep").split(","); n, seed = int(a.get("n", 6)), int(a.get("seed", 3)); t0 = time.time()
    if "vowels" in part: vowels(); print(f"({time.time() - t0:.0f} s)")
    if set(part) - {"vowels"}:
        CK = sound.simulators(a["sim"])[0]; R = Readers(a["speech"], a["more"], a["tracks"])
        for name, f in (("twins", twins), ("speech", speech), ("keep", keep)):
            if name in part: f(R, CK, n, seed); print(f"({time.time() - t0:.0f} s)", flush=True)
