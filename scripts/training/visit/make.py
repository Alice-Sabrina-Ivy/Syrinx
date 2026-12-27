"""make.py -- made-up visitors for visit.mjs: what each of them says when it is their turn, from public recordings.

  python -I make.py --data=<study folder> --out=<dir>
EARS (its open part) and AVID speakers whose number is no multiple of 3. -> <out>/<visitor>/{talk,say1,say2,loud,low,own}.wav (48 kHz, voice at -34 dBFS) and
truth.json: the middle pitch of each by Praat (Hz; the mean without the highest and the lowest fifth, in semitones, as src/training/judge.js takes it)

woman, man: usual voices; light: the lightest woman there; deep: the deepest man, asked to read low; creaky: a deep man's sentences with real creak;
two: creaky and light in one person, for the second door
"""
import json, os, sys, wave
arg = dict(a[2:].split("=", 1) for a in sys.argv[1:] if a.startswith("--")); D, OUT, SR, VOICE = arg["data"], arg["out"], 48000, .02
import numpy as np, parselmouth, soundfile as sf
from scipy.signal import resample_poly

def active(y): n = SR // 50; e = np.convolve(y ** 2, np.ones(n) / n, "same")[::n]; return np.sqrt(e[e > np.percentile(e, 95) * .01].mean())
def edges(y):
    n = SR // 100; e = np.convolve(y ** 2, np.ones(3 * n) / 3 / n, "same")[::n]; p = np.flatnonzero(e > np.percentile(e, 97) * 10 ** -3.2); return y[max(0, p[0] * n - SR // 20):(p[-1] + 1) * n + SR // 10]
def cut(y, lo=2.6, hi=4.6):
    """the first words, up to the longest rest between lo and hi seconds"""
    if len(y) <= hi * SR: return y
    n = SR // 10; e = np.convolve(y ** 2, np.ones(n) / n, "same"); a = int(lo * SR); return y[:a + int(np.argmin(e[a:int(hi * SR)])) + SR // 40]
def join(L, rest): g = np.random.default_rng(5); return np.concatenate([v for y in L for v in (y, np.zeros(int(g.uniform(*rest) * SR)))])
def middle(y, lo, hi):
    f = parselmouth.Sound(y, SR).to_pitch_ac(time_step=.0125, pitch_floor=lo, pitch_ceiling=hi).selected_array["frequency"]; s = np.sort(12 * np.log2(f[f > 0])); k = len(s) // 5
    return None if len(s) < 20 else round(float(2 ** (s[k:len(s) - k].mean() / 12)), 1)
def put(name, lo, hi, **sounds):
    os.makedirs(f"{OUT}/{name}", exist_ok=True); truth = {}
    for k, y in sounds.items():
        m = SR // 100; y = y.copy(); y[:m] *= np.linspace(0, 1, m); y[-m:] *= np.linspace(1, 0, m); truth[k] = dict(hz=middle(y, lo, hi), seconds=round(len(y) / SR, 2))
        with wave.open(f"{OUT}/{name}/{k}.wav", "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(np.clip(np.round(y * 32767), -32768, 32767).astype("<i2").tobytes())
    json.dump(truth, open(f"{OUT}/{name}/truth.json", "w"), indent=1); print(name, {k: (v["hz"], v["seconds"]) for k, v in truth.items()}, flush=True)

sex = {r["speaker"]: r["sex"] for r in json.load(open(D + "/ears/ears.json"))}
def ears(p, i, way="regular"): x, sr = sf.read(f"{D}/ears/wav/{p}/rainbow_{i:02d}_{way}.wav", always_2d=True); y = x[:, 0] if sr == SR else resample_poly(x[:, 0], SR, sr); return edges(y - y.mean())
hz = {p: middle(ears(p, 1), 60, 400) or 0 for p in sex}; F = sorted((p for p in sex if sex[p] == "F"), key=hz.get); M = sorted((p for p in sex if sex[p] == "M" and hz[p]), key=hz.get)
def reader(p, way="regular"):
    k = VOICE / np.median([active(ears(p, i, way)) for i in range(1, 9)]); one = [k * ears(p, i, way) for i in range(1, 9)]
    return dict(talk=join(one[2:] + one[:2], (.4, .9)), say1=cut(one[0]), say2=cut(one[1]), loud=cut(ears(p, 1, "loud")) * k, low=cut(ears(p, 1, "lowpitch")) * k, high=cut(ears(p, 1, "highpitch")) * k, own=join(one[4:] + one[1:4], (.4, .9)))
woman, man, light = reader(F[len(F) // 2]), reader(M[len(M) // 2]), reader(F[-1])
low = min((p for p in M), key=lambda p: middle(ears(p, 1, "lowpitch"), 45, 300) or 999)
put("woman", 75, 500, **woman); put("man", 60, 350, **man); put("light", 75, 600, **light); put("deep", 45, 300, **reader(low, "lowpitch"))
R = [r for r in json.load(open(D + "/work/creak/lists_real/all.json")) if r["corpus"] == "avid" and r["split"] == "train" and r["sex"] == "M" and r["var"] == "creak" and int(r["id"][8:10]) % 3 and len(r["parts"]) >= 12]
r = min(R, key=lambda r: r["usual_rate"]); y = np.fromfile(r["file"], "<f4").astype(float); y = y / active(y) * VOICE; P = [edges(y[int(p[2] * SR):int((p[2] + p[3] / 100) * SR)]) for p in r["parts"]]
print("creaky:", len(R), "to choose from, creak in", round(r["creak_s"] / r["voiced_s"], 2), "of the voice,", len(P), "sentences", round(sum(map(len, P)) / SR), "s"); rest = np.zeros(SR // 5)
def two(i):
    L = [P[i]]
    while sum(map(len, L)) < 2.4 * SR: i += 1; L += [rest, P[i % len(P)]]
    return np.concatenate(L)
creaky = dict(talk=join(P + P + P, (.4, .9)), say1=two(0), say2=two(4), loud=two(0) * 2.5, low=two(6), high=two(8), own=join(P[5:] + P[:5] + P + P, (.4, .9)))
put("creaky", 40, 300, **creaky); put("two", 40, 600, talk=creaky["talk"], say1=creaky["say1"], say2=light["say1"], own=light["own"])
