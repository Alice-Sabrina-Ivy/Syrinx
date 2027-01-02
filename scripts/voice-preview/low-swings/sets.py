"""sets.py - the people of the count of the slow swings under a changed voice (measurements/voice-shaper-low-swings-plan-2027-01-01.md): one sentence each of people the voice maker never learned from and whom no study of Voice Shaper names (--named is asked for Common Voice only; the LibriSpeech readers were looked up afterwards, see the note).

  python -I sets.py --out=<folder> --cv=<folder with cv22.json, cv22.stats.json, cv22.i16, 16 kHz> --libri=<train.json, train.i16.npy, 16 kHz> --libri-stats=<libri.stats.json> --taught=<lists of the voice maker's training, by commas> --named=<json { key of a person: .. }: whoever a study has named>

  L   low voices, moved up: middle pitch 80 to 150 Hz; 50 LibriSpeech readers, 54 people with their own microphones (Common Voice 22, archives 4 to 6)
  H   high voices, moved down: 165 to 300 Hz; 32 and 34
  D   deep voices, moved further down: at most 92 Hz; 28, own microphones
  NL, NH   noisy rooms: pauses at most 30 dB under the voice; 14 low and 14 high, own microphones
Whoever is labelled the other way (a man over 165 Hz, say) is left out; nobody else is chosen by their label. Order by crc32 of the name + "low-swings". Writes in/<id>.f32 (48 kHz) and in/list.json. Recordings that are only measured with: nothing of them goes into the repo."""
import hashlib, json, os, sys, zlib, numpy as np
from scipy.signal import resample_poly
A = dict(a[2:].split("=", 1) for a in sys.argv[1:]); O = A["out"] + "/in/"; os.makedirs(O, exist_ok=True); h = lambda s: zlib.crc32((s + "low-swings").encode()); key = lambda o: o["speaker"].split(":")[1]; J = lambda f: json.load(open(f))
taught = {r["spk"] for f in A["taught"].split(",") for r in J(f)}; named = set(J(A["named"])) | {s[5:17] for s in taught if s.startswith("cv22_")}; lt = {s[2:] for s in taught if s.startswith("lt")}
clips = {o["speaker"]: o["clips"] for o in J(A["cv"] + "/cv22.json")}; CV = np.memmap(A["cv"] + "/cv22.i16", "<i2", "r"); X = np.load(A["libri"] + "/train.i16.npy", mmap_mode="r"); rows = {q["speaker"]: q for q in J(A["libri"] + "/train.json")}
cv = [o for o in J(A["cv"] + "/cv22.stats.json") if key(o)[:12] not in named and o.get("f0") and o.get("margin") is not None and o["clip"] < .002]; ls = [o for o in J(A["libri-stats"]) if key(o) in rows and key(o) not in lt and o.get("f0")]

def soft(x, lo, hi):
    """the softest place between lo and hi seconds (over 60 ms)"""
    k = 320; e = np.convolve(x ** 2, np.ones(3 * k) / (3 * k), "same")[::k]; a, b = int(lo * 50), min(len(e) - 1, int(hi * 50)); return (a + int(np.argmin(e[a:b]))) * k
def libri(o):
    """out of a longer reading: 3.2 to 6 s from one soft place to another"""
    q = rows[key(o)]; at = q["row"] * X.shape[1] + h(key(o) + "at") % max(1, q["n"] - 15 * 16000); x = np.asarray(X.reshape(-1)[at:at + 14 * 16000], float) / 32768; x = x[soft(x, 0, 3.5):]; return x[:soft(x, 3.2, 6.)]
def own(o):
    c = [(s, m) for s, m in clips[o["speaker"]] if 3.2 * 16000 <= m <= 6.5 * 16000]
    if c: s, m = c[h(key(o)[:12] + "c") % len(c)]; return np.asarray(CV[s:s + m], float) / 32768
L = []; seen = set()
def take(name, group, source, pool, n, make):
    k = 0
    for o in sorted(pool, key=lambda o: h(key(o) if source == "libri" else key(o)[:12])):
        if k == n: break
        x = None if key(o) in seen else make(o)
        if x is None or np.abs(x).max() < .01: continue
        seen.add(key(o)); i = f"{name}{source[0]}{k:02d}"; resample_poly(x, 3, 1).astype("<f4").tofile(O + i + ".f32"); L.append(dict(id=i, group=group, set=source, who=key(o) if source == "libri" else key(o)[:12], sex=o["sex"], f0=o["f0"], margin=o["margin"], s=len(x) / 16000)); k += 1
    print(group, source, k, "of", len(pool))
of = lambda q, lo, hi, other, still=None: [o for o in q if lo <= o["f0"] <= hi and o["sex"] != other and (still is None or (o["margin"] > 30) == still)]
take("N", "NL", "cv", of(cv, 80, 150, "F", False), 14, own); take("M", "NH", "cv", of(cv, 165, 300, "M", False), 14, own); take("D", "D", "cv", of(cv, 50, 92, "F", True), 28, own)
take("L", "L", "libri", of(ls, 80, 150, "F"), 50, libri); take("L", "L", "cv", of(cv, 80, 150, "F", True), 54, own); take("H", "H", "libri", of(ls, 165, 300, "M"), 32, libri); take("H", "H", "cv", of(cv, 165, 300, "M", True), 34, own)
json.dump(L, open(O + "list.json", "w")); print(len(L), "people,", round(sum(r["s"] for r in L) / 60, 1), "min; sha256 of who they are:", hashlib.sha256(json.dumps([[r["id"], r["set"], r["who"]] for r in L]).encode()).hexdigest()[:16])
