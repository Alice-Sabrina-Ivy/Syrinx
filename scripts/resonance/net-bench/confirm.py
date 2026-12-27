"""confirm.py -- the closed confirmation sets of measurements/resonance-net-prereg-2026-12-21.md (sections 3 and 18), built once, with the development sets' own functions and new draws.

  python -I confirm.py --open-confirmation=<commit that froze network, readout and constants> --out=<dir> --archive=<dir with cv22conf.i16 / .json / .stats.json> \
                    --nst=<close.tar.gz>,<distant.tar.gz> --nst-people=<json> --svd=<healthy.zip> --ears=<prepared closed people> --libri=<dir of parquet files> --speakers=<SPEAKERS.TXT> \
                    --esc=<esc50.zip> --sim=<dir>,<dir> [--sets=live,...]

Nothing here looks at a network. Readers are chosen by pitch, sex label and recording quality. People are numbered; no id of a corpus is written into a set's file.
"""
import csv, datetime, glob, io, json, math, os, sys, tarfile, time, zipfile
from concurrent.futures import ProcessPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import make as MK
from common import *
import praat
A = MK.A
A["seed"] = "20261222"
nz = MK.nz
draw = lambda *k: np.random.default_rng([int(A["seed"]), *k])
_cond = MK.conditions
MK.conditions = lambda w, name, items, seed, conds: _cond(w, name, items, seed + 1000, conds)      # new damage, rooms and creak


class Fresh:
    """readers of the closed archive: the 48 voices, and everybody else for the place scale"""

    def __init__(v):
        D = A["archive"]; I = {s["speaker"]: s for s in json.load(open(f"{D}/cv22conf.json"))}; v.X = np.memmap(f"{D}/cv22conf.i16", np.int16, "r"); ok = []; why = {}
        for o in json.load(open(f"{D}/cv22conf.stats.json")):      # the rules of the training selection
            s = I[o["speaker"]]
            bad = "no pitch" if not o.get("f0") else "little voice" if o["voiced"] < 20 else "telephone band" if o["hf"] < -34 else "noisy" if o["margin"] < 20 else "several people" if (o["odd"] or 0) >= 0.2 or (o["clip_sd"] or 0) > 3.5 else "under 20" if o.get("age") == "teens" else "no sex label" if o["sex"] not in ("F", "M") else None
            why[bad or "kept"] = why.get(bad or "kept", 0) + 1
            if not bad: ok.append(dict(start=s["start"], n=s["n"], sex=o["sex"], f0=o["f0"], key=o["speaker"]))
        ok.sort(key=lambda q: q["key"])
        x = [np.asarray(v.X[q["start"]:q["start"] + min(q["n"], 30 * SR)], np.float32) / 32767 for q in ok if q["f0"] < 105]
        for q, f in zip([q for q in ok if q["f0"] < 105], MK.pool.map(praat.median_pitch, x)): q["f0"] = f or q["f0"]
        for i, q in enumerate(ok): q.update(voice=f"c{i}", speaker=f"c{i}", grp=MK.BAND(q["f0"], q["sex"]), src="own", dur=q["n"] / SR, get=v.getter(q))
        v.ok, v.chosen = ok, []
        for g, name in enumerate(("deep", "men", "women", "high")):
            c = [q for q in ok if q["grp"] == name and q["n"] >= 100 * SR]; p = sorted(draw(1, g).permutation(len(c))[:12]); v.chosen += [dict(c[j], k=k) for k, j in enumerate(p)]; why[name] = f"{len(p)} of {len(c)}"
        print("archive:", why, flush=True)

    def getter(v, q):
        return lambda a=0.0, b=None: nz(np.asarray(v.X[q["start"] + int(a * SR):q["start"] + (q["n"] if b is None else min(q["n"], int(b * SR)))], np.float32) / 32767)

    def live(v): return [dict(q) for q in v.chosen]

    def pick(v, grp, n, seed):
        c = [q for q in v.chosen if q["grp"] == grp]
        return [dict(c[j]) for j in sorted(draw(2, seed, len(grp)).permutation(len(c))[:n])]

    def others(v):
        took = {q["voice"] for q in v.chosen}
        return [q for q in v.ok if q["voice"] not in took]


who = MK.who


