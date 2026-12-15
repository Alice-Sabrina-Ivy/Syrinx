"""Stimuli for D1 of measurements/resonance-post-200ms-prereg-2026-12-14.md (public data only).

The pitch-only warning's paired replay (225 ms vs 200 ms resonance posts) runs on two sets built from
LibriSpeech test-clean, all 40 readers (20 F / 20 M), assembled as scripts/heard-as/pitch-only/build_jobs.py
assembles its `nat` and `hcs` sets, at the lengths of the late-panel study's `natL` / `hcsL`
(measurements/heard-as-pitch-only-warning-2026-10-07.md Appendix G §2.1):

  natL   from utterance 0 (corpus order), the first >= 300 s of a reader's utterances, natural (no filter)
  hcsL   base = the first >= 170 s natural from utterance 0 (7.2 kHz low-pass, 'NAT'), shift = the next >= 40 s
         through WORLD (build_jobs.py's FastWorld: dio + stonemask, cheaptrick, d4c; rlab WorldAnalysis.variant)
         in PO only: F0 x 1.7041 for men (up), / 1.7041 for women (down), envelope unchanged. As in build_jobs.py
         the four conditions US / PO / PE / EO are synthesised for each shift utterance, each RMS-matched to the
         source, and share one peak normalisation (gain 0.99 / peak when the loudest exceeds 0.99); only PO is
         written. Then the 7.2 kHz low-pass.

The code below is build_jobs.py's (speakers, utts, take, wf32, rms, FastWorld, the hcs loop), copied because that
script runs its sets at import; only the lengths, the set names and the PO-only output differ. The gaps (0.25 s
after every utterance) and the 16 -> 48 kHz upsampling are applied when a session is assembled
(cadence/chain.mjs, as scripts/heard-as/pitch-only/session.mjs build()).

  cd <out dir> && SYRINX_LIBRISPEECH=<LibriSpeech root> python -P <repo>/scripts/heard-as/pitch-only/cadence/build_stimuli.py natL,hcsL [--only=<spk,...>]
  -> audio/<set>/<spk>/*.f32 (float32, 16 kHz), jobs_natL.json, jobs_hcsL.json
     (scripts/heard-as/pitch-only/session.mjs / scripts/cue-strip-smoke-wavs.mjs --pitch-only job format:
      [{ key, meta, phases: [{ phase, files: [{ audio, sr }] }] }]; meta.tShiftS = the shift's start in the
      assembled session, s). Resumable: a reader whose files exist is not re-synthesised.
"""
import os, sys, json, math, glob, re
sys.dont_write_bytecode = True
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt

HERE = os.getcwd().replace("\\", "/")
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../..")).replace("\\", "/")
LS = os.environ.get("SYRINX_LIBRISPEECH")          # LibriSpeech root (SPEAKERS.TXT, test-clean/)
if not LS:
    sys.exit("set SYRINX_LIBRISPEECH")
sys.path.insert(0, f"{REPO}/scripts/resonance-lab")
SR = 16000
SOS = butter(8, 7200, btype="low", fs=SR, output="sos")
GAP_S = 0.25           # session.mjs build(): ph.gapS ?? 0.25, after every file
NAT_S, BASE_S, SHIFT_S = 300.0, 170.0, 40.0
F0F, ENVF = 1.7041, 1.168


def speakers():
    sx = {}
    for line in open(f"{LS}/SPEAKERS.TXT", encoding="utf-8"):
        if line.startswith(";"):
            continue
        p = [s.strip() for s in line.split("|")]
        if len(p) >= 3 and p[2] == "test-clean":
            sx[p[0]] = p[1].lower()
    return dict(sorted(sx.items(), key=lambda kv: int(kv[0])))


def utts(spk):
    fs = glob.glob(f"{LS}/test-clean/{spk}/*/*.flac")
    return sorted(fs, key=lambda f: [int(v) for v in re.findall(r"\d+", os.path.basename(f))])


def take(files, need_s, start=0):
    sel, tot, i = [], 0.0, start
    while i < len(files) and tot < need_s:
        sel.append(files[i]); tot += sf.info(files[i]).duration; i += 1
    return sel, i, tot


