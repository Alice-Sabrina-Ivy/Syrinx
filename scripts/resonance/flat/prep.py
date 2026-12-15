"""prep.py -- streams for the flat-speech study (measurements/resonance-flat-speech-prereg-2026-12-15.md).

  python scripts/resonance/flat/prep.py flat  --src=<LibriSpeech dev-clean dir> --speakers=<SPEAKERS.TXT> --split=dev  --root=<study dir>
  python scripts/resonance/flat/prep.py flat  --src=<LibriSpeech test-clean dir> ... --split=conf ...
  python scripts/resonance/flat/prep.py holds --src=<PVQD wavs + xlsx> --root=<study dir>

48 kHz float32 streams in <root>/streams, lists flat-<split>.json / holds-<split>.json.
Public data: LibriSpeech (CC BY 4.0), PVQD (CC BY 4.0). Needs praat-parselmouth.
"""
import glob, json, os, re, sys
import numpy as np, soundfile as sf, parselmouth
from parselmouth.praat import call
from scipy.signal import resample_poly

SR = 48000
arg = {k: v for k, v in (a[2:].split("=", 1) for a in sys.argv[2:])}
mode, root, src = sys.argv[1], arg["root"], arg["src"]
os.makedirs(f"{root}/streams", exist_ok=True)


def save(i, y, seed):
    y = np.asarray(y, float); y = y * (0.05 / np.sqrt(np.mean(y[np.abs(y) > 1e-4] ** 2)))
    pk = np.abs(y).max()
    if pk > 0.98: y = y * 0.98 / pk
    y = y + np.random.default_rng(seed).normal(0, 10 ** (-70 / 20), len(y))
    f = os.path.abspath(f"{root}/streams/{i}.f32").replace("\\", "/")
    y.astype("<f4").tofile(f)
    return f


