"""sets.py: the recordings of the study of what stands behind a word (measurements/voice-shaper-word-ends-2026-12-30.md): people in rooms whose truth is known.

  python -I sets.py first  --out=<folder> --ears=<EARS: speakers.json, p001/..> --rooms=<RIRS_NOISES real_rirs, one folder>
  python -I sets.py second --out=<folder> --vctk=<vctk.json, vctk.i16 at 48 kHz> --rooms=<..> --cv=<cv22.json, cv22.stats.json, cv22.i16 at 16 kHz> --cv-seen=<list of the voices of the looks before> --cv-trained=<list of the training's> --ears=<..> --songs=<vocadito at 48 kHz, f32>

  python -I sets.py third  --out=<folder> and the rest as for second, without --songs           what a review of 2026-12-31 took, not planned beforehand: 20 people and three rooms that neither group had, 36 people's own microphones
  python -I sets.py small  --out=<folder> --of=<folder of first or second> --kinds=clean,arm,near --by=2:4,3:6        the same recordings, moved by small steps (semitones:percent)

Writes in/<id>.f32 (48 kHz), for the truth in/<id>.h.npy (the room) and in/<id>.n.f32 (what else sounds there), and list.json: [{ id, who, sex, kind, steps: [[name, st, pct], ..] }].
Made of recordings that are only measured with: nothing of them goes into the repo or the app. EARS: CC BY-NC 4.0; VCTK 0.92 and vocadito: CC BY 4.0; Common Voice 22: CC0;
RIRS_NOISES (OpenSLR 28; the rooms of AIR and of the REVERB challenge out of it): Apache 2.0."""
import json, os, sys, zlib, numpy as np, soundfile as sf
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt
SR = 48000; A = dict(a[2:].split("=", 1) for a in sys.argv[2:]); OUT = A["out"]; os.makedirs(OUT + "/in", exist_ok=True); LEVEL = .05
rng = lambda *a: np.random.default_rng(zlib.crc32("/".join(map(str, a)).encode()))
HP = butter(2, 90, "high", fs=SR, output="sos")                              # a phone's own low end
rms = lambda v: np.sqrt((v ** 2).mean())
def vctk():
    """-> (samples, {speaker: rows}), without the people who are held back"""
    V = {}; [V.setdefault(r["spk"], []).append(r) for r in json.load(open(A["vctk"] + "/vctk.json")) if not r["hold"]]; return np.memmap(A["vctk"] + "/vctk.i16", "<i2", "r"), V
def sentences(M, rows, mark, n):
    """n whole sentences of 2.5 to 5 s, one after the other"""
    L = sorted((r for r in rows if 2.5 * SR <= r["n"] <= 5 * SR), key=lambda r: zlib.crc32((mark + r["id"]).encode()))[:n]; x = np.concatenate([np.asarray(M[r["start"]:r["start"] + r["n"]], float) / 32768 for r in L]); return x * LEVEL / rms(x)

# ---- rooms
def made(g, t60=.4, drr=3):
    """a furnished room out of noise that dies away, faster the higher; the direct sound drr dB over all the rest (the room "arm" of the look before this study)"""
    L = int(1.2 * t60 * SR); t = np.arange(L) / SR; f = np.fft.rfftfreq(L, 1 / SR); h = np.zeros(L)
    for lo, hi, k in ((0, 400, 1.15), (400, 2000, 1.), (2000, 6000, .8), (6000, 24000, .5)): q = np.fft.rfft(g.normal(size=L)); q[(f < lo) | (f >= hi)] = 0; h += np.fft.irfft(q, L) * np.exp(-6.9 * t / (t60 * k))
    h[:int(.003 * SR)] = 0; e = np.zeros(L)
    for _ in range(6): e[int(g.uniform(.0008, .015) * SR)] += g.choice([-1, 1]) * g.uniform(.3, 1)
    h = h / np.sqrt((h ** 2).sum()) + .7 * e / np.sqrt((e ** 2).sum()); h *= 10 ** (-drr / 20) / np.sqrt((h ** 2).sum()); h[0] = 1; return h
