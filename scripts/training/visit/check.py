"""check.py -- were the things true that the page said in a visit (visit.mjs)? Read with Praat, not with the page's own network.

  python -I check.py <visit folder> ..
The numbers beside the charts against the sounds they stand for; "To copy" against "Before"; the visitor's last try as the page kept it against what they said:
how much else is in it (the page's own voice would be).
"""
import json, os, sys
import numpy as np, parselmouth, soundfile as sf
from scipy.signal import fftconvolve, resample_poly
SR = 16000
def read(f): x, sr = sf.read(f); g = np.gcd(sr, SR); return resample_poly(x, SR // g, sr // g)
def middle(x, near):
    f = parselmouth.Sound(x, SR).to_pitch_ac(time_step=.0125, pitch_floor=max(40, near / 2.2), pitch_ceiling=min(600, near * 2.2)).selected_array["frequency"]; s = np.sort(12 * np.log2(f[f > 0])); k = len(s) // 5
    return s[k:len(s) - k].mean() if len(s) > 15 else np.nan
hz = lambda st: "-" if np.isnan(st) else f"{2 ** (st / 12):.0f}"
def alike(kept, said):
    """said, laid where it fits best in kept -> share of kept's sound that is something else, dB"""
    c = fftconvolve(kept, said[::-1]); i = int(np.argmax(np.abs(c))) - len(said) + 1; a, b = max(0, i), min(len(kept), i + len(said)); s = np.zeros(len(kept)); s[a:b] = said[a - i:b - i]; g = kept @ s / (s @ s); return 10 * np.log10(((kept - g * s) ** 2).sum() / (kept ** 2).sum())
for d in sys.argv[1:]:
    v = json.load(open(f"{d}/visit.json", encoding="utf8")); T, N = v["truth"], v["numbers"]; w = lambda n: read(f"{d}/{n}.wav") if os.path.exists(f"{d}/{n}.wav") else None; out = [f"{os.path.basename(d.rstrip('/')):16s}"]
    marks = {k: {m.rsplit(" ", 1)[0]: float(m.rsplit(" ", 1)[1]) for m in N[k]["marks"] if m.rsplit(" ", 1)[1].isdigit()} for k in ("came", "own", "apart") if k in N}
    if "talk" in N: said = [int(p) for p in N["talk"]["heading"].split() if p.isdigit()]; out.append(f"talk {said[0] if said else 'no number'} (all of it {T['talk']['hz']:.0f})")
    if w("came-usual") is not None and "came" in marks:
        near = T["say2"]["hz"]; u, e, t = (middle(w(f"came-{k}"), near) for k in ("usual", "example", "try")); out.append(f"came: before {marks['came'].get('before', '-')} (last sentence {hz(u)}), to copy {marks['came'].get('to copy', '-')} ({hz(e)}, {e - u:+.1f} st), you {marks['came'].get('you', '-')} (last try {hz(t)})")
        if v["tries"] in T and v["said"]: q = [s for s in v["said"] if s["name"] in T]; name = "say2" if v["tries"] == "same" else v["tries"]; src = os.path.join(sys.path[0], ""); f = os.path.join(os.environ.get("PEOPLE", ""), v["who"], name + ".wav"); out.append(f"something else in the last try: {alike(w('came-try'), read(f)):.0f} dB" if os.path.exists(f) else "")
        elif v["tries"] == "same": f = os.path.join(os.environ.get("PEOPLE", ""), v["who"], "say2.wav"); out.append(f"something else in the last try: {alike(w('came-try'), read(f)):.0f} dB" if os.path.exists(f) and not v["plain"] else "")
    if "apart" in N: a, b = (middle(w(f"apart-{k}"), T[s]["hz"]) for k, s in (("usual", "say1"), ("try", "say2"))); out.append(f"apart: \"{N['apart']['heading']}\" {marks['apart']} (Praat {hz(a)}, {hz(b)}, {b - a:+.1f} st)")
    if w("own-try") is not None: o = middle(w("own-try"), T["own"]["hz"]); out.append(f"own {marks.get('own')} (own words {hz(o)})")
    print("; ".join(x for x in out if x))
