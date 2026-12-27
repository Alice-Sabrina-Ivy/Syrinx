"""vvd.py -- deliberate resonance changes by three trans-feminine voice teachers (the Versatile Voice Dataset's public demo
clips; no stated licence: local testing only, never training, nothing redistributed).
  python -I vvd.py prep  --src=<repo> --root=<dir>      -> list vvd: one stream per voice (its two sentences, repeated to 24 s)
                                                           and one per pitch x weight: low resonance 18 s, then high 18 s
  python -I vvd.py score --root=<dir> --pick=S0fam|S0,T1|0.5
"""
import glob, json, math, os, sys
import numpy as np
mode = sys.argv[1]; arg = {k: v for k, v in (a[2:].split("=", 1) for a in sys.argv[2:])}; root = arg["root"]; Q = ("low", "med", "high")
if mode == "prep":
    import soundfile as sf
    from scipy.signal import resample_poly
    os.makedirs(root + "/vvd/streams", exist_ok=True); rows, A = [], {}
    def norm(y): return y * 0.05 / np.sqrt(np.mean(y[np.abs(y) > 0.1 * np.sqrt(np.mean(y ** 2))] ** 2))
    def put(i, y, **k): pk = np.abs(y).max(); f = os.path.abspath(f"{root}/vvd/streams/{i}.f32").replace("\\", "/"); (y * min(1, 0.95 / pk)).astype("<f4").tofile(f); rows.append(dict(id=i, sex="F", file=f, **k))
    for d in sorted(glob.glob(arg["src"] + "/resources/audios/vvd_files/*/*")):
        d = d.replace("\\", "/"); s, v = d.split("/")[-2:]; y = []
        for f in ("hit", "key"):
            x, sr = sf.read(f"{d}/{f}.wav"); x = x if x.ndim == 1 else x.mean(1); g = math.gcd(48000, sr); x = resample_poly(x, 48000 // g, sr // g); y += [norm(x), np.zeros(7200)]
        A[(s, *v.split("-"))] = np.concatenate(y); put(f"vvd{s}-{v}", np.resize(A[(s, *v.split("-"))], 24 * 48000), speaker=s, var=v, sr=sr, dur=round(len(np.concatenate(y)) / 48000, 1))
    for s in sorted({k[0] for k in A}):
        for p in Q:
            for w in Q:
                a, b = A.get((s, p, "low", w)), A.get((s, p, "high", w))
                if a is not None and b is not None: put(f"vvd{s}-step-{p}-{w}", np.concatenate([np.resize(a, 18 * 48000), np.resize(b, 18 * 48000)]), speaker=s, var=f"step-{p}-{w}")
    json.dump(rows, open(root + "/vvd/vvd.json", "w"), indent=0); print(len(rows), sorted({r["sr"] for r in rows if "sr" in r}), np.median([r["dur"] for r in rows if "dur" in r]))
else:
    med = lambda a: float(np.nanmedian(a)) if len(a) else math.nan; rows = {r["id"]: r for r in json.load(open(root + "/vvd/vvd.json"))}
    for pk in arg["pick"].split(","):
        n, h = pk.split("|"); C, U = {}, {}
        for l in (l for f in glob.glob(f"{root}/vvd/out/{n}-vvd*.jsonl") for l in open(f)): j = json.loads(l); C[j["id"]] = (np.array(j["t"]), np.array([np.nan if v is None else v for v in j["u"][h]], float))
        for l in (l for f in glob.glob(f"{root}/dev/out/{n}-dev*.jsonl") for l in open(f)):
            j = json.loads(l); k = j["id"].split("-")
            if k[1] in ("U12", "D12"): t = np.array(j["t"]); U.setdefault(k[0], {})[k[1]] = med(np.array([np.nan if v is None else v for v in j["u"][h]], float)[t > 36])
        c = med([v["U12"] - v["D12"] for v in U.values()]) / 24; L = {tuple([rows[i]["speaker"]] + rows[i]["var"].split("-")): med(u[t > 10]) / c for i, (t, u) in C.items() if "step" not in i}
        res = {"low<med": [], "med<high": [], "low<high": []}; other = {"pitch": [], "weight": []}; per = {}
        for (s, p, r, w) in L:
            for a, b in (("low", "med"), ("med", "high"), ("low", "high")):
                if r == a and (s, p, b, w) in L: d = L[(s, p, b, w)] - L[(s, p, a, w)]; res[f"{a}<{b}"].append(d); per.setdefault(s, []).append(d > 0)
            if p == "low" and (s, "high", r, w) in L: other["pitch"].append(L[(s, "high", r, w)] - L[(s, p, r, w)])
            if w == "low" and (s, p, r, "high") in L: other["weight"].append(L[(s, p, r, "high")] - L[(s, p, r, w)])
        G = [(L[(b[0], b[1], b[2], b[3])] - L[(a[0], a[1], a[2], a[3])], np.mean(d[:3]), nm) for nm, a, b, d in json.load(open(root + "/vvd/formants.json")) if tuple(a) in L and tuple(b) in L] if os.path.exists(root + "/vvd/formants.json") else []; G = [g for g in G if np.isfinite(g[0]) and np.isfinite(g[1])]; rk = lambda z: np.argsort(np.argsort(z))
        near = [g for g in G if g[2] == "resonance med->high"]; fit = f" | against measured F1-F3: rank corr {np.corrcoef(rk([g[0] for g in G]), rk([g[1] for g in G]))[0, 1]:.2f}, size {np.polyfit([g[1] for g in G], [g[0] for g in G], 1)[0]:.2f}, med->high reads {np.median([g[0] for g in near]):+.1f} of {np.median([g[1] for g in near]):+.1f}" if G else ""
        al = np.array(sum(res.values(), [])); T = []
        for i, (t, u) in C.items():
            if "step" in i: a, b = med(u[(t > 10) & (t <= 18)]), med(u[t > 26]); T.append([next((x - 18 for x, y in zip(t, u) if x > 18 and (y - a - q * (b - a)) >= 0), np.inf) if b > a else np.inf for q in (.5, .9)])
        print(f"{n} {h}: resonance in the right order {100 * np.mean(al > 0):.0f} % of {np.isfinite(al).sum()} pairs (" + ", ".join(f"{k} {100 * np.mean(np.array(v) > 0):.0f} % {med(v):+.1f}" for k, v in res.items()) + f"); per teacher {[round(100 * np.mean(v)) for v in per.values()]} | low->high pitch moves it {med(other['pitch']):+.1f}, weight {med(other['weight']):+.1f} | step halfway / 90 % {np.median([x[0] for x in T]):.1f} / {np.median([x[1] for x in T]):.1f} s, never {sum(np.isinf(x[0]) for x in T)} of {len(T)}{fit}")
