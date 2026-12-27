"""prep.py -- streams for the faint-voice study (measurements/resonance-faint-voice-prereg-2026-12-15.md).

  python -I prep.py readers --src=<dir with train-clean-100 speakers> --speakers=<SPEAKERS.TXT> --ids=<id,id,...> --split=dev|conf --root=<dir> [--tap=<running_tap.wav>]
  python -I prep.py digits  --src=<speech_commands_v0.02> --exclude=<list.json,list.json> --n=20 --skip=0 --split=dev|conf --root=<dir>

Speech over steady room noise. The level that counts is the one in the band the estimate reads:
"r12" = the median voiced frame, averaged in dB over 800-5000 Hz, is 12 dB above the noise.
  room   Gaussian, -5 dB/octave up to 1.5 kHz, flat above (a quiet room through a webcam)
  soft   the voice first loses 6 dB/octave above 1 kHz (a soft or light voice)
  tap    a real running tap (Speech Commands background noise)
  steep  the voice loses 24 dB between 900 and 2700 Hz (a very soft, light voice)
Public data: LibriSpeech (CC BY 4.0), Speech Commands (CC BY 4.0). Needs praat-parselmouth.
"""
import collections, glob, json, os, re, sys, zlib
import numpy as np, soundfile as sf, parselmouth
from parselmouth.praat import call
from scipy.signal import resample_poly, stft

SR = 48000
arg = {k: v for k, v in (a[2:].split("=", 1) for a in sys.argv[2:])}
mode, root, src, split = sys.argv[1], arg["root"], arg["src"], arg["split"]
os.makedirs(f"{root}/streams", exist_ok=True)
EDGES = 800 * np.exp(np.linspace(0, np.log(5000 / 800), 13))


def save(i, y):
    pk = np.abs(y).max(); y = y * (0.95 / pk) if pk > 0.95 else y
    f = os.path.abspath(f"{root}/streams/{i}.f32").replace("\\", "/"); np.asarray(y).astype("<f4").tofile(f); return f


def norm(y):
    return y * 0.05 / np.sqrt(np.mean(y[np.abs(y) > 0.1 * np.sqrt(np.mean(y ** 2))] ** 2))


def band_db(y):  # per 10 ms frame: mean over 12 log bands, 800-5000 Hz, of the band level in dB
    F, T, Z = stft(y, SR, nperseg=1536, noverlap=1056, boundary=None); P = np.abs(Z) ** 2
    return T, np.mean([10 * np.log10(P[(F >= a) & (F < b)].mean(0) + 1e-20) for a, b in zip(EDGES[:-1], EDGES[1:])], 0)


