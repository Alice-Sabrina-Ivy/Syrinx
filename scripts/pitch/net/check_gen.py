"""check_gen.py -- are the training clips what their labels say?
  python -I check_gen.py --shards=<dir> [--n=20]                    everything finite, and tables: what the clips are, label pitch by sex and octave, weights
  python -I check_gen.py --shards=<dir made with --clean> --praat   labels against Praat on the finished sound of clips without creak: within 3 %, time offset"""
import glob, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from collections import Counter
from common import *
from labels import centred, praat


def shards(d, n): return sorted(glob.glob(d + "/*.lab.npz"))[:n]
def read(p): z = np.load(p); return np.load(p[:-8] + ".wav.npy", mmap_mode="r"), z, json.loads(str(z["meta"]))


def tables(d, n):
    C, W, oct_, kinds, mics = Counter(), Counter(), {}, Counter(), Counter(); fr = 0; edges = [24, 45, 64, 90, 128, 181, 256, 362, 512, 724, 1100]; bad = 0; tot = 0; peak = []
    for p in shards(d, n):
        x, z, meta = read(p); f, wp, wv, kd = (z[k] for k in ("cycle", "wp", "wv", "kind")); bad += sum(int((~np.isfinite(z[k])).sum()) for k in ("cycle", "wp", "wv", "irr")); peak += list(np.abs(x[:].astype(int)).max(1)); tot += len(x)
        for i, m in enumerate(meta):
            C[m["type"] + ("/" + m["none"] if "none" in m else "")] += 1; [C.update([k]) for k in ("noise", "snr", "hum", "music", "babble", "talker", "soft", "damage", "style", "clicks") if k in m]; mics.update([m["mic"]] if "mic" in m else []); k = wp[i] > 0; h = np.histogram(f[i][k], edges)[0]; oct_[m.get("sex") or "?"] = oct_.get(m.get("sex") or "?", 0) + h
            v = f[i] > 0; W.update(voice=int(v.sum()), pitch=int(k.sum()), silent=int((~v).sum()), silent_known=int((~v & (wv[i] > 0)).sum())); kinds.update({int(a): int(b) for a, b in zip(*np.unique(kd[i][k], return_counts=True))})
    print(tot, "clips; not finite:", bad, "| clips of digital silence:", sum(q == 0 for q in peak), "| peak", min(peak), "to", max(peak)); print("  ".join(f"{k} {100 * v / tot:.0f} %" for k, v in C.most_common())); print("kinds of microphone damage drawn:", dict(mics.most_common())); s = W["voice"] + W["silent"]
    print(f"voice in {100 * W['voice'] / s:.0f} % of the frames, pitch weight in {100 * W['pitch'] / max(1, W['voice']):.0f} % of them; no voice {100 * W['silent'] / s:.0f} %, of it with weight {100 * W['silent_known'] / max(1, W['silent']):.0f} %"); print("kind of the frames with pitch weight, % (0 recorded, 1 plain pulses, 2 doubled, 3 fry, 4 double pulses, 5 held):", {k: round(100 * v / W["pitch"], 1) for k, v in sorted(kinds.items())}); print("label pitch, Hz", " ".join(f"{a:>5d}-" for a in edges[:-1]))
    for k, h in sorted(oct_.items()): print(f"  {k:3s} % of its frames ", " ".join(f"{100 * v / max(1, h.sum()):6.1f}" for v in h), " n", h.sum())


def offsets(f, q, k):
    """the shift of q (in ms) at which it fits f best, over the frames k where the pitch moves"""
    l = lambda v: np.log(np.maximum(v, 1)); i = np.flatnonzero(k); i = i[(i > 4) & (i < len(f) - 5)]; i = i[[(k[j - 4:j + 5]).all() for j in i]] if len(i) else i
    if len(i) < 60: return None
    s = np.arange(-3, 3.01, .1); e = [np.median(np.abs(np.interp(i + u, np.arange(len(q)), l(q)) - l(f)[i])) for u in s]; g = np.std(np.diff(l(f))[i]); return 10 * s[int(np.argmin(e))] if g > .004 else None


