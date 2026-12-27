"""selftest.py -- does the bench see what it must see? Made-up lines through the same scorer; readout.py against its step-by-step version.

  python -I selftest.py --bench=<bench dir> --raw=<raw outputs dir> [--force]        (after T2's raw answers are there)

These must FAIL the table:  const (one value, always sure)  refuse (never sure)  pitch (place learned from pitch alone)  tilt (known changes learned from spectral tilt alone)
                            frozen (every voice at its own clean place, never moves)  half (half of every change)
This must PASS it:          ideal (each voice's clean place plus the truth, 0.2 s late, 0.02 noise per step, sure of itself exactly as far as it is right)
Every line is scored twice: with the error it claims, and with error constants fitted to it as to a real network, which gives a wrong line the chance to admit that it is wrong.
"""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from common import *
import readout as RO
from line import Line, the_set
from run import SETS, save

# Place (percent) from the pitch alone: a cubic on ln f0 fitted to the measured places of the 4,799 training readers, weighted as they are drawn
# (correlation .63, 5.6 % left over; between 100 and 230 Hz it moves by 13.6 %).
PITCH_LINE = (-29.3893, 445.5968, -2230.4631, 3684.6773)      # used between 75 and 280 Hz


def tilt_track(s, chunk=600):
    """spectral tilt at every step, dB per octave between 200 and 5000 Hz, 0.1 s average weighted by power, and the level"""
    import torch
    out = np.zeros(int(s.g0[-1]), np.float32)
    w = torch.hann_window(512, device="cuda")
    f = torch.arange(257, device="cuda") * SR / 512
    k = (f >= 200) & (f <= 5000)
    lf = torch.log2(f[k] / 1000)
    fb = torch.stack([torch.exp(-0.5 * ((lf - c) / 0.17) ** 2) for c in torch.linspace(-2.2, 2.2, 14)]).cuda()
    fb = fb / fb.sum(1, keepdim=True)
    c = torch.linspace(-2.2, 2.2, 14).cuda()
    c = c - c.mean()
    for i in range(len(s.rows)):
        x = torch.from_numpy(np.array(s.x(i))).cuda().float() / 32767
        P = torch.stft(torch.nn.functional.pad(x, (512 - 320, 0)), 512, 320, 512, w, center=False, return_complex=True).abs() ** 2
        L = 10 * torch.log10(fb @ P[k] + 1e-9)
        t = (c[:, None] * L).sum(0) / (c ** 2).sum()
        out[s.g0[i]:s.g0[i + 1]] = t[:s.T[i]].cpu().numpy()
    return out


def made(bench, raw, name, st, T2, tilt=None):
    """v (ln), la, lb of a made-up line on set st"""
    S = the_set(bench, st); n = int(S.g0[-1]); yes, no = np.full(n, 6.5), np.full(n, -12.0); lb = np.full(n, -11.0)
    if name == "const": return np.zeros(n), yes, lb
    if name == "refuse": return np.load(f"{raw}/T2/{st}.npy")[0], no, np.full(n, -2.0)
    if name == "pitch":
        v = S.f0 > 0; return np.where(v, np.polyval(PITCH_LINE, np.log(np.clip(S.f0, 75, 280))) / 100, 0), np.where(v, yes, no), lb
    if name == "tilt": return tilt[0] + tilt[1] * tilt_track(S), yes, lb
    # the rest know the voice's clean place (T2's) and the truth
    own = T2.clean(st) if any(r["ref"] for r in S.rows) else T2.level(st); lv = T2.level(st); parts = []
    for i, r in enumerate(S.rows):
        T = int(S.T[i]); t = S.truth[i, :T]; e = r["extra"]
        if st == "steady": base = T2.place(f"steady/{r['voice']}-L", 1.0)
        elif st == "place": base = e["measured"] - S.mean_place
        elif st in ("ears",): base = T2.place(f"ears/{r['id'][:-1]}R", 0.0) + (e.get("measured") or 0)
        elif r["ref"]: base = own[i]
        else: base = lv[i]
        if name == "frozen": y = np.full(T, base)
        else: y = base + (0.5 if name == "half" else 1.0) * np.r_[np.full(10, t[0]), t[:-10]][:T]
        parts.append(y)
    y = np.concatenate(parts) / 100
    if name == "ideal" or name == "half":
        y = y + 0.05 * np.random.default_rng(len(S.rows)).normal(size=n)      # 5 % per step, so exp(la) = 1 / .05^2 = 400 = e^6
    return y, np.where(S.voice > 0, math.log(400), -12.0), lb


