"""measure.py - the slow swings under a changed voice, the voice's own lowest part, harmonics to noise and UTMOS of every pair old / new that count.mjs has made.

  python measure.py pairs --in=<folder> [--out=made] [--part=0/1]        -> measured-<out>-<part>.json
  python measure.py utmos --in=<folder> [--out=made] --judge=<folder with utmos_net.py: score([(sound, rate), ..], device)>     -> utmos-<out>.json
  python measure.py table --in=<folder> [--out=made]                     the limits of the plan, row by row

heard: the second loudest .2 s of swings, dB over the threshold of hearing (ISO 389-7) with the sentence at 0 LUFS, so + 65 for normal talk. A third octave counts only where it holds 6 dB more than in the recording.
  plain   third octaves from 20 to 63 Hz, those under .45 of the middle pitch asked for (how the fault was first counted)
  near    from 20 to 125 Hz, under half the rate of the slowest pulse of that moment: more of a high voice, and nothing that may be the voice itself
  buds, phone   `near` through small open earphones (second-order high-pass at 120 Hz) and a phone's loudspeaker (700 Hz; most fall off faster), the sentence as loud as before behind them
low: the voice's lowest partial, new less old, dB, over the whole sentence, loud moments counting as much as they are loud: the sound wound back by the count of the pulses as they were set down, four periods at a time. least: the worst single pulse of the loud ones (20 dB)
low2: the same without knowing the pulses, at the pitch that Praat reads in the old sound (40 to 600 Hz). under: s at which that lies a fifth or more under the pulses; low3: low2 there
hnr: harmonics to noise (Praat, cross-correlation), middle of the changes every 10 ms inside the voice, dB"""
import glob, json, os, sys, numpy as np
from scipy.signal import butter, sosfilt
try: import ctypes; ctypes.windll.kernel32.SetPriorityClass(ctypes.windll.kernel32.GetCurrentProcess(), 0x40)
except Exception: pass
WHAT = sys.argv[1]; A = dict((a[2:].split("=", 1) + [""])[:2] for a in sys.argv[2:]); IN = A["in"]; OUT = A.get("out", "made"); R = 48000; W, H = 9600, 2400
TH = {20: 78.5, 25: 68.7, 31.5: 59.5, 40: 51.1, 50: 44.0, 63: 37.5, 80: 31.5, 100: 26.5, 125: 22.1}
win = np.hanning(W); F = np.fft.rfftfreq(W, 1 / R); BAND = {f: (F >= f / 2 ** (1 / 6)) & (F < f * 2 ** (1 / 6)) for f in TH}; dB = lambda v: 10 * np.log10(v + 1e-30); f32 = lambda f: np.fromfile(f, "<f4").astype(float)
DEV = dict(buds=butter(2, 120 / (R / 2), "high", output="sos"), phone=butter(2, 700 / (R / 2), "high", output="sos"))

def lufs(x):
    """ITU-R BS.1770, as src/voice-preview/loudness.js"""
    from scipy.signal import lfilter
    K = np.tan(np.pi * 1681.974450955533 / R); Q = .7071752369554196; h = 10 ** (3.999843853973347 / 20); b = h ** .4996667741545416; a = 1 + K / Q + K * K; y = lfilter([(h + b * K / Q + K * K) / a, 2 * (K * K - h) / a, (h - b * K / Q + K * K) / a], [1, 2 * (K * K - 1) / a, (1 - K / Q + K * K) / a], x)
    K = np.tan(np.pi * 38.13547087602444 / R); Q = .5003270373238773; a = 1 + K / Q + K * K; y = lfilter([1, -2, 1], [1, 2 * (K * K - 1) / a, (1 - K / Q + K * K) / a], y); s = R // 10
    p = np.array([np.mean(y[i:i + 4 * s] ** 2) for i in range(0, max(1, len(y) - 4 * s + 1), s)]); g = p[p > 10 ** ((-70 + .691) / 10)].mean(); return 10 * np.log10(p[p > g / 10].mean()) - .691
def bands(x):
    a = np.arange(0, len(x) - W, H); S = np.abs(np.fft.rfft(x[a[:, None] + np.arange(W)] * win, axis=1)) ** 2 * 2 / (W * np.sum(win ** 2)); return {f: 10 * np.log10(S[:, BAND[f]].sum(1) + 1e-14) for f in TH}
