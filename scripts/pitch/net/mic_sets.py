"""mic_sets.py -- the test cells of amendment 13 (measurements/pitch-net-prereg-2026-12-21.md): cells of even_sets.py and even_sets2.py once more, as a microphone at a desk hears them. Tests only: nothing here may be trained on.

  python -I mic_sets.py --rows=<even.json>,<even3.json> --out=<dir> [--shard=0/2] place      the sounds
  python -I mic_sets.py --out=<dir> list                                                     joins the rows into <dir>/mic.json and prints the hash that freezes them
  python -I mic_sets.py --rows=<even.json> --frames=<r1s.json> --out=<dir> steady            <dir>/r1s-steady.json: the frames of R1s around which the truth stays on its rate for .1 s either way

webcam  low cut of second order at 110-220 Hz, high cut at 5-7 kHz, ONE echo 2-12 ms late and 8-18 dB weaker, room noise 18-30 dB under the voice. Harsh: a single reflection that is 8 dB weaker after 8 ms does not come from a wall
room    the same low cut and noise, the desk 1-3 ms late and 6-12 dB weaker, and a tail (.2-.5 s, 4-12 dB under the direct sound): no single strong echo, what a desk in a room usually gives
Truth, marks and true changes are those of the clean stream: the direct sound comes first and keeps its moment. Every draw comes from the kind and the stream's name.
"""
import glob, hashlib, json, os, sys, zlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt
from common import SR, args, polite

TAKEN = dict(webcam=("c1", "c2", "c3", "h1", "l1", "t1", "s5"), room=("c1", "c2", "c3", "h1", "l1", "t1", "s5", "s0", "even"))


def heard(x, kind, g):
    n = len(x); fc = np.exp(g.uniform(np.log(110), np.log(220))); y = sosfilt(butter(2, fc, "high", fs=SR, output="sos"), x)
    if kind == "webcam": y = sosfilt(butter(2, g.uniform(5000, 7000), "low", fs=SR, output="sos"), y); m, a = int(g.uniform(.002, .012) * SR), g.uniform(8, 18); plan = dict(echo_ms=round(m / 16, 2), echo_db=round(-a, 1)); y = y + 10 ** (-a / 20) * np.r_[np.zeros(m), y[:-m]]
    else:
        m, a, t60, drr = int(g.uniform(.001, .003) * SR), g.uniform(6, 12), g.uniform(.2, .5), g.uniform(4, 12); t = np.arange(SR // 2) / SR; h = g.normal(size=len(t)) * 10 ** (-3 * t / t60) * (t > .004); h *= 10 ** (-drr / 20) / np.sqrt((h ** 2).sum()); h[0] = 1; h[m] += 10 ** (-a / 20); y = fftconvolve(y, h)[:n]; plan = dict(desk_ms=round(m / 16, 2), desk_db=round(-a, 1), t60=round(t60, 2), tail_db=round(-drr, 1))
    sn, u = g.uniform(18, 30), g.uniform(.4, .9); f = np.maximum(np.fft.rfftfreq(n, 1 / SR), 50); z = np.fft.irfft(np.fft.rfft(g.normal(size=n)) / f ** u, n); y = y + z / z.std() * np.sqrt((y ** 2).mean()) * 10 ** (-sn / 20); return y / np.sqrt((y ** 2).mean()) * .05, dict(low_cut=round(fc), noise_db=round(-sn), **plan)


def place(a):
    n, of = map(int, a.get("shard", "0/1").split("/")); [os.makedirs(f"{a['out']}/{k}", exist_ok=True) for k in ("s", "rows")]; J = sorted((r for f in a["rows"].split(",") for r in json.load(open(f))), key=lambda r: r["id"])[n::of]; R = []
    for kind, cells in TAKEN.items():
        for r in J:
            if r["cell"] not in cells: continue
            id = f"{kind}-{r['id']}"; y, plan = heard(np.fromfile(r["file"], "<f4").astype(float)[::3], kind, np.random.default_rng((20261224, zlib.crc32(id.encode())))); p = f"{a['out']}/s/{id}.f32"; resample_poly(y, 3, 1).astype("<f4").tofile(p)
            q = {k: v for k, v in r.items() if k not in ("aud", "odd", "pulses", "kind", "plan")}; q.update(id=id, file=p, kind=None, place=plan, cells={k: [f"{kind}: {c}" for c in v] for k, v in r["cells"].items()}, clean=r["id"])
            if r.get("turns"): q["turns"] = [[b, e, f"{kind}: {c}"] for b, e, c in r["turns"]]
            R.append(q)
        print(kind, len(R), "streams", flush=True)
    json.dump(R, open(f"{a['out']}/rows/place{n}.json", "w"))


def join(a):
    R = sorted((r for f in sorted(glob.glob(a["out"] + "/rows/*.json")) for r in json.load(open(f))), key=lambda r: r["id"]); assert len({r["id"] for r in R}) == len(R); h = hashlib.sha256()
    for r in R: h.update(json.dumps([r["id"], r["sex"], r["speaker"], r["cells"], r.get("turns"), r.get("cap")], sort_keys=True).encode()); [h.update(open(r[k], "rb").read()) for k in ("file", "truth", "marks")]
    json.dump(R, open(a["out"] + "/mic.json", "w"), indent=0); print(len(R), "streams,", round(sum(r["seconds"] for r in R) / 60), "min; sha256", h.hexdigest())


def steady(a):
    F = json.load(open(a["frames"]))["R1s strongest fifth"]; o, n, k = {}, {}, {}
    for r in json.load(open(a["rows"])):
        if r["id"] not in F: continue
        c = np.nan_to_num(np.load(r["truth"]).astype(float))          # undecided counts as not steady
        for i in F[r["id"]]:
            q = c[max(0, i - 10):i + 11]; n[r["sex"]] = n.get(r["sex"], 0) + 1
            if i >= 10 and len(q) == 21 and (q > 0).all() and (np.abs(np.log2(q / c[i])) <= 1 / 3).all(): o.setdefault(r["id"], []).append(i); k[r["sex"]] = k.get(r["sex"], 0) + 1
    json.dump({"R1s, truth steady for .2 s": o}, open(a["out"] + "/r1s-steady.json", "w"), sort_keys=True); print("steady", k, "of", n)


if __name__ == "__main__": a = args(); polite(int(a.get("cores", 0)), below=True); os.makedirs(a["out"], exist_ok=True); [dict(place=place, list=join, steady=steady)[k](a) for k in sys.argv[1:] if not k.startswith("--")]
