"""noise_pack.py -- MUSAN (openslr.org/17) -> one file of noise and of music without singing that may be trained on: noise.i16, noise.json, credits.txt
  python -I noise_pack.py --musan=<unpacked musan folder> --esc=<esc50.zip> --out=<dir>

Kept: recordings whose own entry in the LICENSE file of their folder says public domain, CC0 or CC BY (no share-alike, no-derivatives, non-commercial or sampling licence); music only where
ANNOTATIONS says "no vocals". Left out: noise that is also in ESC-50 (a test set). MUSAN does not say which Freesound recording a file is, so the sound itself is compared: the largest
normalised correlation of every ESC-50 clip with every place of every file, at 4 kHz (from SAME on they count as the same; a clip that is
little more than one click or one hum resembles every other click or hum, and needs SURE). Every fifth music recording is for tests only (train: false)."""
import io, json, os, re, sys, wave, zipfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from collections import Counter
from common import *

SAME, SURE, PLAIN = .5, .85, 20       # correlation from which two recordings count as the same; for clips whose length x bandwidth (of the energy) is under PLAIN


def licence(text):
    """the licence of a block, or None where it is not one of the three kinds"""
    if re.search(r"share[- ]?alike|\bBY[- ](SA|ND|NC)|no[- ]?deriv|non[- ]?commercial|sampling", text, re.I): return None
    m = re.search(r"CC[- ]?BY *(\d\.\d)?|(?:creative commons )?attribution *(?:license)? *(\d\.\d)?", text, re.I)
    if m: return ("CC BY " + (m.group(1) or m.group(2) or "")).strip()
    return "public domain" if re.search(r"public domain|\bpd\b|\bCC0\b", text, re.I) else None


def listing(d):
    """[(kind, path, licence, credit)] of everything that may be used, and how many of each folder were left out"""
    o, left = [], {}
    for sub, kind in (("noise/free-sound", "noise"), ("noise/sound-bible", "noise"), ("music/fma", "music"), ("music/fma-western-art", "music"), ("music/hd-classical", "music"), ("music/jamendo", "music"), ("music/rfm", "music")):
        T = open(f"{d}/{sub}/LICENSE", encoding="utf8", errors="replace").read(); blocks = re.split(r"\n=+\s*\n", T); by = {}; whole = licence(blocks[0]) if not re.search(r"-\d{4}", blocks[0]) else None      # free-sound and rfm: one line for the folder
        for b in blocks:
            for i in re.findall(r"(?:music|noise)-[a-z-]+-\d{4}", b): by.setdefault(i, b)
        voc = {q.split()[0]: q.split()[2] for q in open(f"{d}/{sub}/ANNOTATIONS", encoding="utf8", errors="replace").read().split("\n") if len(q.split()) > 2} if kind == "music" else {}; n = Counter()
        for f in sorted(os.listdir(f"{d}/{sub}")):
            if not f.endswith(".wav"): continue
            i = f[:-4]; b = by.get(i, ""); l = whole or licence(b)
            if l is None: n["licence"] += 1; continue
            if kind == "music" and voc.get(i) != "N": n["vocals or not annotated"] += 1; continue
            n["kept"] += 1; o.append((kind, f"{sub}/{f}", l, " / ".join(q.strip() for q in b.split("\n") if q.strip() and not re.search(r"-\d{4}\s*$", q))[:300]))
        left[sub] = dict(n)
    return o, left


def sound(p):
    with wave.open(p) as w: assert (w.getframerate(), w.getnchannels(), w.getsampwidth()) == (SR, 1, 2), p; return np.frombuffer(w.readframes(w.getnframes()), "<i2")