def to48(x, sr):
    g = np.gcd(int(sr), SR)
    return x if sr == SR else resample_poly(x, SR // g, sr // g)


def flatten(x, sr, scale, med):
    """The same speech with its pitch contour scaled (in semitones) around med."""
    s = parselmouth.Sound(x, sr)
    m = call(s, "To Manipulation", 0.01, 60, 500)
    t = call(m, "Extract pitch tier")
    call(t, "Formula", f"{med} * (self / {med}) ^ {scale}" if scale else f"{med}")
    call([t, m], "Replace pitch tier")
    return call(m, "Get resynthesis (overlap-add)").values[0]


if mode == "flat":
    split = arg["split"]
    sex = {}
    for l in open(arg["speakers"], encoding="utf-8"):
        if not l.startswith(";"):
            p = [q.strip() for q in l.split("|")]; sex[p[0]] = p[1]
    ids = sorted((d for d in os.listdir(src) if d in sex), key=int)
    rows = []
    for sx in "FM":
        n = 0
        for spk in (i for i in ids if sex[i] == sx):
            if n == 20: break
            files = sorted(glob.glob(f"{src}/{spk}/*/*.flac")); xs, dur = [], 0
            for f in files:
                x, sr = sf.read(f); xs.append(x); dur += len(x) / sr
                if dur >= 60: break
            x = np.concatenate(xs)
            f0 = parselmouth.Sound(x, sr).to_pitch_ac(0.01, 75, pitch_ceiling=500).selected_array["frequency"]
            med = float(np.median(f0[f0 > 0])); n += 1
            for cond, sc in (("nat", 1), ("q", 0.25), ("mono", 0)):
                y = x if sc == 1 else flatten(x, sr, sc, med)
                i = f"fl{split}-{spk}-{cond}"
                rows.append(dict(id=i, set="flat", split=split, sex=sx, speaker=spk, cond=cond, f0=round(med, 1), file=save(i, to48(y, sr), int(spk))))
    json.dump(rows, open(f"{root}/flat-{split}.json", "w"), indent=0)
    print(split, len(rows))

elif mode == "holds":
    import pandas as pd
    d = pd.read_excel(f"{src}/Demographics.xlsx"); d.columns = [str(c).strip() for c in d.columns]
    sexes = {str(r["Participant ID"]).strip().upper(): {"FEMALE": "F", "MALE": "M", "F": "F", "M": "M"}.get(str(r["Gender"]).strip().upper()) for _, r in d.iterrows()}
    t = pd.read_excel(f"{src}/cape_v_severity_only.xlsx"); rc = [c for c in t.columns if str(c).lower().startswith("rater")]
    sev = {str(r["File"]).strip().upper(): float(np.nanmean(r[rc].values.astype(float))) for _, r in t.iterrows()}
    rows, seen, skipped = [], set(), {"sex": 0, "severity": 0, "holds": 0, "speech": 0}
    for f in sorted(glob.glob(f"{src}/*.wav")):
        stem = os.path.basename(f)[:-4]; pid = re.split(r"[ _]", stem)[0].upper()
        if pid in seen: continue
        sx = sexes.get(pid)
        if not sx: skipped["sex"] += 1; continue
        if not sev.get(pid, 999) <= 30: skipped["severity"] += 1; continue
        x, sr = sf.read(f, always_2d=True); x = x.mean(1)
        f0 = parselmouth.Sound(x, sr).to_pitch_ac(0.01, 75, pitch_ceiling=500); ts, f0 = f0.xs(), f0.selected_array["frequency"]
        v = np.flatnonzero(f0 > 0); holds = []
        if len(v):
            for r in np.split(v, np.flatnonzero(np.diff(v) > 5) + 1):  # gaps <= 50 ms bridged
                st = 12 * np.log2(f0[r])
                if ts[r[-1]] - ts[r[0]] >= 2.5 and np.percentile(st, 90) - np.percentile(st, 10) <= 3: holds.append((ts[r[0]], ts[r[-1]]))
        if not holds: skipped["holds"] += 1; continue
        keep = np.ones(len(x), bool)
        for a, b in holds: keep[max(0, int((a - .15) * sr)):int((b + .15) * sr)] = False
        sp = x[keep]
        if len(sp) < 4 * sr: skipped["speech"] += 1; continue
        seen.add(pid)
        lead = np.concatenate([sp] * int(np.ceil(20 * sr / len(sp)))); parts, marks, n = [lead], [], len(lead)
        for a, b in holds[:4]:
            i0, i1 = max(0, int((a - .3) * sr)), min(len(x), int((b + .3) * sr))
            marks.append([(n + a * sr - i0) / sr, (n + b * sr - i0) / sr]); parts.append(x[i0:i1]); n += i1 - i0
        parts.append(sp[:15 * sr]); y = to48(np.concatenate(parts), sr)
        rows.append(dict(id=f"pv-{pid}", set="holds", sex=sx, speaker=pid, cond="clean", severity=round(sev[pid], 1), holds=[[round(a, 3), round(b, 3)] for a, b in marks], y=y))
    for sx in "FM":
        for k, r in enumerate(sorted((r for r in rows if r["sex"] == sx), key=lambda r: r["id"]), 1): r["split"] = "dev" if k % 2 else "conf"
    out = {"dev": [], "conf": []}
    for q, r in enumerate(rows):
        y = r.pop("y"); rng = np.random.default_rng(q)
        w = np.fft.rfft(rng.normal(size=len(y))); fr = np.fft.rfftfreq(len(y), 1 / SR); w /= np.sqrt(np.maximum(fr, 20)); nz = np.fft.irfft(w, len(y))
        rms = lambda z: np.sqrt(np.mean(z ** 2)); act = y[np.abs(y) > 0.1 * rms(y)]
        out[r["split"]].append({**r, "file": save(r["id"], y, q)})
        out[r["split"]].append({**r, "id": r["id"] + "-n15", "cond": "n15", "file": save(r["id"] + "-n15", y + nz * rms(act) / rms(nz) * 10 ** (-15 / 20), q)})
    for s, o in out.items(): json.dump(o, open(f"{root}/holds-{s}.json", "w"), indent=0)
    print({s: {sx: sum(r["sex"] == sx and r["cond"] == "clean" for r in o) for sx in "FM"} for s, o in out.items()}, "skipped", skipped)
