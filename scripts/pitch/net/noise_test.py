"""noise_test.py -- the limits of measurements/room-noise-prereg-2026-12-23.md for "Only show pitch while I'm speaking": lines of scripts/pitch-net/room-memory.mjs against raw (no filter) and the interim (G0).

  python -I noise_test.py --lists=bench=<bench.json>,old=..,new=..,mic=..,fall=..,pause=<pause.json> --raw=<dir> --lines=<dir> --names=A,B,C[,more] [--limits=<names that are judged; the first three>] [--out=<json>] cells
  python -I noise_test.py --sets=<dir of sets.py> --base=<dir> --raw=<dir>/bench --lines=<dir> --names=A,B,C guards
  python -I noise_test.py --lists=household=<household.json> --raw=.. --lines=.. --names=A last

<raw>/<list>/<id>.npy: run_pitch.mjs. <lines>/<name>/<list>/decided|live|said/<id>.npy: the names G0 and G0-3 must be there. The 92 + 48 limits of the even-doubling cells are read by even_test.py with the decided lines.

How the plan is read where it leaves it open:
  a value     belongs to the truth's frame nearest to its sound; undecided frames count nowhere
  a pause     frames without a voice .15 s and more after the last voiced or undecided frame; before the first voice: "before any voice", reported
  before a voice   the quarter second before a voiced or undecided frame, more than .3 s after the last
  a start     a voiced frame with none in the .3 s before it and no undecided one in the first .25 s of them; raw shows it when a pitch lies in the .3 s from .02 s before it on
  frozen creak   cells c*, s*, t* of old and new; the same of mic, webcam and room together; fall (true falls) is reported
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from concurrent.futures import ThreadPoolExecutor
from common import args, polite

INTERIM = ("G0", "G0-3")
TALK_IN_NOISE = ("talk over a fan", "talk over a motor", "voice in noise")
STRICT = ("real creak", "sung fry", "simulated creak", "alternate cycles", "frozen creak", "frozen creak, webcam and room", "ordinary speech", "switches", "light", "soft", "low", "singing", "words", "soft light words")
STARTS = {"ordinary speech and switches": ("ordinary speech", "switches"), **{k: (k,) for k in ("light", "soft", "low", "words", "soft words", "soft light words", *TALK_IN_NOISE)}}
HELD = ("held notes", "H1, H2", "webcam: H1", "room: H1")
X = {"F": "women", "M": "men", "-": "all"}


def cell(name, r):
    s, c = r["set"], r["cell"]
    if name == "bench":
        if s == "silence" or c == "music alone": return "noise: " + c
        if c in ("whisper", "above 400 Hz", "music 15 dB"): return c
        if s == "others": return "second talker"
        if s in ("mics", "mics_real", "simulated_mics"): return "microphones" if c != "clean" else "ordinary speech, others"
        return {"real": "real creak" if c == "creak" else "ordinary speech, others", "sung_fry": "sung fry", "simulated": "simulated creak", "alternate": "alternate cycles", "ordinary": "ordinary speech", "in_noise": "voice in noise", "held": "held notes", "second": "weak second pulse"}.get(s, s)
    if name in ("old", "new"): return {"h1": "H1, H2", "h2": "H1, H2"}.get(c, "frozen creak" if c[0] in "cst" and c != "s0" else "other frozen cells")
    if name == "mic": return f"{r['place'] if isinstance(r['place'], str) else r['id'].split('-')[0]}: H1" if c == "h1" else "frozen creak, webcam and room" if c[0] in "cst" and c != "s0" else "other frozen cells, webcam and room"
    if name == "fall": return "true falls"
    return c


def measure(job):
    name, r, a, names = job; g = lambda d: np.load(f"{d}/{r['id']}.npy").astype(float); P = g(f"{a['raw']}/{name}"); c = np.load(r["truth"]).astype(float); n = len(c); t, p = P[:, 1], P[:, 2]; i = np.clip(np.round(t * 100).astype(int), 0, n - 1); u = c[i]
    some = ~(c == 0); last = np.maximum.accumulate(np.where(some, np.arange(n), -10 ** 6)); since = (np.arange(n) - last)[i] * .01; none, voice = u == 0, u > 0
    nxt = np.minimum.accumulate(np.where(some, np.arange(n), 10 ** 6)[::-1])[::-1]; soon = none & ((nxt - np.arange(n))[i] <= 25) & (since > .3)
    with np.errstate(divide="ignore", invalid="ignore"): off = np.abs(np.log2(p / u))
    right = voice & (p > 0) & (off < np.log2(1.1)); fine = voice & (p > 0) & (off < np.log2(1.03)); starts = []
    for k in np.flatnonzero((c[30:] > 0) & ~(c[29:-1] > 0)) + 30:
        if np.any(c[k - 30:k] > 0) or np.any(some[k - 30:k - 5]): continue
        w = np.flatnonzero((t >= k * .01 - .02) & (t <= k * .01 + .3) & (p > 0))
        if len(w): starts.append((k * .01, w[0], np.searchsorted(t, k * .01 + 1)))
    o = {}
    for l in ("raw", *INTERIM, *names):
        if l == "raw": S = np.c_[P[:, 0], P[:, 0]]
        else: S = g(f"{a['lines']}/{l}/{name}/said")
        s = (p > 0) & np.isfinite(S[:, 1]); late = s & (S[:, 1] > S[:, 0] + .012); parts = {"before any voice": none & (since > 1000), ".15-.5 s": none & (since >= .15) & (since < .5), ".5-2 s": none & (since >= .5) & (since < 2), "2 s and more": none & (since >= 2) & (since < 1000), "before a voice": soon}
        o[l] = dict(noise=(int((s & none).sum()), int(none.sum())), parts={k: (int((s & m).sum()), int(m.sum())) for k, m in parts.items()}, lost=(int((right & ~s).sum()), int(right.sum())), late=(int((right & late).sum()), int(right.sum())), fine=(int((fine & s).sum()), int(voice.sum())), all=(int((voice & (p > 0) & ~s).sum()), int((voice & (p > 0)).sum())),
                    starts=[float(min((S[j, 1] for j in range(a_, b_) if p[j] > 0), default=np.inf)) - k for k, a_, b_ in starts])
    return cell(name, r), r["sex"] or "-", r["speaker"], r["id"], o


def gather(a, names):
    jobs = [(n, r, a, names) for q in a["lists"].split(",") for n, f in [q.split("=")] for r in json.load(open(f))]; C = {}
    with ThreadPoolExecutor(3) as ex:
        for c, x, who, id, o in ex.map(measure, jobs):
            for l, v in o.items():
                z = C.setdefault((c, x), {}).setdefault(l, dict(who=set(), noise=[0, 0], lost=[0, 0], late=[0, 0], fine=[0, 0], all=[0, 0], parts={}, starts=[], worst=[])); z["who"].add(who); z["starts"] += v["starts"]; z["worst"].append((v["lost"][0], id))
                for k in ("noise", "lost", "late", "fine", "all"): z[k][0] += v[k][0]; z[k][1] += v[k][1]
                for k, (p, q) in v["parts"].items(): w = z["parts"].setdefault(k, [0, 0]); w[0] += p; w[1] += q
    return C


pct = lambda q: 100 * q[0] / q[1] if q[1] else np.nan
quantile = lambda v, q: float(sorted(v)[min(len(v) - 1, int(q * len(v)))]) if v else np.nan


def pooled(C, cells, sexes, l, k, part=None):
    q = [0, 0]
    for c in cells:
        for x in sexes:
            z = C.get((c, x), {}).get(l)
            if z: w = [sum(z["parts"][p][j] for p in part) for j in (0, 1)] if part else z[k]; q[0] += w[0]; q[1] += w[1]
    return q


PAUSE = (".15-.5 s", ".5-2 s", "2 s and more")


def limits(C, names, last=False):
    V = []
    def need(n, what, x, l, v, lim, ok, note="", judged=True): V.append(dict(limit=n, what=what, sex=x, line=l, value=round(float(v), 3), bar=lim, ok=bool(ok) if judged else None, note=note))
    cells = sorted({c for c, _ in C}); sexes = lambda c: [x for x in "FM-" if (c, x) in C]
    for l in names:
        for c in [c for c in cells if c.startswith(("noise: ", "household: "))]: v, g, r = (pct(C[(c, "-")][k]["noise"]) for k in (l, "G0", "raw")); need("8" if last else "1", c, "-", l, v, f"<= {g:.2f}", v <= g + 5e-3, f"raw {r:.2f}, G0-3 {pct(C[(c, '-')]['G0-3']['noise']):.2f}, n {C[(c, '-')][l]['noise'][1]}")
        if last: v, g = (pct(pooled(C, [c for c in cells if c.startswith("household: ")], "-", k, "noise")) for k in (l, "G0")); need("8", "household noises together", "-", l, v, f"<= {g:.2f}", v <= g + 5e-3)
        for c in cells:
            if c.startswith(("noise: ", "household: ")) or c == "whisper": continue
            hard = c in (*TALK_IN_NOISE, "talk over a household noise")
            for x in sexes(c):
                f = lambda k, part: pct(pooled(C, (c,), (x,), k, None, part)); v, g, r = (f(k, PAUSE) for k in (l, "G0", "raw")); lim = g * (.5 if hard else 1); need("8" if last else "2", f"pauses, {c}", x, l, v, f"<= {lim:.2f}", v <= lim + 5e-3, f"raw {r:.2f}, G0 {g:.2f}, G0-3 {f('G0-3', PAUSE):.2f}; " + ", ".join(f"{k}: {f(l, (k,)):.1f} (G0 {f('G0', (k,)):.1f})" for k in (*PAUSE, "before any voice")), judged=np.isfinite(v))
                if hard and not last: v, g = (f(k, PAUSE[:1]) for k in (l, "G0")); need("2", f"pauses of .15-.5 s, {c}", x, l, v, f"<= {.8 * g:.2f}", v <= .8 * g + 5e-3)
        for what, cs in STARTS.items() if not last else ():
            for x in "FM":
                D = {k: [d for c in cs for d in C.get((c, x), {}).get(k, dict(starts=[]))["starts"]] for k in ("raw", "G0", l)}
                if not D[l]: continue
                m, q = ([quantile(D[k], w) for k in (l, "G0", "raw")] for w in (.5, .9)); need("3", f"first point, {what}", x, l, max(m[0] - m[1] - .05, q[0] - q[1] - .1), "<= 0", m[0] <= m[1] + .05 + 1e-6 and q[0] <= q[1] + .1 + 1e-6, f"median {m[0]:.3f}, 90 % {q[0]:.3f}, not within 1 s {sum(np.isinf(D[l]))}; G0 {m[1]:.3f}, {q[1]:.3f}, {sum(np.isinf(D['G0']))}; raw {m[2]:.3f}, {q[2]:.3f}; n {len(D[l])}")
        for c in cells:
            if c.startswith(("noise: ", "household: ")) or c == "whisper": continue
            for x in sexes(c):
                z, g = C[(c, x)][l], C[(c, x)]["G0"]
                if not z["lost"][1]: continue
                strict = c in STRICT or last; soft = c in ("voice in noise", "soft words"); lim = .5 if strict else pct(g["lost"]); enough = len(z["who"]) >= 5; bad = sorted(z["worst"], reverse=True)[:3]
                need("8" if last else "4", f"lost, {c}", x, l, pct(z["lost"]), f"<= {lim:.2f}" if strict or soft else "-", pct(z["lost"]) <= lim + 5e-3, f"G0 {pct(g['lost']):.2f}, G0-3 {pct(C[(c, x)]['G0-3']['lost']):.2f}; of all pitches at voiced moments {pct(z['all']):.2f}; n {z['lost'][1]}, {len(z['who'])} persons; most in {', '.join(f'{b} ({q * .0125:.1f} s)' for q, b in bad if q)}", judged=(strict or soft) and enough)
                if (strict or soft) and not last: need("5", f"late, {c}", x, l, pct(z["late"]), "<= 1", pct(z["late"]) <= 1 + 5e-3, judged=enough)
        for c in HELD if not last else ():
            for x in sexes(c): v, r, g = (pct(C[(c, x)][k]["fine"]) for k in (l, "raw", "G0")); need("6", f"right within 3 %, {c}", x, l, r - v, "<= 1", r - v <= 1 + 5e-3, f"raw {r:.2f} -> {v:.2f}, G0 {g:.2f}; {len(C[(c, x)][l]['who'])} notes")
    return V


def show(V, names):
    for l in names:
        Q = [v for v in V if v["line"] == l]; print(f"\n=== {l}: {sum(v['ok'] is False for v in Q)} of {sum(v['ok'] is not None for v in Q)} limits missed")
        for v in Q: print(f"  {'ok    ' if v['ok'] else 'MISSED' if v['ok'] is False else '   -  '} {v['limit']} {v['what']:44s} {X[v['sex']]:5s} {v['value']:8.2f}  {v['bar']:9s} {v['note']}")


def guards(a, names):
    import bench as BN, guards as G
    B = BN.Bench(a["sets"], a["base"]); w = G.collect(B.streams, BN.worker(2)); truth = B.truths(); free = lambda d: (lambda H, line: (H, lambda s, gated=True: line(s, False)))(*BN.of_posts(BN.folder(d)))
    D = {"raw behind G0": BN.of_posts(BN.folder(a["raw"])), **{n: free(f"{a['lines']}/{n}/bench/decided") for n in names}}; R, K = {}, {}
    for n, d in D.items(): K[n] = G.collect(B.streams, d); R[n] = {(r["m"], r["how"], r["x"]): r for r in G.compare(K[n], w)}
    base = D and "raw behind G0"; kept = {k for k, r in R[base].items() if r["block"] and not r["fail"]}; V = []
    for n in D:
        f = [k for k, r in R[n].items() if r["block"] and r["fail"]]; lost = [k for k in f if k in kept]; z = BN.summary(BN.tally(B.streams, D[n]), truth[.0125])[0]
        print(f"\n{n}: selection score {z:.2f}; {len(f)} of {sum(r['block'] for r in R[n].values())} blocking guards fail" + ("" if n == base else f", {len(lost)} of them kept by {base}")); [print(f"   {'LOST ' if k in lost else '     '} {k[0]:50s} {k[1]:5s} {k[2]} {R[base][k]['new']:8.3f} -> {R[n][k]['new']:8.3f}  worker {R[n][k]['worker']:.3f}") for k in f]
        if n != base: ruined = [q for q in G.ruined(K[n], w) if q[:3] not in {z_[:3] for z_ in G.ruined(K[base], w)}]; print("   single voices ruined that were not:", ruined or "none"); V.append(dict(limit="7", line=n, fails=[" ".join(map(str, k)) for k in f], lost=[" ".join(map(str, k)) for k in lost], ruined=[str(q) for q in ruined], score=z))
    if a.get("out"): json.dump(V, open(a["out"], "w"), default=str)


if __name__ == "__main__":
    a = args(); polite(below=True); names = a["names"].split(","); what = next(k for k in sys.argv[1:] if not k.startswith("--"))
    if what == "guards": guards(a, names)
    else:
        C = gather(a, names); judged = a["limits"].split(",") if "limits" in a else names; V = limits(C, [n for n in names if n not in INTERIM], what == "last"); show(V, [n for n in names if n not in INTERIM])
        if a.get("out"): json.dump(dict(limits=V, cells=[dict(cell=c, sex=x, **{l: {**{k: v for k, v in z.items() if k not in ("who", "starts", "worst")}, "persons": len(z["who"])} for l, z in q.items()}) for (c, x), q in sorted(C.items())]), open(a["out"], "w"), default=lambda v: v.item() if hasattr(v, "item") else str(v))