def voiced(y):
    p = parselmouth.Sound(resample_poly(y, 1, 3), SR // 3).to_pitch_ac(0.01, 75, pitch_ceiling=500)
    return p.xs(), p.selected_array["frequency"] > 0


def shaped(n, rng):
    f = np.fft.rfftfreq(n, 1 / SR); f[0] = f[1]
    return np.fft.irfft(np.fft.rfft(rng.normal(size=n)) * 10 ** (-5 / 20 * np.log2(np.clip(f, 60, 1500) / 1500)), n)


def soft(y):
    Y = np.fft.rfft(y); f = np.fft.rfftfreq(len(y), 1 / SR); return np.fft.irfft(Y * 10 ** (-6 / 20 * np.log2(np.maximum(f, 1000) / 1000)), len(y))


def steep(y):  # a very soft, light voice: 15 dB/octave from 900 to 2700 Hz (24 dB in all), flat above
    Y = np.fft.rfft(y); f = np.fft.rfftfreq(len(y), 1 / SR); return np.fft.irfft(Y * 10 ** (-15 / 20 * np.log2(np.clip(f, 900, 2700) / 900)), len(y))


def over_noise(y, snr, seed, kind="room"):
    T, B = band_db(y); t, v = voiced(y); on = np.interp(T, t, v.astype(float)) > 0.5
    n = shaped(len(y), np.random.default_rng(seed)) if kind == "room" else np.resize(TAP, len(y))
    return y + n * 10 ** ((np.median(B[on]) - snr - np.median(band_db(n)[1])) / 20)


CONDS = {"clean": lambda y, s: y, "r20": lambda y, s: over_noise(y, 20, s), "r12": lambda y, s: over_noise(y, 12, s), "r6": lambda y, s: over_noise(y, 6, s),
         "soft12": lambda y, s: over_noise(soft(y), 12, s), "soft6": lambda y, s: over_noise(soft(y), 6, s), "tap12": lambda y, s: over_noise(y, 12, s, "tap"),
         "soft": lambda y, s: soft(y), "steep": lambda y, s: steep(y), "steep12": lambda y, s: over_noise(steep(y), 12, s), "steep6": lambda y, s: over_noise(steep(y), 6, s)}
def alt(y, s):  # as it is and steep in turn, every 8 s (50 ms crossfades), over room noise at 12 dB
    w = np.convolve((np.arange(len(y)) // (8 * SR) % 2).astype(float), np.ones(SR // 20) / (SR // 20), "same"); return over_noise(y * (1 - w) + steep(y) * w, 12, s)
CONDS["alt"] = alt
ONLY = set(arg["conds"].split(",")) if "conds" in arg else set(CONDS)
rows = []


def emit(base, sex, spk, var, y, conds, st):
    for c in (c for c in conds if c in ONLY):
        i = f"{base}-{var}-{c}"
        rows.append(dict(id=i, set=st, split=split, sex=sex, speaker=spk, var=var, cond=c, file=save(i, norm(CONDS[c](y, zlib.crc32(i.encode()))))))


if mode == "readers":
    tap, sr = sf.read(arg["tap"]); TAP = resample_poly(tap, 3, 1); assert sr == 16000
    sexes = {p[0]: p[1] for p in ([q.strip() for q in l.split("|")] for l in open(arg["speakers"], encoding="utf-8") if not l.startswith(";"))}
    for spk in arg["ids"].split(","):
        xs, dur = [], 0
        for f in sorted(glob.glob(f"{src}/{spk}/*/*.flac")):
            x, sr = sf.read(f); xs.append(x); dur += len(x) / sr
            if dur >= 45: break
        x = np.concatenate(xs)[:45 * sr]; s = parselmouth.Sound(x, sr)
        V = {"N": x, **{n: call(s, "Change gender", 75, 600, r, 0, 1, 1).values[0] for n, r in (("U", 1.12), ("D", 1 / 1.12))}}
        V = {k: norm(resample_poly(v, 3, 1)) for k, v in V.items()}; h = 22 * SR
        V["SU"] = np.concatenate([V["D"][:h], V["U"][h:]]); V["SD"] = np.concatenate([V["U"][:h], V["D"][h:]])
        for var, y in V.items():
            emit(f"fr{spk}", sexes[spk], spk, var, y, ["clean", "r12"] if var[0] == "S" else [c for c in CONDS if var == "N" or c not in ("r20", "tap12", "soft", "steep12", "alt")], "ls")
else:
    WORDS = ["one", "two", "three"]; takes = collections.defaultdict(lambda: collections.defaultdict(list))
    for w in WORDS:
        for f in sorted(os.listdir(f"{src}/{w}")):
            m = re.match(r"([0-9a-f]+)_nohash_(\d+)\.wav", f)
            if m: takes[m[1]][w].append(f"{src}/{w}/{f}")
    used = {re.sub(r"^(sc|fd)", "", r["id"]).split("-")[0] for p in arg["exclude"].split(",") for r in json.load(open(p))}
    n, seen = collections.Counter(), collections.Counter()
    for k in sorted(k for k in takes if k not in used and len(takes[k]) == 3):
        C, f0 = [], []
        for w in WORDS:
            c = []
            for f in takes[k][w]:
                x, sr = sf.read(f); assert sr == 16000
                if np.abs(x).max() < 0.02: continue
                f0 += [v for v in parselmouth.Sound(x, sr).to_pitch_ac(0.01, 75, pitch_ceiling=500).selected_array["frequency"] if v > 0]
                e = np.convolve(x ** 2, np.ones(400) / 400, "same"); i = np.flatnonzero(e > e.max() * 10 ** -3.5)
                c.append(resample_poly(x[max(0, i[0] - 800):min(len(x), i[-1] + 800)], 3, 1))
            C.append(c)
        if not all(C) or len(f0) < 40: continue
        med = float(np.median(f0)); g = "F" if med > 165 else "M"
        if n[g] >= int(arg["n"]): continue
        seen[g] += 1
        if seen[g] <= int(arg["skip"]): continue
        n[g] += 1; rng = np.random.default_rng(int(k, 16)); y, L, i = [np.zeros(SR // 2)], 0, 0
        while L < 45 * SR:
            for w in range(3):
                z = np.concatenate([C[w][i % len(C[w])], np.zeros(int(rng.uniform(0.02, 0.12) * SR))]); y.append(z); L += len(z)
            z = np.zeros(int(rng.uniform(0.3, 0.9) * SR)); y.append(z); L += len(z); i += 1
        y = norm(np.concatenate(y)); y = y + rng.normal(0, 10 ** (-75 / 20), len(y))
        emit(f"fd{k}", g, k, "N", y, ["clean", "r12", "soft6", "steep", "steep6", "alt"], "dig")
        if all(n[q] >= int(arg["n"]) for q in "FM"): break
name = f"{'ls' if mode == 'readers' else 'dig'}-{split}"
if "conds" in arg: rows = [r for r in json.load(open(f"{root}/{name}.json")) if r["cond"] not in ONLY] + rows
json.dump(rows, open(f"{root}/{name}.json", "w"), indent=0); print(name, len(rows), collections.Counter((r["sex"], r["cond"]) for r in rows if r["var"] == "N"))
