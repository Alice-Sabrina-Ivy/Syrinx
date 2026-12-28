"""ear.py -- are the two sounds of the ear question what the page says of them? (measurements/training-pitch-line-plan-2026-12-28.md, section 3). No ruler here knows the page's networks.

  python -I ear.py --data=<study folder> --out=<dir of ear.mjs> measure      every version against 0/0 of the same take -> <out>/ear-measured.json (small; everything below comes from it)
  python -I ear.py --data=.. --out=<dir> pack                                the versions as streams for ../first-visit/log.mjs -> <out>/made.i16, made.json: does the page read a moved pitch as moved?
  python -I ear.py --out=<dir> report [--sound=10] [--pitch=2]               the limits
  python -I ear.py --out=<dir> other                                          harmonics to noise when Praat moves the pitch instead of the page
  python -I ear.py ruler                                                     the measure of sharpness, on narrow noises"""
import glob, importlib.util, json, os, sys
import numpy as np
from scipy.signal import resample_poly
arg = {k: (v or "1") for k, _, v in (a[2:].partition("=") for a in sys.argv[1:] if a.startswith("--"))}; DO = [a for a in sys.argv[1:] if not a.startswith("--")]; O = arg.get("out"); HERE = os.path.dirname(os.path.abspath(__file__)); SR = 48000
try: import ctypes; k = ctypes.windll.kernel32; k.GetCurrentProcess.restype = ctypes.c_void_p; k.SetPriorityClass(ctypes.c_void_p(k.GetCurrentProcess()), 0x40)
except Exception: pass

# ---------------------------------------------------------------- sharpness: loudness over 24 bands (after Zwicker), its centre weighted towards the high ones (DIN 45692)
BARK = lambda f: 13 * np.arctan(.00076 * f) + 3.5 * np.arctan((f / 7500) ** 2)
Z = np.arange(.05, 24, .1); HZ = np.fft.rfftfreq(4096, 1 / SR); QUIET = 3.64 * (np.maximum(HZ, 30) / 1000) ** -.8 - 6.5 * np.exp(-.6 * (HZ / 1000 - 3.3) ** 2) + 1e-3 * (HZ / 1000) ** 4
_band = np.stack([(np.abs(BARK(HZ) - z) <= .5) for z in Z]); _tq = np.array([QUIET[b].min() for b in _band]); G = np.where(Z <= 15.8, 1, .15 * np.exp(.42 * (Z - 15.8)) + .85)
def sharpness(x, db=65.):
    """x as it comes out of a loudspeaker with its loud parts at db; the mean over the moments with sound, each as heavy as it is loud"""
    n = len(x) // 1024 - 3; w = np.hanning(4096); P = np.abs(np.fft.rfft(np.stack([x[i * 1024:i * 1024 + 4096] * w for i in range(n)]), axis=1)) ** 2 / (w ** 2).sum() / 2048; p = P.sum(1); P = P * 10 ** (db / 10) / np.percentile(p, 90); N, S = [], []
    for f in P:
        if f.sum() < 10 ** ((db - 25) / 10): continue
        e = 10 * np.log10(_band @ f + 1e-6); up = 24 + 230 / (650 * np.sinh(np.maximum(Z, .2) / 7)) - .2 * np.maximum(e, 0); d = Z[None] - Z[:, None]      # what a band also excites above itself and below
        E = (e[:, None] - np.where(d >= 0, d * np.maximum(up, 5)[:, None], -d * 27)).max(0); q = 10 ** (_tq / 10); n_ = np.maximum(.08 * (q) ** .23 * ((.5 + .5 * 10 ** (E / 10) / q) ** .23 - 1), 0); t = n_.sum() * .1; N.append(t); S.append(.11 * (n_ * G * Z).sum() * .1 / max(t, 1e-9))
    return float(np.average(S, weights=N))
def noise(f, wide, s=1.5):
    g = np.random.default_rng(1); n = int(s * SR); F = np.fft.rfftfreq(n, 1 / SR); y = np.fft.irfft(np.fft.rfft(g.normal(size=n)) * (np.abs(F - f) < wide / 2), n); return y
if "ruler" in DO:
    print("narrow noises, one band wide, 60 dB; the standard: 1 at 1 kHz, more with every step up"); print({f: round(sharpness(noise(f, w), 60), 2) for f, w in ((250, 100), (500, 110), (1000, 160), (2000, 300), (3000, 480), (4000, 700), (6500, 1300))})


