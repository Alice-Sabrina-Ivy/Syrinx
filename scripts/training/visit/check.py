"""check.py -- were the things true that the page said in a visit (visit.mjs)? Read with Praat, not with the page's own network.

  python -I check.py --people=<make.py's folder> <visit folder> ..
The numbers beside the charts against the sounds they stand for; "Example" against "Before"; the visitor's last try as the page kept it against what they said:
how loud is the sound before and after it (the page's own voice would stand there), and how much of the whole is something else (a fit to the sample, so about -20 dB at best).
"""
import json, os, re, sys
PEOPLE = next((a[9:] for a in sys.argv if a.startswith("--people=")), "")
import numpy as np, parselmouth, soundfile as sf
from scipy.signal import fftconvolve, resample_poly
SR = 16000
def read(f): x, sr = sf.read(f); g = np.gcd(sr, SR); return resample_poly(x, SR // g, sr // g)
def middle(x, near):
    f = parselmouth.Sound(x, SR).to_pitch_ac(time_step=.0125, pitch_floor=max(40, near / 2.2), pitch_ceiling=min(600, near * 2.2)).selected_array["frequency"]; s = np.sort(12 * np.log2(f[f > 0])); k = len(s) // 5
    return s[k:len(s) - k].mean() if len(s) > 15 else np.nan
hz = lambda st: "-" if np.isnan(st) else f"{2 ** (st / 12):.0f}"
def alike(kept, said):
    """said, laid where it fits best in kept -> the loudest 50 ms outside of it, and the share of kept that is something else: dB against the voice"""
    c = fftconvolve(kept, said[::-1]); i = int(np.argmax(np.abs(c))) - len(said) + 1; a, b = max(0, i), min(len(kept), i + len(said)); s = np.zeros(len(kept)); s[a:b] = said[a - i:b - i]; g = kept @ s / (s @ s); v = np.sqrt((said ** 2).mean()) * abs(g)
    n = SR // 20; out = [np.sqrt((kept[k:k + n] ** 2).mean()) for r in (range(0, a - 2 * n, n), range(b + n, len(kept) - n, n)) for k in r]
    return f"{20 * np.log10(max(out) / v):.0f} dB" if out else "nothing", 10 * np.log10(((kept - g * s) ** 2).sum() / (kept ** 2).sum())
for d in (a for a in sys.argv[1:] if not a.startswith("--")):
    v = json.load(open(f"{d}/visit.json", encoding="utf8")); T, N = v["truth"], v["numbers"]; w = lambda n: read(f"{d}/{n}.wav") if os.path.exists(f"{d}/{n}.wav") else None; out = [f"{os.path.basename(d.rstrip('/')):16s}"]
    marks = {k: {a[1]: float(a[2]) for a in (re.match(r"(.*?)(?:your everyday voice, |you, just now, | )(\d+)(?: Hz)?$", m, re.S) for m in N[k]["marks"]) if a} for k in ("came", "own", "apart") if k in N}
    if "talk" in N: said = [int(p) for p in N["talk"]["heading"].split() if p.isdigit()]; out.append(f"talk {said[0] if said else 'no number'} (all of it {T['talk']['hz']:.0f})")
    if w("came-usual") is not None and "came" in marks:
        near = T["say2"]["hz"]; u, e, t = (middle(w(f"came-{k}"), near) for k in ("usual", "example", "try")); m = lambda *k: next((marks["came"][x] for x in k if x in marks["came"]), "-"); out.append(f"came: \"{N['came']['heading']}\" before {m('before', 'Before')} (last sentence {hz(u)}), example {m('example')} ({hz(e)}, {e - u:+.1f} st), you {m('you', 'Last try')} (last try {hz(t)}, {t - u:+.1f} st)")
        said = w("came-example") if v["tries"] == "copy" else read(f"{PEOPLE}/{v['who']}/{'say2' if v['tries'] == 'same' else v['tries']}.wav") if PEOPLE else None
        if said is not None and not v["plain"]: out.append("last try: outside of the words {}, something else in it {:.0f} dB".format(*alike(w("came-try"), said)))
    if "apart" in N: a, b = (middle(w(f"apart-{k}"), T[s]["hz"]) for k, s in (("usual", "say1"), ("try", "say2"))); out.append(f"apart: \"{N['apart']['heading']}\" {marks['apart']} (Praat {hz(a)}, {hz(b)}, {b - a:+.1f} st)")
    if w("own-try") is not None: o, k = middle(w("own-try"), T["own"]["hz"]), f"{PEOPLE}/{v['who']}/talk.wav"; out.append(f"own {marks.get('own')} (own words {hz(o)}, the whole first talk {hz(middle(read(k), T['talk']['hz'])) if PEOPLE and os.path.exists(k) else '-'})")
    print("; ".join(x for x in out if x))