def stretches(s): return [np.asarray(M, float) for M, g in zip(s["moved"], s["gains"]) if g is not None]
def slowest(s, n):
    """the rate of the slowest pulse that every window of .2 s touches, Hz"""
    own = np.full(n, 1e9)
    for M in map(np.asarray, s["moved"]):
        for u, v in zip(M, M[1:]): a = max(0, int((u - W) // H) + 1); b = int(v // H) + 1; own[a:b] = np.minimum(own[a:b], R / (v - u))
    return own
def heard(s, bx, bz, L, near):
    n = min(len(bx[20]), len(bz[20])); own = slowest(s, n); best = np.full(n, -99.)
    for f in TH:
        if not near and (f > 63 or f > .45 * s["to"]): continue
        best = np.maximum(best, np.where((bz[f][:n] > bx[f][:n] + 6) & ((f * 2 ** (1 / 6) < .5 * own) if near else True), bz[f][:n] - L - TH[f], -199))
    return float(np.sort(best)[-2])
def wound(z, t, ph, p, q, w): return abs((w * z[p:q] * np.exp(-2j * np.pi * ph[p:q])).sum() / w.sum()) ** 2
def lowest(s, a, b):
    out = []
    for M in stretches(s):
        if len(M) < 6: continue
        t = np.arange(int(np.ceil(M[0])), int(M[-1]) + 1); ph = np.interp(t, M, np.arange(len(M)))
        for m in range(2, len(M) - 2):
            p, q = np.searchsorted(t, [M[m - 2], M[m + 2]]); w = .5 + .5 * np.cos(np.pi * (ph[p:q] - m) / 2); T = (M[m + 1] - M[m - 1]) / 2; out.append([T * wound(z[t[0]:t[-1] + 1], t, ph, p, q, w) for z in (a, b)])
    return np.array(out).T
def read(s, a, b):
    """at the pitch that Praat hears, every 10 ms: [old, new, Hz, the pulses' rate there]"""
    import parselmouth
    p = parselmouth.Sound(a, R).to_pitch_ac(time_step=.005, pitch_floor=40, pitch_ceiling=600); f, t = p.selected_array["frequency"], p.xs() * R; i = np.flatnonzero(f > 0); out = []; P = [M for M in stretches(s) if len(M) > 3]
    for r in np.split(i, np.flatnonzero(np.diff(i) > 1) + 1):
        if len(r) < 8: continue
        n = np.arange(int(t[r[0]]), int(t[r[-1]])); hz = np.interp(n, t[r], f[r]); ph = np.cumsum(hz) / R
        for c in range(0, len(n), 480):
            M = next((M for M in P if M[0] <= n[c] <= M[-1]), None); h = int(2 * R / hz[c]); u, w = max(0, c - h), min(len(n), c + h)
            if M is None or w - u < 1.5 * h: continue
            m = int(np.clip(np.searchsorted(M, n[c]) - 1, 0, len(M) - 2)); i0, i1 = max(0, m - 2), min(len(M) - 1, m + 3); g = np.hanning(w - u); out.append([wound(z[n[0]:n[-1] + 1], n, ph, u, w, g) for z in (a, b)] + [hz[c], (i1 - i0) * R / (M[i1] - M[i0])])
    return np.array(out).T if out else np.zeros((4, 0))
def harmonics(s, a, b):
    import parselmouth
    V = [parselmouth.Sound(z, R).to_harmonicity_cc(time_step=.01, minimum_pitch=max(45, .6 * s["to"]), silence_threshold=.03) for z in (a, b)]; t = V[0].xs() * R; ok = np.zeros(len(t), bool); u, v = (q.values[0] for q in V)
    for L in s["marks"]: ok |= (t > L[0] + .02 * R) & (t < L[-1] - .02 * R)
    d = (v - u)[ok & (u > -100) & (v > -100)]; return float(np.median(d)) if len(d) else None
files = sorted(glob.glob(f"{IN}/{OUT}/*.json")); name = lambda f: os.path.basename(f)[:-5]

if WHAT == "pairs":
    k0, n0 = map(int, A.get("part", "0/1").split("/")); to = f"{IN}/measured-{OUT}-{k0}.json"; J = {}
    for f in files[k0::n0]:
        s = json.load(open(f)); k = name(f); a, b, x = f32(f[:-5] + ".old.f32"), f32(f[:-5] + ".new.f32"), f32(f"{IN}/takes/{s['id']}.f32"); La, Lb = lufs(a), lufs(b); B = [bands(z) for z in (x, a, b)]; r = {q: s[q] for q in ("id", "p", "group", "set", "hz", "lowest", "to", "st", "pct")}; r["loud"] = Lb - La
        for m in ("plain", "near"): r[m] = [heard(s, B[0], B[1], La, m == "near"), heard(s, B[0], B[2], Lb, m == "near")]
        for m, h in DEV.items(): u, v, w = (sosfilt(h, z) for z in (x, a, b)); bu = bands(u); r[m] = [heard(s, bu, bands(v), lufs(v), True), heard(s, bu, bands(w), lufs(w), True)]
        l = lowest(s, a, b); big = l[0] > l[0].max() / 100; q = read(s, a, b); g = q[2] < .67 * q[3]
        r.update(low=float(dB(l[1].sum() / l[0].sum())), least=float(dB(l[1] / l[0])[big].min()), low2=float(dB(q[1].sum() / q[0].sum())) if q.size else None, under=float(g.sum() * .01), low3=float(dB(q[1][g].sum() / q[0][g].sum())) if g.sum() > 4 else None, hnr=harmonics(s, a, b)); J[k] = r
    json.dump(J, open(to, "w")); print("measured", len(J), "all done")
elif WHAT == "utmos":
    sys.path[:0] = A["judge"].split(","); import torch; torch.set_num_threads(1); torch.cuda.set_per_process_memory_fraction(.16); from utmos_net import score; J = {}
    for i in range(0, len(files), 16):
        L = [(name(f), w, f32(f"{f[:-5]}.{w}.f32").astype(np.float32)) for f in files[i:i + 16] for w in ("old", "new")]
        for (k, w, _), u in zip(L, score([(z, R) for *_, z in L], "cuda")): J.setdefault(k, {})[w] = float(u)
    json.dump(J, open(f"{IN}/utmos-{OUT}.json", "w")); print("UTMOS of", len(J), "all done")
elif WHAT == "table":
    M = {}; [M.update(json.load(open(f))) for f in glob.glob(f"{IN}/measured-{OUT}-*.json")]; U = json.load(open(f"{IN}/utmos-{OUT}.json")); J = {name(f): json.load(open(f)) for f in files}; print(len(J), "orders of", len({j["id"] for j in J.values()}), "people; measured", len(M), "UTMOS", len(U))
    v = lambda K, q: np.array([np.nan if M[k][q] is None else M[k][q] for k in K], float); row = lambda a, o: f"{int((a[:, 0] + o >= 0).sum())} > {int((a[:, 1] + o >= 0).sum())}"; u = lambda K: np.array([U[k]["new"] - U[k]["old"] for k in K]); far = lambda a: a[np.nanargmax(np.abs(a))]
    for g, n in (("L", "low voices, up"), ("H", "high, down"), ("D", "deep, down"), ("NL", "noisy, low, up"), ("NH", "noisy, high, down")):
        for p in ("p3", "end", "ponly"):
            K = [k for k in M if M[k]["group"] == g and M[k]["p"] == p]
            if not K: continue
            print(f"{n} {p}: {len(K)}\n   1 heard at 65 dB: " + ", ".join(f"{m} {row(v(K, m), 65)}" for m in ("plain", "near", "buds", "phone")) + " | at 75: " + ", ".join(f"{m} {row(v(K, m), 75)}" for m in ("plain", "near", "buds", "phone")) + " | by 6 dB and more, 65: " + ", ".join(f"{m} {row(v(K, m), 59)}" for m in ("plain", "near")))
            a, b, c = v(K, "low"), v(K, "low2"), v(K, "low3"); print(f"   2 lowest partial within .5 dB {np.mean(np.abs(a) <= .5):.1%}, furthest {far(a):+.2f}; read by Praat {np.mean(np.abs(b[~np.isnan(b)]) <= .5):.1%}, furthest {far(b):+.2f}; worst pulse {v(K, 'least').min():+.1f}; Praat under the pulses for {v(K, 'under').sum():.1f} s, {int((~np.isnan(c)).sum())} sounds: {np.round(np.sort(c[~np.isnan(c)])[:6], 1).tolist()}; loudness at most {np.abs(v(K, 'loud')).max():.2f}")
            h, d = v(K, "hnr"), u(K); print(f"   3 harmonics to noise {np.nanmean(h):+.3f} dB, worst {np.nanmin(h):+.2f} | 4 UTMOS {d.mean():+.4f} (standard error {d.std() / len(d) ** .5:.4f}), worst {d.min():+.2f}, best {d.max():+.2f}")
        K = [k for k in M if M[k]["group"] == g]
        if K: d = u(K); print(f"   {n}, all places: UTMOS {d.mean():+.4f} (standard error {d.std() / len(d) ** .5:.4f}), harmonics {np.nanmean(v(K, 'hnr')):+.3f}")
    Q = list(J.values()); s = lambda f: sum(bool(f(r)) for r in Q); gain = lambda r: min(10 ** ((-24 - r["loud"]) / 20), .9 / r["top"], 100); one = [r for r in Q if r["wholeWay"]]; t = np.array([(r["ms"][1]["join"] - r["ms"][0]["join"]) / r["took"][0] for r in Q])
    print(f"the same question to the network {s(lambda r: r['sameNetwork'])}, the same way up {s(lambda r: r['sameWay'])}, the same levels {s(lambda r: r['sameGains'])} of {len(Q)}\n5 outside the voice: {sum(r['outsideOther'] for r in Q)} of {sum(r['outside'] for r in Q)} samples differ\n6 highest sample as played: {max(gain(r) * r['tops'][0] for r in Q):.3f}, now {max(gain(r) * r['tops'][1] for r in Q):.3f}; a sound's own grows by at most {max(20 * np.log10(r['tops'][1] / r['tops'][0]) for r in Q):.2f} dB")
    print(f"7 time of an order: middle {np.median(t):+.2%}, mean {t.mean():+.2%}\n8 the parts are the sound {s(lambda r: r['partsNew'])}, in the same pieces as before {s(lambda r: r['samePieces'])} of {len(Q)}; made in one go, the same way up ({len(one)}): furthest sample {max(r['whole'] for r in one):.1e}, over 1e-9 {sum(r['whole'] > 1e-9 for r in one)}, of them with a peak to bring down {sum(r['whole'] > 1e-9 and r['tops'][1] > .98 for r in one)}")
