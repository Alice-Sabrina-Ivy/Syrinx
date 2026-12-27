"""prepare.py -- once before the first training: formant tracks of every reader, the readers kept out, and how often each of the others is drawn (readers.py reads the result).

  python -I prepare.py --speech=<dir> --more=<dir> --stats=<json> --out=<dir> [--compare=<number>]

--stats: [{speaker: "libri:<id>", f0: median pitch in Hz}, ...] for the readers of --speech (those of --more carry their own). Writes to --out, and carries on where it stopped:
  tracks.u16   (frames, 9) uint16, 100 frames a second: F1-F4 and their bandwidths in Hz with holes filled, 1 = a believable voiced frame
  tracks.json  per reader {i, start, n (frames), ceil (analysis ceiling), m (mean ln F1-F4 over the believable frames), ok (their share), f0}
  split.json   readers never trained on (seed 21): live = 6 per pitch group for the test streams, cal = 26 per group and 32 of --speech for the readout's error constants
  shares.npy   how often each reader is drawn (0 = kept out or too short); f0.npy   median pitch in Hz, 0 = not known
--compare=<n>: writes nothing, makes the tracks of n readers again and compares them with those in --out."""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, torch
import pc
from formants import CEILINGS, HOP, SR, smooth, spec, track
from readers import Readers

PIECE, MARGIN = 1000, 32                                  # frames tracked at once, and the overlap on each side
PITCH = ((95, .12), (130, .25), (165, .13), (220, .28), (1e9, .22)); SOURCE = dict(libri=.35, cv22=.50, sm=.15)      # shares by pitch (up to, Hz) and by corpus
level = lambda x: x / x.pow(2).mean(1, keepdim=True).sqrt().clamp(min=1e-5) * .05


def tracks(R, i, n):
    """i: readers, n: their frames -> [(frames x 9 uint16, ceiling, mean ln F1-F4, share)]"""
    def cut(k, a):          # frames a .. a + PIECE with a margin, zeros outside
        lo, hi = (a - MARGIN) * HOP, (a + PIECE + MARGIN) * HOP; o = np.zeros(hi - lo, np.float32); p, q = max(lo, 0), min(hi, R.n[k]); o[p - lo:q - lo] = R.sound(k, p, q - p) / 32767; return o
    P = spec(level(torch.from_numpy(np.stack([cut(k, max(0, int(v)))[:8 * SR] for k in i for v in (n[k] - PIECE) * (np.arange(4) + .5) / 4])).cuda()))
    cost = torch.stack([track(None, c, P=P)[3].view(-1, 4).mean(1) + .05 * ((c - 4900) / 300) ** 2 for c in CEILINGS]); ceil = [CEILINGS[k] for k in cost.argmin(0).tolist()]; out = {k: np.zeros((n[k], 9), np.uint16) for k in i}
    for c in sorted(set(ceil)):
        jobs = [(k, a) for k, v in zip(i, ceil) if v == c for a in range(0, n[k], PIECE)]
        for b in range(0, len(jobs), 96):
            q = jobs[b:b + 96]; F, W, ok, _ = track(level(torch.from_numpy(np.stack([cut(*j) for j in q])).cuda()), c); Z = torch.cat([smooth(F, ok, 3), smooth(W, ok, 5), ok[:, None].float()], 1).round().clamp(0, 65535).cpu().numpy().astype(np.uint16)
            for (k, a), z in zip(q, Z): m = min(PIECE, n[k] - a); out[k][a:a + m] = z[:, MARGIN:MARGIN + m].T
    o = []
    for k, c in zip(i, ceil): v = out[k][:, 8] > 0; o.append((out[k], c, np.log(np.maximum(out[k][v, :4], 1)).sum(0) / max(1, v.sum()), v.mean()))
    return o


def split(R, rows, first):
    """readers kept out; rows: more.json's entries, numbered from first on"""
    g = np.random.default_rng(21); C = [dict(q, i=first + k) for k, q in enumerate(rows) if q["src"] == "cv22" and q["n"] >= 68 * SR]; o = dict(live={}, cal={})
    for name, sex, lo, hi in (("deep", "M", 0, 98), ("men", "M", 100, 150), ("women", "F", 165, 210), ("high", "F", 215, 1e9)): v = [q["i"] for q in C if q["sex"] == sex and lo <= q["f0"] < hi]; p = [v[j] for j in g.permutation(len(v))[:32]]; o["live"][name], o["cal"][name] = p[:6], p[6:]
    o["cal"]["libri"] = [int(j) for x in "FM" for j in g.permutation([i for i in range(first) if R.sex[i] == x])[:16]]; return o


