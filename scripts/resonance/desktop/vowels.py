"""vowels.py -- how far does the reading swing with the vowel, and does it follow measured formant size? Hillenbrand et al.'s hVd
words (45 men, 48 women, 12 vowels; tests/dsp/data, hand-measured formants in vowdata.dat).
  python -I vowels.py --repo=<repo> --root=<dir> --name=T1,G1
Swing = SD over a speaker's 12 vowels (median speaker). Size = correlation within a sex of the speaker's mean reading with the
vowel-corrected mean ln(F1 F2 F3). Percent of formant change, scaled by the method's dev response.
"""
import glob, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, soundfile as sf, torch
from scipy.signal import resample_poly
from net import *
arg = {k: v for k, v in (a[2:].split("=", 1) for a in sys.argv[1:])}; D, root, dev = arg["repo"] + "/tests/dsp/data", arg["root"], "cuda"; M = {}
for l in open(D + "/vowdata.dat", errors="ignore"):
    p = l.split()
    if len(p) > 6 and re.match(r"^[mw]\d\d[a-z]{2}$", p[0]): M[p[0]] = [float(v) for v in p[3:6]]   # dur f0 F1 F2 F3 (steady state)
    elif len(p) > 6 and re.match(r"^[mw]\d\d[a-z]{2}", p[0]): M[p[0][:5]] = [float(v) for v in p[3:6]]
fs = [f for f in glob.glob(D + "/men/*.wav") + glob.glob(D + "/women/*.wav") if os.path.basename(f)[:5] in M]
for n in arg["name"].split(","):
    c = torch.load(f"{root}/ckpt/{n}.pt", map_location=dev); m = Net(**{k: tuple(v) if isinstance(v, list) else v for k, v in c["cfg"].items()}).to(dev); m.load_state_dict(c["ema"]); m.eval(); R, U = {}, {}
    for l in open(f"{root}/dev/out/{n}-dev.jsonl"):
        j = json.loads(l); s, v = j["id"].split("-"); h = "0" if c["cfg"]["mem"] else "0.5"
        if v in ("U12", "D12"): U.setdefault(s, {})[v] = np.median(np.array(j["u"][h])[np.array(j["t"]) > 36])
    unit = np.median([q["U12"] - q["D12"] for q in U.values()]) / 24
    for f in fs:
        x, sr = sf.read(f); x = resample_poly(x, 16000, sr) if sr != 16000 else x; x = x * 0.05 / np.sqrt(np.mean(x ** 2)); x = np.concatenate([np.zeros(8000), x, np.zeros(4000)]).astype(np.float32)
        with torch.no_grad(): o = m(torch.from_numpy(x)[None].to(dev)).float()[0].cpu().numpy()
        w = np.exp(o[1]); b = os.path.basename(f); R.setdefault(b[:3], {})[b[3:5]] = float((w * o[0]).sum() / w.sum() * 100 / unit) if not c["cfg"]["mem"] else float(o[0][-10] * 100 / unit)
    V = sorted({v for r in R.values() for v in r}); line = []
    for x in "wm":
        S = [s for s in R if s[0] == x and len(R[s]) >= 10]; vm = {v: np.mean([R[s][v] for s in S if v in R[s]]) for v in V}; fm = {v: np.mean([np.log(M[s + v]) for s in S if s + v in M and min(M[s + v]) > 0], 0) for v in V}
        size = [np.mean([np.mean(np.log(M[s + v]) - fm[v]) for v in R[s] if s + v in M and min(M[s + v]) > 0]) for s in S]; lev = [np.mean([R[s][v] - vm[v] for v in R[s]]) for s in S]
        line.append(f"{'women' if x == 'w' else 'men'} swing {np.median([np.std(list(R[s].values())) for s in S]):.1f} size r {np.corrcoef(size, lev)[0, 1]:.2f} (n {len(S)}) by vowel " + " ".join(f"{v}{vm[v] - np.mean(list(vm.values())):+.0f}" for v in V))
    print(n, "|", " | ".join(line))