def rows(): return [r for f in sorted(glob.glob(O + "/ear-[0-9]*.json")) for r in json.load(open(f)) if "measured" not in f]
def sound(r): return np.fromfile(f"{O}/{r['file']}", np.int16, r["n"], offset=2 * r["start"]).astype(float) / 32767
def by_voice(R):
    V = {}
    for r in R: V.setdefault(r["voice"], {})[r["name"]] = r
    return V

if "measure" in DO:
    import parselmouth; from parselmouth.praat import call
    sys.argv = ["make.py", f"--data={arg['data']}", f"--out={O}"]; spec = importlib.util.spec_from_file_location("take_make", os.path.join(HERE, "..", "take-reading", "make.py")); K = importlib.util.module_from_spec(spec); spec.loader.exec_module(K)
    st = lambda a, b: 12 * np.log2(a / b)
    def pitch(s, up, usual):
        f = 2 ** (up / 12); lo, hi = max(40, .5 * usual * f), min(900, 2.4 * usual * f); q = np.arange(.02, s.duration - .02, .01); A, C = (np.nan_to_num([p.get_value_at_time(t) for t in q]) for p in (s.to_pitch_ac(.01, lo, 15, True, .03, .45, .01, .35, .14, hi), s.to_pitch_cc(.01, lo, 15, True, .03, .45, .01, .35, .14, hi)))
        return np.where((A > 0) & (C > 0) & (np.abs(np.log(np.maximum(A, 1) / np.maximum(C, 1))) < .05), A, 0)
    def formants(s, sex, pct):      # the window of the search grows with what was asked for, else a formant falls out at its end
        F = s.to_formant_burg(.01, 5, (5500 if sex == "F" else 5000) * (1 + pct / 100), .025, 50); q = np.arange(.02, s.duration - .02, .01); return np.array([[F.get_value_at_time(i, t) for t in q] for i in (1, 2, 3, 4)])
    def moved(a, b, on): x = [np.nanmedian(np.log(b[i][on] / a[i][on])) for i in range(4) if np.isfinite(b[i][on] / a[i][on]).sum() > 20]; return 100 * (np.exp(np.median(x)) - 1) if x else None
    def periodic(s, usual, up): h = s.to_harmonicity_cc(.01, max(40, .5 * usual * 2 ** (up / 12)), .1, 1.); q = np.arange(.02, s.duration - .02, .01); v = np.nan_to_num([h.get_value(t) for t in q], nan=-200.); return np.where(v > -50, v, np.nan)      # -200: it hears no voice there
    def peak(s): c = call(s, "To PowerCepstrogram", 50, .005, 5000, 50); return call(c, "Get CPPS", "yes", .02, .0005, 50, 500, .05, "Parabolic", .001, .05, "Straight", "Robust")
    T = []
    for v, L in by_voice(rows()).items():
        b = L["0/0"]; X = {n: sound(r) for n, r in L.items()}; s0 = parselmouth.Sound(X["0/0"], SR); p0, f0, h0, c0 = pitch(s0, 0, b["usualHz"]), formants(s0, b["sex"], 0), periodic(s0, b["usualHz"], 0), peak(s0); e0 = K.envelope(resample_poly(X["0/0"], 1, 3)); z0 = sharpness(X["0/0"]); same = np.c_[np.arange(len(e0[0])), np.arange(len(e0[0]))]
        for n, r in L.items():
            s = parselmouth.Sound(X[n], SR); p, f, h = pitch(s, r["st"], r["usualHz"]), formants(s, r["sex"], r["pct"]), periodic(s, r["usualHz"], r["st"]); m = min(len(p), len(p0)); on = (p[:m] > 0) & (p0[:m] > 0)
            T.append(dict({k: r[k] for k in ("voice", "set", "sex", "usualHz", "creak", "lowest", "name", "st", "pct", "heard")}, voiced=int(on.sum()), pitch=float(np.median(st(p[:m][on], p0[:m][on]))) if on.sum() > 20 else None, formants=moved(f0[:, :m], f[:, :m], on), smooth=K.ruler(e0, K.envelope(resample_poly(X[n], 1, 3)), same),
                          sharp=100 * (sharpness(X[n]) / z0 - 1), hnr=float(np.nanmean((h[:m] - h0[:m])[on])), cpp=float(peak(s) - c0)))
        print(".", end="", flush=True)
    json.dump(T, open(O + "/ear-measured.json", "w")); print(len(T))

