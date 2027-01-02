"""sets.py - the sentences for takes.mjs, at 48 kHz: people of VCTK by the first sound of a sentence (s or sh, f, h, any other), the first pieces of the rainbow passage by people of EARS, and people of Common Voice
with their own microphones in their own rooms.

  python -I sets.py --vctk=<VCTK-Corpus-0.92.zip> --people=<json: [{ pack, spk, sex, hold }]> --ears=<folder with p001/rainbow_01_regular.wav ..> --own=<json and i16 at 24 kHz, without the ending> --out=<folder>

EARS is for evaluation only. Left out: the ten people of VCTK whom other studies hold back (hold 1). Chance: seed 20270101."""
import io, json, re, sys, zipfile, numpy as np, soundfile as sf
from scipy.signal import resample_poly
A = dict(a[2:].split("=", 1) for a in sys.argv[1:]); g = np.random.default_rng(20270101); R = 48000; out = []; f = open(A["out"] + "/said.i16", "wb"); at = 0
def put(x, **k):
    global at
    x = np.asarray(x, float)[:12 * R]; x = x - x.mean(); q = np.clip(np.round(x * .05 / np.sqrt((x ** 2).mean() + 1e-12) * 32767), -32768, 32767).astype("<i2"); f.write(q.tobytes()); out.append(dict(k, start=at, n=len(q))); at += len(q)
def first(s):
    w = re.sub(r"[^a-z]", "", s.strip().lower().split()[0])
    return "s" if re.match(r"s|z|c[eiy]", w) else "f" if re.match(r"f|ph", w) else "h" if re.match(r"h|who", w) and not re.match(r"hour|honest|honou?r|heir", w) else "other"
people = {r["spk"]: r["sex"] for r in json.load(open(A["people"])) if r["pack"] == "vctk24" and r["hold"] != 1}; z = zipfile.ZipFile(A["vctk"]); texts = {}
for n in z.namelist():
    m = re.search(r"txt/(p\d+)/(p\d+_\d+)\.txt$", n)
    if m and m[1] in people: texts.setdefault(m[1], []).append((m[2], n))
names = set(z.namelist())
for sex in "FM":
    for s in sorted(g.permutation(sorted(p for p in texts if people[p] == sex))[:30]):
        by = {}
        for i in g.permutation(len(texts[s])):
            key, n = texts[s][i]; kind = first(z.read(n).decode("utf8", "replace")); wav = f"wav48_silence_trimmed/{s}/{key}_mic1.flac"
            if kind in by or wav not in names: continue
            x, r = sf.read(io.BytesIO(z.read(wav)))
            if r == R and 2.2 * R <= len(x) <= 9 * R: by[kind] = 1; put(x, key=key, pack="vctk", spk=s, sex=sex, kind=kind)
            if len(by) == 4: break
sexes = json.load(open(A["ears"] + "/speakers.json"))
for s in sorted(sexes):
    for k in g.permutation(8)[:2] + 1: x, r = sf.read(f"{A['ears']}/{s}/rainbow_{k:02d}_regular.wav", always_2d=True); assert r == R; put(x[:, 0], key=f"{s}_{k}", pack="ears", spk=s, sex=sexes[s], kind="read")
own = [r for r in json.load(open(A["own"] + ".json")) if r["id"].startswith("cv22") and 60000 <= r["n"] <= 192000 and r["voiced"] >= 1.5 and r["hold"] != 1]; x24 = np.memmap(A["own"] + ".i16", np.int16, "r"); by = {}
for r in own: by.setdefault(r["spk"], []).append(r)
mid = {s: float(np.median([r["hz"] for r in l])) for s, l in by.items() if len(l) >= 2} # (who is a man or a woman is not written there: high and low voices)
for sex, l in (("F", [s for s in sorted(mid) if 175 <= mid[s]]), ("M", [s for s in sorted(mid) if mid[s] <= 140])):
    for s in sorted(g.permutation(l)[:30]):
        for i in g.permutation(len(by[s]))[:2]: r = by[s][i]; put(resample_poly(np.asarray(x24[r["start"]:r["start"] + r["n"]], float) / 32767, 2, 1), key=r["id"], pack="own", spk=s, sex=sex, kind="own")
json.dump(out, open(A["out"] + "/said.json", "w")); c = {}
for r in out: c[r["pack"], r["sex"], r["kind"]] = c.get((r["pack"], r["sex"], r["kind"]), 0) + 1
print(len(out), "sentences,", round(at / R / 60, 1), "min;", c)