def make_clean(V):
    w = MK.Writer("clean")
    for q in V.live():
        x = q["get"](40, min(130, q["dur"])); x = nz(x[:len(x) // HOP * HOP]); w.add(x, w.clean(q["voice"], x), q["voice"], kind="live", extra=dict(src="own", f0=q["f0"]), **who(q))
    w.done()


def make_steady(V):
    """the same people unchanged, and with one step of 6 or 12 % after 24 s"""
    w = MK.Writer("steady")
    for q in V.live():
        x = q["get"](40, min(130, q["dur"])); x = nz(x[:len(x) // HOP * HOP]); key = w.clean(q["voice"], x); me = dict(who(q), grp="archive 10")
        w.add(x, key, q["voice"] + "-L", kind="L", ref=f"steady/{q['voice']}-L", **me); n = 24 * SR; f = {}
        for k, r in (("U6", 1.06), ("D6", 1 / 1.06), ("U12", 1.12), ("D12", 1 / 1.12)): f[k] = math.log(r), MK.pool.submit(praat.change, x[:n]), MK.pool.submit(praat.change, x[n:2 * n], r)
        for k, (p, a, b) in f.items(): y = MK.join([a.result(), b.result()]); w.add(y, w.clean(f"{q['voice']}-{k}", y), f"{q['voice']}-{k}", kind=k, steps=((0, 0), (24, 100 * p)), ref=f"steady/{q['voice']}-L", **me)
    w.done()


def make_background(V):
    """10 s of speech, 6 s of something else, 4 s of speech; ESC-50 fold 5 only"""
    import soundfile as sf
    from scipy.signal import resample_poly
    w = MK.Writer("background"); rg = draw(19); L = V.live(); zf = zipfile.ZipFile(A["esc"]); es = [f for f in sorted(zf.namelist()) if f.endswith(".wav") and os.path.basename(f)[0] == "5"]; X = [q["get"](0, 40) for q in L]
    for j, (q, x) in enumerate(zip(L, X)):
        o = nz(X[(j + 17) % len(L)][20 * SR:26 * SR]); G = []
        for k in range(3):
            name = es[rg.integers(len(es))]; e, sr = sf.read(io.BytesIO(zf.read(name))); e = e if e.ndim == 1 else e[:, 0]; g = math.gcd(sr, SR)
            G.append((f"esc{k}", nz(np.resize(resample_poly(e, SR // g, sr // g), 6 * SR)) * 10 ** (-12 / 20), "esc", os.path.basename(name)))
        G += [("voice-12", o * 10 ** (-12 / 20), "voice", None), ("voice-6", o * 10 ** (-6 / 20), "voice-6", None)]
        c = np.concatenate([x[:10 * SR], np.zeros(6 * SR, np.float32), x[10 * SR:14 * SR]]); key = w.clean(q["voice"], c)
        for n, g, kind, file in G: y = c.copy(); y[10 * SR:16 * SR] = g; w.add(y, key, f"{q['voice']}-{n}", kind=kind, ref=MK.ref_of(q), extra=dict(file=file), **who(q))
    w.done()


def trimmed(x, sr):
    """one sentence at 16 kHz, 0.15 s around its first and last sound, level of its loud part set (as the training packs)"""
    from scipy.signal import resample_poly
    y = x if sr == SR else resample_poly(x, SR // 100, sr // 100); f = 160; n = len(y) // f
    if n < 60: return None
    p = np.abs(y[:n * f].reshape(n, f)).max(1); hot = np.flatnonzero(p > 0.06 * np.percentile(p, 98))
    if len(hot) < 30: return None
    y = y[max(0, hot[0] - 15) * f:(hot[-1] + 16) * f]; r = np.sqrt(np.mean(y ** 2)); return (y * 0.05 / max(1e-5, np.sqrt(np.mean(y[np.abs(y) > 0.1 * r] ** 2)))).astype(np.float32)


def make_nst(V):
    """every sentence through two real microphones at once: the same sentences, one stream per microphone"""
    import soundfile as sf
    P = {q["pid"]: q for q in map(json.loads, open(A["nst_people"], encoding="utf-8"))}; T = {}
    for mic, f in zip(("close", "distant"), A["nst"].split(",")):
        t = tarfile.open(f, "r|gz")
        try:
            for m in t:
                t.members = []; b = os.path.basename(m.name)
                if m.isfile() and b.split("_")[0] in P:
                    x, sr = sf.read(io.BytesIO(t.extractfile(m).read()), dtype="float32", always_2d=True); x = trimmed(x[:, 0], sr)
                    if x is not None: T.setdefault((b.split("_")[0], b), {})[mic] = x
        except (tarfile.ReadError, EOFError): pass      # the first part of the archive
    w = MK.Writer("nst"); by = {}
    for (p, b), s in sorted(T.items()):
        if len(s) == 2: by.setdefault(p, []).append(s)
    k = 0
    for p, L in by.items():
        if min(sum(len(s[m]) for s in L) for m in ("close", "distant")) < 60 * SR: continue
        sx = P[p]["Sex"][:1]; n = [0, 0]; use = []
        for s in L:
            if n[0] < 90 * SR: use.append(s); n[0] += len(s["close"])
        for mic in ("close", "distant"): x = np.concatenate([s[mic] for s in use]); w.add(x, w.clean(f"n{k}-{mic}", x), f"n{k}-{mic}", kind=mic, voice=f"n{k}", speaker=f"n{k}", sex=sx, grp="nst", extra=dict(sentences=len(use)))
        k += 1
    w.done(); print("NST people", k, {x: sum(r["sex"] == x for r in w.rows) // 2 for x in "FM"}, flush=True)


def nsp(b):
    """a recording of the Saarbruecken database: chunks FORM DS16 / HEDR / SDA_"""
    import struct
    p, sr, x = 12, None, None
    while p + 8 <= len(b):
        k, n = b[p:p + 4], struct.unpack("<I", b[p + 4:p + 8])[0]; d = b[p + 8:p + 8 + n]; p += 8 + n + (n & 1)
        if k in (b"HEDR", b"HDR8"): sr = struct.unpack("<I", d[20:24])[0]
        elif k[:2] == b"SD" and x is None: x = np.frombuffer(d[:len(d) // 2 * 2], "<i2")
    return x / 32768, sr


def make_svd(V):
    """a, i, u at the person's low, normal and high pitch; measured change of the formants, without what high pitch does to the measuring"""
    from scipy.signal import resample_poly
    z = zipfile.ZipFile(A["svd"]); names = set(z.namelist()); R = list(csv.DictReader(io.StringIO(z.read("overview.csv").decode("utf-8-sig")))); day = lambda s: datetime.date.fromisoformat(s[:10]) if s[4:5] == "-" else datetime.datetime.strptime(s[:10], "%d.%m.%Y").date(); C = {"F": {}, "M": {}}
    want = [(v, p) for v in "aiu" for p in "lnh"]
    for r in R:
        i = r["AufnahmeID"]; sx = {"w": "F", "m": "M"}.get(r["Geschlecht"].lower())
        try: age = (day(r["AufnahmeDatum"]) - day(r["Geburtsdatum"])).days / 365.25
        except ValueError: continue
        f = {(v, p): next((n for n in (f"{i}/{i}-{v}_{p}.nsp", f"{i}/vowels/{i}-{v}_{p}.nsp") if n in names), None) for v, p in want}
        if sx and age >= 18 and all(f.values()): C[sx].setdefault(r["SprecherID"], f)      # the first session of a person
    w = MK.Writer("svd"); cal = json.load(open(A["ears_calib"])); jobs = []
    for g, sx in enumerate("FM"):
        ids = sorted(C[sx]); print("Saarbruecken,", sx, len(ids), "people", flush=True)
        for k, j in enumerate(sorted(draw(3, g).permutation(len(ids))[:100])):
            X = {}
            for vp, n in C[sx][ids[j]].items(): x, sr = nsp(z.read(n)); X[vp] = nz(resample_poly(x, SR // 50, sr // 50))
            jobs.append((f"s{sx}{k}", sx, X, MK.pool.submit(praat.vowel_changes, X, 5500 if sx == "F" else 5000, cal[sx])))
    for v, sx, X, f in jobs:
        m = f.result()
        for (o, p), x in X.items():
            y = np.concatenate([np.zeros(SR // 4), x[:3 * SR], np.zeros(SR // 4)]); y = np.pad(y, (0, -len(y) % HOP)); y = y + 1e-4 * np.random.default_rng(0).normal(size=len(y))
            w.add(y, None, f"{v}-{o}-{p}", kind=f"{o}-{p}", voice=v, speaker=v, sex=sx, grp="svd", extra=m.get(o) if p == "h" else None)
    w.done()


def make_ears(V):
    """the 40 closed people; measured changes from ../desktop/prep_styles.py's method, prepared by prepare_ears() below"""
    w = MK.Writer("ears"); M = json.load(open(A["ears"] + "/measured.json")); num = {p: f"e{i}" for i, p in enumerate(sorted({r["speaker"] for r in json.load(open(A["ears"] + "/ears/ears.json"))}))}
    for r in json.load(open(A["ears"] + "/ears/ears.json")):
        p, k = r["speaker"], r["var"]
        if k not in "RHLO" or len(k) > 1: continue
        x = MK.read48(r["file"]); w.add(x, w.clean(num[p] + k, x), num[p] + k, kind=k, voice=num[p], speaker=num[p], sex=r["sex"], grp="ears", extra=None if k == "R" else M[p][k])
    w.done()


def make_scale(V):
    """people no step of this study used, for the place scale: 60 s each, own microphones (rest of the archive) and audio books (LibriSpeech dev-other, test-other, test-clean)"""
    import pyarrow.parquet as pq, soundfile as sf
    w = MK.Writer("scale")
    for q in V.others(): x = q["get"](0, 60); x = x[:len(x) // HOP * HOP]; w.add(x, w.clean(q["voice"], x), q["voice"], kind="own", extra=dict(src="own", f0=q["f0"]), **who(q))
    sex = {l.split("|")[0].strip(): l.split("|")[1].strip() for l in open(A["speakers"], encoding="utf-8") if l[:1] != ";"}; B = {}
    for f in sorted(glob.glob(A["libri"] + "/*.parquet")):
        p = pq.ParquetFile(f)
        for g in range(p.num_row_groups):
            for r in p.read_row_group(g, columns=["speaker_id", "audio"]).to_pylist():
                s = str(r["speaker_id"]); L = B.setdefault(s, [])
                if sum(map(len, L)) < 60 * SR: L.append(sf.read(io.BytesIO(r["audio"]["bytes"]), dtype="float32")[0])
    for i, s in enumerate(sorted(B, key=int)): x = nz(np.concatenate(B[s])[:60 * SR]); x = x[:len(x) // HOP * HOP]; w.add(x, w.clean(f"b{i}", x), f"b{i}", kind="libri", extra=dict(src="libri"), voice=f"b{i}", speaker=f"b{i}", sex=sex[s], grp="libri")
    w.done(); print({(k, x): sum(r["kind"] == k and r["sex"] == x for r in w.rows) for k in ("own", "libri") for x in "FM"}, flush=True)


def prepare_ears():
    """what high pitch alone does to the formant measurement of each person (their normal reading raised by their own amount, formants kept), taken off the measured change"""
    D = A["ears"]; E = json.load(open(D + "/ears/ref.json")); cal = json.load(open(A["ears_calib"])); R = {(r["speaker"], r["var"]): r for r in json.load(open(D + "/ears/ears.json"))}; o, f = {}, {}
    for p in E: sx = R[(p, "R")]["sex"]; f[p] = sx, MK.pool.submit(praat.pitch_artefact, MK.read48(R[(p, "R")]["file"], 10, 26), {k: E[p][k]["st"] for k in "HL"}, 5500 if sx == "F" else 5000)
    for p, (sx, q) in f.items():
        a = q.result(); c = np.array(cal[sx]); o[p] = {}
        for k in "HLO": d = np.array(E[p][k]["f"]) / c; z = np.array(a[k]) / c if k in a else np.zeros(4); o[p][k] = dict(measured=float((d - z) @ np.array(WEIGHTS)), raw=float(d @ np.array(WEIGHTS)), old=float(np.mean(d[:3])))
    json.dump(o, open(D + "/measured.json", "w")); print("EARS people", len(o), flush=True)


SETS = dict(clean=make_clean, live=MK.make_live, steady=make_steady, background=make_background, start=MK.make_start, pitch=MK.make_pitch, pairs=MK.make_pairs, nst=make_nst, svd=make_svd, ears=make_ears, scale=make_scale)
if __name__ == "__main__":
    idle(); os.makedirs(A["out"], exist_ok=True)
    if "open_confirmation" not in A: sys.exit("closed until network, readout and constants are frozen: --open-confirmation=<commit>")
    MK.lazy()
    with ProcessPoolExecutor(int(A["jobs"]), initializer=praat.start) as MK.pool:
        want = A["sets"].split(",") if A.get("sets") else list(SETS); V = Fresh() if set(want) - {"nst", "svd", "ears"} else None
        if "ears" in want and not os.path.exists(A["ears"] + "/measured.json"): prepare_ears()
        for s in want:
            if os.path.exists(f"{A['out']}/{s}.json"): print(s, "exists"); continue
            t0 = time.time(); MK.torch.manual_seed(int(A["seed"])); SETS[s](V); print(f"  {s} took {time.time() - t0:.0f} s", flush=True)
