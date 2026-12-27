"""listeners.py -- does a line's reading follow what listeners hear as dark or bright in a voice, once pitch is taken out? (measurements/resonance-net-prereg-2026-12-21.md, round 4)

  python -I listeners.py make  --out=<dir> --pool=<dir with train.json and train.i16.npy> --labels=<csv>
  python -I listeners.py score --out=<dir> --raw=<dir> --nets=N3,T2 --ckpts=<dir> --labels=<csv> [--consts=<bench raw dir>] [--json=<file>]

LABELS: DreamVoiceDB (MIT), huggingface.co/datasets/Higobeatz/DreamVoiceDB at ca05f776, dreamvoice_s1_raw_label.csv (sha256 cd625cac...): eight trained listeners put each of 900 speakers on six steps from "Very Dark" to "Very Bright".
Not copied here. Only the ratings are used, never for training or for the choice of a network's sound. SOUND: 36 s of each LibriSpeech reader (CC BY 4.0) among the 900 that the pool holds.
The number: rank correlation within women and within men between reading and mean rating, after the ranks of the reader's median pitch are taken out of both. A reading that only follows pitch scores 0.
WHAT IT CANNOT SHOW: the readers' sound (not the ratings) was in the training of T2 and of every network of this study, so this is no test on unknown people.
"""
import csv, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from common import *

STEPS = {"Very Dark (Rich)": -3, "Dark (Rich)": -2, "Somewhat Dark (Rich)": -1, "Somewhat Bright (Thin)": 1, "Bright (Thin)": 2, "Very Bright (Thin)": 3}


def ratings(f):
    o = {}
    for r in csv.DictReader(open(f, encoding="utf8")):
        n = np.array([float(r[k] or 0) for k in STEPS])
        if n.sum(): o[r["speaker_id"]] = float(n @ np.array(list(STEPS.values())) / n.sum())
    return o


def make(A):
    import praat
    D = ratings(A["labels"]); X = np.load(A["pool"] + "/train.i16.npy", mmap_mode="r"); base = f"{A['out']}/listen"; os.makedirs(A["out"], exist_ok=True); rows, at, g = [], 0, 0; F = [open(f"{base}.{k}", "wb") for k in ("i16", "voice.u8", "f0.f16")]
    for q in json.load(open(A["pool"] + "/train.json")):
        if q["speaker"] not in D: continue
        a = 60 * SR if q["n"] >= 100 * SR else 0; x = np.asarray(X[q["row"], a:min(q["n"], a + 36 * SR)], np.float32); x = x * .05 / (np.sqrt(np.mean(np.square(x, dtype=float))) + 1e-9); n = len(x) // HOP * HOP; x = np.clip(x[:n], -1, 1)
        v, f = praat.track(x); np.round(x * 32767).astype("<i2").tofile(F[0]); v.tofile(F[1]); f.astype(np.float16).tofile(F[2])
        rows.append(dict(id=q["speaker"], set="listen", voice=q["speaker"], speaker=q["speaker"], sex=q["sex"], grp=None, cond="clean", group=None, kind="reader", seen=1, start=at, n=n, gstart=g, steps=[[0, 0]], ref=None, ref_from_s=1.0)); at += n; g += n // HOP
    for f in F: f.close()
    json.dump(rows, open(base + ".json", "w")); print("listen", len(rows), "readers,", round(at / SR / 3600, 2), "h")


def rank(v):
    from scipy.stats import rankdata
    return rankdata(v) / len(v) - (len(v) + 1) / 2 / len(v)


def apart(a, b, c):
    """rank correlation of a and b after the ranks in c are taken out of both"""
    X = np.column_stack([rank(q) for q in c] + [np.ones(len(a))]); a, b = (v - X @ np.linalg.lstsq(X, v, rcond=None)[0] for v in (rank(a), rank(b))); return float(a @ b / np.sqrt((a @ a) * (b @ b)))


def score(A):
    import run as RUN, line as LN
    S = LN.the_set(A["out"], "listen"); D = ratings(A["labels"]); y = np.array([D.get(i, np.nan) for i in S.voice_id]); f0 = np.array([np.median(z[z > 0]) for z in (S.f0[S.g0[i]:S.g0[i + 1]] for i in range(len(S.rows)))]); R, o = {}, {}
    for n in A["nets"].split(","):
        f = f"{A['raw']}/{n}/listen.npy"
        if not os.path.exists(f) or os.path.getmtime(f) < max(os.path.getmtime(f"{A['ckpts']}/{n}.pt"), os.path.getmtime(f"{A['out']}/listen.json")): RUN.save(A["raw"], n, "listen", RUN.run_set(RUN.load(f"{A['ckpts']}/{n}.pt"), S, seconds=160))
        c = f"{A.get('consts', A['raw'])}/{n}/const.json"; R[n] = LN.Line(A["out"], A["raw"], n, const=json.load(open(c)) if os.path.exists(c) else None).level("listen", 1.0)
    first = list(R)[0]
    for sx in "FM":
        k = np.flatnonzero((S.sex == sx) & np.isfinite(y) & np.all([np.isfinite(v) for v in R.values()], 0)); g = np.random.default_rng(0); B = [g.integers(0, len(k), len(k)) for _ in range(400)]; q = lambda f: [round(float(v), 3) for v in np.quantile([f(k[i]) for i in B], [.05, .95])]
        print(f"{'women' if sx == 'F' else 'men'}, {len(k)} readers; pitch alone {apart(f0[k], y[k], []):+.2f}")
        for n, v in R.items():
            f = lambda i, v=v: apart(v[i], y[i], [f0[i]]); d = lambda i, v=v: f(i) - apart(R[first][i], y[i], [f0[i]]); o[f"{n} {sx}"] = r = dict(n=len(k), pitch_out=f(k), ci=q(f), all=apart(v[k], y[k], []), with_pitch=apart(v[k], f0[k], []), against_first=d(k), against_ci=q(d))
            print(f"  {n:6s} pitch out {r['pitch_out']:+.2f} [{r['ci'][0]:+.2f} {r['ci'][1]:+.2f}] | as it is {r['all']:+.2f} | reading with pitch {r['with_pitch']:+.2f}" + (f" | minus {first} {r['against_first']:+.3f} [{r['against_ci'][0]:+.3f} {r['against_ci'][1]:+.3f}]" if n != first else ""))
    if "json" in A: json.dump(o, open(A["json"], "w"), indent=1)


if __name__ == "__main__":
    do = dict(make=make, score=score)[sys.argv.pop(1)]; idle(); do(args())