if "other" in DO:      # after the report: is it the page's engine that makes a lower voice noisier, or the lower pitch? Every fourth voice, moved by Praat's own way (overlap-add, no vocoder), the same measure
    import parselmouth; from parselmouth.praat import call
    def hnr(x, lo): h = parselmouth.Sound(x, SR).to_harmonicity_cc(.01, lo, .1, 1.); v = np.nan_to_num([h.get_value(t) for t in np.arange(.02, len(x) / SR - .02, .01)], nan=-200.); return np.where(v > -50, v, np.nan)
    D = {}
    for i, (v, L) in enumerate(sorted(by_voice(rows()).items())):
        if i % 4: continue
        r = L["0/0"]; x = sound(r); u = r["usualHz"]; lo = max(40, .5 * u); m = call(parselmouth.Sound(x, SR), "To Manipulation", .01, lo, min(900, 2.4 * u)); h0 = hnr(x, lo)
        def by_praat(up): t = call(m, "Extract pitch tier"); call(t, "Multiply frequencies", 0, 100, 2 ** (up / 12)); q = call([m, t], "Replace pitch tier"); return call(m, "Get resynthesis (overlap-add)").values[0]
        same = hnr(by_praat(0), lo)
        for up in (2, -2, -4):
            if f"{up}/0" not in L or L[f"{up}/0"]["st"] != up: continue
            f = max(40, lo * 2 ** (up / 12)); a, b = hnr(by_praat(up), f), hnr(sound(L[f"{up}/0"]), f); n = min(map(len, (a, b, h0, same))); D.setdefault(up, []).append((np.nanmean(a[:n] - same[:n]), np.nanmean(b[:n] - h0[:n])))
    for up, l in D.items(): l = np.array(l); print(f"{up:+d} semitones, {len(l)} voices: harmonics to noise {np.median(l[:, 0]):+.2f} dB by overlap-add, {np.median(l[:, 1]):+.2f} by the page's engine; the page's lower in {100 * np.mean(l[:, 1] < l[:, 0]):.0f} % of the voices")

