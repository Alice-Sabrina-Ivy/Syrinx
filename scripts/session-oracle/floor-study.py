"""floor-study.py -- measurements/pitch-floor-prereg-2026-12-16.md.
  python -I floor-study.py prep  --root=<dir> --lists=<json,json,...>   (lists of {id, sex, file: 48 kHz f32, group, private?})
  python -I floor-study.py score --root=<dir> --trees=75,65,60,55,50
Pitch per tree: node <tree>/scripts/resonance/edge/pitch.mjs --root=<root>/f<floor> --list=floor
"""
import json, os, sys
import numpy as np, parselmouth
from scipy.signal import resample_poly
mode = sys.argv[1]; arg = {k: v for k, v in (a[2:].split("=", 1) for a in sys.argv[2:])}; root = arg["root"]; SR = 48000
if mode == "prep":
    os.makedirs(root + "/streams", exist_ok=True); rows = [r for f in arg["lists"].split(",") for r in json.load(open(f))]; rng = np.random.default_rng(1); n = 30 * SR; f = np.fft.rfftfreq(n, 1 / SR); f[0] = f[1]; t = np.arange(n) / SR
    sh = lambda s: np.fft.irfft(np.fft.rfft(rng.normal(size=n)) * 10 ** (s(f) / 20), n); hum = lambda h: sum(np.sin(2 * np.pi * h * k * t + rng.uniform(0, 6)) / k ** 1.2 for k in range(1, 9)) + 0.05 * rng.normal(size=n)
    N = {"pink": sh(lambda f: -3 * np.log2(f / 1000)), "brown": sh(lambda f: -6 * np.log2(np.maximum(f, 30) / 1000)), "room": sh(lambda f: -5 * np.log2(np.clip(f, 60, 1500) / 1500)), "hum60": hum(60), "hum50": hum(50), "hum60 in room": hum(60) / 3 + sh(lambda f: -5 * np.log2(np.clip(f, 60, 1500) / 1500))}
    for k, y in N.items():
        for db in (-50, -35): i = f"noise-{k.replace(' ', '_')}{db}"; g = os.path.abspath(f"{root}/streams/{i}.f32").replace("\\", "/"); (y / np.sqrt(np.mean(y ** 2)) * 10 ** (db / 20)).astype("<f4").tofile(g); rows.append(dict(id=i, sex="-", file=g, group="noise"))
    for r in rows:
        r["split"] = "floor"
        if r["group"] == "noise": continue
        x = resample_poly(np.fromfile(r["file"], "<f4")[:45 * SR].astype(float), 1, 3); g = os.path.abspath(f"{root}/streams/{r['id']}.f32").replace("\\", "/"); resample_poly(x, 3, 1).astype("<f4").tofile(g); r["file"] = g; s = parselmouth.Sound(x, 16000)
        a = s.to_pitch_ac(0.01, 40, 15, True, 0.03, 0.45, 0.02, 0.35, 0.14, 500); c = s.to_pitch_cc(0.01, 40, 15, True, 0.03, 0.45, 0.02, 0.35, 0.14, 500); q = np.arange(0, len(x) / 16000, 0.01); A, C = (np.nan_to_num([p.get_value_at_time(v) for v in q]) for p in (a, c)); ok = (A > 0) & (C > 0) & (np.abs(np.log(np.maximum(A, 1) / np.maximum(C, 1))) < 0.05); np.save(f"{root}/streams/{r['id']}.npy", np.where(ok, A, np.where((A > 0) | (C > 0), np.nan, 0)))
    json.dump(rows, open(root + "/floor.json", "w")); print(len(rows))
else:
    rows = json.load(open(root + "/floor.json")); T = arg["trees"].split(","); P = {}
    for f in T:
        for r in rows:
            b = json.load(open(f"{root}/f{f}/pitch/{r['id']}.json"))["byChunk"]; v = [(m[2], m[1] if m[0] and m[3] != 0 and m[1] else 0.0) for c in b for m in c]; P[(f, r["id"])] = np.array(v)
    def pair(f, r, lag): v = P[(f, r["id"])]; R = np.load(f"{root}/streams/{r['id']}.npy"); i = np.round((v[:, 0] - lag) / 0.01).astype(int); k = (i >= 0) & (i < len(R)); return v[k, 1], R[i[k]]
    sp = [r for r in rows if r["group"] != "noise"]; lag = max(np.arange(0, 0.16, 0.01), key=lambda L: sum(np.sum(np.abs(np.log(np.maximum(p, 1) / np.maximum(q, 1)))[(q > 75)] < 0.05) for p, q in (pair(T[0], r, L) for r in sp[:12]))); print("post lag", round(lag, 2), "s")
    G = [("men", lambda r: r["sex"] == "M" and not r.get("private")), ("women", lambda r: r["sex"] == "F" and not r.get("private")), ("own recordings, kept outside the repository", lambda r: bool(r.get("private")))]
    for nm, w in G:
        S = [r for r in sp if w(r)]
        for f in T:
            p, q = (np.concatenate(z) for z in zip(*[pair(f, r, lag) for r in S])); e = np.log(np.maximum(p, 1e-3) / np.maximum(np.nan_to_num(q), 1e-3)); ok = (p > 0) & (np.abs(e) < 0.05); lo, mid, un = (q >= 50) & (q < 75), (q >= 75) & (q < 400), q == 0; half = (p > 0) & (np.abs(e + np.log(2)) < 0.06)
            print(f"{nm:20s} floor {f}: A 50-75 Hz right {100 * ok[lo].mean():5.1f} % (n {lo.sum()}) | B 75-400 right {100 * ok[mid].mean():5.2f} % | C half {100 * half[mid].mean():.2f} % | shown where the reference is silent {100 * (p[un] > 0).mean():.2f} % (under 75 Hz {100 * ((p[un] > 0) & (p[un] < 75)).mean():.2f} %)")
    print("D noise-only time with a pitch, %:"); [print(f"  {r['id']:28s} " + "  ".join(f"{f}: {100 * np.mean(P[(f, r['id'])][:, 1] > 0):.1f}" for f in T)) for r in rows if r["group"] == "noise"]
