"""tone_sets.py -- the cells of measurements/room-noise-2-prereg-2026-12-23.md: a room with a steady tone, knocks, machines, and people whom no other cell has. Tests only.

  python -I tone_sets.py --people=<pack2/more.json> --pack=<pack2> [--more=<readers.json of 48 kHz files>] --out=<dir> people      held-out speakers as 48 kHz files -> <dir>/readers.json
  python -I tone_sets.py --readers=<dir>/readers.json --out=<dir> [--shard=0/2] voices                                                                             their phrases over a tone and over machines
  python -I tone_sets.py --noise=<folder of noise.json> --but=<rows whose noises were heard before> --out=<dir> [--shard=0/2] nobody                                  the same rooms without them
  python -I tone_sets.py --out=<dir> list                                                                                                                        joins the rows into <dir>/tone.json, prints the hash
the third round (room-noise-3-prereg-2026-12-23.md), all with --seed=<another one>:
  python -I tone_sets.py --pool=<cv22.json,sm.json> --pack=<pack2> --not=<more.json,rows of others> --each=16 --out=<dir> strangers                                other people whom no network was trained on -> <dir>/readers.json
  ... voices, nobody as above; --late: recorded noises that were heard before, from second 22 on
  python -I tone_sets.py --readers=.. --noise=.. --out=<dir> rooms                               the same phrases, and held fry, in a still room, and talk in noise as loud as itself
  python -I tone_sets.py --noise=.. --but=.. --out=<dir> machines                                 made engines, some switched on after a while; short recorded noises, eight in a row
the fourth round (room-noise-4-prereg-2026-12-24.md): voices with --takes=2 (every kind twice, in two rooms: clean, webcam), rooms, nobody, and
  python -I tone_sets.py --readers=.. --out=<dir> meets | changes | beginnings | edges            notes on the tone's own pitch; a room that changes; a voice from the first moment on; voices over 400 and under 60 Hz
  ... --readers=.. --vocalset=<its straight scales and arpeggios> last                             long notes, a steady tone over 400 Hz, a tone that comes on for good, high notes (long-notes-high-tones-prereg-2026-12-24.md)
  python -I tone_sets.py --songs=<VocalSet's FULL> --plain=<its straight scales and arpeggios> --singers=<names> --vowels=io --out=<dir> singers

over a tone       seven kinds of voice (talk; deep and light: the pitch moved; creaky: every second pulse late and weaker, or left out; soft 10-18 dB down; single words; long even notes), 5 s of the room first, pauses of .3-5 s.
                  The tone: 90-300 Hz, one to three partials, 1-4 % of slow uneven wobble, 10-30 dB under the voice, one in three near the voice's own pitch. Knocks, clicks, keys, a chair, thumps about every 5 s. Every third stream through a cheap webcam (mic_sets.heard)
over a machine    talk, .3-6 s of pause, 6 s of the machine first: a made fan or motor (pause_sets.fan), or a recorded one (MUSAN, noises of 20 s and more), 12-34 dB under the voice
in a still room   the seven kinds and held fry (45-80 Hz, cycles that differ by 1-3 %), the room 30-50 dB under the voice, every third through the webcam
in a loud noise   talk, the noise 0-10 dB under it: a tone near the voice's pitch, a made fan, a recorded noise
singers           VocalSet, sung fry and plain notes, .6 s of quiet first, as recorded and through the webcam. No truth: every pitch counts as the voice's (all: true)
nobody            the tone and knocks alone (45 s); MUSAN's noises and music alone (20 s). The network heard many of MUSAN's noises in training: here it is quieter than it would be with others, for every rule alike
Every draw comes from SEED, the cell and the speaker's name.
"""
import glob, hashlib, json, os, sys, zlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from scipy.signal import butter, resample_poly, sosfilt
import even_sets as E, even_sets2 as E2, mic_sets as M, pause_sets as P, sets as T
from common import SR, args, polite

SEED = 20261224
PAUSES = (.3, .5, .8, 1.5, 3, 5)
KINDS = ("talk", "deep", "creaky", "soft", "light", "words", "notes")
rng = lambda *k: np.random.default_rng((SEED, zlib.crc32("|".join(map(str, k)).encode())))
db, between, rms = P.db, P.between, P.rms
band = lambda g, m, lo, hi: sosfilt(butter(2, (lo, hi), "band", fs=SR, output="sos"), g.normal(size=m))
fades = lambda m, s: np.exp(-np.arange(m) / (s * SR))


def air(n, g, level): f = np.maximum(np.fft.rfftfreq(n, 1 / SR), 40); y = np.fft.irfft(np.fft.rfft(g.normal(size=n)) * f ** -.6, n); return y / rms(y) * db(level)


def tone(m, g, f0):
    t = np.arange(m) / SR; w = g.uniform(.005, .02); dt = between(g, .08, 1.); k = np.convolve(g.normal(size=int(m / SR / dt) + 8), np.ones(3) / 3 ** .5, "same"); c = np.clip(np.interp(t, np.arange(len(k)) * dt, k), -2, 2) * w; n = int(g.integers(1, 4)); a = [1, *db(-g.uniform(0, 18, n - 1))]
    ph = 2 * np.pi * np.cumsum(f0 * (1 + c)) / SR; y = sum(q * np.sin((h + 1) * ph + g.uniform(0, 6.3)) for h, q in enumerate(a)); s = np.arange(0, t[-1] + 1, .5); y = y / rms(y) * db(np.interp(t, s, g.normal(0, g.uniform(0, 2), len(s)))); return y, dict(tone=round(f0, 1), partials=n, wobble=round(200 * w, 1))


