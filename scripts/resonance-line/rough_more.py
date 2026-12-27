"""rough_more.py -- three more sets for rough.mjs, whose makers allow evaluation alone (measurements/resonance-rough-2-prereg-2026-12-26.md): only reported, never a reason to choose.

  python -I rough_more.py --data=<study folder> --out=<dir> --part=scoring [--sets=esc,ears,healthy]

-> <out>/<set>.0.json, .i16 as rough_sets.py's.  esc: ESC-50 folds 1 to 4 without human sounds, one stream a category.  ears: 8 s of the usual voice, then the same person's high voice (the 40 open people of EARS).
healthy: a sentence, then nine held vowels of healthy speakers of the Saarbruecken database whom earlier steps have used."""
import csv, datetime, glob, importlib.util, io, json, os, zipfile
HERE = os.path.dirname(os.path.abspath(__file__)); spec = importlib.util.spec_from_file_location("rough_sets", HERE + "/rough_sets.py"); R = importlib.util.module_from_spec(spec); spec.loader.exec_module(R)
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly
C, SR, D, OUT = R.C, R.SR, R.C.D, R.arg["out"]; assert not C.CLOSED
person = lambda i, name, sex, grp, x=None: dict(i=i, speaker=name, sex=sex, grp=grp, live=0, x=x)


def esc():
    z = zipfile.ZipFile(D + "/esc/esc50.zip"); m = next(n for n in z.namelist() if n.endswith("esc50.csv")); by = {}
    for r in csv.DictReader(io.StringIO(z.read(m).decode())):
        if r["fold"] in "1234" and not 20 <= int(r["target"]) < 30: by.setdefault(r["category"], []).append(r["filename"])
    for k, (c, f) in enumerate(sorted(by.items())):
        mono = lambda n: (lambda y: y if y.ndim == 1 else y[:, 0])(sf.read(io.BytesIO(z.read(m.rsplit("meta/", 1)[0] + "audio/" + n)))[0]); yield R.stream(person(90000 + k, f"esc-{c}", "-", "-"), "sounds", c, np.concatenate([resample_poly(mono(n), 160, 441) for n in sorted(f)]), to=None)


def ears():
    who = {r["speaker"]: r["sex"] for r in C.ears_rows()}; root = C.ears_root()
    def said(p, how, s):
        x, n = [], 0
        for f in sorted(glob.glob(glob.escape(f"{root}/{p}") + f"/rainbow_*_{how}.wav")):
            if n >= s * SR: break
            y, sr = sf.read(f); y = C.CF.trimmed((y if y.ndim == 1 else y[:, 0]).astype(np.float32), sr)
            if y is not None: x.append(y); n += len(y)
        return np.concatenate(x)[:s * SR].astype(float) if n >= .7 * s * SR else None
    for k, p in enumerate(sorted(who)):
        a, b = said(p, "regular", R.A_S), said(p, "highpitch", R.B_S)
        if a is not None and b is not None: yield R.stream(person(91000 + k, f"e{k}", who[p], "ears", R.level(a)), "high", "usual, then high", b)


def healthy():
    z = zipfile.ZipFile(D + "/work/data/raw/svd/healthy.zip"); names = set(z.namelist()); day = lambda s: datetime.date.fromisoformat(s[:10]) if s[4:5] == "-" else datetime.datetime.strptime(s[:10], "%d.%m.%Y").date(); want = [f"{v}_{p}" for v in "aiu" for p in "nlh"]; by = {"F": {}, "M": {}}
    for r in csv.DictReader(io.StringIO(z.read("overview.csv").decode("utf-8-sig"))):
        i, sx = r["AufnahmeID"], {"w": "F", "m": "M"}.get(r["Geschlecht"].lower())
        try: age = (day(r["AufnahmeDatum"]) - day(r["Geburtsdatum"])).days / 365.25
        except ValueError: continue
        f = {e: next((n for n in (f"{i}/{i}-{e}.nsp", f"{i}/vowels/{i}-{e}.nsp", f"{i}/sentences/{i}-{e}.nsp") if n in names), None) for e in (*want, "phrase")}
        if sx and age >= 18 and all(f[e] for e in want): by[sx].setdefault(r["SprecherID"], f)
    at16 = lambda n: (lambda x, sr: resample_poly(x / 32768., 16, sr // 1000))(*C.CL.nsp(z.read(n)))
    for g, sx in enumerate("FM"):
        ids = sorted(by[sx]); used = [ids[j] for j in np.random.default_rng([20261222, 3, g]).permutation(len(ids))[:100]]  # the 100 of the resonance study's first confirmation, as make.py's practice
        for k, s in enumerate([s for s in used if by[sx][s]["phrase"]][:40]):
            f = by[sx][s]; gap = np.zeros(SR // 2); parts = [R.level(at16(f[e]) - np.mean(at16(f[e]))) for e in want]; q = person(92000 + 100 * g + k, f"s{sx}{k}", sx, "healthy"); phrase = at16(f["phrase"]); y = np.concatenate([p for v in parts for p in (v, gap)])
            row, x = R.stream(q, "vowels", "sentence, then held vowels", np.concatenate([R.level(phrase - phrase.mean()), gap, y]), to=None); row["vowels"] = [row["b"][0] + (len(phrase) + len(gap)) / SR, row["b"][1]]; yield row, x


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for s in R.arg.get("sets", "esc,ears,healthy").split(","):
        if os.path.exists(f"{OUT}/{s}.0.json"): continue
        rows = []
        with open(f"{OUT}/{s}.0.i16", "wb") as f:
            for row, y in {"esc": esc, "ears": ears, "healthy": healthy}[s](): rows.append(dict(row, pack=f"{s}.0.i16", start=f.tell() // 2, n=len(y), res=True, set=s)); y.tofile(f)
        json.dump(rows, open(f"{OUT}/{s}.0.json", "w")); print(s, len(rows), "streams,", round(sum(r["n"] for r in rows) / SR / 60), "min", flush=True)