def wf32(y, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    np.asarray(y, np.float32).tofile(path)
    return dict(audio=path, sr=SR)


def rms(x):
    return float(np.sqrt(np.mean(np.asarray(x, np.float64) ** 2) + 1e-20))


def n16(path):
    return os.path.getsize(path) // 4


ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
OPTS = dict(a[2:].split("=", 1) for a in sys.argv[1:] if a.startswith("--") and "=" in a)
SETS = ARGS[0].split(",") if ARGS else []
ONLY = set(filter(None, OPTS.get("only", "").split(",")))
SPK = {s: g for s, g in speakers().items() if not ONLY or s in ONLY}

if "natL" in SETS:
    jobs = []
    for spk, sex in SPK.items():
        sel, _, tot = take(utts(spk), NAT_S)
        files = []
        for f in sel:
            out = f"{HERE}/audio/natL/{spk}/{os.path.basename(f)[:-5]}.f32"
            if os.path.exists(out):
                files.append(dict(audio=out, sr=SR)); continue
            x, sr = sf.read(f, dtype="float32"); assert sr == SR
            files.append(wf32(x, out))
        durS = sum(n16(f["audio"]) + round(GAP_S * SR) for f in files) / SR
        jobs.append(dict(key=f"natL_{spk}", meta=dict(set="natL", spk=spk, sex=sex, durS=durS, nUtt=len(files)),
                         phases=[dict(phase="base", files=files)]))
    json.dump(jobs, open(f"{HERE}/jobs_natL.json", "w"))
    print("natL", len(jobs), flush=True)

if "hcsL" in SETS:
    from rlab.f0 import praat_track
    from rlab.manip import WorldAnalysis

    class FastWorld(WorldAnalysis):
        # build_jobs.py: dio + stonemask instead of harvest; same envelope/aperiodicity warp and synthesis as rlab
        # WorldAnalysis.
        def __init__(self, x, floor, ceil):
            import pyworld as pw
            self.pw = pw
            x = np.asarray(x, np.float64)
            self.n = len(x)
            f0, t = pw.dio(x, SR, f0_floor=max(40.0, floor), f0_ceil=min(ceil, 1000.0), frame_period=5.0)
            self.f0 = pw.stonemask(x, f0, t, SR); self.t = t
            self.sp = pw.cheaptrick(x, self.f0, self.t, SR)
            self.ap = pw.d4c(x, self.f0, self.t, SR)
            self.freqs = np.linspace(0, SR / 2, self.sp.shape[1])

    jobs = []
    for spk, sex in SPK.items():
        u = utts(spk)
        base, i, _ = take(u, BASE_S)
        shift, _, _ = take(u, SHIFT_S, start=i)
        bfiles = []
        for f in base:
            out = f"{HERE}/audio/hcsL/{spk}/NAT_{os.path.basename(f)[:-5]}.f32"
            if os.path.exists(out):
                bfiles.append(dict(audio=out, sr=SR)); continue
            x, _ = sf.read(f, dtype="float64")
            bfiles.append(wf32(sosfiltfilt(SOS, x), out))
        s = +1 if sex == "m" else -1
        st, fs_ = 12 * math.log2(F0F) * s, ENVF ** s
        conds = dict(US=dict(st=0.0, fs=1.0), PO=dict(st=st, fs=1.0), PE=dict(st=st, fs=fs_), EO=dict(st=0.0, fs=fs_))
        sfiles = []
        for f in shift:
            out = f"{HERE}/audio/hcsL/{spk}/PO_{os.path.basename(f)[:-5]}.f32"
            if os.path.exists(out):
                sfiles.append(dict(audio=out, sr=SR)); continue
            x, _ = sf.read(f, dtype="float64")
            tr = praat_track(x)
            v = tr.f0[tr.f0 > 0]
            if len(v) < 5:
                v = np.array([120.0, 220.0])
            floor = float(max(50.0, 0.7 * np.percentile(v, 10)))
            ceil = float(min(800.0, max(1.6 * np.percentile(v, 90), floor * 2.5)))
            w = FastWorld(x, floor, ceil)
            r0 = rms(x)
            outs = {}
            for c, cd in conds.items():
                y = w.variant(cd); r = rms(y)
                outs[c] = y * (r0 / r) if r > 0 else y
            pk = max(float(np.max(np.abs(y))) for y in outs.values())
            g = 1.0 if pk <= 0.99 else 0.99 / pk
            sfiles.append(wf32(sosfiltfilt(SOS, outs["PO"] * g), out))
        tShiftS = sum(n16(f["audio"]) + round(GAP_S * SR) for f in bfiles) / SR
        durS = tShiftS + sum(n16(f["audio"]) + round(GAP_S * SR) for f in sfiles) / SR
        jobs.append(dict(key=f"hcsL_{spk}_PO",
                         meta=dict(set="hcsL", spk=spk, sex=sex, cond="PO", lcond=("M" if sex == "m" else "W") + "PO",
                                   engine="WORLD (pyworld dio + stonemask, cheaptrick, d4c; synthesize)",
                                   tShiftS=tShiftS, durS=durS, nBase=len(bfiles), nShift=len(sfiles)),
                         phases=[dict(phase="base", files=bfiles), dict(phase="shift", files=sfiles)]))
        print("hcsL", spk, sex, f"shift at {tShiftS:.2f} s of {durS:.2f} s", flush=True)
    json.dump(jobs, open(f"{HERE}/jobs_hcsL.json", "w"))
    print("hcsL", len(jobs))