def against_praat(d, n):
    A = Counter(); off = []; worst = []
    for p in shards(d, n):
        x, z, meta = read(p)
        for i, m in enumerate(meta):
            if "style" in m or m["type"] == "real": continue
            y = x[i].astype(np.float64) / 32768; f = z["cycle"][i]; k = z["wp"][i] > 0; ac, cc = (praat(y, len(f), q) for q in ("ac", "cc")); cc = centred(cc); two = k & (ac > 0) & (cc > 0) & (np.maximum(ac, cc) < 1.05 * np.minimum(ac, cc)) & (f < 580); q = np.sqrt(ac * cc); ok = np.abs(np.log(q[two] / f[two])) < .03; octave = np.abs(np.abs(np.log2(q[two] / f[two])) - 1) < .06
            t = "held" if m["type"] == "held" else m["type"] if m["type"] != "speech" else "as recorded" if m["ratio"] == 1 else "moved, tempo kept" if m["keep"] else "moved with tempo"; A[t, "n"] += len(ok); A[t, "ok"] += int(ok.sum()); A[t, "octave"] += int(octave.sum()); A[t, "clips"] += 1; A[t, "praat silent"] += int((k & (ac == 0) & (cc == 0)).sum()); A[t, "k"] += int(k.sum()); A[t, "missed"] += int(((f == 0) & (z["wv"][i] >= .9) & (ac > 0) & (cc > 0)).sum()); A[t, "z"] += int(((f == 0) & (z["wv"][i] >= .9)).sum())
            if k.any():       # the same with Praat kept near the clip's usual pitch, where it cannot slip an octave: is the value right, and at the right time?
                u = float(np.median(f[k])); lo, hi = max(40, .62 * u), 1.62 * u; ac, cc = (praat(y, len(f), q, lo, hi) for q in ("ac", "cc")); cc = centred(cc, lo); near = k & (f > 1.04 * lo) & (f < .96 * hi) & (ac > 0) & (cc > 0) & (np.maximum(ac, cc) < 1.05 * np.minimum(ac, cc)); q2 = np.sqrt(ac * cc); A[t, "nn"] += int(near.sum()); A[t, "near"] += int((np.abs(np.log(q2[near] / f[near])) < .03).sum()); o = offsets(f, q2, near)
                if o is not None: off.append(o)
            if len(ok) and ok.mean() < .97: worst.append((round(float(ok.mean()), 2), os.path.basename(p)[:5], i, t, m.get("ratio")))
    al = Counter()
    for t in sorted({k[0] for k in A}): [al.update({q: A[t, q]}) for q in ("n", "ok", "octave", "clips", "nn", "near")]; print(f"{t:18s} {A[t, 'clips']:4d} clips  label within 3 % of Praat {100 * A[t, 'ok'] / max(1, A[t, 'n']):.2f} % (n {A[t, 'n']}), an octave apart {100 * A[t, 'octave'] / max(1, A[t, 'n']):.2f}, of Praat searching near the usual pitch {100 * A[t, 'near'] / max(1, A[t, 'nn']):.2f} (n {A[t, 'nn']}); Praat hears nothing in {100 * A[t, 'praat silent'] / max(1, A[t, 'k']):.1f} % of the labelled voice, voice in {100 * A[t, 'missed'] / max(1, A[t, 'z']):.1f} % of the labelled silence")
    print(f"all {al['clips']} clips: {100 * al['ok'] / al['n']:.2f} % (n {al['n']}), octave apart {100 * al['octave'] / al['n']:.2f}, search near the usual pitch {100 * al['near'] / al['nn']:.2f} (n {al['nn']})"); print(f"time offset, clips with a moving pitch (n {len(off)}): median {np.median(off):.1f} ms, 5-95 % {np.percentile(off, 5):.1f} to {np.percentile(off, 95):.1f}"); print("lowest:", sorted(worst)[:12])


if __name__ == "__main__": a = args(); polite(4); (against_praat if "praat" in a else tables)(a["shards"], int(a.get("n", 20)))
