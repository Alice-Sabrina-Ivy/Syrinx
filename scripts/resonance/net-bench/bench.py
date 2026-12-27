"""bench.py -- one command: a checkpoint in, the plan's table out (measurements/resonance-net-prereg-2026-12-21.md, sections 4, 5 and 12).

  python -I bench.py --bench=<bench dir> --raw=<raw outputs dir> --ckpt=<file.pt> [--name=N1] [--beside=T2,S0] [--gate=app] [--full] [--force]
        the network over every set as live, the readout's constants fitted once for these weights, every score and guard for women and men beside T2 and the shipped line

  python -I bench.py ... --ckpt=<file.pt> --quick
        about twenty seconds, while a network trains: response, size of its error, truth of the stated error, pitch, single formants, background. Nothing is kept, no guard is judged

  python -I bench.py ... --ckpt=<file.pt> --private=<private bench dir>
        the same readout over private recordings (private.py), numbers and pictures into that folder only

The raw answers and scores stay in <raw>/<name>/ and are made again when the checkpoint is newer. The lines beside are read from their cached scores.
"""
import json, math, os, sys, tempfile, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from common import *
import run as RUN, score as SC
from line import Line, the_set

QUICK = ("cal", "clean", "pitch", "moves", "background")


def answers(bench, raw, name, ckpt, sets, force=False):
    """raw answers of the checkpoint on `sets`, only where they are missing or older than the checkpoint or the set"""
    import torch
    torch.set_num_threads(2); t0 = time.time(); infer = None; sec = 0
    for st in sets:
        f, s = f"{raw}/{name}/{st}.npy", Set(bench, st)
        if not force and os.path.exists(f) and os.path.getmtime(f) > max(os.path.getmtime(ckpt), os.path.getmtime(f"{bench}/{st}.json")) and np.load(f, mmap_mode="r").shape[1] == s.g0[-1]:
            continue
        infer = infer or RUN.load(ckpt); RUN.save(raw, name, st, RUN.run_set(infer, s)); sec += s.n.sum() / SR
    if sec:
        print(f"{name}: {sec / 3600:.1f} h of sound in {time.time() - t0:.0f} s, GPU peak {torch.cuda.max_memory_allocated() / 1e9:.1f} GB", flush=True)
    if infer is not None: del infer; torch.cuda.empty_cache()


def gain(raw, name, ckpt):
    """the network's gain, from its own last look at readers kept out of training -> <raw>/<name>/gain.json; returns the settings it was trained with"""
    import torch
    z = torch.load(ckpt, map_location="cpu", weights_only=False); look = [q["unseen"]["clean"]["response"] for q in z.get("log") or [] if "unseen" in q]; f = f"{raw}/{name}/gain.json"
    if look and (not os.path.exists(f) or os.path.getmtime(f) < os.path.getmtime(ckpt)): os.makedirs(f"{raw}/{name}", exist_ok=True); g = [look[-1][x][0] for x in "FM"]; json.dump(dict(response=g, gain=2 / sum(g)), open(f, "w"))
    return z.get("arg") or {}


def quick(bench, ckpt):
    """a look at a network in training -> dict; unit error constants, half-life .6 s, clean gate"""
    with tempfile.TemporaryDirectory(dir=bench) as raw:
        answers(bench, raw, "q", ckpt, QUICK)
        L = Line(bench, raw, "q", const=dict(c1=1.0, c2=1.0, c3=0.3))
        S = the_set(bench, "cal")
        V = L.view("cal", 0.6)
        e = V.x - L.clean("cal")[:, None] - S.truth
        m = S.V & S.on & S.tenth & (S.time > 3) & (S.since > 3) & np.isfinite(e); o = {}
        for x in SC.SX:
            k = m & (S.sex == x)[:, None]; sl = []
            for i in np.flatnonzero(S.sex == x):
                t = S.truth[i, k[i]]
                if len(t) > 20 and np.std(t) > 1: sl.append(np.polyfit(t, V.x[i, k[i]], 1)[0])
            o[x] = dict(response=float(np.median(sl)), rms=float(np.sqrt(np.mean(e[k] ** 2))), stated=float(np.sqrt(np.mean(V.s[k] ** 2))), shown=float(100 * V.shown[k].mean()))
        L.plain = True
        M = {}
        SC.pitch(L, 0.6, M)
        SC.moves(L, M)
        SC.background(L, 0.6, M, "open")      # these three also where the network would hide itself
    print("quick look (women / men), known steps of the calibration readers, half-life .6 s, unit error constants")
    for k, t in (("response", "response"), ("rms", "error, settled (%)"), ("stated", "stated error (%)"), ("shown", "shown (%)")):
        print(f"  {t:44s}{o['F'][k]:8.2f} / {o['M'][k]:.2f}")
    for k, t in [(f"pitch {c}", f"pitch 100 to 230 Hz, {c} (%)") for c in ("clean", "light12", "light0", "webcam")] + [(f"F{f} {l}", f"F{f} alone, {l} (goal {WEIGHTS[f - 1]:.2f})") for f in (1, 2, 3, 4) for l in ("voices", "rebuilt")] + [("background esc median (open gate)", "background moves it, gate open (%)"), ("background voice median (open gate)", "another voice moves it, gate open (%)")]:
        print(f"  {t:44s}{SC.cell(M, k):>16s}")
    return o, M


if __name__ == "__main__":
    A = args(gate="app", beside="T2,S0")
    idle()
    t0 = time.time()
    bench = A["bench"]
    name = A.get("name") or os.path.splitext(os.path.basename(A["ckpt"]))[0]
    if "quick" in A: quick(bench, A["ckpt"]); print(f"{time.time() - t0:.0f} s"); sys.exit()
    raw = A["raw"]; gain(raw, name, A["ckpt"])
    answers(bench, raw, name, A["ckpt"], [s for s in RUN.SETS if os.path.exists(f"{bench}/{s}.json")], "force" in A)
    c = f"{raw}/{name}/const.json"; refit = not os.path.exists(c) or os.path.getmtime(c) < os.path.getmtime(A["ckpt"]) or json.load(open(c)).get("version") != SC.VERSION; t1 = time.time()
    R = SC.score(bench, raw, name, A["gate"], force="force" in A, refit=refit or "force" in A)
    side = [SC.score(bench, raw, n, A["gate"]) for n in A["beside"].split(",") if n and n != name and Line(bench, raw, n).has("live")]
    SC.report(R, side, "full" in A)
    if "private" in A: import private as PR; PR.look(A["private"], raw, name, A["ckpt"], R["const"], [n for n in A["beside"].split(",") if n])
    print(f"\n{time.time() - t0:.0f} s, {time.time() - t1:.0f} of them after the network")