if "pack" in DO:
    F = open(O + "/made.i16", "wb"); at = 0; J = []
    for v, L in by_voice(rows()).items():
        parts, t, W = [np.zeros(16000)], 16000, []
        for n, r in L.items(): y = resample_poly(sound(r), 1, 3); W.append(dict(a=round(t / 16000, 4), b=round((t + len(y)) / 16000, 4), name=n, st=r["st"], pct=r["pct"], text=0, way=n)); parts += [y, np.zeros(22400)]; t += len(y) + 22400
        x = np.concatenate(parts); x = x[:len(x) // 1200 * 1200]; x = x * .02 / np.sqrt((x[x != 0] ** 2).mean()) + np.random.default_rng(1).normal(size=len(x)) * 10 ** (-70 / 20); np.clip(np.round(x * 32768), -32768, 32767).astype("<i2").tofile(F); J.append(dict(id=f"made-{v}", pack="made.i16", start=at, n=len(x), person=v, sex=next(iter(L.values()))["sex"], half="count", room=0, parts=W)); at += len(x)
    json.dump(J, open(O + "/made.json", "w")); print(len(J), "streams", round(at / 16000 / 60, 1), "min")

if "report" in DO:
    SOUND, PITCH = float(arg.get("sound", 10)), float(arg.get("pitch", 2)); V = by_voice(json.load(open(O + "/ear-measured.json"))); g = lambda v: f"{v:g}"; name = lambda st, pct: f"{g(st)}/{g(pct)}"; ears = sorted((v for v, L in V.items() if L["0/0"]["set"] != "creaky"), key=lambda v: V[v]["0/0"]["usualHz"]); kind = {v: "deep" if i < 12 else "light" if i >= len(ears) - 12 else "usual" for i, v in enumerate(ears)} | {v: "creaky" for v in V if V[v]["0/0"]["set"] == "creaky"}
    share = lambda l: f"{100 * np.mean(l):5.1f} %" if len(l) else "    -"; mid = lambda l: f"{np.median(l):+.2f}" if len(l) else "-"; ok = lambda b: "  ok" if b else "MISS"
    for s, ask in ((1, "brighter"), (-1, "darker")):
        print(f"\n== which one is {ask}? the sound {s * SOUND:+g} % against the pitch {s * PITCH:+g}")
        for k in ("light", "usual", "deep", "creaky", "all"):
            P = [v for v in V if k in ("all", kind[v])]; A = [(V[v][name(0, s * SOUND)], V[v].get(name(s * PITCH, 0))) for v in P if name(0, s * SOUND) in V[v]]; B = [(a, b) for a, b in A if b is not None and abs(b["st"] - s * PITCH) < .01]; O0 = [a for a, b in A]; sexes = "/".join(str(sum(V[v]["0/0"]["sex"] == x for v in P)) for x in "FM")
            f = np.array([a["formants"] - s * SOUND for a in O0]); fp = np.array([abs(a["pitch"]) for a in O0 if a["pitch"] is not None]); pp = np.array([abs(b["pitch"] - s * PITCH) for _, b in B if b["pitch"] is not None]); pf = np.array([abs(b["formants"]) for _, b in B]); loud = np.array([abs(a["heard"] - b["heard"]) for a, b in B]); hn, cp = (np.array([a[q] - b[q] for a, b in B]) for q in ("hnr", "cpp"))
            print(f"{k:6} {sexes:>6} voices, {len(B)} pairs{'' if len(B) == len(A) else f' ({len(A) - len(B)} cannot go there)'}"); right = np.mean([a['formants'] * s > 0 for a in O0])
            print(f"   {ok(np.mean(np.abs(f) <= 3) >= .9 and right == 1)} E1 formants within 3 points {share(np.abs(f) <= 3)} (most {np.abs(f).max():.1f}), right side {100 * right:.0f} %   {ok(np.mean(fp <= .3) >= .95)} E1 its pitch within .3 {share(fp <= .3)} (most {fp.max():.2f})")
            if not B: continue
            print(f"   {ok(np.mean(pp <= .3) >= .95 and np.mean(pf <= 3) >= .9)} E2 pitch within .3 {share(pp <= .3)} (most {pp.max():.2f}), formants within 3 points {share(pf <= 3)} (most {pf.max():.1f})   {ok(np.mean(loud <= 1) >= .95)} E3 loudness within 1 dB {share(loud <= 1)} (most {loud.max():.1f})")
            one, two = [(100 * np.mean(q < -1), 100 * np.mean(q > 1)) for q in (hn, cp)]; print(f"   {ok(all(abs(np.median(q)) <= 1 for q in (hn, cp)) and all(abs(a - b) <= 25 for a, b in (one, two)))} E4 sound less pitch: harmonics to noise {mid(hn)} dB (over 1 noisier: sound {one[0]:.0f} %, pitch {one[1]:.0f} %), cepstral peak {mid(cp)} dB (sound {two[0]:.0f} %, pitch {two[1]:.0f} %); each against 0/0: sound {mid([a['hnr'] for a, _ in B])} {mid([a['cpp'] for a, _ in B])}, pitch {mid([b['hnr'] for _, b in B])} {mid([b['cpp'] for _, b in B])}")
            E = [(q, np.array([(a[q] - b[q]) * s for a, b in B if a[q] is not None and b[q] is not None])) for q in ("formants", "smooth", "sharp")]; print(f"   {ok(all(np.mean(d > 0) >= .95 for _, d in E))} E5 the sound one is {ask}: " + ", ".join(f"by {n} {share(d > 0)} (n {len(d)}, middle {np.median(d):.1f})" for (q, d), n in zip(E, ("Praat's formants", "the smooth spectrum", "sharpness"))) + f"; the pitch alone makes it {mid([b['sharp'] for _, b in B])} % sharper, the sound {mid([a['sharp'] for a, _ in B])} %")
            if s < 0: C = [V[v] for v in P if name(0, -SOUND) in V[v]]; up = [(L[name(0, -SOUND)], L[name(PITCH, 0)]) for L in C if name(PITCH, 0) in L]; print(f"        against the sentence as it was: under it by Praat's formants {share([L[name(0, -SOUND)]['formants'] < 0 for L in C])}, smooth spectrum {share([L[name(0, -SOUND)]['smooth'] < 0 for L in C if L[name(0, -SOUND)]['smooth'] is not None])}, sharpness {share([L[name(0, -SOUND)]['sharp'] < 0 for L in C])}; against {PITCH:+g} semitones: {share([a['formants'] < b['formants'] for a, b in up])}, {share([a['smooth'] < b['smooth'] for a, b in up if a['smooth'] is not None and b['smooth'] is not None])}, {share([a['sharp'] < b['sharp'] for a, b in up])}")
    print("\nwho cannot be taken 2 semitones lower:"); base = [V[v]["0/0"] for v in ears]
    for x, n in (("F", "women"), ("M", "men")): L = [b for b in base if b["sex"] == x]; no = [b["usualHz"] for b in L if b["lowest"] > -2]; yes = [b["usualHz"] for b in L if b["lowest"] <= -2]; print(f"  {n}: {len(no)} of {len(L)}; the highest of them {max(no) if no else '-'} Hz, the deepest who can {min(yes) if yes else '-'} Hz")
    C = [V[v]["0/0"] for v in V if kind[v] == "creaky"]; print("  creaky:", sum(b["lowest"] > -2 for b in C), "of", len(C))
