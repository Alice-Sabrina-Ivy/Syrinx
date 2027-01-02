"""wide.py: does the old pitch still stand behind a word, whatever pitch the echo has? (measurements/voice-shaper-word-ends-2026-12-30.md, "What the reviews found")
old() and places() of measure.py look only within 6 % of the word's last period, and the repair they judge acts only there. An echo that still holds the melody from earlier in the word is neither moved nor counted.
Here Praat's pitch of the changed sound is held against the pitch of the recorded one at the very same moment; no period is given to it.
  python -I wide.py <part>/<parts> --data=<folder> --names=app      -> wide/<id>.<step>.json
  python -I wide.py table --data=<folder>[,<folder>..] --names=app
An end counts (nine pulses or more before it, .13 s or more of pause behind it) if from 30 to 300 ms behind it, for 25 ms on end, the sound has the recorded pitch to a semitone, at most 35 dB under the voice.
Praat through parselmouth, 0.4.x."""
import glob, json, os, sys, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import measure as M, parselmouth
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt, sosfiltfilt
SR = M.SR; A = dict(a[2:].split("=", 1) for a in sys.argv[2:]); NAMES = A["names"].split(","); HP = butter(2, 90, "high", fs=SR, output="sos"); LOW = M.bp(60, 900); HOP = .005; REST = ("fan", "hum", "second", "smallfan", "smallhum", "smallsecond")
longest = lambda q: max([0] + [len(s) for s in "".join("x" if v else " " for v in q).split()])
def pitch(y, sex):
    z = resample_poly(sosfiltfilt(LOW, y), 1, 4); p = parselmouth.Sound(z / max(1e-9, np.abs(z).max()), SR / 4).to_pitch_ac(time_step=HOP, pitch_floor=60 if sex == "M" else 75, max_number_of_candidates=15, silence_threshold=.0005, voicing_threshold=.45, octave_cost=.01, octave_jump_cost=.35, voiced_unvoiced_cost=.14, pitch_ceiling=500)
    t, f = np.asarray(p.xs()), p.selected_array["frequency"]; return lambda at: f[np.clip(np.round((at - t[0]) / HOP).astype(int), 0, len(f) - 1)]

def one(D, s):
    f = f"{D}/out/{s['id']}.json"
    if not os.path.exists(f): return
    marks = json.load(open(f))["marks"]; x = M.load(f"{D}/in/{s['id']}.f32"); room = f"{D}/in/{s['id']}.h.npy"
    for step, st, pct in s["steps"]:
        to = f"{D}/wide/{s['id']}.{step}.json"
        if step == "press" or os.path.exists(to): continue
        Y = {k: M.load(f"{D}/out/{s['id']}.{step}.{k}.f32") for k in ["now"] + NAMES}
        if os.path.exists(room):
            c = M.load(f"{D}/out/{s.get('dry', s['who'] + '-clean')}.{step}.now.f32"); n = np.resize(M.load(f"{D}/out/{s['id']}.{step}.n.f32"), len(c))
            for k, h in (("truth", room), ("other place", room.replace(".h.npy", ".o.npy"))):
                if os.path.exists(h): Y[k] = sosfilt(HP, fftconvolve(c, np.load(h))[:len(c)] + n)[:len(x)]
        P = {k: pitch(y, s["sex"]) for k, y in dict(x=x, **Y).items()}; E = {k: M.low(y, LOW)[1] for k, y in Y.items()}; V = {k: M.voice(e, marks) for k, e in E.items()}; near = min(1., abs(st) / 2 - .2); ends = []
        for j, l in enumerate(marks):
            end = l[-1] / SR; after = marks[j + 1][0] / SR if j + 1 < len(marks) else len(x) / SR
            if len(l) < 9 or after - end < .13 or end + .2 > len(x) / SR: continue
            T = np.median(np.diff(l[-6:])) / SR; t = np.arange(end + .03, min(end + .3, after - .03), HOP); i = np.clip((t * SR).astype(int), 0, len(x) - 1); own = P["x"](t); o = {}
            for k in Y:
                f = P[k](t); level = M.dB(E[k][i] / V[k]); was = (f > 0) & (own >= 85) & (level > -35) & (np.abs(12 * np.log2(np.maximum(f, 1) / np.maximum(own, 1))) <= near); o[k] = [longest(was & (np.abs(own * T - 1) <= q)) for q in (.06, .25)] + [float(level[was].max()) if was.any() else None]
            ends.append(o)
        os.makedirs(D + "/wide", exist_ok=True); json.dump(dict(who=s["who"], kind=s["kind"], sex=s["sex"], step=step, special=s.get("special"), ends=ends), open(to, "w"))

def table():
    R = [json.load(open(f)) for d in A["data"].split(",") for f in sorted(glob.glob(d + "/wide/*.json"))]; R = [r for r in R if not r["special"]]
    for name, f in (("rooms", lambda r: r["step"] in ("far", "half") and not r["kind"].endswith("clean") and r["kind"] not in REST + ("own",)), ("fan, hum, second", lambda r: r["kind"] in REST), ("dry", lambda r: r["kind"] == "clean" and r["step"] in ("far", "half")), ("own microphones", lambda r: r["kind"] == "own"), ("2 semitones, rooms", lambda r: r["step"][:2] == "st" and not r["kind"].endswith("clean"))):
        for sex in "MF":
            V = [e for r in R if r["sex"] == sex and f(r) for e in r["ends"]]
            if not V: continue
            print(f"{'MEN UP' if sex == 'M' else 'WOMEN DOWN':10s} {name:18s} {len(V):4d} ends | " + " | ".join(f"{k}: " + ", ".join(f"{sum(e[k][i] >= 5 for e in V)} = {100 * np.mean([e[k][i] >= 5 for e in V]):.1f} %" for i in (0, 1)) + f" (over -25 dB: {sum(e[k][1] >= 5 and e[k][2] > -25 for e in V)})" for k in ["now"] + NAMES + ["truth", "other place"] if k in V[0]))
if __name__ == "__main__":
    if sys.argv[1] == "table": print("within 6 % of the word's last period, within 25 %"); table()
    else:
        k, n = map(int, sys.argv[1].split("/"))
        for s in json.load(open(A["data"] + "/list.json"))[k::n]: one(A["data"], s)
        print("done")
