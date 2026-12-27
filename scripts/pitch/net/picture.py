"""picture.py -- lines over the spectrogram, to look at with one's own eyes.
  python -I picture.py --sets=<dir> --base=<dir> --out=<png> --at=<id>:<from s>:<to s>[,<id>:..] [--posts=<name>=<dir>[,<name>=<dir>]] [--hard=<hard.json>:<how many>]
One row per place: above the sound itself, below its spectrum from 30 to 800 Hz (log axis, 80 ms window). White dots: the truth (small grey crosses under the picture: undecided); orange: today's worker as posted; other colours: --posts.
Every posted value is a mark; neighbours are joined, as on the page. Grey shade at the top: creak, by kind."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import bench as B
from baselines import sound
from common import SR, args, polite

KIND = {1: ("slow", ".75"), 2: ("slow, irregular", ".6"), 3: ("irregular", ".45"), 4: ("doubled", "#7a9ccc"), 5: ("doubled, weak pulse hardly there", "#c9d6ea")}


def spectrum(x, t0, t1, f):
    n = int(.08 * SR); T = np.arange(t0, t1, .005); w = np.hanning(n); X = np.stack([np.r_[x, np.zeros(n)][max(0, int(t * SR) - n // 2):][:n] * w for t in T]); P = np.abs(np.fft.rfft(X, 8192)); g = np.fft.rfftfreq(8192, 1 / SR); return T, 20 * np.log10(np.stack([np.interp(f, g, p) for p in P]).T + 1e-6)


def main():
    a = args(); polite(1); import matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
    J = {r["id"]: r for r in json.load(open(a["sets"] + "/dev.json"))}; W = []
    if a.get("at"): W += [(i, float(u), float(v)) for i, u, v in (q.rsplit(":", 2) for q in a["at"].split(","))]
    if a.get("hard"): f, n = a["hard"].rsplit(":", 1); H = json.load(open(f)); W += [(H[k]["id"], max(0, H[k]["a"] - 1), H[k]["b"] + 1) for k in np.linspace(0, len(H) - 1, int(n)).astype(int)]
    P = [("worker", B.worker(2), "#ff9d2e")] + [(n, B.of_posts(B.folder(d)), c) for (n, d), c in zip((q.split("=", 1) for q in a["posts"].split(",")) if a.get("posts") else [], ("#38e1c6", "#ff6ad5", "#b8f04a"))]
    fig, ax = plt.subplots(2 * len(W), 1, figsize=(15, 4.1 * len(W)), gridspec_kw=dict(height_ratios=[1, 4] * len(W), hspace=.16), squeeze=False); f = np.geomspace(30, 800, 300)
    for k, (i, u, v) in enumerate(W):
        s = B.Stream(J[i], a["base"]); x = sound(s.row, a["base"]); v = min(v, len(x) / SR); y, z = ax[2 * k, 0], ax[2 * k + 1, 0]; m = slice(int(u * SR), int(v * SR)); y.plot(np.arange(m.start, min(m.stop, len(x))) / SR, x[m], lw=.4, color="k"); y.set_xlim(u, v); y.set_yticks([]); y.set_title(f"{i}   {s.set}, {s.cell}, {s.sex}", fontsize=9, loc="left"); y.tick_params(labelbottom=False)
        T, S = spectrum(x, u, v, f); z.pcolormesh(T, f, S, cmap="magma", vmin=np.percentile(S, 99.5) - 55, vmax=np.percentile(S, 99.8), shading="nearest", rasterized=True); z.set_yscale("log"); z.set_ylim(30, 800); z.set_yticks([40, 60, 100, 150, 200, 300, 500], ["40", "60", "100", "150", "200", "300", "500"]); z.minorticks_off(); z.set_xlim(u, v); n = np.arange(int(u * 100), min(int(v * 100), len(s.c))); c = s.c[n]
        for q, (_, col) in KIND.items():
            for g, h in np.flatnonzero(np.diff(np.r_[0, (s.K[n] == q).astype(int), 0])).reshape(-1, 2): z.axvspan((n[0] + g) * .01, (n[0] + h) * .01, ymin=.965, color=col, lw=0)
        z.plot(n * .01, np.where(np.nan_to_num(c) > 0, c, np.nan), "o", ms=3.4, color="w", mec="none", label="truth"); z.plot(n[np.isnan(c)] * .01, np.full(np.isnan(c).sum(), 32.), "x", ms=3, color=".7")
        if s.other is not None: z.plot(n * .01, np.where(s.other[n] > 0, s.other[n], np.nan), ".", ms=2, color="#7db7ff", label="the other sound")
        for name, d, col in P:
            L = d[1](s)
            if L is None: continue
            t, p = L; e = (t >= u) & (t <= v); z.plot(t[e], np.where(p[e] > 0, p[e], np.nan), "-o", ms=2.2, lw=1, color=col, alpha=.95, label=name)
        z.legend(loc="upper right", fontsize=7, ncol=6, framealpha=.6)
    fig.savefig(a["out"], dpi=float(a.get("dpi", 75)), bbox_inches="tight"); print(a["out"])


if __name__ == "__main__": main()