def shares(f0, src, n, out):
    """every pitch group and every corpus at its share, by turns; no reader more than five times the average"""
    f = np.where(f0 > 0, f0, 150.); w = (~np.isin(np.arange(len(f)), out) & (n > 1700 * 160)).astype(float); k = w.sum(); g = np.digitize(f, [p for p, _ in PITCH[:-1]])
    for _ in range(60):
        for j, (_, t) in enumerate(PITCH): w[g == j] *= t / w[g == j].sum()
        for s, t in SOURCE.items(): w[src == s] *= t / w[src == s].sum()
    w = np.minimum(w, 5 * w.sum() / k); return w / w.sum()


if __name__ == "__main__":
    a = pc.args(); pc.priority("idle"); torch.set_num_threads(1); out = a["out"]; os.makedirs(out, exist_ok=True); R = Readers(a["speech"], a["more"], None); n = R.n // HOP; start = np.r_[0, np.cumsum(n)]; first = len(json.load(open(a["speech"] + "/train.json"))); rows = json.load(open(a["more"] + "/more.json")); t0 = time.time()
    st = {q["speaker"]: q.get("f0") for q in json.load(open(a["stats"]))}; f0 = np.array([st.get("libri:" + q["speaker"]) or 0. for q in json.load(open(a["speech"] + "/train.json"))] + [q["f0"] for q in rows]); src = np.array(["libri"] * first + [q["src"] for q in rows])
    if "compare" in a:
        i = [int(k) for k in np.random.default_rng(0).permutation(len(R))[:int(a["compare"])]]; old = np.memmap(out + "/tracks.u16", np.uint16, "r", shape=(int(start[-1]), 9)); J = json.load(open(out + "/tracks.json")); D = [np.abs(z[0].astype(int) - old[start[k]:start[k + 1]]) for k, z in zip(i, tracks(R, i, n))]
        keep = split(R, rows, first); held = [k for v in keep.values() for w in v.values() for k in w]; print(f"{len(i)} readers, {sum(map(len, D))} frames: identical {100 * np.mean([(d == 0).all(1).mean() for d in D]):.2f} %, largest difference {max(d.max() for d in D)} Hz | ceilings differ for {sum(c != J[k]['ceil'] for k, (_, c, _, _) in zip(i, tracks(R, i, n)))}")
        print("split.json the same:", keep == json.load(open(out + "/split.json")), "| shares.npy: largest difference", float(np.abs(shares(f0, src, R.n, held) - np.load(out + "/shares.npy")).max()), "| f0.npy:", float(np.abs(f0 - np.load(out + "/f0.npy")).max())); sys.exit()
    f = out + "/tracks.u16"; done = [json.loads(l) for l in open(out + "/tracks.jsonl")] if os.path.exists(out + "/tracks.jsonl") else []
    if not os.path.exists(f): np.memmap(f, np.uint16, "w+", shape=(int(start[-1]), 9)).flush()
    O = np.memmap(f, np.uint16, "r+", shape=(int(start[-1]), 9)); log = open(out + "/tracks.jsonl", "a"); had = {q["i"] for q in done}; todo = [i for i in range(len(R)) if i not in had]
    for b in range(0, len(todo), 32):
        i = todo[b:b + 32]
        for k, (z, c, m, ok) in zip(i, tracks(R, i, n)): O[start[k]:start[k + 1]] = z; q = dict(i=k, start=int(start[k]), n=int(n[k]), ceil=c, m=m.round(4).tolist(), ok=round(float(ok), 3), f0=float(f0[k]) or None); done.append(q); log.write(json.dumps(q) + "\n")
        O.flush(); log.flush(); print(b + len(i), "of", len(todo), "readers", round(time.time() - t0), "s", flush=True) if b % 320 == 0 else None
    json.dump(sorted(done, key=lambda q: q["i"]), open(out + "/tracks.json", "w"))
    if not os.path.exists(out + "/split.json"): json.dump(split(R, rows, first), open(out + "/split.json", "w"))      # fixed once
    held = [k for v in json.load(open(out + "/split.json")).values() for w in v.values() for k in w]; np.save(out + "/shares.npy", shares(f0, src, R.n, held)); np.save(out + "/f0.npy", f0); print("DONE", len(done), "readers", flush=True)
