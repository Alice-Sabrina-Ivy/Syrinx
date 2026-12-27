"""versions.py -- are the changed voices what the page says they are? Praat as the ruler (measurements/training-first-visit-plan-2026-12-27.md, section 2).
  python -I versions.py --out=<dir with versions.json and versions.i16>
Every version against the 0/0 version of the same take: pitch (median over the moments voiced in both), formants 1 to 4 (Burg; the middle of their ratios), loudness as played."""
import collections, json, os, sys
import numpy as np, parselmouth
from parselmouth.praat import call
arg = dict(a[2:].split("=", 1) for a in sys.argv[1:]); D = arg["out"]; R = json.load(open(D + "/versions.json"))
try:
    import ctypes; k = ctypes.windll.kernel32; k.GetCurrentProcess.restype = ctypes.c_void_p; k.SetPriorityClass(ctypes.c_void_p(k.GetCurrentProcess()), 0x40)
except Exception: pass
sound = lambda r: parselmouth.Sound(np.fromfile(D + "/versions.i16", np.int16, r["n"], offset=2 * r["start"]).astype(float) / 32768, r["rate"])
st = lambda a, b: 12 * np.log2(a / b)


def pitch(s, up, usual):
    f = 2 ** (up / 12); lo, hi = max(40, .5 * usual * f), min(900, 2.4 * usual * f); q = np.arange(.02, s.duration - .02, .01)
    A, C = (np.nan_to_num([p.get_value_at_time(t) for t in q]) for p in (s.to_pitch_ac(.01, lo, 15, True, .03, .45, .01, .35, .14, hi), s.to_pitch_cc(.01, lo, 15, True, .03, .45, .01, .35, .14, hi)))
    return np.where((A > 0) & (C > 0) & (np.abs(np.log(np.maximum(A, 1) / np.maximum(C, 1))) < .05), A, 0)


def formants(s, sex, pct):
    """Hz of formants 1 to 4 every 10 ms; the window of the search grows with what was asked for, else a formant falls out at its end"""
    top = (5500 if sex == "F" else 5000) * (1 + pct / 100); F = s.to_formant_burg(.01, 5, top, .025, 50); q = np.arange(.02, s.duration - .02, .01)
    return np.array([[F.get_value_at_time(i, t) for t in q] for i in (1, 2, 3, 4)])


def moved(a, b, on):
    x = [np.nanmedian(np.log(b[i][on] / a[i][on])) for i in range(4) if np.isfinite(b[i][on] / a[i][on]).sum() > 20]; return 100 * (np.exp(np.median(x)) - 1) if x else np.nan


V = collections.defaultdict(dict)
for r in R: V[r["voice"]][r["name"]] = r
T = []; tracks = []
for v, L in V.items():
    if "0/0" not in L: continue
    base = L["0/0"]; s0 = sound(base); p0 = pitch(s0, 0, base["usualHz"]); f0 = {}; po = pitch(sound(L["original"]), 0, base["usualHz"])
    near = lambda p: float(np.mean([abs(st(a, b)) < .84 if a > 0 else False for a, b in zip(p, po[:len(p)]) if b > 0]))      # within 5 %
    tracks.append(dict(voice=v, kind=base["kind"], odd=base["odd"], line=near(p0), posted=near(pitch(sound(L["0/0 posted"]), 0, base["usualHz"])) if "0/0 posted" in L else np.nan))
    for name, r in L.items():
        if name in ("original", "0/0", "0/0 posted"): continue
        s = sound(r); p = pitch(s, r["st"], r["usualHz"]); n = min(len(p), len(p0)); on = (p[:n] > 0) & (p0[:n] > 0); d = st(p[:n][on], p0[:n][on]); fs = {}
        for how, pct in (("grown", r["pct"]), ("same", 0)):
            a = f0.setdefault(0, formants(s0, r["sex"], 0)); b = formants(s, r["sex"], pct); m = min(a.shape[1], b.shape[1], n); fs[how] = moved(a[:, :m], b[:, :m], on[:m])
        T.append(dict(voice=v, kind=r["kind"], sex=r["sex"], name=name, st=r["st"], pct=r["pct"], want=r["wantSt"], pitch=float(np.median(d)) - r["st"] if on.sum() > 20 else np.nan, jumps=float(np.mean(np.abs(d - r["st"]) > 1)) if on.sum() else 1, formants=fs["grown"] - r["pct"], fixed=fs["same"] - r["pct"], side=fs["grown"] * np.sign(r["pct"]), loud=r["heard"] - L["original"]["heard"]))
json.dump(T, open(D + "/measured.json", "w"))
for part in (1, 0): print("pitch track, voices", "odd (chosen on)" if part else "even", {k: round(100 * np.nanmean([t[k] for t in tracks if t["odd"] == part]), 2) for k in ("line", "posted")}, "% of the original's moments kept within 5 %")
for kind in ("deep", "light", "thin", "creaky", "all"):
    K = [t for t in T if kind in ("all", t["kind"])]; g = lambda k, L=K: np.array([t[k] for t in L], float); c = [t for t in K if t["pct"] != 0]; col = collections.Counter(t["sex"] for t in {t["voice"]: t for t in K}.values())
    e, f, w = g("pitch"), g("formants", c), g("fixed", c); ok = np.isfinite(e)
    print(f"{kind:7} {dict(col)} versions {len(K):3}  V1 pitch within .3 st {100 * np.mean(np.abs(e[ok]) <= .3):5.1f} % (unread {np.sum(~ok)}, most {np.nanmax(np.abs(e)):.2f}; moments over 1 st off {100 * np.mean(g('jumps')):.1f} %)"
          f"  V2 formants within 4 points {100 * np.nanmean(np.abs(f) <= 4):5.1f} %, right side {100 * np.nanmean(g('side', c) > 0):5.1f} %, middle {np.nanmedian(f):+.1f} (fixed window {100 * np.nanmean(np.abs(w) <= 4):.0f} %)  V4 loudness within 1 dB {100 * np.mean(np.abs(g('loud')) <= 1):5.1f} %, most {np.abs(g('loud')).max():.1f}")
for t in T:
    if not abs(t["pitch"]) <= .3 or (t["pct"] and not (abs(t["formants"]) <= 4 and t["side"] > 0)) or abs(t["loud"]) > 1: print("   ", t["kind"], t["voice"], t["sex"], t["name"], f"made {t['st']}/{t['pct']}", {k: round(t[k], 2) for k in ("pitch", "formants", "fixed", "loud", "jumps")})