def knock(g):
    kind = str(g.choice(["knock", "click", "keys", "chair", "thump"]))
    if kind == "knock": m = int(.15 * SR); y = np.sin(2 * np.pi * g.uniform(90, 400) * np.arange(m) / SR) * fades(m, g.uniform(.008, .03)) + .3 * band(g, m, 300, 3000) * fades(m, .006)
    elif kind == "thump": m = int(.25 * SR); y = np.sin(2 * np.pi * g.uniform(45, 120) * np.arange(m) / SR) * fades(m, g.uniform(.02, .06))
    elif kind == "click": m = int(.2 * SR); y = band(g, m, 1500, 6000) * fades(m, .002); y = y + .7 * np.roll(y, int(g.uniform(.05, .13) * SR))
    elif kind == "keys":
        m = int(g.uniform(.6, 2.5) * SR); y = np.zeros(m + 1000); n = np.arange(800) / SR
        for k in np.cumsum(g.uniform(.09, .25, 30) * SR).astype(int):
            if k < m: y[k:k + 800] += (band(g, 800, 800, 5000) * fades(800, .003) + .5 * np.sin(2 * np.pi * g.uniform(120, 300) * n) * fades(800, .008)) * g.uniform(.4, 1)
    else: m = int(g.uniform(.15, .5) * SR); p = np.cumsum(np.linspace(g.uniform(200, 700), g.uniform(200, 700), m)) / SR; y = sosfilt(butter(2, (300, 3500), "band", fs=SR, output="sos"), ((p % 1) < .12) * g.uniform(.5, 1, m) * np.hanning(m))
    return y / (np.abs(y).max() + 1e-9)


def bangs(y, g):
    at = g.uniform(.5, 5)
    while at < len(y) / SR - 3: q = knock(g); i = int(at * SR); y[i:i + len(q)] += q * .15 * db(g.uniform(-24, -6)); at += g.exponential(5.) + .3
    return y