def in_esc(paths, zf):
    """largest correlation of each file with any ESC-50 clip, as a share of what that clip needs to count as the same, and that clip"""
    import torch; from scipy.signal import resample_poly; from scipy.io import wavfile; z = zipfile.ZipFile(zf); names = sorted(n for n in z.namelist() if n.endswith(".wav")); C = np.zeros((len(names), 12000), np.float32); dev = "cuda"
    for k, n in enumerate(names):
        sr, x = wavfile.read(io.BytesIO(z.read(n))); x = resample_poly(x.astype(np.float32), 40, 441); e = np.cumsum(np.r_[0, x.astype(float) ** 2]); a = int(np.argmax(e[12000:] - e[:-12000])) if len(x) > 12000 else 0; C[k, :len(x[a:a + 12000])] = x[a:a + 12000]     # the loudest 3 s: short sounds are padded with silence there
    T = torch.from_numpy(C).to(dev); T = T - T.mean(1, keepdim=True); T = T / T.norm(dim=1, keepdim=True).clamp(min=1e-3); width = lambda p: p.sum(1) ** 2 / (p ** 2).sum(1).clamp(min=1e-20); free = width((T ** 2).view(len(T), 300, 40).sum(2)) * .01 * width(torch.fft.rfft(T).abs() ** 2) / 3; need = torch.where(free < PLAIN, SURE, SAME); print("ESC-50 clips that need the higher correlation:", int((free < PLAIN).sum()), "of", len(T)); n, m = 2 ** 17, 12000; FT = torch.fft.rfft(T, n).conj(); best, who = [], []
    for p in paths:
        x = resample_poly(sound(p).astype(np.float32), 1, 4); x = np.pad(x, (m // 2, m // 2)); b, w = 0.0, ""
        for a in range(0, len(x), n - m):
            q = torch.zeros(n, device=dev); v = torch.from_numpy(x[a:a + n].copy()).to(dev); q[:len(v)] = v; e = torch.cumsum(torch.nn.functional.pad(q.double() ** 2, (1, 0)), 0); e = (e[m:] - e[:-m]).clamp(min=max(1.0, float(e[-1]) * 1e-5)).float().sqrt(); X = torch.fft.rfft(q)
            for k in range(0, len(T), 500):
                r = (torch.fft.irfft(X[None] * FT[k:k + 500], n)[:, :n - m + 1] / e).abs().amax(1) / need[k:k + 500]; j = int(r.argmax())
                if float(r[j]) > b: b, w = float(r[j]), os.path.basename(names[k + j])
        best.append(b); who.append(w)
        if len(best) % 100 == 0: print("compared with ESC-50:", len(best), flush=True)
    return best, who


def main():
    a = args(); polite(below="fast" in a); os.makedirs(a["out"], exist_ok=True); L, left = listing(a["musan"]); [print(k, v) for k, v in left.items()]; J = []; at = 0; nz = [q for q in L if q[0] == "noise"]; cor, who = in_esc([f"{a['musan']}/{q[1]}" for q in nz], a["esc"]); E = {q[1]: (c, w) for q, c, w in zip(nz, cor, who)}; print("largest correlation with ESC-50 / the one needed, files per tenth:", np.histogram(cor, np.arange(0, 2.01, .1))[0].tolist())
    with open(a["out"] + "/noise.i16", "wb") as f:
        for k, (kind, p, l, c) in enumerate(L):
            if p in E and E[p][0] >= 1: print("also in ESC-50, left out:", p, E[p]); continue
            x = sound(f"{a['musan']}/{p}")
            if len(x) < 1600 or np.abs(x).max() < 30: continue
            x.tofile(f); J.append(dict(kind=kind, file=p, start=at, n=len(x), licence=l, credit=c, train=kind == "noise" or sum(q["kind"] == "music" for q in J) % 5 != 4)); at += len(x)
    json.dump(J, open(a["out"] + "/noise.json", "w", encoding="utf8"), indent=0, ensure_ascii=False)
    for k in ("noise", "music"): q = [j for j in J if j["kind"] == k]; print(k, len(q), "recordings", round(sum(j["n"] for j in q) / SR / 3600, 2), "h; for tests only", sum(not j["train"] for j in q), Counter(j["licence"] for j in q))
    with open(a["out"] + "/credits.txt", "w", encoding="utf8") as f: f.write("MUSAN: A Music, Speech, and Noise Corpus (David Snyder, Guoguo Chen, Daniel Povey, 2015), openslr.org/17, CC BY 4.0. Recordings used for training:\n" + "\n".join(f"{j['file']} | {j['licence']} | {j['credit']}" for j in J if j["train"]) + "\n")


if __name__ == "__main__": main()
