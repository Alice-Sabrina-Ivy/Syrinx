"""pictures.py -- look at streams, not only at numbers: the sound, what was true, and what each line showed.

  python -I pictures.py --bench=<bench dir> --raw=<raw outputs dir> --nets=N1,T2,S0 --set=live --ids=<row id>,<row id>.. --out=<file.png> [--gate=app] [--h=.6]
  python -I pictures.py ... --set=live --pick=12        a dozen of the live set: one condition after the other, the four pitch groups in turn, only voices that every line was run on

Shown = solid, held and dimmed = thin dots, the band = the stated error. Grey bars at the bottom: dark = the app lets the line use this moment, light = a voice in the clean recording.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from common import *
from line import Line, the_set
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

COLOR = ("#1f5fbf", "#d1690b", "#7a3fb0", "#208050")


def draw(bench, raw, nets, st, ids, out, gate="app", h=None):
    S = the_set(bench, st)
    L = [Line(bench, raw, n) for n in nets]
    L = [l for l in L if l.has(st)]
    V = [l.view(st, h or l.c.get("h_balanced", 0.6), gate) for l in L]
    C = [l.clean(st) for l in L]
    fig, ax = plt.subplots(2 * len(ids), 1, figsize=(15, 3.3 * len(ids)), gridspec_kw=dict(height_ratios=[1, 2.2] * len(ids), hspace=0.42))
    for k, i in enumerate(S.row[q] for q in ids):
        r = S.rows[i]; T = int(S.T[i]); t = S.time[:T]; x = np.array(S.x(i), np.float32) / 32767; a, b = ax[2 * k], ax[2 * k + 1]
        a.specgram(x + 1e-6 * np.random.default_rng(0).normal(size=len(x)), NFFT=512, Fs=SR, noverlap=352, cmap="magma", vmin=-110, vmax=-40)
        a.set_ylim(0, 5000)
        a.set_xlim(0, T * 0.02)
        a.set_xticks([])
        a.set_yticks([0, 2500, 5000])
        a.set_title(f"{r['id']}   {r['sex']}, {r['grp']}, {r['cond']}" + (f", {r['kind']}" if r["kind"] else ""), fontsize=9, loc="left")
        b.plot(t, S.truth[i, :T], color="black", lw=1.4, label="0 = the mean reader" if st == "own" else "true change")
        for l, v, c, col in zip(L, V, C, COLOR):
            y, sh = v.held[i, :T] - c[i], v.shown[i, :T]
            if not np.isfinite(y).any(): continue
            b.plot(t, np.where(sh, y, np.nan), color=col, lw=1.6, label=l.name)
            b.plot(t, np.where(~sh, y, np.nan), color=col, lw=1, ls=":")
            if not l.plain: b.fill_between(t, y - v.s[i, :T], y + v.s[i, :T], where=sh, color=col, alpha=0.15, lw=0)
        lim = 22
        b.set_ylim(-lim, lim)
        b.set_xlim(0, T * 0.02)
        b.grid(alpha=0.25)
        b.set_ylabel("%")
        b.tick_params(axis="x", pad=1, labelsize=8)
        for g, y0, col in ((S.voice, -lim, "#c8c8c8"), (S.gate(gate), -lim + 1.1, "#555555")):
            z = g[S.g0[i]:S.g0[i + 1]] > 0
            b.fill_between(t, y0, y0 + 1, where=z, color=col, lw=0)
        if k == 0: b.legend(loc="upper right", ncol=5, fontsize=8)
    fig.savefig(out, dpi=75, bbox_inches="tight"); plt.close(fig); print(out)


if __name__ == "__main__":
    A = args(set="live", nets="T2,S0", gate="app"); idle(); S = the_set(A["bench"], A["set"])
    if "pick" in A:
        ran = np.all([Line(A["bench"], A["raw"], n).ran(A["set"]) for n in A["nets"].split(",")], 0)
        by = [list(dict.fromkeys(S.voice_id[(S.grp == g) & ran])) for g in ("deep", "men", "women", "high")]
        n = int(A["pick"])
        cs = [CONDS[i % len(CONDS)] for i in range(n)]
        ids = [f"{by[i % 4][(i // 4 * 2 + i % 4) % len(by[i % 4])]}~{c}" for i, c in enumerate(cs)]      # the four pitch groups in turn
    else: ids = A["ids"].split(",")
    for k in range(0, len(ids), 4):
        draw(A["bench"], A["raw"], A["nets"].split(","), A["set"], ids[k:k + 4], A["out"].replace(".png", f"-{k // 4 + 1}.png"), A["gate"], float(A["h"]) if "h" in A else None)
