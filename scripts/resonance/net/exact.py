"""exact.py -- training voices whose tract is known exactly and whose pitch was never touched by the training's own pitch step (measurements/resonance-net-prereg-2026-12-21.md, round 4).

  python -I exact.py --out=<dir> --bodies=<bodies.exe of ../net-bench/chimera> --dict=<cmudict.txt.gz> --texts=<folder with LibriSpeech parquet files> [--n=300 --jobs=2]

n women and n men of the CHIMERA engine (MIT), none of them near a body of the test (../net-bench/physical.py, part "train"). Every body reads one text twice, at two pitches drawn without regard to the body (75-330 Hz, even in ln), with its own
breathiness and tension each time; in half of the bodies the second one is also up to 10 % larger or smaller. Right value = the engine's own resonances, vowels averaged. Texts: transcripts of LibriSpeech (public domain books).
-> <out>/exact.i16 (2 x n x 2 versions, LONG samples each, 16 kHz), exact.json [{body, sex, truth: [ln, ln], f0: [Hz, Hz]}]. Stopped and started again it goes on where it was.
"""
import glob, json, math, os, subprocess, sys
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "net-bench")]
import numpy as np
import pc

LONG, WORDS = 160000, 34


def plan(n, texts):
    import pyarrow.parquet as pq
    from physical import chimera_bodies
    g = np.random.default_rng(77); T = []
    for f in sorted(glob.glob(texts + "/train*.parquet"))[::8]: T += [t for t in pq.ParquetFile(f).read_row_group(0, columns=["text"]).column("text").to_pylist() if len(t.split()) >= WORDS]
    J = []; B = chimera_bodies("train", n); test = [tuple(map(float, b.split(",")[1:3])) for q in ("dev", "confirm") for _, _, b in chimera_bodies(q)]; near = lambda b, q: any(abs(float(b.split(",")[1]) * math.exp(-q / 100) - s) < .008 and abs(float(b.split(",")[2]) - r) < .03 for s, r in test)
    for k in g.permutation(len(B)):
        name, sx, b = B[k]; w = T[int(g.integers(len(T)))].lower().split()[:WORDS]; text = " ".join(w[:WORDS // 2]) + ", " + " ".join(w[WORDS // 2:]) + "."; p = (0., float(g.uniform(-10, 10)) if g.random() < .5 else 0.)
        while near(b, p[1]): p = (0., float(g.uniform(-10, 10)))
        V = []
        for q in p: v = b.split(","); v[1] = f"{float(v[1]) * math.exp(-q / 100):.5f}"; V.append(dict(body=",".join(v), f0=round(float(np.exp(g.uniform(math.log(75), math.log(330)))), 1), breath=round(float(g.uniform(.1, .55)), 3), tension=round(float(g.uniform(.33, .55)), 3)))
        J.append(dict(name=name, sex=sx, text=text, versions=V))
    return J


def main():
    a = pc.args(); pc.priority("below"); out = a["out"]; os.makedirs(out + "/parts", exist_ok=True); J = plan(int(a.get("n", 300)), a["texts"]); jobs = int(a.get("jobs", 2)); L = []; ctx = dict(creationflags=0x4000) if os.name == "nt" else {}
    f = lambda j, k: f"{out}/parts/{j['name']}-{k}.f32"; whole = lambda q: os.path.exists(q) and os.path.getsize(q) > 4 * 48000 * 4 and bool(np.any(np.fromfile(q, "<f4", 4800, offset=os.path.getsize(q) - 4 * 48000)))
    for j in J:
        for k, v in enumerate(j["versions"]):
            if not whole(f(j, k)):
                if os.path.exists(f(j, k)): os.remove(f(j, k))
                L.append("\t".join([f(j, k), v["body"], str(v["f0"]), str(v["breath"]), str(v["tension"]), "1", j["text"]]))
    print(len(J), "bodies,", len(L), "voices to render", flush=True); P = []
    for k in range(min(jobs, len(L))): open(f"{out}/parts/jobs{k}.txt", "w", encoding="utf8").write("\n".join(L[k::jobs]) + "\n"); P.append(subprocess.Popen([a["bodies"], f"{out}/parts/jobs{k}.txt", a["dict"]], **ctx))
    assert all(p.wait() == 0 for p in P), "a renderer stopped with an error"
    collect(out, a["bodies"], J, f, ctx)


def collect(out, exe, J, f, ctx):
    """joins what is there: bodies with both versions"""
    from scipy.signal import resample_poly
    from common import WEIGHTS
    J = [j for j in J if all(os.path.exists(f(j, k)) and os.path.getsize(f(j, k)) > 4 * 48000 * 4 for k in (0, 1))]; open(out + "/parts/bodies.txt", "w").write("\n".join(dict.fromkeys(v["body"] for j in J for v in j["versions"])) + "\n"); F = {}
    for l in subprocess.run([exe, "--formants", out + "/parts/bodies.txt"], capture_output=True, text=True, encoding="utf8", check=True, **ctx).stdout.splitlines(): b, v, q = l.split("\t"); F.setdefault(b, {})[v] = [float(z) for z in q.split()[:4]]
    rows = []
    with open(out + "/exact.i16.part", "wb") as h:
        for j in J:
            q = [F[v["body"]] for v in j["versions"]]; both = [k for k in q[0] if len(q[0][k]) == 4 and len(q[1].get(k, ())) == 4]; t = [float(np.log([w[k] for k in both]).mean(0) @ np.array(WEIGHTS)) for w in q]      # the same vowels in both
            for k in (0, 1): x = resample_poly(np.fromfile(f(j, k), "<f4").astype(float), 1, 3); x = np.resize(x, LONG); x = x - x.mean(); (np.clip(x * .05 / np.sqrt(np.mean(x ** 2)) * 8192, -32767, 32767)).round().astype("<i2").tofile(h)
            rows.append(dict(body=j["name"], sex=j["sex"], truth=t, f0=[v["f0"] for v in j["versions"]]))
    os.replace(out + "/exact.i16.part", out + "/exact.i16"); json.dump(rows, open(out + "/exact.json", "w")); T = np.array([r["truth"] for r in rows]); L = np.log([r["f0"] for r in rows]); print(len(rows), f"bodies with both versions; right values spread {100 * T.std():.1f} %, r with ln pitch {np.corrcoef(T.ravel(), L.ravel())[0, 1]:+.2f}", flush=True)


if __name__ == "__main__": main()
