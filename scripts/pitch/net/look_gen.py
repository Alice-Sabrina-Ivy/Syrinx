"""look_gen.py -- pictures of training clips: is the label on the pulses?
  python -I look_gen.py --shards=<dir> --out=<png> [--clips=00003:7,00012:30 | --random=20 --seed=1] [--ms=160 --praat --whole]
Each row: --ms of sound from a place with pitch weight, thin lines where the label's own rate puts the next pulses after the strongest one, title = the label;
blue ticks: the simulator's own closures (shards made with --beats).
--whole: spectrogram of the whole clip with the label (green: with weight, red: without), --praat adds Praat's track."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, matplotlib
matplotlib.use("Agg"); import matplotlib.pyplot as plt
from common import *
from check_gen import read, shards

KIND = ("as recorded", "plain pulses", "doubled", "fry", "double pulses", "held")


def grid(f, t0, a, b):
    """times in s where a voice at the rate f (Hz per 10 ms) closes, one of them at t0, between a and b"""
    o = [t0]; F = lambda t: f[min(len(f) - 1, max(0, int(round(t * 100))))]
    for d in (1, -1):
        t = t0
        while a < t < b and F(t) > 5: t += d / F(t); o.append(t)
    return np.array(sorted(o))


def main():
    a = args(); r = np.random.default_rng(int(a.get("seed", 1))); d = a["shards"]; ms = float(a.get("ms", 160)) / 1000; whole = "whole" in a
    if "clips" in a: L = [(f"{d}/{c.split(':')[0]}.lab.npz", int(c.split(":")[1]), None) for c in a["clips"].split(",")]
    else:       # evenly over the kinds of voice
        n = int(a.get("random", 20)); L = []; S = shards(d, 10 ** 6); want = [k for k in range(6)] * n
        for k in want:
            if len(L) >= n: break
            for _ in range(60):
                p = S[r.integers(len(S))]; i = int(r.integers(32)); z = np.load(p); q = np.flatnonzero((z["wp"][i] > 0) & (z["kind"][i] == k)); q = q[(q > 20) & (q < 780)]
                if len(q) > 5: L.append((p, i, float(r.choice(q)) * .01)); break
    h = 2.2 if whole else 1.25; fig, ax = plt.subplots(len(L), 1, figsize=(17, h * len(L)), squeeze=False)
    for (p, i, c), x in zip(L, ax[:, 0]):
        w, z, meta = read(p); y = w[i].astype(float) / 32768; f, wp, kd, m = z["cycle"][i], z["wp"][i], z["kind"][i], meta[i]; name = f"{os.path.basename(p)[:5]}:{i} {m['type']}"; info = " ".join(f"{k}={m[k]}" for k in ("ratio", "keep", "style", "soft", "snr", "hum_db", "talker", "babble", "damage", "mic") if k in m)
        if whole:
            x.specgram(y + 1e-6 * r.normal(size=len(y)), 512, SR, noverlap=384, cmap="Greys", vmin=-130); t = np.arange(len(f)) * .01; x.plot(t, np.where((f > 5) & (wp > 0), f, np.nan), "g.", ms=3); x.plot(t, np.where((f > 5) & (wp <= 0), f, np.nan), "r.", ms=2); x.set_ylim(0, float(a.get("top", 1000))); x.set_title(f"{name}  {info}", fontsize=8, loc="left", pad=2)
            if "praat" in a: from labels import praat; q = praat(y.astype(np.float64), len(f), "ac"); x.plot(t + .002, np.where(q > 0, q, np.nan), "b.", ms=1.5)
            continue
        k = np.flatnonzero((wp > 0) & (f > 5)); c = c if c is not None else float(r.choice(k)) * .01; s, e = int(max(0, c - ms / 2) * SR), int(min(8, c + ms / 2) * SR); t = np.arange(s, e) / SR; v = y[s:e]; v = v / (np.abs(v).max() + 1e-9); x.plot(t, v, lw=.7, color="k")
        n = int(SR / f[int(round(c * 100))]); u = int((c - ms / 2) * SR) if c > ms / 2 else 0; j = np.arange(max(0, int(c * SR) - n // 2), min(len(y), int(c * SR) + n // 2 + 1)); t0 = j[np.argmax(np.abs(y[j]))] / SR
        for q in grid(np.where(wp > 0, f, 0), t0, s / SR, e / SR): x.axvline(q, color="tab:orange", lw=.8, alpha=.8)
        if "beats" in z: b = z["beats"]; b = b[(b[:, 0] == i) & (b[:, 1] > s / SR) & (b[:, 1] < e / SR)]; x.plot(b[:, 1], np.full(len(b), 1.0), "|", color="tab:blue", ms=9, mew=1.6)
        x.set_xlim(s / SR, e / SR); x.set_yticks([]); x.tick_params(labelsize=6); x.set_title(f"{name}  {KIND[kd[int(round(c * 100))]]}, label {f[int(round(c * 100))]:.0f} Hz   {info}", fontsize=8, loc="left", pad=2)
    fig.tight_layout(pad=.4); fig.savefig(a["out"], dpi=75); print(a["out"])


if __name__ == "__main__": main()
