"""private.py -- the same readout over private recordings: an alarm, never a selection criterion (plan, section 3). Everything it writes stays in the folder given by --out.

  python -I private.py --in=<list.json>,<list.json> --out=<private bench dir>        lists as ../desktop/prep.py writes them: [{id, file, sex, speaker?, var?}], files float32, 48 kHz
  node gate.mjs --bench=<private bench dir> --set=own --shipped=all                  the app's gate and the shipped line
  node gate.mjs --bench=<private bench dir> --set=own --collect --raw=<private bench dir>/raw
  python -I bench.py ... --ckpt=<file.pt> --private=<private bench dir>              numbers (<out>/<name>.json) and pictures (<out>/<name>-*.png)

There is no truth here. Listed per recording: where the line stands, how much it moves, how much of the voice is shown, the stated error, how far it stands from the lines beside.
"""
import json, os, shutil, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from common import *


def build(lists, out):
    import praat
    from scipy.signal import resample_poly
    rows, at, g, V, P = [], 0, 0, [], []; os.makedirs(out, exist_ok=True)
    with open(f"{out}/own.i16", "wb") as f:
        for l in lists:
            for r in json.load(open(l)):
                x = resample_poly(np.fromfile(r["file"], "<f4").astype(np.float64), 1, 3)
                n = len(x) // HOP * HOP
                x = np.clip(np.nan_to_num(x[:n]), -1, 1).astype(np.float32)
                (np.round(x * 32767)).astype("<i2").tofile(f)
                v, p = praat.track(x)
                V.append(v)
                P.append(p)
                tag = os.path.splitext(os.path.basename(l))[0]
                who = str(r.get("speaker", tag))
                rows.append(dict(id=f"{tag}:{r['id']}", set="own", speaker=who, voice=who, sex=r.get("sex") or "F", grp=who, cond=str(r.get("var", "as recorded")), group=None, seen=0, start=at, n=n, gstart=g, steps=[[0.0, 0.0]], kind=None, ref=None, ref_from_s=0.0, extra={}))
                at += n
                g += n // HOP
    np.concatenate(V).tofile(f"{out}/own.voice.u8")
    np.concatenate(P).astype(np.float16).tofile(f"{out}/own.f0.f16")
    json.dump(rows, open(f"{out}/own.json", "w"))
    print(f"{len(rows)} recordings, {at / SR / 60:.0f} min")


def look(out, raw0, name, ckpt, const, beside=("T2", "S0")):
    """raw0: the public raw folder, for the constants of the lines beside; T2 is beside once it was looked at itself"""
    import run as RUN, pictures
    from line import Line, the_set
    raw = f"{out}/raw"
    S = the_set(out, "own")
    RUN.save(raw, name, "own", RUN.run_set(RUN.load(ckpt), S))
    json.dump(const, open(f"{raw}/{name}/const.json", "w"))
    for b in beside:
        if b != name and os.path.isdir(f"{raw}/{b}") and os.path.exists(f"{raw0}/{b}/const.json"): shutil.copy(f"{raw0}/{b}/const.json", f"{raw}/{b}/const.json")
    lines = [l for l in (Line(out, raw, n) for n in (name,) + tuple(b for b in beside if b != name)) if l.has("own")]
    h = const.get("h_balanced", 0.6)
    V = [l.view("own", h, "app") for l in lines]
    m = S.V & S.on & S.tenth & (S.time > 4)
    R = []
    for i, r in enumerate(S.rows):
        o = dict(id=r["id"], who=r["grp"], var=r["cond"])
        for l, v in zip(lines, V):
            k = m[i] & v.shown[i] & np.isfinite(v.x[i]); q = v.x[i][k]
            if len(q) > 5:
                o[l.name] = dict(place=round(float(np.median(q)), 1), sd=round(float(q.std()), 1), p10_90=[round(float(z), 1) for z in np.percentile(q, (10, 90))], shown=round(100 * k.sum() / max(1, m[i].sum())), stated=round(float(np.sqrt(np.mean(v.s[i][k] ** 2))), 1))
        R.append(o)
    json.dump(R, open(f"{out}/{name}.json", "w"), indent=1); ids = [r["id"] for r in S.rows]
    for k in range(0, len(ids), 4):
        pictures.draw(out, raw, [l.name for l in lines], "own", ids[k:k + 4], f"{out}/{name}-{k // 4 + 1:02d}.png", "app", h)
    print(f"{len(R)} private recordings: {out}/{name}.json and pictures beside it")


if __name__ == "__main__":
    A = args(); idle(); build(A["in"].split(","), A["out"])