def real(name, channel=0):
    x, sr = sf.read(f"{A['rooms']}/{name}.wav", always_2d=True); h = resample_poly(x[:, channel], SR // sr, 1); k = int(np.abs(h).argmax()); h = h[max(0, k - 24):k + int(.9 * SR)]; return h / np.abs(h).max()

# ---- what else sounds there, all of it at level 1
def shaped(g, n, form): f = np.fft.rfftfreq(n, 1 / SR); y = np.fft.irfft(np.fft.rfft(g.normal(size=n)) * form(np.maximum(f, 20)), n); return y / rms(y)
def still(g, n): return shaped(g, n, lambda f: 1 / np.sqrt(1 + (f / 300) ** 2))
def fan(g, n):
    t = np.arange(n) / SR; hz = g.uniform(95, 165); turn = np.cumsum(hz * (1 + .004 * np.sin(2 * np.pi * .4 * t + g.uniform(0, 6)))) / SR
    y = shaped(g, n, lambda f: (np.maximum(f, 80) / 200) ** -.9) + .5 * sum(np.sin(2 * np.pi * k * turn + g.uniform(0, 6)) / k for k in (1, 2, 3)); return y / rms(y)
def hum(g, n): t = np.arange(n) / SR; y = sum(a * np.sin(2 * np.pi * 60 * k * t + g.uniform(0, 6)) for k, a in ((1, .4), (2, 1), (3, .35), (4, .5), (6, .3), (8, .15))); return y / rms(y)

rows, rows44 = [], []
def put(who, kind, sex, x, steps, h=None, noise=None):
    """x: the clean voice; h: the room; noise: at its own level already"""
    i = f"{who}-{kind}"; y = x if h is None else fftconvolve(x, h)[:len(x)]
    if h is not None: np.save(f"{OUT}/in/{i}.h.npy", h.astype(np.float32))
    if noise is not None: noise.astype("<f4").tofile(f"{OUT}/in/{i}.n.f32"); y = y + noise
    if kind != "clean": y = sosfilt(HP, y)
    y.astype("<f4").tofile(f"{OUT}/in/{i}.f32"); rows.append(dict(id=i, who=who, kind=kind, sex=sex, seconds=round(len(x) / SR, 2), noise=noise is not None, steps=steps))
STEPS = dict(M=[["far", 9.8, 18], ["half", 4.9, 9], ["press", 1., 2]], F=[["far", -9.5, -15], ["half", -4.75, -8], ["press", -1., -2]])
at = lambda dB: LEVEL * 10 ** (-dB / 20)

if sys.argv[1] == "small":
    import shutil
    for r in json.load(open(A["of"] + "/list.json")):
        if r["kind"] not in A["kinds"].split(",") or r.get("special"): continue
        for e in (".f32", ".h.npy", ".n.f32"):
            if os.path.exists(f"{A['of']}/in/{r['id']}{e}"): shutil.copy(f"{A['of']}/in/{r['id']}{e}", f"{OUT}/in/{r['id']}{e}")
        rows.append(dict(r, steps=[[f"st{st}", float(st) * (1 if r["sex"] == "M" else -1), float(pct) * (1 if r["sex"] == "M" else -1)] for st, pct in (q.split(":") for q in A["by"].split(","))]))
if sys.argv[1] == "first":
    # the 23 people of the look before this study; another passage of theirs
    X = json.load(open(A["ears"] + "/speakers.json")); men = "p001 p004 p005 p007 p009 p010 p017 p019 p022 p025 p038 p039 p040 p042".split(); women = "p002 p011 p012 p013 p014 p018 p021 p026 p027".split()
    def said(p, k): x, sr = sf.read(f"{A['ears']}/{p}/rainbow_{k:02d}_regular.wav", always_2d=True); assert sr == SR; x = x[int(.2 * SR):int(9.7 * SR), 0].astype(float); return x * LEVEL / rms(x)
    AIR = ("office", "meeting", "kitchen"); ALL = men + women
    for j, p in enumerate(ALL):
        assert X[p] == ("M" if p in men else "F"); s, x = X[p], said(p, 2); n = len(x); big = STEPS[s][:2]; quiet = lambda kind: still(rng("still", p, kind), n) * at(36); arm = made(rng("wends-arm", p)); close = arm.copy(); close[1:] *= 10 ** (-11 / 20)
        put(p, "clean", s, x, STEPS[s]); put(p, "near", s, x, STEPS[s], real(f"air_type1_air_phone_{AIR[j % 3]}_hfrp"), quiet("near")); put(p, "near2", s, x, big, real(f"air_type1_air_phone_{AIR[(j + 1) % 3]}_hfrp"), quiet("near2"))
        put(p, "arm", s, x, STEPS[s], arm, quiet("arm")); put(p, "close", s, x, big, close, quiet("close") * 10 ** (-11 / 20)); put(p, "fan", s, x, big, arm, fan(rng("fan", p), n) * at(20)); put(p, "hum", s, x, big, arm, quiet("hum") + hum(rng("hum", p), n) * at(25))
        o = said(ALL[(j + 5) % len(ALL)], 7); o = np.pad(o, (0, max(0, n - len(o))))[:n]; put(p, "second", s, x, big, arm, quiet("second") + fftconvolve(o, made(rng("wends-second", p), drr=0))[:n] * 10 ** (-12 / 20))
if sys.argv[1] == "second":
    # people of VCTK who are not held back; four of their sentences, whole, one after the other. (Two of them, p245 and p276, had been in a look of 2026-12-30 that timed slow phones.)
    # "hand" is no new room: the office, the meeting room and the kitchen of the first group's "near", with the phone held in the hand
    M, V = vctk()
    men = "p226 p241 p243 p245 p246 p252 p271 p278 p287 p292 p316 p345".split(); women = "p225 p238 p248 p253 p261 p264 p265 p276 p297 p299 p303 p329".split(); room = lambda k, j: f"RVB2014_type1_rir_{k}room{1 + j % 2}"; HAND = ("office", "meeting", "kitchen")
    both = men + women
    def said(p): return sentences(M, V[p], "wends", 4)
    for j, p in enumerate(both):
        x = said(p); n = len(x); s = V[p][0]["sex"]; assert s == ("M" if p in men else "F")
        big = STEPS[s][:2]; quiet = lambda kind: still(rng("still", p, kind), n) * at(40); small = real(room("small", j) + "_far_angla", j % 8); mid = real(room("medium", j) + "_near_anglb", j % 8)
        put(p, "clean", s, x, STEPS[s]); put(p, "small", s, x, big, small, quiet("small")); put(p, "medium", s, x, STEPS[s], mid, quiet("medium")); put(p, "mediumfar", s, x, big, real(room("medium", j) + "_far_angla", j % 8), quiet("mediumfar"))
        put(p, "hand", s, x, big, real(f"air_type1_air_phone_{HAND[j % 3]}_hhp"), quiet("hand"))
        if j % 3 == 0: put(p, "smallfan", s, x, big, small, fan(rng("fan", p), n) * at(20))
        if j % 3 == 1: put(p, "smallhum", s, x, big, small, quiet("hum") + hum(rng("hum", p), n) * at(25))
        if j % 3 == 2: o = said(both[(j + 7) % 24]); o = np.tile(o, 1 + n // len(o))[:n]; put(p, "smallsecond", s, x, big, small, quiet("second") + fftconvolve(o, real(room("small", j) + "_far_anglb", (j + 3) % 8))[:n] * 10 ** (-12 / 20))
        if j % 4 == 0: # the same at 44.1 kHz, in a folder of its own: render.mjs --data=<out>44 --rate=44100
            os.makedirs(OUT + "44/in", exist_ok=True)
            for r in [r for r in rows if r["id"] in (p + "-clean", p + "-medium")]: resample_poly(np.fromfile(f"{OUT}/in/{r['id']}.f32", "<f4").astype(float), 147, 160).astype("<f4").tofile(f"{OUT}44/in/{r['id']}.f32"); rows44.append(dict(r, steps=big, noise=False, special="44"))
    # people told to speak low: their sentences end in creak
    X = json.load(open(A["ears"] + "/speakers.json"))
    for p in "p008 p016 p020 p024 p030 p035".split():
        x, sr = sf.read(f"{A['ears']}/{p}/rainbow_04_lowpitch.wav", always_2d=True); assert sr == SR; x = x[int(.2 * SR):int(9.7 * SR), 0].astype(float); x *= LEVEL / rms(x); s = X[p]; far = STEPS[s][:1]
        put(p, "lowclean", s, x, far); put(p, "lowmedium", s, x, far, real("RVB2014_type1_rir_mediumroom1_near_anglb"), still(rng("still", p), len(x)) * at(40)); rows[-2]["special"] = rows[-1]["special"] = "low"; rows[-1]["dry"] = p + "-lowclean"
    # singers
    for j, k in enumerate((3, 8, 14, 21, 27, 33)):
        x = np.fromfile(f"{A['songs']}/vocadito_{k}.f32", "<f4").astype(float)[int(.5 * SR):int(10 * SR)]; x *= LEVEL / rms(x); far = STEPS["MF"[j % 2]][:1]
        put(f"v{k:02d}", "songclean", "MF"[j % 2], x, far); put(f"v{k:02d}", "songmedium", "MF"[j % 2], x, far, real("RVB2014_type1_rir_mediumroom2_near_anglb"), still(rng("still", "v", k), len(x)) * at(40)); rows[-2]["special"] = rows[-1]["special"] = "song"; rows[-1]["dry"] = f"v{k:02d}-songclean"
if sys.argv[1] == "third":
    M, V = vctk(); X = json.load(open(A["ears"] + "/speakers.json")); third = dict(M="p232 p247 p251 p254 p255 p256 p259 p023 p031 p046".split(), F="p003 p006 p015 p028 p029 p032 p033 p034 p229 p231".split())
    rooms = dict(large="RVB2014_type1_rir_largeroom1_near_angl", stair="air_type1_air_binaural_stairway_1_", sim="RVB2014_type2_rir_simroom2_near_angl"); ends = lambda k: ("1_90", "2_90") if k == "stair" else "ab"
    for s, people in third.items():
        for p in people:
            if p in V: assert V[p][0]["sex"] == s; x = sentences(M, V[p], "attack", 3)
            else: assert X[p] == s; x, sr = sf.read(f"{A['ears']}/{p}/rainbow_03_regular.wav", always_2d=True); assert sr == SR; x = x[int(.2 * SR):int(9.7 * SR), 0].astype(float); x *= LEVEL / rms(x)
            steps = STEPS[s][:2] + [["st2", 2., 4] if s == "M" else ["st2", -2., -4]]; put(p, "clean", s, x, steps)
            for k, name in rooms.items(): h, other = (real(name + e) for e in ends(k)); put(p, k, s, x, steps, h, still(rng("attack", p, k), len(x)) * at(40)); np.save(f"{OUT}/in/{p}-{k}.o.npy", other.astype(np.float32)) # another place in the same room: as good as a repair can be
if sys.argv[1] in ("second", "third"):
    # people's own microphones, from quiet to noisy, as many men as women; none of the looks before, none of the training's: the first four of each kind, and for the third the next six
    first, last = (0, 4) if sys.argv[1] == "second" else (4, 10)
    seen = {r["who"] for r in json.load(open(A["cv-seen"])) if r.get("who")} | {r["spk"] for r in json.load(open(A["cv-trained"]))}; short = lambda q: "cv22_" + q.split(":")[1][:16]
    stats = [o for o in json.load(open(A["cv"] + "/cv22.stats.json")) if o.get("f0") and o.get("floor") is not None and short(o["speaker"]) not in seen]; C = {o["speaker"]: o["clips"] for o in json.load(open(A["cv"] + "/cv22.json"))}; X16 = np.memmap(A["cv"] + "/cv22.i16", "<i2", "r")
    for s, lo, hi in (("M", 75, 140), ("F", 170, 260)):
        for g, (a, b) in dict(still=(-62, -45), usual=(-45, -33), loud=(-33, -22)).items():
            L = sorted((o for o in stats if o["sex"] == s and lo < o["f0"] < hi and a <= o["floor"] < b), key=lambda o: zlib.crc32((o["speaker"] + "wends").encode())); n = 0
            for o in L:
                q = [(u, m) for u, m in C[o["speaker"]] if 4 * 16000 <= m <= 9 * 16000]
                if not q or n == last: continue
                if n < first: n += 1; continue
                u, m = q[0]; x = resample_poly(np.asarray(X16[u:u + m], float) / 32768, 3, 1); x *= LEVEL / rms(x); y = f"cv{g}{s}{n}"; x.astype("<f4").tofile(f"{OUT}/in/{y}-own.f32"); rows.append(dict(id=y + "-own", who=y, kind="own", sex=s, seconds=round(len(x) / SR, 2), noise=False, steps=STEPS[s][:2])); n += 1
json.dump(rows, open(OUT + "/list.json", "w")); rows44 and json.dump(rows44, open(OUT + "44/list.json", "w")); print(len(rows), "recordings,", round(sum(r["seconds"] for r in rows) / 60, 1), "min,", round(sum(r["seconds"] * len(r["steps"]) for r in rows) / 60), "min to be moved")
