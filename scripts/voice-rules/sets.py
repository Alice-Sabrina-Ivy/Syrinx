"""sets.py -- test streams for the two rules about whose voice it is and when it changes
(measurements/voice-switch-prereg-2026-12-22.md, measurements/own-voice-prereg-2026-12-22.md).

  python -I sets.py --data=<study data> --out=<dir> --sets=reading,quiet,styles,creak,same,two,teacher [--shard=0/2]
  python -I sets.py --data=... --out=... --sets=fresh,fresh-quiet,fresh2 --parquet=<LibriSpeech other shards, comma separated> --speakers=<SPEAKERS.TXT>
  python -I sets.py --data=... --out=... --sets=rooms --rooms=<folder with the real_rirs files of OpenSLR 28, Apache 2.0>
  python -I sets.py --data=... --out=... --sets=whisper --whisper=<folder with p###/rainbow_*_whisper.wav>
  python -I sets.py --data=... --out=... --sets=practice,talk --talk=<folder with p###/*.wav: the files named in PARTS, freeform_speech_01> --people=<json {p###: "F"|"M"}>
  python -I sets.py --data=... --out=... --sets=actors --crema=<CREMA-D as parquet, comma separated: file, audio, gender>
  python -I sets.py --data=... --out=... --sets=closed,closed-same --ears=<folder with p###/rainbow_*.wav> --people=<json {p###: "F"|"M"}>

reading   80 LibriSpeech readers (dev-clean, train-other-500), 50 s                         quiet  the same readers 10, 14 and 18 dB softer, another 22 s
styles    40 EARS people: usual, high, low, loud voice at their real loudness, 40 s each    creak  AVID development half and simulated creak, whole
same      one EARS person switching between those four voices, 8 turns                       two    a creaky voice and another person's ordinary one in turn
teacher   three voice teachers, low and high voice in turn                                  fresh…  66 readers no rule has seen (the same three ways)
practice  one EARS person's session of 17 short parts (usual, laugh, sad, angry, low, high, singing ...) at their real loudness: in one fixed order, and in one drawn per person
talk      the same people talking freely, 100 s
actors    91 CREMA-D actors (ODbL): their twelve sentences in a neutral and in an angry voice at their real loudness, the neutral one like an ordinary voice
rooms     for clue.py: the EARS people in measured rooms: the user near the microphone, somebody else farther away or just as near

Everything is heard over the same room noise (30 dB under an ordinary voice, falling with frequency). -> <out>/s/<id>.f32 (48 kHz), <id>.ref.npy
(Hz per 10 ms, 0 no voice, NaN undecided), <out>/<set>.<shard>.json. Public data; EARS (CC BY-NC) and the teachers' set are for evaluation only.
"""
import glob, io, json, os, sys, zlib
import numpy as np, parselmouth, soundfile as sf
from scipy.signal import fftconvolve, resample_poly

SR = 48000
arg = {k: v for k, v in (a[2:].split("=", 1) for a in sys.argv[1:])}
S, OUT = arg["data"].rstrip("/"), arg["out"].rstrip("/"); si, sn = map(int, arg.get("shard", "0/1").split("/")); os.makedirs(OUT + "/s", exist_ok=True)
VOICE, NOISE = -30.0, -60.0                       # dBFS: an ordinary voice's loud moments, the room
PAUSES = (0.1, 0.25, 0.5, 1.0)                    # s of silence at a switch, in turn
read = lambda p: json.load(open(f"{S}/{p}", encoding="utf-8"))
raw = lambda f, a=0.0, n=None: np.fromfile(f, "<f4", -1 if n is None else int(n * SR), offset=4 * int(a * SR)).astype(np.float64)
loud = lambda x: 10 * np.log10(np.mean(x[np.abs(x) > 0.1 * np.sqrt(np.mean(x ** 2))] ** 2) + 1e-20)
db = lambda g: 10 ** (g / 20)