NAMES = ("const", "refuse", "pitch", "tilt", "frozen", "half", "ideal")
if __name__ == "__main__":
    A = args(names=",".join(NAMES)); idle(); bench, raw = A["bench"], A["raw"]; import score as SC
    # 1. the readout, whole streams against one step at a time
    rg = np.random.default_rng(0)
    v, la, lb = rg.normal(0, .1, (3, 900)), rg.uniform(-6, 3, (3, 900)), rg.uniform(-9, -4, (3, 900))
    g = (rg.random((3, 900)) < .8) * 1.0
    g[:, :40] = 0
    g[:, 300:500] = 0
    c = (1.1, .8, .4)
    worst = 0
    for h in RO.SLOW:
        for mv in (0, 1):
            x, xf, iK, bK = RO.two_speeds(v, la, lb, g, h, (1.3, .4))
            ev, s = RO.errors(x, xf, iK, bK, c)
            sc = 0.05 / np.nanmedian(ev)
            sh, held = RO.decide(x, ev * sc, g, mv)
            one = [RO.Readout(h, tuple(q * sc * sc for q in c), mv, (1.3, .4)) for _ in range(3)]
            for j in range(3):
                for t in range(900):
                    r = one[j].step(v[j, t], la[j, t], lb[j, t], g[j, t]); assert r["shown"] == sh[j, t], (h, mv, j, t)
                    if r["value"] is not None: worst = max(worst, abs(r["value"] - held[j, t]), abs(r["error"] - s[j, t] * sc))
    print(f"readout: whole streams = step by step, largest difference {worst:.1e}")
    # 2. the made-up lines
    T2 = Line(bench, raw, "T2")
    P = the_set(bench, "place")
    P.mean_place = np.mean([r["extra"]["measured"] for r in P.rows])
    q = the_set(bench, "steady")
    tt = q.pad(tilt_track(q), q.idx)
    d = []
    for i, r in enumerate(q.rows):      # the tilt after a known step minus the tilt before it
        if r["kind"] != "L":
            t = q.time
            k = (q.V & q.on)[i]
            at, by = r["steps"][1]
            d.append((tt[i][k & (t > at)].mean() - tt[i][k & (t <= at)].mean(), by))
    d = np.array(d)
    a = float((d[:, 0] * d[:, 1]).sum() / (d[:, 0] ** 2).sum()) / 100
    k = q.V & q.on
    tilt = (-a * float(tt[k].mean()), a)
    print(f"tilt against {len(d)} known steps: r {np.corrcoef(d.T)[0, 1]:+.2f}, {100 * a:+.1f} % per dB/octave")
    base = SC.score(bench, raw, "T2"); out = {}
    for n in A["names"].split(","):
        for st in SETS:
            f = f"{raw}/{n}/{st}.npy"
            if os.path.exists(f"{bench}/{st}.json") and ("force" in A or not os.path.exists(f)):
                save(raw, n, st, np.stack(made(bench, raw, n, st, T2, tilt)).astype(np.float32))
        for how in ("as claimed", "fitted"):
            if how == "as claimed":
                json.dump(dict(c1=0.5, c2=1.0, c3=0.0, k1=1.0, k2=1.0, h_balanced=0.6, min_voice_s=0, men=T2.c["men"], women=T2.c["women"]), open(f"{raw}/{n}/const.json", "w"))
            R = SC.score(bench, raw, n, force=True, refit=how == "fitted")
            G = SC.verdicts(R["M"], base["M"], n)
            bad = sorted({g[0] for g in G if any(ok is False for _, ok in g[4].values())})
            out.setdefault(n, []).append(bad)
            print(f"{n:7s} {how:10s} Q {SC.cell(R['M'], 'Q')}  shown, everyday {SC.cell(R['M'], 'shown everyday')} %  guards broken: {bad}" + ("" if n != "ideal" else "  " + "; ".join(f"{g[1]} {g[4]}" for g in G if any(ok is False for _, ok in g[4].values()))), flush=True)
    wrong = [n for n in out if any(bool(b) == (n == "ideal") for b in out[n])]; print("PASS" if not wrong else "CHECK: " + ", ".join(wrong))
