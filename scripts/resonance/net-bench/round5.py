"""round5.py -- round 5 (measurements/resonance-net-prereg-2026-12-21.md, section 22): what the page says of an unchanged voice, how it follows a changed one, voices over 300 Hz, dull recordings.

  python -I round5.py make  --root= --pack= --split= --pitch= --tracks= --sim=<dir>,<dir> --out=<bench> [--sets=still5,turns5,high5 --people=cal]      practice sets, readers of split.json's "cal" part only;
                         --people=live: the same from its "live" part (24 readers), named still5x, turns5x, high5x: frozen, for candidates only
  python -I round5.py score --bench=<bench of round 5> --cal=<bench of round 1> --phys=<bench of round 4> --raw=<raw dir> --nets=P1,.. [--ckpts=<dir> --h=2.5 --json=<file> --frozen]

still5   48 readers, 62 s each, nothing changes; clean, webcam, room
turns5   the same readers, 36 s: as they are, +a, -b (12 s each, a and b 5 / 8 / 12 %); clean, webcam, room, and two dull microphones
high5    48 readers whose pitch was moved by overlap-add to 300-420 Hz (women) or 250-350 Hz (men), as they are and 12 % smaller and larger
and physical.py's physical-dev-high: tubes and CHIMERA bodies at 230-420 Hz. Every network: gain and error constants from readers-dev and cal alone, the page's two averages, half-life --h. Women / men.
"""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from common import *

DULL = dict(dull12=(12., 25.), dull20=(20., 20.))       # dB per octave from 1.5 kHz on; background under the voice, dB (it does not fall with the microphone)
STARTS = range(8, 43, 5)                                 # s: where the start mark is set (the mean of the 5 s before); words are counted over the 20 s after it
LOW_HIGH = dict(F=(300, 350, 420), M=(250, 300, 350))
SAY, SAY_FAST, UNSAY = 4.5, 10., 3.                     # percent: "brighter" / "darker" after 1 s over SAY or .3 s over SAY_FAST, gone under UNSAY (src/components/startMark.js)


# ---- the practice sets -----------------------------------------------------------------------------------------------------------------
def dull(x, slope, under, g):
    """x (B, N) on the card: a microphone that falls by `slope` dB per octave from 1.5 kHz on, and a background `under` dB under the voice"""
    import torch
    N = x.shape[1]; f = torch.fft.rfftfreq(N, 1 / SR).to(x.device); y = torch.fft.irfft(torch.fft.rfft(x) * 10 ** (-slope * torch.log2((f / 1500).clamp(min=1)) / 20), N); z = torch.fft.irfft(torch.fft.rfft(torch.randn(x.shape, device=x.device, generator=g)) * 10 ** (-3 * torch.log2(f.clamp(min=50) / 1000) / 20), N)
    r = lambda v: v.pow(2).mean(1, keepdim=True).sqrt(); y = y + z / r(z) * r(y) * 10 ** (-under / 20); return y / r(y) * .05


def moved(job):
    import praat; x, d, f = job; from scipy.interpolate import interp1d
    n = 10 * SR; return praat.change(interp1d(np.arange(len(x)), x, "cubic")(np.arange(n) * math.exp(d / 100)), 1., None, f)


