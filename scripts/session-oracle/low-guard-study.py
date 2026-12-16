"""low-guard-study.py -- measurements/pitch-low-guard-prereg-2026-12-16.md: replays the voice guard's candidates over the posts of a pitch
worker that also records, per decoded pitch under 130 Hz, the power of partials 1-8 and of the gaps between them (dbg.p = [a, g], dB).
  python -I low-guard-study.py --root=<dir with all.json, pitch/> --refs=<dir,dir with <id>.npy>
"""
import json, os, sys
import numpy as np
arg = {k: v for k, v in (a[2:].split("=", 1) for a in sys.argv[1:])}; root = arg["root"]; rows = json.load(open(root + "/all.json")); TOP = 110; D = []
for r in rows:
    P = [m for c in json.load(open(f"{root}/pitch/{r['id']}.json"))["byChunk"] for m in c]; f = next((f"{d}/{r['id']}.npy" for d in arg["refs"].split(",") if os.path.exists(f"{d}/{r['id']}.npy")), None); R = np.load(f) if f else None
    t = np.array([m[2] for m in P]); i = np.round((t - .04) / .01).astype(int); q = np.where((i >= 0) & (i < len(R)), R[np.clip(i, 0, len(R) - 1)], np.nan) if R is not None else np.zeros(len(P))
    low = np.array([bool(m[4].get("p")) and m[4]["d"] < TOP for m in P]); A = np.array([m[4]["p"][0] if m[4].get("p") else [0] * 8 for m in P], float); G = np.array([m[4]["p"][1] if m[4].get("p") else [0] * 9 for m in P], float); pw = 10 ** (G / 10); gap = 10 * np.log10((pw[:, :-1] + pw[:, 1:]) / 2 + 1e-12)
    D.append(dict(r=r, q=q, low=low, rise=A - gap, h=np.array([m[4].get("h", 0) or 0 for m in P]), d=np.array([m[4]["d"] or 0 for m in P], float), post=np.array([m[1] if m[0] else 0 for m in P], float), vad=np.array([m[3] != 0 for m in P]), hi_pass=np.array([bool(m[0]) and not (m[4].get("p") and m[4]["d"] < TOP) for m in P])))


def play(s, rule):   # -> posted pitch with the rule under TOP, everything else as it was
    ok = s["h"] >= 2 if rule is None else (s["rise"][:, :rule[0]] >= rule[1]).sum(1) >= rule[2]; out = np.where(s["low"], 0, s["post"]); streak = 0
    for k in np.flatnonzero(s["low"] | s["hi_pass"]):
        if not s["low"][k]: streak = 0; continue
        streak = 0 if ok[k] else streak + 1
        if streak < 4: out[k] = s["d"][k]
    return out
def right(p, q): return (p > 0) & (np.abs(np.log(np.maximum(p, 1) / np.maximum(np.nan_to_num(q), 1))) < .05)
grp = lambda s: s["r"].get("group"); isman = lambda s: s["r"]["sex"] == "M" and not str(grp(s)).startswith(("the user", "priv")); floor = lambda s: grp(s) in ("read", "ears")
RULES = [None] + [(n, x, c) for n in (6, 8) for x in (4, 6, 8, 10) for c in (2, 3, 4)]; out = []
for R in RULES:
    Z = [(s, play(s, R)) for s in D]; o = {}
    cat = lambda w: (np.concatenate([p for s, p in Z if w(s)]), np.concatenate([s["q"] for s, p in Z if w(s)]), np.concatenate([s["vad"] for s, p in Z if w(s)]))
    for nm, w in (("A", isman), ("user", lambda s: str(grp(s)).startswith("the user"))): p, q, v = cat(w); k = (q >= 50) & (q < 80); o[nm] = 100 * (right(p, q) & v)[k].mean()
    for x in "MF": p, q, v = cat(lambda s: floor(s) and s["r"]["sex"] == x); k = (q >= 75) & (q < 400); p = p * v; o["B" + x] = 100 * right(p, q)[k].mean(); o["C" + x] = 100 * ((p > 0) & (np.abs(np.log(np.maximum(p, 1) / np.maximum(q, 1)) + np.log(2)) < .06))[k].mean(); un = q == 0; o["S" + x] = 100 * ((p[un] > 0) & (p[un] < TOP)).mean()
    for g, nm in ((True, "on"), (False, "off")):
        e = {s["r"]["id"]: 100 * np.mean((p > 0) & (p < TOP) & (s["vad"] | (not g))) for s, p in Z if grp(s) == "esc" and s["r"]["kind"] == "sound"}; o["N" + nm] = np.mean(list(e.values())); w = max(e, key=e.get); o["W" + nm] = e[w]; o["w" + nm] = w[4:]; o["syn" + nm] = max(100 * np.mean((p > 0) & (p < TOP) & (s["vad"] | (not g))) for s, p in Z if grp(s) == "noise")
    out.append((R, o))
b = out[0][1]
print("rule (partials, dB, at least) | A men 50-80 | the user | B men / women | C men / women | drawn in silences <110, men / women | real noise, gate on: mean, worst | gate ignored | synthetic on / ignored | passes")
for R, o in out:
    ok = o["Non"] <= b["Non"] + 1 and o["Won"] <= b["Won"] + 5 and o["Noff"] <= b["Noff"] + 3 and o["Woff"] <= b["Woff"] + 10 and o["synon"] <= b["synon"] + 1 and o["synoff"] <= b["synoff"] + 1 and all(o[x] >= b[x] - .3 for x in ("BM", "BF")) and all(o[x] <= b[x] + .3 for x in ("CM", "CF"))
    print(f"{'present guard' if R is None else R} | {o['A']:.1f} | {o['user']:.1f} | {o['BM']:.2f} / {o['BF']:.2f} | {o['CM']:.2f} / {o['CF']:.2f} | {o['SM']:.2f} / {o['SF']:.2f} | {o['Non']:.2f}, {o['Won']:.1f} {o['won']} | {o['Noff']:.2f}, {o['Woff']:.1f} {o['woff']} | {o['synon']:.1f} / {o['synoff']:.1f} | {'yes' if ok else 'no'}")