def note(V, C, g, f0, fry=False, come=(0, 1), long=(2, 8)):
    """2-8 s from twelve natural cycles of one steady place: slow drift of 0-10 cents, vibrato in one of four, 1-5 permille from cycle to cycle; fry: 10-30, no vibrato. come: from so many semitones off, within so many seconds"""
    n = 12; drift, vib, jit = ((4, 0, .003), (10, 0, .005), (3, 25, .003), (0, 0, .001))[g.integers(4)] if not fry else (30, 0, g.uniform(.01, .03)); j, k = C[g.integers(len(C))]; q = V.runs[j]; d = np.diff(q[k:k + n + 1]); lead = .15 * np.median(d); cut = [V.cut(V.e, q[k + i], d[i], lead) for i in range(n)]
    s = float(g.uniform(*long)); at = np.arange(0, s + 2, .3); w = np.convolve(g.normal(size=len(at) + 4), np.ones(5) / 5 ** .5, "valid")[:len(at)] * drift; ph = g.uniform(0, 6.3); f = lambda t: f0 * 2 ** ((np.interp(t, at, w) + vib * np.sin(2 * np.pi * 5.3 * t + ph)) / 1200 + come[0] * np.clip(1 - t / come[1], 0, 1) / 12); t, L = .02, []
    while t < s - .02: L.append((t, np.exp(g.normal(0, .03)))); t += 1 / f(t) * np.exp(g.normal(0, jit))
    L = np.array(L); m = int(s * 100) * 160; turn = np.r_[np.arange(n), np.arange(n - 2, 0, -1)]; y = E2.lay(m, L[:, 0], L[:, 1], cut, turn[(np.arange(len(L)) + g.integers(len(turn))) % len(turn)]); y = E2.through(y + g.normal(size=m) * .01 * rms(np.concatenate(cut)), V.filter(q[k + n // 2])); y = y / rms(y) * .05
    y[:640] *= np.linspace(0, 1, 640); y[-640:] *= np.linspace(1, 0, 640); c = f(np.arange(m // 160) * .01); c[:5] = c[-5:] = np.nan; return y, c


def creak(x, sex, g):
    """22 s doubled, and the same with every second pulse left out"""
    A = E.throat(x); e = E.source(x, A); runs, pr, rest = E.cycles(x, e, sex); o = [E2.twofold(x, e, A, runs, rest, pr, sex, g)[:2]]; o.append(E.changed(x, e, A, runs, lambda q: [E.OUT if k % 2 else (1, 0, 0, True, 1, False) for k in range(len(q))], pr, g, rest)[:2]); return [p for y, c in o for p in P.pieces(y / T.active(y) * .05, c, .4, 3, .1)]


def moved(x, lo, hi, g): p = T.praat(x)[1]; y = T.world(x, g.uniform(lo, hi) / np.median(p[p > 0]))[0]; return y / T.active(y) * .05, T.slips(T.praat(y)[0])


def phrases(nm, r, x, c, g):
    """-> [(sound, truth)], how much softer than the usual .05 (dB)"""
    s, sx = r["speaker"], r["sex"]; man = sx == "M"; low = 0.
    if nm in ("talk", "soft"): W = P.pieces(x, c, .4, 2.5, .2); low = -g.uniform(10, 18) if nm == "soft" else 0.
    elif nm == "deep": W = P.pieces(*moved(x, *((75, 105) if man else (125, 165)), g), .4, 2.5, .2)
    elif nm == "creaky": W = creak(x[5 * SR:27 * SR], sx, g)
    elif nm == "light": y, d = P.light(x[:30 * SR], g, sx); W = P.pieces(y, d, .4, 2.5, .2); low = -g.uniform(4, 12)
    elif nm == "words": W = P.pieces(x, c, .12, .7, .1)
    else: V = E2.Voice(r); C = V.places(12); W = [note(V, C, g, between(g, *((45, 80) if nm == "fry" else (85, 200) if man else (165, 340))), nm == "fry") for _ in range(3)] if len(C) else []
    return [W[k] for k in g.permutation(len(W))[:dict(words=10, notes=3, fry=3).get(nm, 7)]], low


def reading(r): x = E.reader(r, 0, 60); c = T.slips(T.praat(x)[0]); return x, np.r_[c, np.zeros(max(0, len(x) // 160 - len(c)))]


def people(a):
    """every 25th of the pack was kept out of training; 40 of those are the bench's "real microphones" (sets.mics_real), the rest are taken here"""
    J = [r for k, r in enumerate(json.load(open(a["people"]))) if k % 25 == 0 and r["n"] > 45 * SR]; R = []; os.makedirs(a["out"] + "/voices", exist_ok=True)
    for x in "FM":
        L = [r for r in J if r["sex"] == x]; low = sorted(L, key=lambda r: r["h1"])[:10]; taken = low + sorted((r for r in L if r not in low), key=lambda r: -r["zero"])[:10]
        for r in [r for r in L if r not in taken]: f = f"{a['out']}/voices/{len(R) + 1}.f32"; resample_poly(np.fromfile(f"{a['pack']}/{r['file']}", "<i2", count=r["n"], offset=2 * r["start"]) / 32768., 3, 1).astype("<f4").tofile(f); R.append(dict(file=f, speaker=str(len(R) + 1), sex=x, var="L", seconds=round(r["n"] / SR), of=hashlib.sha1(r["speaker"].encode()).hexdigest()[:10]))
    for r in json.load(open(a["more"])) if "more" in a else []: R.append(dict(file=r["file"], speaker=str(len(R) + 1), sex=r["sex"], var="L", of="libri-" + r["speaker"]))
    json.dump(R, open(a["out"] + "/readers.json", "w"), indent=0); print({x: sum(r["sex"] == x for r in R) for x in "FM"})


def voices(a, o):
    J = json.load(open(a["noise"] + "/noise.json", encoding="utf8")); but = heard_before(a); machines = [q for q in J if q["kind"] == "noise" and (q["n"] > 45 * SR if "late" in a else q["n"] > 20 * SR and name(q) not in but)]; t0 = 22 if "late" in a else 0
    for i, r in enumerate(E.readers(a)):
        if i % o.of != o.n: continue
        s, sx = r["speaker"], r["sex"]; who = dict(sex=sx, speaker=s); x, c = reading(r); med = np.nanmedian(np.where(c > 0, c, np.nan))
        for v, (nm, take) in enumerate((nm, take) for nm in KINDS for take in (range(int(a["takes"])) if "takes" in a else ("",))):
            g = rng("over a tone", nm, s, *([take] if "takes" in a else [])); W, low = phrases(nm, r, x, c, g)
            if not W: print("nothing for", nm, s); continue
            y, d = P.spread(W, g, PAUSES, 5.); under = g.uniform(10, 30); own = np.nanmedian(np.where(d > 0, d, np.nan)); near = g.random() < 1 / 3; h, more = tone(len(y), g, float(np.clip(own * 2 ** (g.uniform(-3, 3) / 12), 90, 300)) if near else between(g, 90, 300))
            z = bangs(y * db(low) + h * .05 * db(low - under) + air(len(y), g, -26 + low - under - g.uniform(-3, 12)), g); cam = (i + v) % 3 == 0 if take == "" else take % 2 == 1
            if cam: z = M.heard(z, "webcam", g)[0]
            o.put(f"tone-{nm}-{s}" + (f"-{take}" if "takes" in a else ""), z, d, cell=f"{nm} over a tone", cam=cam, near=bool(near), under=round(under), **more, **who)
        for nm in ("made", "recorded"):
            g = rng("over a machine", nm, s); W = P.pieces(x, c, .6, 3.5, .22); W = [W[k] for k in g.permutation(len(W))[:8]]
            if not W: print("nothing for", nm, s); continue
            y, d = P.spread(W, g, (.3, .5, .8, 1.5, 3, 6), 6.); t = np.arange(len(y)) / SR; under = g.uniform(12, 34)
            if nm == "made": f0 = between(g, 55, 300) if i % 2 else float(np.clip(med * 2 ** (g.uniform(-3, 3) / 12), 60, 320)); h = P.fan(len(y), g, f0); h = h * (1 + .3 * np.sin(2 * np.pi * g.uniform(.3, 3) * t)) if i // 2 % 2 else h; h = h + air(len(y), g, g.uniform(-9, 6)); more = dict(hum=round(f0, 1), motor=bool(i // 2 % 2))
            else: q = machines[g.integers(len(machines))]; h = sound(a, q, t0, len(y) / SR); h = np.tile(h, 1 + len(y) // len(h))[:len(y)]; more = dict(noise=name(q))
            o.put(f"machine-{nm}-{s}", y + h / rms(h) * .05 * db(-under), d, cell=f"talk over a {nm} machine", under=round(under), **more, **who)
        print(s, sx, flush=True)


name = lambda q: q["file"].split("/")[-1][:-4]
heard_before = lambda a: {n for f in a["but"].split(",") for r in json.load(open(f)) for n in (r["speaker"], (r.get("noise") or "").split("/")[-1][:-4])}
sound = lambda a, q, t0, s: np.fromfile(a["noise"] + "/noise.i16", "<i2", count=int(min(s * SR, q["n"] - t0 * SR)), offset=2 * int(q["start"] + t0 * SR)) / 32768.


def nobody(a, o):
    put = lambda id, y, g, c, who: o.put(id, y, np.zeros(len(y) // 160 + 1), cell="nobody: " + c, sex="-", speaker=who)
    for k in range(60):
        if k % o.of != o.n: continue
        g = rng("room", k); m = 45 * SR; h, _ = tone(m, g, between(g, 90, 300)); at = g.uniform(-66, -42); z = bangs(h * db(at) + air(m, g, at - g.uniform(-3, 12)), g); z = M.heard(z, "webcam", g)[0] * db(at + 26) if k % 3 == 0 else z; put(f"room-{k}", z, g, "a tone and knocks", f"room {k}")
    if "noise" not in a: return
    J = json.load(open(a["noise"] + "/noise.json", encoding="utf8")); but = heard_before(a)
    for c, t0, L in (("noises", 22, [q for q in J if q["kind"] == "noise" and q["n"] > 42 * SR]) if "late" in a else ("noises", 0, [q for q in J if q["kind"] == "noise" and q["n"] > 10 * SR and name(q) not in but]), ("music", 45, [q for q in J if q["kind"] == "music" and ("late" in a or not q["train"]) and q["n"] > 65 * SR and name(q) not in but])):
        for k, q in enumerate(L):
            if k % o.of == o.n: g = rng(c, name(q)); y = sound(a, q, t0, 20); y = y / (rms(y) + 1e-9) * db(g.uniform(-56, -30)); put(f"{c}-{name(q)}", y + air(len(y), g, -72), g, c, name(q))


def strangers(a):
    """people of the pack's sources whom neither network was trained on and no other study here has heard: those with the steadiest pitch readings first come, first served by the seed"""
    out = {str(r.get(k)) for f in a["not"].split(",") for r in json.load(open(f)) for k in ("speaker", "spk") if r.get(k)}; J = []
    for f in a["pool"].split(","):
        st = {r["speaker"]: r for r in json.load(open(f[:-5] + ".stats.json"))}; J += [dict(r, file=os.path.basename(f)[:-5] + ".i16") for r in json.load(open(f)) if r["sex"] in ("F", "M") and r["n"] > int(a.get("seconds", 60)) * SR and r["speaker"] not in out and r["speaker"].split(":")[-1][:8] not in out and st.get(r["speaker"], {}).get("odd", 1) < .1]
    R = []; os.makedirs(a["out"] + "/voices", exist_ok=True)
    for x in "FM":
        L = [r for r in J if r["sex"] == x]
        for k in rng("people", x).permutation(len(L))[:int(a["each"])]: r = L[k]; f = f"{a['out']}/voices/{len(R) + 1}.f32"; n = min(r["n"], 92 * SR); resample_poly(np.fromfile(f"{a['pack']}/{r['file']}", "<i2", count=n, offset=2 * r["start"]) / 32768., 3, 1).astype("<f4").tofile(f); R.append(dict(file=f, speaker=str(len(R) + 1), sex=x, var="L", seconds=round(n / SR), of=hashlib.sha1(r["speaker"].encode()).hexdigest()[:10]))
        print(x, len(L), "to choose from")
    json.dump(R, open(a["out"] + "/readers.json", "w"), indent=0)


def rooms(a, o):
    J = json.load(open(a["noise"] + "/noise.json", encoding="utf8")); recorded = [q for q in J if q["kind"] == "noise" and q["n"] > 45 * SR]
    for i, r in enumerate(E.readers(a)):
        if i % o.of != o.n: continue
        s, sx = r["speaker"], r["sex"]; who = dict(sex=sx, speaker=s); x, c = reading(r); med = np.nanmedian(np.where(c > 0, c, np.nan))
        for v, nm in enumerate((*KINDS, "fry")):
            g = rng("still", nm, s); W, low = phrases(nm, r, x, c, g)
            if not W: print("nothing for", nm, s); continue
            y, d = P.spread(W, g, PAUSES, 3.); under = g.uniform(30, 50) if nm != "soft" else g.uniform(20, 34); z = y * db(low) + air(len(y), g, -26 + low - under); cam = (i + v) % 3 == 0
            if cam: z = M.heard(z, "webcam", g)[0]
            o.put(f"still-{nm}-{s}", z, d, cell=f"{nm} in a still room", cam=cam, under=round(under), **who)
        for nm in ("hum", "fan", "noise"):
            g = rng("loud", nm, s); W = P.pieces(x, c, .6, 3.5, .22); W = [W[k] for k in g.permutation(len(W))[:7]]
            if not W: print("nothing for", nm, s); continue
            y, d = P.spread(W, g, (.3, .5, .8, 1.5, 3, 6), 6.); under = g.uniform(0, 10); f0 = float(np.clip(med * 2 ** (g.uniform(-3, 3) / 12), 60, 320)); more = dict(tone=round(f0, 1))
            if nm == "hum": h, more = tone(len(y), g, f0)
            elif nm == "fan": h = P.fan(len(y), g, f0) + air(len(y), g, g.uniform(-9, 6))
            else: q = recorded[g.integers(len(recorded))]; h = sound(a, q, 22, len(y) / SR); h = np.tile(h, 1 + len(y) // len(h))[:len(y)]; more = dict(noise=name(q))
            o.put(f"loud-{nm}-{s}", y + h / rms(h) * .05 * db(-under), d, cell=f"talk in a loud {nm}", under=round(under), **more, **who)
        print(s, sx, flush=True)


MEETS = ("held", "hummed")
CHANGES = ("switched off", "switched on", "at another speed", "through another microphone", "after a minute away")


def meets(a, o):
    """long notes on the tone's own pitch, 6-25 dB over it, or 0-6 dB (loud), one of four 12-20 s long, half of them glide onto it: a voice that sings or hums along with the fan"""
    for i, r in enumerate(E.readers(a)):
        if i % o.of != o.n: continue
        s, sx = r["speaker"], r["sex"]; V = E2.Voice(r); C = V.places(12)
        if not len(C): print("nothing for", s); continue
        for v, (nm, loud) in enumerate((nm, loud) for loud in (0, 1) for nm in MEETS):
            g = rng("meets", nm, s, *(["loud"] if loud else [])); f0 = between(g, *((95, 200) if sx == "M" else (165, 300))); W = [note(V, C, g, f0 * 2 ** (g.uniform(-.3, .3) / 12), come=(float(g.choice([-1, 1]) * g.uniform(3, 7)), g.uniform(.3, .8)) if k % 2 else (0, 1), long=(12, 20) if k == 2 else (2, 8)) for k in range(4)]
            if nm == "hummed": q = butter(2, g.uniform(300, 600), "low", fs=SR, output="sos"); W = [(y / rms(y) * .05, c) for y, c in ((sosfilt(q, y), c) for y, c in W)]
            y, d = P.spread([W[k] for k in g.permutation(4)], g, (1, 2, 3), 6.); under = g.uniform(0, 6) if loud else g.uniform(6, 25); h, more = tone(len(y), g, f0); z = y + h * .05 * db(-under) + air(len(y), g, -26 - under - g.uniform(3, 12)); cam = (i + v) % 2 == 0
            if cam: z = M.heard(z, "webcam", g)[0]
            o.put(f"meets-{nm}-{s}" + "-loud" * loud, z, d, cell=f"notes {nm} on the tone's pitch" if not loud else f"notes {nm} on a loud tone's pitch", cam=cam, under=round(under), **more, sex=sx, speaker=s)


def beginnings(a, o):
    """a voice from the very first moment on, before anything is known of the room: a note, then notes and talk near its pitch, over a tone"""
    for i, r in enumerate(E.readers(a)):
        if i % o.of != o.n: continue
        s, sx = r["speaker"], r["sex"]; x, c = reading(r); V = E2.Voice(r); C = V.places(12); g = rng("beginnings", s); f0 = between(g, *((95, 200) if sx == "M" else (165, 300))); W = P.pieces(x, c, .4, 2.5, .2)
        if not len(C) or len(W) < 4: print("nothing for", s); continue
        n = [note(V, C, g, f0 * 2 ** (g.uniform(-.3, .3) / 12)) for _ in range(3)]; y, d = P.spread([n[0], n[1], *(W[k] for k in g.permutation(len(W))[:4]), n[2]], g, PAUSES, 0.); under = g.uniform(10, 30); h, more = tone(len(y), g, f0 if i % 2 else between(g, 90, 300)); z = y + h * .05 * db(-under) + air(len(y), g, -26 - under - g.uniform(-3, 12)); cam = i % 3 == 0
        if cam: z = M.heard(z, "webcam", g)[0]
        o.put(f"begin-{s}", z, d, cell="a voice from the first moment on", cam=cam, under=round(under), **more, sex=sx, speaker=s)


def changes(a, o):
    """talk near the tone's pitch, and in a pause after six phrases the room is another one; only what comes after it is judged. gap: from there on the clock runs so many seconds later, as after a minute in which nothing came"""
    for i, r in enumerate(E.readers(a)):
        if i % o.of != o.n: continue
        s, sx = r["speaker"], r["sex"]; x, c = reading(r)
        for v, nm in enumerate(CHANGES):
            g = rng("changes", nm, s); W = P.pieces(x, c, .4, 2.5, .2); W = [W[k] for k in g.permutation(len(W))[:14]]
            if len(W) < 8: print("too little for", nm, s); continue
            (y1, d1), (y2, d2) = P.spread(W[:6], g, PAUSES, 6.), P.spread(W[6:], g, PAUSES, g.uniform(.3, 2)); own = np.nanmedian(np.where(d1 > 0, d1, np.nan)); f1 = float(np.clip(own * 2 ** (g.uniform(-3, 3) / 12), 90, 300)); under = g.uniform(12, 30); quiet = -under - g.uniform(10, 20); a1, a2 = -under, -under; f2 = f1
            if nm == "switched off": a2 = quiet - 20
            elif nm == "switched on": a1 = quiet - 20
            elif nm == "at another speed": f2 = f1 * 2 ** (g.choice([-1, 1]) * g.uniform(1.5, 6) / 12); a2 = -np.clip(under + g.uniform(-8, 8), 10, 34)
            (h1, more), (h2, _) = tone(len(y1), g, f1), tone(len(y2), g, f2); z1, z2 = (y + h * .05 * db(q) + air(len(y), g, -26 + max(quiet, q - 12)) for y, h, q in ((y1, h1, a1), (y2, h2, a2))); cam = (i + v) % 3 == 0
            if nm == "through another microphone": z1 = M.heard(z1, "webcam", g)[0] if cam else z1; z2 = z2 if cam else M.heard(z2, "webcam", g)[0]; z2 = z2 * db(g.choice([-1, 1]) * g.uniform(6, 15)); z1 = np.r_[z1, np.zeros(SR // 2)]; d1 = np.r_[d1, np.zeros(50)]
            elif cam: z = M.heard(np.r_[z1, z2], "webcam", g)[0]; z1, z2 = z[:len(z1)], z[len(z1):]
            o.put(f"change-{v}-{s}", np.r_[z1, z2], np.r_[np.full(len(d1), np.nan), d2], cell=f"talk, the tone {nm}", cam=cam, under=round(under), near=True, change=round(len(z1) / SR, 3), after=round(float(f2), 1), **more, **({"gap": 60} if nm == "after a minute away" else {}), sex=sx, speaker=s)


def edges(a, o):
    """voices over 400 Hz (talk moved up, notes) and under 60 Hz (fry), over a tone near their pitch and in a still room. Their truth: how they were made"""
    for i, r in enumerate(E.readers(a)):
        if i % o.of != o.n: continue
        s, sx = r["speaker"], r["sex"]; man = sx == "M"; x, _ = reading(r); V = E2.Voice(r); C = V.places(12)
        for v, (nm, where) in enumerate((n, w) for n in ("high", "very deep") for w in ("over a tone", "in a still room")):
            g = rng(nm, where, s)
            if nm == "high":
                z = x[:24 * SR]; p = T.praat(z)[1]; y, f, q = T.world(z, g.uniform(420, 520) / np.median(p[p > 0])); c = T.slips(np.where(f > 0, f * q, 0)[::2][:len(y) // 160]); on = c > 0; edge = np.convolve(np.r_[0, np.abs(np.diff(on.astype(int)))], np.ones(5), "same") > 0; c = np.where(edge, np.nan, c); W = P.pieces(y / T.active(y) * .05, c, .3, 2.5, .15); W = [W[k] for k in g.permutation(len(W))[:5]]
            else: W = []
            if len(C): W += [note(V, C, g, between(g, *((400, 620) if nm == "high" else (43, 58))), nm != "high") for _ in range(2 if nm == "high" else 4)]
            if not W: print("nothing for", nm, s); continue
            y, d = P.spread([W[k] for k in g.permutation(len(W))], g, PAUSES, 5.); own = np.nanmedian(np.where(d > 0, d, np.nan)); f0 = float(own * 2 ** (g.uniform(-3, 3) / 12)) if g.random() < .5 else between(g, 90, 300); under = g.uniform(10, 30) if where == "over a tone" else g.uniform(30, 50); h, more = tone(len(y), g, f0); z = y + air(len(y), g, -26 - under - (g.uniform(-3, 12) if where == "over a tone" else 0))
            if where == "over a tone": z = z + h * .05 * db(-under)
            else: more = {}
            cam = (i + v) % 3 == 0
            if cam: z = M.heard(z, "webcam", g)[0]
            o.put(f"edge-{v}-{s}", z, d, cell=f"{nm} {where}", cam=cam, under=round(under), **more, sex=sx, speaker=s)


def engine(kind, g, m):
    t = np.arange(m) / SR; f0 = between(g, 50, 260); kn = np.arange(0, m / SR + 2, .5)
    if kind == "revs": f = f0 * 2 ** np.interp(t, kn, np.cumsum(g.normal(0, .12, len(kn))).clip(-.8, .8)); amp = db(np.interp(t, kn, g.normal(0, 5, len(kn))))
    elif kind == "saw": w = np.abs(np.sin(np.pi * t / g.uniform(.4, 1.1))); f = 2 * f0 * (.8 + .4 * w); amp = w ** .7
    elif kind == "drone": f = f0 * 2 ** (np.interp(t, kn, g.normal(0, 30, len(kn))) / 1200); amp = 1 + .4 * np.sin(2 * np.pi * g.uniform(.2, 2) * t)
    else: w = (np.sin(np.pi * t / g.uniform(.6, 1.6)) > g.uniform(-.2, .6)).astype(float); amp = np.convolve(w, np.ones(800) / 800, "same"); q = np.arange(0, m / SR + 2, .15); f = f0 * 2 ** np.interp(t, q, np.cumsum(g.normal(0, .08, len(q))).clip(-.7, .7))
    q = np.arange(0, m / SR + 1, .01); ph = 2 * np.pi * np.cumsum(f * (1 + np.interp(t, q, g.normal(0, g.uniform(.003, .03), len(q))))) / SR; fall = g.uniform(.3, 1.3); y = sum(np.sin(h * ph + g.uniform(0, 6.3)) * h ** -fall * db(g.normal(0, 5)) for h in range(1, int(g.integers(6, 30)) + 1) if h * f0 < 7000) * amp
    y = y / rms(y) + air(m, g, g.uniform(-14, 2)); return y / rms(y), f0


def machines(a, o):
    put = lambda id, y, c, who, **q: o.put(id, y, np.zeros(len(y) // 160 + 1), cell="nobody: " + c, sex="-", speaker=who, **q)
    for k in range(64):
        if k % o.of != o.n: continue
        kind = ("revs", "saw", "drone", "creak")[k % 4]; g = rng("engine", k); y, f0 = engine(kind, g, 25 * SR); quiet = 5 if k // 4 % 2 else 0; y = np.r_[np.zeros(quiet * SR), y * db(g.uniform(-40, -22))]; put(f"engine-{k}", y + air(len(y), g, -66), f"made {kind}", f"engine {k}", f0=round(f0), quiet=quiet)
    J = json.load(open(a["noise"] + "/noise.json", encoding="utf8")); but = heard_before(a); L = [q for q in J if q["kind"] == "noise" and .5 * SR < q["n"] <= 10 * SR and name(q) not in but]; L = [L[k] for k in rng("short").permutation(len(L))]
    for k in range(0, len(L), 8):
        if k // 8 % o.of != o.n: continue
        g = rng("row", k); y = [np.zeros(SR)]
        for q in L[k:k + 8]: x = sound(a, q, 0, 10); y += [x / (rms(x) + 1e-9) * db(g.uniform(-50, -22)), np.zeros(int(g.uniform(.3, 1.5) * SR))]
        y = np.concatenate(y); put(f"short-{k // 8}", y + air(len(y), g, g.uniform(-72, -58)), "short noises", f"row {k // 8}")


def singers(a, o):
    import soundfile as sf
    who = a["singers"].split(","); F = [(f, "sung fry", f.replace(os.sep, "/").split("/")[-4], f.replace(os.sep, "/").split("/")[-3]) for f in sorted(glob.glob(a["songs"] + "/*/*/vocal_fry/*.wav"))] + [(f, "sung notes", *os.path.basename(f).split("__")[:2]) for f in sorted(glob.glob(a["plain"] + "/*.wav")) if "spoken" not in f]
    for k, (f, cell, s, what) in enumerate(F):
        if k % o.of != o.n or s not in who or f[-5] not in a["vowels" if cell == "sung fry" else "plainvowels"]: continue
        x, sr = sf.read(f); x = x if x.ndim == 1 else x[:, 0]; x = resample_poly(x[:15 * sr] - x.mean(), 160, sr // 100); x = x / max(1, np.abs(x).max() / .9)
        for mic in ("as recorded", "webcam"):
            id = f"{cell.replace(' ', '-')}-{s}-{what}-{f[-5]}-{mic.split()[-1]}"; g = rng(id); y = np.r_[np.zeros(int(.6 * SR)), x, np.zeros(SR // 2)]; y = y + g.normal(0, db(-78), len(y)); y = M.heard(y, "webcam", g)[0] if mic == "webcam" else y; o.put(id, y, np.ones(len(y) // 160 + 1), cell=f"{cell}, {mic}", sex="F" if s[0] == "f" else "M", speaker=s, all=True)


def last(a, o):
    """long-notes-high-tones-prereg-2026-12-24.md: long notes in a still room; a steady tone over 400 Hz beside talk; a tone that comes on for good; VocalSet's straight notes on e and o"""
    for i, r in enumerate(E.readers(a)):
        if i % o.of != o.n: continue
        s, sx = r["speaker"], r["sex"]; who = dict(sex=sx, speaker=s); x, c = reading(r); V = E2.Voice(r); C = V.places(12)
        for v, (nm, take) in enumerate((nm, take) for nm in ("sung", "hummed") for take in (0, 1)):
            if not len(C): print("no notes for", s); break
            g = rng("long", nm, take, s); f0 = between(g, *((90, 240) if sx == "M" else (165, 390))); W = []
            for _ in range(3):
                y, d = note(V, C, g, f0 * 2 ** (g.uniform(-.2, .2) / 12), long=(10, 26))
                if nm == "hummed": y = sosfilt(butter(2, g.uniform(300, 600), "low", fs=SR, output="sos"), y); y = y / rms(y) * .05 * db(-g.uniform(3, 10))
                t = np.arange(len(y)) / SR; w = db(np.interp(t, np.arange(0, 30, 1.5), g.normal(0, 2, 20)))
                for at in g.uniform(2, t[-1] - 2, g.integers(1, 5)): k, q = int(at * SR), int(g.uniform(.05, .18) * SR); w[k:k + q] *= .03; d[k // 160 - 1:(k + q) // 160 + 3] = np.nan
                k = int(g.uniform(1, 4) * SR); w[-k:] *= db(np.linspace(0, -g.uniform(5, 18), k)); W.append((y * w, d))
            y, d = P.spread(W, g, (.8, 1.5, 3, 5), 3.); cam = (i + v) % 3 == 0; z = y + air(len(y), g, -26 - g.uniform(28, 42)); z = M.heard(z, "webcam", g)[0] if cam else z
            o.put(f"long-{nm}-{s}-{take}", z, d, cell=f"long notes {nm} in a still room", cam=cam, tone=round(f0), **who)
        for v, (nm, take) in enumerate((nm, take) for nm in ("talk", "light") for take in (0, 1)):
            g = rng("high tone", nm, take, s); W, low = phrases(nm, r, x, c, g)
            if not W: print("nothing for", nm, s); continue
            y, d = P.spread(W, g, PAUSES, 6.); under = g.uniform(8, 24); h, more = tone(len(y), g, between(g, 410, 690)); cam = (i + v) % 3 == 0; z = y * db(low) + h * .05 * db(low - under) + air(len(y), g, -26 + low - under - g.uniform(3, 12)); z = M.heard(z, "webcam", g)[0] if cam else z
            o.put(f"whine-{nm}-{s}-{take}", z, d, cell=f"{nm} over a steady tone over 400 Hz", cam=cam, under=round(under), **more, **who)
        g = rng("comes on", s); W = P.pieces(x, c, .4, 2.5, .2); W = [W[k] for k in g.permutation(len(W))]; (y1, d1), (y2, d2) = P.spread(W[:6], g, PAUSES, 6.), P.spread((W * 6)[6:46], g, PAUSES, 1.); own = np.nanmedian(np.where(d1 > 0, d1, np.nan)); under = g.uniform(12, 28); quiet = -26 - under - g.uniform(8, 25)
        h, more = tone(len(y2), g, float(np.clip(own * 2 ** (g.uniform(-3, 3) / 12), 90, 300))); z = np.r_[y1, y2 + h * .05 * db(-under)] + air(len(y1) + len(y2), g, quiet); cam = i % 3 == 0; z = M.heard(z, "webcam", g)[0] if cam else z
        o.put(f"on-{s}", z, np.r_[d1, d2], cell="talk, a tone comes on for good", cam=cam, under=round(under), change=round(len(y1) / SR, 3), **more, **who); print(s, sx, flush=True)
    import parselmouth as pm, soundfile as sf
    for k, f in enumerate(sorted(glob.glob(a["vocalset"] + "/*__straight__*_[eo].wav"))):
        if k % o.of != o.n: continue
        w = os.path.basename(f)[:-4].split("__"); x, sr = sf.read(f); x = x if x.ndim == 1 else x[:, 0]; x = np.r_[np.zeros(int(.6 * SR)), resample_poly(x - x.mean(), 160, sr // 100)[:20 * SR]]; id = f"{w[0]}-{w[1]}-{w[-1][-1]}"; T0 = np.arange(len(x) // 160 + 1) * .01; F = []
        for m in ("to_pitch_ac", "to_pitch_cc"): q = getattr(pm.Sound(x, SR), m)(time_step=.01, pitch_floor=75., pitch_ceiling=1100.); j = np.clip(np.searchsorted(q.xs(), T0 - .005), 0, len(q.xs()) - 1); F.append(q.selected_array["frequency"][j])
        d = np.where((F[0] > 0) & (F[1] > 0) & (np.abs(np.log2(np.maximum(F[0], 1) / np.maximum(F[1], 1))) < 1 / 12), F[0], np.nan)
        for mic in ("as recorded", "webcam"): g = rng("sung", id, mic); z = M.heard(x, "webcam", g)[0] if mic == "webcam" else x; o.put(f"sing-{id}-{mic.split()[-1]}", z + g.normal(0, db(-78), len(z)), d, cell="sung, " + mic, sex=w[0][0].upper(), speaker=w[0])


def join(a):
    R = sorted((r for f in glob.glob(a["out"] + "/rows/*.json") for r in json.load(open(f))), key=lambda r: r["id"]); h = hashlib.sha256(); json.dump(R, open(a["out"] + "/tone.json", "w"), indent=0); n = {}
    for r in R: [h.update(open(r[k], "rb").read()) for k in ("file", "truth")]; n.setdefault((r["cell"], r["sex"]), []).append(r["seconds"])
    print(len(R), "streams", h.hexdigest()[:16]); [print(f"   {k[0]:34s} {k[1]} {len(v):3d} streams {sum(v) / 60:6.1f} min") for k, v in sorted(n.items())]


if __name__ == "__main__":
    a = args(); polite(); SEED = int(a.get("seed", SEED)); what = next(k for k in sys.argv[1:] if not k.startswith("--"))
    if what == "list": join(a)
    elif what in ("people", "strangers"): globals()[what](a)
    else: n, of = map(int, a.get("shard", "0/1").split("/")); o = T.Out(a["out"], f"{what}-{n}"); o.n, o.of = n, of; globals()[what](a, o); o.done()