def make():
    import make as MK
    from concurrent.futures import ProcessPoolExecutor
    A = MK.A; idle(); MK.lazy(); import torch
    MK.pool = ProcessPoolExecutor(int(A.get("jobs", 1)), initializer=MK.praat.start); V = MK.Voices(); part = A.get("people", "cal"); X = "x" if part == "live" else ""; ids = [i for g in ("deep", "men", "women", "high") for i in [i for i in V.split[part][g] if V.pack(i)["dur"] >= 66.5][:12]]; Q = [V.pack(i) for i in ids]; want = A.get("sets", "still5,turns5,high5").split(",")

    def write(w, items, conds):
        for c in conds:
            if c not in DULL: MK.conditions(w, w.name, items, 31, (c,)); continue
            for a in range(0, len(items), 12):
                b = items[a:a + 12]; y = dull(MK.T_(np.stack([i["x"] for i in b])), *DULL[c], torch.Generator("cuda").manual_seed(31 + a)).cpu().numpy()
                for i, z in zip(b, y): w.add(z, i["key"], f"{i['id']}~{c}", c, "dull", 0, i["steps"], i.get("kind"), None, **MK.who(i["q"]))
        w.done()
    if "still5" in want:
        w = MK.Writer("still5" + X); items = []
        for q in Q: x = q["get"](4, 66); items.append(dict(q=q, id=q["voice"], x=x, steps=((0, 0),), f0=np.full(len(x) // HOP, q["f0"], np.float32), key=w.clean(q["voice"], x)))
        write(w, items, ("clean", "webcam", "room"))
    if "turns5" in want:
        w = MK.Writer("turns5" + X); items = []
        for j, q in enumerate(Q): a, b = ((5, 12), (8, 8), (12, 5))[j % 3]; x, steps, fac = MK.program(q, q["get"](24, 60), [("all", 0), ("all", a), ("all", -b)] if j % 2 else [("all", 0), ("all", -b), ("all", a)]); items.append(dict(q=q, id=q["voice"], x=x, steps=steps, f0=MK.pitches(q, fac, len(x)), key=w.clean(q["voice"], x)))
        write(w, items, ("clean", "webcam", "room", *DULL))
    if "high5" in want:
        w = MK.Writer("high5" + X); J = [(q, f, d) for q in Q for f in LOW_HIGH[q["sex"]] for d in (0, -12, 12)]
        for (q, f, d), y in zip(J, MK.pool.map(moved, [(np.asarray(q["get"](30, 42), float), d, f) for q, f, d in J], chunksize=9)): y = MK.nz(y); i = f"{q['voice']}-{f}{d:+d}"; w.add(y, w.clean(i, y), i, "clean", None, 0, ((0, 0),), "speech", None, extra=dict(maker="readers", body=q["voice"], sex=q["sex"], breath="plain", f0=f, p=d, truth=float(d), vowel=None), **MK.who(q))
        w.done()
    MK.pool.shutdown()


# ---- scores ----------------------------------------------------------------------------------------------------------------------------
def words(t, d):
    """t (s), d (percent from the start's place): 1 / -1 where the page says brighter / darker"""
    said = side = 0; slow = fast = 0.; last = None; out = np.zeros(len(t))
    for i, (a, x) in enumerate(zip(t, d)):
        dt = 0 if last is None else min(.2, a - last); last = a; f = abs(x); w = np.sign(x)
        if w != side: side = w; slow = fast = 0.
        else: slow = slow + dt if f >= SAY else 0.; fast = fast + dt if f >= SAY_FAST else 0.
        if said and (w != said or f < UNSAY): said = 0
        if w and w != said and (f >= SAY and slow >= 1 or f >= SAY_FAST and fast >= .3): said = w
        out[i] = said
    return out


def level(L, st):
    """one long reading per row, percent, and its set"""
    from line import the_set
    return the_set(L.bench, st), L.level(st, 1.)


def constants(name, A):
    """gain: from +-12 % of readers-dev, women and men alike; error constants: score.py's, on cal"""
    from line import Line
    import score as SC
    P = Line(A["phys"], A["raw"], name, const={}); S, y = level(P, "readers-dev"); E = [r["extra"] for r in S.rows]; at = {(e["body"], e["f0"], e["p"]): v for e, v in zip(E, y)}; g = {x: [] for x in "FM"}
    for e in E:
        if e["p"] == 12: g[e["sex"]].append((at[(e["body"], e["f0"], 12)] - at[(e["body"], e["f0"], -12)]) / 24)
    q = [float(np.median(g[x])) for x in "FM"]; c = dict(gain=2 / sum(q)); C = Line(A["cal"], A["raw"], name, const=c); C.c = c; SC.fit_errors(C); return C.c, q


def table(L, st, h):
    """{condition: {sex: numbers}} of a set with one voice per row"""
    v = L.view(st, h, min_voice=1); S = v.set; o = {}; t = S.time
    for c in dict.fromkeys(S.cond):
        for x in "FM":
            R = []
            for i in np.flatnonzero((S.cond == c) & (S.sex == x)):
                n = S.T[i]; heard = S.V[i] & S.on[i]; k = v.shown[i] & heard; q = {}; y = v.x[i]
                if st.startswith("still5"):
                    m = k & S.tenth & (t > 4); q["shown"] = 100 * (k & (t > 4)).sum() / max(1, (heard & (t > 4)).sum()); W = []
                    for a in STARTS:
                        s, z = k & (t > a - 5) & (t <= a), m & (t > a) & (t <= a + 20)
                        if s.sum() > 25 and z.sum() > 50: W.append(100 * np.mean(words(t[z], y[z] - y[s].mean()) != 0))
                    if W: q["wrong"] = np.mean(W)
                    if m.sum() > 50: q["sd"] = np.std(y[m]); q["over"] = 100 * np.mean(np.abs(y[m] - np.median(y[m])) > 5)
                else:
                    st_ = S.rows[i]["steps"]; e = []; late = []; size = []; b = [a for a, _ in st_] + [n * .02]; place = lambda j: np.average(y[(t > b[j] + 5) & (t <= b[j + 1]) & heard], weights=None) if ((t > b[j] + 5) & (t <= b[j + 1]) & heard).any() else np.nan
                    q["shown"] = 100 * (k & (t > 2)).sum() / max(1, (heard & (t > 2)).sum()); base = place(0)
                    for j in (1, 2):
                        d = st_[j][1] - st_[j - 1][1]; size.append((place(j) - place(j - 1)) / d); w = (t > b[j]) & (t <= b[j + 1]) & k; go = w & ((y - base - (st_[j][1] + st_[j - 1][1]) / 2) * np.sign(d) >= 0); late.append(t[go][0] - b[j] if go.any() else b[j + 1] - b[j])
                    m = k & S.tenth & (S.since[i] > 5); q.update(late=np.mean(late), size=np.mean(size))
                    if m.sum() > 10: e = y[m] - base - S.truth[i][m]; q["error"] = np.sqrt(np.mean(e ** 2)); q["ratio"] = np.sqrt(np.mean(e ** 2) / np.mean(v.s[i][m] ** 2))
                R.append(q)
            keys = dict.fromkeys(a for q in R for a in q); val = {a: np.array([q.get(a, np.nan) for q in R], float) for a in keys}; o.setdefault(c, {})[x] = {a: float(np.nanmean(z) if a in ("wrong", "over", "shown") else np.nanmedian(z)) for a, z in val.items()} | dict(n=len(R))
    return o


def high(L, st, h, at=(1.5,)):
    """{maker: {sex: {pitch: share of time with a value, share of a size step, reading against the lowest pitch}}}"""
    v = L.view(st, h, min_voice=1); S, y = level(L, st); E = [r["extra"] for r in S.rows]; o = {}; col = {(e["maker"], e["body"], e["f0"], e["p"]): i for i, e in enumerate(E)}; top = lambda e: max(p for m, b, f, p in col if m == e["maker"])
    for mk in dict.fromkeys(e["maker"] for e in E):
        for x in "FM":
            B = dict.fromkeys(e["body"] for e in E if e["maker"] == mk and e["sex"] == x); F = sorted({e["f0"] for e in E if e["maker"] == mk and e["sex"] == x}); P = max(e["p"] for e in E if e["maker"] == mk); r = {}
            for f in F:
                i = [col[(mk, b, f, p)] for b in B for p in (0, -P, P)]; w = S.V[i] & S.on[i] & (S.time[None] > 2); r[f] = dict(shown=float(100 * (v.shown[i] & w).sum() / w.sum()), size=float(np.median([(y[col[(mk, b, f, P)]] - y[col[(mk, b, f, -P)]]) / (E[col[(mk, b, f, P)]]["truth"] - E[col[(mk, b, f, -P)]]["truth"]) for b in B])), least=float(np.min([(y[col[(mk, b, f, P)]] - y[col[(mk, b, f, -P)]]) / (E[col[(mk, b, f, P)]]["truth"] - E[col[(mk, b, f, -P)]]["truth"]) for b in B])), move=float(np.median([y[col[(mk, b, f, 0)]] - y[col[(mk, b, F[0], 0)]] for b in B])))
            o.setdefault(mk, {})[x] = r
    return o


def answers(name, A):
    import run as RUN
    from line import the_set
    net = None
    for b, sets in ((A["bench"], ("still5", "turns5", "high5", "physical-dev-high") if "frozen" not in A else ("still5x", "turns5x", "high5x", "physical-more-high")), (A["cal"], ("cal", "clean")), (A["phys"], ("physical-dev", "readers-dev"))):
        for st in sets:
            if os.path.exists(f"{A['raw']}/{name}/{st}.npy") or not os.path.exists(f"{b}/{st}.json"): continue
            net = net or RUN.load(f"{A['ckpts']}/{name}.pt"); RUN.save(A["raw"], name, st, RUN.run_set(net, the_set(b, st)))


def score():
    from line import Line
    import physical
    A = args(h="2.5"); idle(); h = float(A["h"]); allof = {}; f = lambda o, k, t: " / ".join(t.format(o[x][k]) if o[x].get(k) is not None else "-" for x in "FM")
    for name in A["nets"].split(","):
        if "ckpts" in A: answers(name, A)
        c, response = constants(name, A); L, P = Line(A["bench"], A["raw"], name, const=c), Line(A["phys"], A["raw"], name, const=c); L.c = P.c = c; o = dict(const=c, response=response); print(f"\n=== {name}, women / men; reads {response[0]:.3f} / {response[1]:.3f} of a change before its gain {c['gain']:.3f}; errors {c['c1']:.1f} {c['c2']:.2f} {c['c3']:.2f}; half-life {h} s")
        still, turns, *highs = ("still5x", "turns5x", "high5x", "physical-more-high") if "frozen" in A else ("still5", "turns5", "high5", "physical-dev-high")
        if L.has(still):
            o["still"] = q = table(L, still, h); print("unchanged voice, 62 s: " + "; ".join(f"{k}: spread {f(r, 'sd', '{:.2f}')} %, wrong words {f(r, 'wrong', '{:.1f}')} % of the time, over 5 % off {f(r, 'over', '{:.1f}')} %, shown {f(r, 'shown', '{:.0f}')} %" for k, r in q.items()))
        if L.has(turns):
            o["turns"] = q = table(L, turns, h); print("changes of 5-24 %:"); [print(f"  {k:7s} half-way {f(r, 'late', '{:.2f}')} s, size {f(r, 'size', '{:.2f}')}, error {f(r, 'error', '{:.1f}')} %, real / stated {f(r, 'ratio', '{:.2f}')}, shown {f(r, 'shown', '{:.0f}')} %") for k, r in q.items()]
        for st in highs:
            if L.has(st):
                o[st] = q = high(L, st, h); print("high voices, " + st + ":")
                for mk, r in q.items():
                    for x in "FM": print(f"  {mk} {x} " + ", ".join(f"{k} Hz: shown {v['shown']:.0f} %, size {v['size']:.2f} (least {v['least']:.2f}), {v['move']:+.1f} %" for k, v in r[x].items()))
        for st in ("physical-dev", "readers-dev"):
            S, y = level(P, st); q = physical.table(S.rows, y); o[st] = {k: dict(leak=v["leak"], share=v["share"]) for k, v in q.items()}; print(f"{st}: " + ", ".join(f"{k} {v['leak']:+.1f} % per 100 -> 230 Hz, size {v['share']:.2f}" for k, v in q.items()))
        v = P.view("physical-dev", h, min_voice=1); S = v.set; w = {}
        for i, r in enumerate(S.rows):
            e = r["extra"]
            if e["p"] == 0 and not e["vowel"] and e["breath"] == "plain": k = v.shown[i] & S.V[i] & S.on[i] & (S.time > 4); k.sum() > 50 and w.setdefault((e["maker"], e["sex"]), []).append(np.var(v.x[i][k]))
        o["same tract"] = q = {f"{a} {b}": float(np.mean(z) ** .5) for (a, b), z in w.items()}; print("spread while the tract stays exactly the same: " + ", ".join(f"{k} {z:.2f}" for k, z in q.items())); allof[name] = o
    if "json" in A: json.dump(allof, open(A["json"], "w"), indent=1, default=float)


if __name__ == "__main__": dict(make=make, score=score)[sys.argv.pop(1)]()