def room(n, seed):
    f = np.fft.rfftfreq(n, 1 / SR); y = np.fft.irfft(np.fft.rfft(np.random.default_rng(seed).normal(size=n)) * (np.clip(f, 60, 1500) / 1500) ** -0.83, n)
    return y * db(NOISE) / np.sqrt(np.mean(y ** 2))


def praat(x):
    """Hz per 10 ms where Praat's two methods agree within 5 %, 0 where neither hears a voice, NaN between"""
    s = parselmouth.Sound(resample_poly(x, 1, 3), SR // 3); n = int(len(x) / SR * 100); T = np.arange(n) * 0.01; out = []
    for m in (s.to_pitch_ac, s.to_pitch_cc):
        p = m(0.01, 50, pitch_ceiling=500); v = p.selected_array["frequency"]; t = p.xs(); k = np.clip(np.round((T - t[0]) / 0.01).astype(int), 0, len(v) - 1); out.append(np.where((T >= t[0] - .006) & (T <= t[-1] + .006), v[k], 0))
    a, c = out; ok = (a > 0) & (c > 0) & (np.abs(np.log(np.maximum(a, 1) / np.maximum(c, 1))) < 0.05)
    return np.where(ok, np.sqrt(a * c), np.where((a == 0) & (c == 0), 0, np.nan))


def save(i, x, ref, rows, **more):
    pk = np.abs(x).max(); x = x * (0.95 / pk) if pk > 0.95 else x; f = f"{OUT}/s/{i}"
    x.astype("<f4").tofile(f + ".f32"); np.save(f + ".ref.npy", ref.astype(np.float32)); rows.append(dict(id=i, file=f + ".f32", ref=f + ".ref.npy", sec=round(len(x) / SR, 3), **more))


def turns(ref, sec, count, first=0.0):
    """stretches of about `sec` that begin and end at the edge of a voiced piece with 0.15 s without voice around it: [(from, to)] in 10 ms"""
    v = np.nan_to_num(ref, nan=1.0) > 0; on = np.flatnonzero(v & ~np.roll(v, 1)); off = np.flatnonzero(~v & np.roll(v, 1)); far = lambda i, a, b: not v[max(0, i + a):max(0, i + b)].any()
    on = [i for i in on if far(i, -15, 0) and v[i:i + 5].all()]; off = [i for i in off if far(i, 0, 15)]; out, at = [], first * 100
    while len(out) < count:
        a = next((i for i in on if i >= at), None)
        if a is None:
            if at == 0: return out
            at = 0; continue
        z = [i for i in off if a + sec * 60 <= i <= a + sec * 140]
        if not z: at = a + 1; continue
        z = min(z, key=lambda i: abs(i - a - sec * 100)); out.append((a, z)); at = z
    return out


def chain(i, pieces, rows, seed, **more):
    """pieces: [(sound, ref, name)] cut at the edges of voice -> one stream with pauses, and where each turn's voice begins and ends"""
    X, F, T, n = [np.zeros(SR // 2)], [np.zeros(50)], [], 50
    for k, (x, ref, name) in enumerate(pieces):
        if k: g = int(PAUSES[(seed + k) % 4] * 100); X.append(np.zeros(g * SR // 100)); F.append(np.zeros(g)); n += g
        e = SR // 200; x = x.copy(); x[:e] *= np.linspace(0, 1, e); x[-e:] *= np.linspace(1, 0, e); X.append(x); F.append(ref)
        T.append(dict(name=name, start=n / 100, end=(n + len(ref)) / 100, pause=PAUSES[(seed + k) % 4] if k else None)); n += len(ref)
    X.append(np.zeros(SR // 2)); F.append(np.zeros(50)); y = np.concatenate(X); save(i, y + room(len(y), seed), np.concatenate(F), rows, turns=T, **more)


def cut(x, ref, a, z): return x[a * SR // 100:z * SR // 100], ref[a:z]
def mine(L): return [(k, r) for k, r in enumerate(L) if k % sn == si]
def readers(): return [r for l in ("dev", "conf") for r in read(f"{l}/{l}.json") if r["var"] == "L"]


def reading(rows):
    for k, r in mine(readers()): x = raw(r["file"], 0, 50); x *= db(VOICE - loud(x)); save(r["id"], x + room(len(x), k), praat(x), rows, sex=r["sex"], speaker=r["speaker"], group=r["split"])


def quiet(rows):
    for k, r in mine(readers()): softer(r["id"], raw(r["file"], 55, 22), 100 + k, rows, sex=r["sex"], speaker=r["speaker"], group=r["split"])


VOICES = ("R", "H", "L", "O")
def ears_people():
    """person -> { voice: sound } at the person's own loudness, the usual voice at VOICE"""
    if "ears" in arg:
        for p, sex in json.load(open(arg["people"])).items():
            name = {"R": "regular", "H": "highpitch", "L": "lowpitch", "O": "loud"}; X = {}
            for v in VOICES: f = sorted(glob.glob(f"{arg['ears']}/{p}/rainbow_*_{name[v]}.wav")); X[v] = np.concatenate([sf.read(g)[0] for g in f])
            g = db(VOICE - loud(X["R"])); yield p, sex, {v: x * g for v, x in X.items()}
        return
    R, G = read("ears/ears.json"), read("work/integration/ears_gain.json")
    for p in sorted({r["speaker"] for r in R}):
        L = {r["var"]: r for r in R if r["speaker"] == p}; X = {v: raw(L[v]["file"], 0, 90) * G[p][v] for v in VOICES}; g = db(VOICE - loud(X["R"])); yield p, L["R"]["sex"], {v: x * g for v, x in X.items()}


def styles(rows):
    for k, (p, sex, X) in enumerate(ears_people()):
        if k % sn != si: continue
        for v in VOICES: x = X[v][:40 * SR]; save(f"st-{p}-{v}", x + room(len(x), 200 + k), praat(x), rows, sex=sex, speaker=p, group="styles", voice=v, down=round(loud(X["R"]) - loud(X[v]), 1))


def whisper(rows):
    """no truth: nothing in it has a pitch"""
    for k, (p, sex, X) in enumerate(ears_people()):
        if k % sn != si: continue
        G = read("work/integration/ears_gain.json")[p]["R"]; f = next(r["file"] for r in read("ears/ears.json") if r["speaker"] == p and r["var"] == "R"); usual = loud(raw(f, 0, 90) * G) # as loud as in the release's files
        x = np.concatenate([sf.read(g)[0] for g in sorted(glob.glob(f"{arg['whisper']}/{p}/rainbow_*_whisper.wav"))])[:40 * SR] * db(VOICE - usual)
        save(f"wh-{p}", x + room(len(x), 700 + k), np.zeros(int(len(x) / SR * 100)), rows, sex=sex, speaker=p, group="whisper", voice="W", down=round(VOICE - loud(x), 1))


PARTS = [("usual", "rainbow_01_regular rainbow_02_regular", 22), ("laugh", "nonverbal_laughter_open", 8), ("neutral", "emo_neutral_freeform", 12), ("low", "rainbow_03_lowpitch", 12), ("sad", "emo_sadness_freeform", 12), ("high", "rainbow_04_highpitch", 12),
         ("calm", "emo_serenity_freeform", 12), ("puzzled", "emo_confusion_freeform", 12), ("loud", "rainbow_05_loud", 12), ("usual", "rainbow_06_regular", 12), ("angry", "emo_anger_freeform", 12), ("content", "emo_contentment_freeform", 12), ("throat", "vegetative_throat", 5),
         ("filler words", "interjection_filler", 10), ("agreeing", "interjection_agreement", 10), ("singing", "melodic_happy_birthday", 14), ("usual", "rainbow_07_regular", 14)]
def trim(x):
    """without the silence at both ends (35 dB under the loudest moment), 0.1 s of it left"""
    e = np.convolve(x ** 2, np.ones(SR // 20) / (SR // 20), "same"); k = np.flatnonzero(e > e.max() * 10 ** -3.5); return x[max(0, k[0] - SR // 10):k[-1] + SR // 10]


def in_parts(i, parts, seed, rows, **more):
    """[(name, sound)] with 0.5 s of silence between -> one stream; no truth is needed"""
    X, T, n = [np.zeros(SR // 2)], [], SR // 2
    for name, x in parts: x = x.copy(); e = SR // 100; x[:e] *= np.linspace(0, 1, e); x[-e:] *= np.linspace(1, 0, e); T.append(dict(name=name, start=n / SR, end=(n + len(x)) / SR, down=round(VOICE - loud(x), 1))); X += [x, np.zeros(SR // 2)]; n += len(x) + SR // 2
    y = np.concatenate(X); save(i, y + room(len(y), seed), np.zeros(len(y) * 100 // SR), rows, turns=T, **more)


def practice(rows):
    P = json.load(open(arg["people"])); wav = lambda p, names: np.concatenate([sf.read(f"{arg['talk']}/{p}/{n}.wav")[0] for n in names.split()])
    for k, p in enumerate(sorted(P)):
        if k % sn != si: continue
        g = db(VOICE - loud(wav(p, "rainbow_01_regular rainbow_02_regular rainbow_03_regular"))); L = [(name, trim(wav(p, files))[:sec * SR] * g) for name, files, sec in PARTS]
        in_parts(f"day-{p}", L, 800 + k, rows, sex=P[p], speaker=p, group="practice", order="fixed"); in_parts(f"mixed-{p}", [L[j] for j in np.random.default_rng(1000 + k).permutation(len(L))], 900 + k, rows, sex=P[p], speaker=p, group="practice", order="drawn")


def talk(rows):
    P = json.load(open(arg["people"]))
    for k, p in enumerate(sorted(P)):
        if k % sn == si: x = level(sf.read(f"{arg['talk']}/{p}/freeform_speech_01.wav")[0][:100 * SR]); save(f"talk-{p}", x + room(len(x), 1300 + k), np.zeros(len(x) * 100 // SR), rows, sex=P[p], speaker=p, group="free talk")


def actors(rows):
    import pyarrow.parquet as pq
    X = {}
    for f in arg["crema"].split(","):
        for r in pq.read_table(f, columns=["file", "audio", "gender"]).to_pylist():
            who, line, mood, how = r["file"][:-4].split("_")
            if mood in ("NEU", "ANG") and how in ("XX", "HI", "X"): X.setdefault(who, dict(sex=r["gender"][0], NEU={}, ANG={}))[mood][line] = r["audio"]["bytes"]
    for k, who in enumerate(sorted(X)):
        if k % sn != si: continue
        x = X[who]; join = lambda mood: np.concatenate([np.r_[trim(y), np.zeros(SR // 4)] for _, b in sorted(x[mood].items()) for y in [resample_poly(*(lambda s, sr: (s, SR // sr, 1))(*sf.read(io.BytesIO(b))))]])
        N, A = join("NEU"), join("ANG"); g = db(VOICE - loud(N))
        for mood, y in (("neutral", N), ("angry", A)): save(f"cr-{who}-{mood}", y * g + room(len(y), 1100 + k), np.zeros(len(y) * 100 // SR), rows, sex=x["sex"], speaker=who, group="actors", voice=mood, down=round(VOICE - loud(y * g), 1))


def same(rows):
    for k, (p, sex, X) in enumerate(ears_people()):
        if k % sn != si: continue
        F = {v: praat(x) for v, x in X.items()}; pool = {v: turns(F[v], 6, 3, 40) for v in VOICES}; use = dict.fromkeys(VOICES, 0); P = []
        for v in "RHLHOLHR":
            if not pool[v]: continue
            a, z = pool[v][use[v] % len(pool[v])]; use[v] += 1; P.append((*cut(X[v], F[v], a, z), v))
        chain(f"sw-{p}", P, rows, k, sex=sex, speaker=p, group="same person")


def level(x): return x * db(VOICE - loud(x))


def creak_rows(): return [r for r in read("work/creak/lists_real/all.json") if r["corpus"] == "avid" and r["split"] == "train"] + read("work/creak/lists/creak.json")
def cycle(r, n): c = np.load(r["cycle"]).astype(float)[:n]; return np.r_[c, np.zeros(n - len(c))]


def creak(rows):
    for k, r in mine(creak_rows()):
        x = level(raw(r["file"])); real = r.get("corpus") == "avid"; save(r["id"], x + room(len(x), 300 + k), cycle(r, int(len(x) / SR * 100)), rows, sex=r["sex"], speaker=r["speaker"], group="creak" if real and r["var"] == "creak" else "sentences" if real else "made creak")


def in_turn(i, A, B, n, rows, seed, **more):
    """two sounds with their references in turn, n turns of about 6 s"""
    P = [(turns(f, 6, n // 2), x, f, name) for x, f, name in (A, B)]
    if not all(t for t, *_ in P): print("no turns", i, flush=True); return
    chain(i, [(*cut(x, f, *t[(j // 2) % len(t)]), name) for j in range(n) for t, x, f, name in [P[j % 2]]], rows, seed, **more)


def two(rows):
    O = {s: [r for r in readers() if r["split"] == "dev" and r["sex"] == s] for s in "FM"}; n = dict(F=0, M=0)
    for k, r in enumerate([r for r in creak_rows() if r.get("var") not in ("modal",)]):
        s = r["sex"]; o = O["M" if s == "F" else "F"][n[s] % 20]; n[s] += 1
        if k % sn != si: continue
        x = level(raw(r["file"])); y = level(raw(o["file"], 0, 50)); in_turn(f"two-{r['id']}", (x, cycle(r, int(len(x) / SR * 100)), "creak " + s), (y, praat(y), "other"), 8, rows, k, sex=s, speaker=r["speaker"], group="creaky man, light voice" if s == "M" else "creaky woman, deep voice")


def teacher(rows):
    R = read("vvd/vvd.json")
    for k, s in mine(sorted({r["speaker"] for r in R})):
        V = {r["var"]: r for r in R if r["speaker"] == s}; P = []
        for v in ("low-low-low", "high-high-high", "low-low-med", "high-high-med", "low-low-high", "high-high-low", "low-med-low", "high-med-high"):
            if v not in V: continue
            x = level(raw(V[v]["file"], 0, 20)); f = praat(x); t = turns(f, 5, 1)
            if t: P.append((*cut(x, f, *t[0]), v))
        chain(f"tea-{s}", P, rows, k, sex="F", speaker=s, group="teacher")


def other_readers():
    import pyarrow.parquet as pq
    sexes = {p[0]: p[1] for p in ([q.strip() for q in l.split("|")] for l in open(arg["speakers"], encoding="utf-8") if not l.startswith(";"))}; at = {}
    for f in arg["parquet"].split(","):
        p = pq.ParquetFile(f)
        for g in range(p.num_row_groups):
            for r, s in enumerate(p.read_row_group(g, columns=["speaker_id"])["speaker_id"].to_pylist()): at.setdefault(str(s), []).append((f, g, r))
    for k, s in enumerate(sorted(at)):
        if "fresh2" not in arg["sets"].split(",") and k % sn != si: continue
        X, n = [], 0
        for f, g, r in at[s]:
            x, sr = sf.read(io.BytesIO(pq.ParquetFile(f).read_row_group(g, columns=["audio"])["audio"][r].as_py()["bytes"])); X.append(resample_poly(x, SR // sr, 1)); n += len(X[-1])
            if n >= 80 * SR: break
        yield k, s, sexes[s], np.concatenate(X)


def fresh(rows):
    for k, s, sex, x in other_readers():
        if k % sn == si: x = level(x[:50 * SR]); save(f"fr{s}", x + room(len(x), 400 + k), praat(x), rows, sex=sex, speaker=s, group="fresh")


def softer(i, x, seed, rows, **more):
    x = level(x); ref = praat(x)
    for d in (10, 14, 18): save(f"{i}-q{d}", x * db(-d) + room(len(x), seed), ref, rows, down=d, **more)


def fresh_quiet(rows):
    for k, s, sex, x in other_readers():
        if k % sn == si: softer(f"fr{s}", x[55 * SR:77 * SR], 500 + k, rows, sex=sex, speaker=s, group="fresh")


def fresh2(rows):
    L = dict(F=[], M=[])
    for _, s, sex, x in other_readers(): L[sex].append((s, level(x[:50 * SR])))
    for k in range(min(map(len, L.values()))):
        if k % sn != si: continue
        (a, x), (b, y) = L["M"][k], L["F"][k]; in_turn(f"fr{a}-{b}", (x, praat(x), "man"), (y, praat(y), "woman"), 8, rows, k, sex="both", speaker=f"{a}+{b}", group="two fresh readers")


def measured_rooms(d):
    """(name, near, far or None, twice as far or None, elsewhere but just as near or None, metres), each a room response at 16 kHz"""
    g = lambda f: (lambda x: x / np.sqrt(np.sum(x ** 2)))(sf.read(f"{d}/{f}.wav", always_2d=True)[0][:, 0]); L = []
    for t, r in [(1, n + k) for n in ("smallroom", "mediumroom", "largeroom") for k in "12"] + [(2, "simroom" + k) for k in "123"]:
        q = lambda where, a: g(f"RVB2014_type{t}_rir_{r}_{where}_angl{a}"); L.append((r, q("near", "a"), q("far", "a"), None, q("near", "b"), "0.5 / 2 / - / 0.5"))
    for r, s, m in (("booth", "0_{}", "0.5 / 1.5 / 1 / -"), ("office", "0_{}", "1 / 3 / 2 / -"), ("stairway", "1_{}_90", "1 / 3 / 2 / -")): a = [g(f"air_type1_air_binaural_{r}_{s.format(k)}") for k in (1, 2, 3)]; L.append((r, a[0], a[2], a[1], None, m))
    return L


def rooms(rows):
    R = measured_rooms(arg["rooms"]); P = [(p, sex, {v: resample_poly(x, 1, 3) for v, x in X.items()}) for p, sex, X in ears_people()]; sr = SR // 3
    for k in range(3 * len(P)):
        if k % sn != si: continue
        i = k // 3; p, sex, X = P[i]; o = P[(i + 5 + 6 * (k % 3)) % len(P)]; name, near, far, twice, beside, metres = R[(4 * k + i) % len(R)]
        part = lambda X, v, a, sec, h: resample_poly(level(fftconvolve(X[v][a * sr:(a + sec) * sr], h)[:sec * sr + sr // 4]), 3, 1)
        S = [("user", X, "R", 0, 20, near), ("same", X, "R", 25, 12, near), ("far", o[2], "R", 5, 12, far)] + ([("beside", o[2], "R", 20, 12, beside)] if beside is not None else [("twice", X, "R", 40, 12, twice)]) + [(v, X, v, 5, 12, near) for v in "HLO"]
        Y, T, n = [], [], 0
        for what, *q in S: y = part(*q); T.append(dict(name=what, start=n / SR, end=(n + len(y)) / SR)); y = np.r_[y, np.zeros(SR // 4)]; Y.append(y); n += len(y)
        y = np.concatenate(Y); save(f"room-{p}-{k % 3}", y + room(len(y), 600 + k), np.zeros(len(y) * 100 // SR), rows, sex=sex, speaker=p, other=o[0], otherSex=o[1], group="rooms", room=name, metres=metres, turns=T)


DO = {"reading": reading, "quiet": quiet, "styles": styles, "same": same, "creak": creak, "two": two, "teacher": teacher, "fresh": fresh, "fresh-quiet": fresh_quiet, "fresh2": fresh2, "rooms": rooms, "whisper": whisper, "practice": practice, "talk": talk, "actors": actors, "closed": styles, "closed-same": same}
for name in arg["sets"].split(","):
    rows = []; DO[name](rows); json.dump(rows, open(f"{OUT}/{name}.{si}.json", "w")); print(name, len(rows), "streams", round(sum(r["sec"] for r in rows) / 60, 1), "min", flush=True)
