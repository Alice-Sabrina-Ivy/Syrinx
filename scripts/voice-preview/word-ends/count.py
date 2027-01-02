"""count.py: today's sound and the candidates' against the truth, end by end.
  python -I count.py <part>/<parts> --data=<folder> --names=C9,C9a [--rate=44100]      -> count/<id>.<step>.json
  python -I count.py table --data=<folder>[,<folder>44] --names=C9,C9a                  the limits of measurements/voice-shaper-word-ends-plan-2026-12-30.md, one after the other"""
import glob, json, os, sys, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import measure as M
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt, sosfiltfilt
A = dict(a[2:].split("=", 1) for a in sys.argv[2:]); NAMES = [n for n in A["names"].split(",") if n]; RATE = int(A.get("rate", 48000)); HP = butter(2, 90, "high", fs=48000, output="sos"); LOW = butter(4, [100, 1800], "band", fs=48000, output="sos"); FAN = ("fan", "hum", "second", "smallfan", "smallhum", "smallsecond")
runs = lambda q: max([0] + [len(s) for s in "".join("x" if v else " " for v in q).split()])

def one(D, s):
    at48 = lambda y: y if RATE == 48000 else resample_poly(y, 160, 147); home = D[:-2] if RATE == 44100 else D; f = f"{D}/out/{s['id']}.json"
    if not os.path.exists(f): return
    r = json.load(open(f)); marks = [[m * 48000 / RATE for m in l] for l in r["marks"]]; dry = s.get("dry", s["who"] + "-clean")
    for step, st, pct in s["steps"]:
        to = f"{D}/count/{s['id']}.{step}.json"; got = json.load(open(to)) if os.path.exists(to) else {}; todo = [n for n in NAMES if n not in got.get("made", {})]
        if got and not todo: continue
        p = 2 ** (st / 12); get = lambda n: at48(M.load(f"{D}/out/{s['id']}.{step}.{n}.f32")); now = get("now"); Y = dict(now=now, **{n: get(n) for n in todo}); room = f"{home}/in/{s['id']}.h.npy"; has = os.path.exists(room)
        if has:
            c = at48(M.load(f"{D}/out/{dry}.{step}.now.f32")); q = f"{home}/out/{s['id']}.{step}.n.f32"; Y["truth"] = sosfilt(HP, fftconvolve(c, np.load(room))[:len(c)] + np.resize(M.load(q), len(c)))[:len(now)]
        elif s["kind"].endswith("clean"): Y["truth"] = now       # nothing stands behind its words: today is right
        fresh = {k: y for k, y in Y.items() if k not in got.get("made", {})}; P = {k: M.places(y, marks, p) for k, y in fresh.items()}; B = {k: M.bands(y) for k, y in Y.items() if k in fresh or k == "truth"} if "truth" in Y else {}
        spans = [(int(e) + 240, int(e + min(.3, gap) * 48000)) for e, gap in M.gaps(marks, len(now))]; mean = lambda z, a, b: M.dB((z[a:b] ** 2).mean()) if b - a > 1200 else None; H, L = {}, {}
        for k, y in fresh.items() if "now" in fresh else [*fresh.items(), ("now", now)]: H[k] = sosfiltfilt(M.H3, y); L[k] = sosfiltfilt(LOW, y)
        loud = np.sqrt(np.mean(np.concatenate([now[int(l[0]):int(l[-1])] for l in marks]) ** 2)); made = got.get("made", {})
        for k, y in fresh.items():
            o = dict(old=M.old(y, marks, p), ends=[dict(gap=e["gap"], n=len(e["at"]), old=[bool(M.is_old(z)) for z in e["at"]], new=[bool(M.is_new(z)) for z in e["at"]]) for e in P[k]], comb=[v for v in (M.comb(y, e["end"], e["T"], p) for e in P[k] if e["gap"] > .13) if v])
            if B: o["far"], o["far_all"] = M.far(B[k], B["truth"], marks)
            if k not in ("now", "truth"):
                diff = lambda Z: [round(float(mean(Z[k], a, b) - mean(Z["now"], a, b)), 3) for a, b in spans if b - a > 1200]; o["high"], o["low"] = diff(H), diff(L)
                o["voice"] = max(float(M.dB(((y - now)[int(l[0]):max(int(l[0]) + 1, int(l[-1]) - 576)] ** 2).mean() / loud ** 2)) for l in marks); o["moved"] = json.load(open(f"{D}/out/{s['id']}.{step}.{k}.json"))
            made[k] = o
        os.makedirs(D + "/count", exist_ok=True); json.dump(dict(id=s["id"], who=s["who"], kind=s["kind"], sex=s["sex"], step=step, special=s.get("special"), voiced=sum(l[-1] - l[0] for l in marks) / 48000, made=made), open(to, "w"))

def table():
    R = [json.load(open(f)) for d in A["data"].split(",") for f in sorted(glob.glob(d + "/count/*.json"))]; U = {}; n = len(R); R = [r for r in R if all(k in r["made"] for k in NAMES)]; print(f"{len(R)} of {n} sounds counted")
    for d in A["data"].split(","):
        if os.path.exists(d + "/utmos.json"): U.update({(d[-2:] == "44", k): v for k, v in json.load(open(d + "/utmos.json")).items()})
    say = lambda q: "MEN UP" if q == "M" else "WOMEN DOWN"
    pick = lambda sex, f: [r for r in R if r["sex"] == sex and f(r)]; plain = lambda r: not r["special"] and r["step"] in ("far", "half") and not r["kind"].endswith("clean") and r["kind"] not in FAN + ("own",)
    ms = lambda V, k: 10 * sum(sum(e["old"]) for r in V for e in r["made"][k]["ends"]); ends = lambda V: sum(e["n"] > 0 for r in V for e in r["made"]["now"]["ends"])
    def new(V, k):
        n = bad = 0
        for r in V:
            for e, t in zip(r["made"][k]["ends"], r["made"]["truth"]["ends"]):
                if e["n"] >= 3: n += 1; bad += runs(e["new"]) >= 3 and not any(t["new"])
        return 100 * bad / max(1, n)
    olds = lambda V, k: (sum(r["made"][k]["old"][1] for r in V), sum(r["made"][k]["old"][0] for r in V), sum(v > -15 for r in V for v in r["made"][k]["old"][2]))
    def nearer(V, k):
        W = {}; [W.setdefault(r["who"], []).append((r["made"][k]["far"] ** 2, r["made"]["now"]["far"] ** 2)) for r in V]; W = [np.sqrt(np.mean(v, 0)) for v in W.values()]; return sum(a < b for a, b in W), len(W), float(np.median([a - b for a, b in W])) if W else 0., float(np.median([a for a, _ in W])) if W else 0.
    share = lambda v, most: 100 * np.mean(np.abs(v) <= most) if len(v) else np.nan
    for sex in "MF":
        V = pick(sex, plain); print(f"\n{say(sex)}: rooms, far and half: {len({r['who'] for r in V})} people, {len(V)} sentences, {ends(V)} ends, {olds(V, 'now')[1]} of old()'s kind")
        if not V: continue
        t, w = ms(V, "truth"), ms(V, "now"); print("            1 old()    over -15 dB | 1b time at the old pitch (over the truth's) | 2 new where none | comb old new | from the truth, nearer")
        for k in ["truth", "now"] + NAMES:
            o = olds(V, k); c = np.mean([v for r in V for v in r["made"][k]["comb"]], 0); q = nearer(V, k); m = ms(V, k); print(f"  {k:8s} {o[0]:3d} of {o[1]:3d} = {100 * o[0] / max(1, o[1]):4.1f} % {o[2]:3d} = {100 * o[2] / max(1, o[1]):.1f} % | {m / max(1, ends(V)):5.1f} ms an end, {100 * (m - t) / max(1, w - t):4.0f} % of today's | {new(V, k):4.1f} % | {c[0]:4.1f} {c[1]:4.1f} dB | {q[3]:.2f} dB, {q[0]} of {q[1]} people")
        for k in NAMES:
            print(f"  {k}: by room, old() and time over the truth's in % of today's: " + "; ".join(f"{z} {olds(Q, 'now')[0]}->{olds(Q, k)[0]} of {olds(Q, k)[1]}, {100 * (ms(Q, k) - ms(Q, 'truth')) / max(1, ms(Q, 'now') - ms(Q, 'truth')):.0f} %" for z in sorted({r['kind'] for r in V}) for Q in [[r for r in V if r["kind"] == z]]))
    print()
    for k in NAMES:
        print(f"== {k}")
        for sex in "MF":
            G = {"rooms": pick(sex, plain), "fan, hum, second": pick(sex, lambda r: r["kind"] in FAN), "one press": pick(sex, lambda r: r["step"] == "press"), **{f"{q[2:]} semitones": pick(sex, lambda r: r["step"] == q) for q in sorted({r["step"] for r in R if r["step"][:2] == "st"})}, "clean": pick(sex, lambda r: r["kind"] == "clean" and r["step"] != "press"), "low voices": pick(sex, lambda r: r["special"] == "low"), "songs": pick(sex, lambda r: r["special"] == "song"), "44.1 kHz": pick(sex, lambda r: r["special"] == "44"), "own microphones": pick(sex, lambda r: r["kind"] == "own")}
            for name, V in G.items():
                if not V: continue
                hi, lo = [v for r in V for v in r["made"][k]["high"]], [v for r in V for v in r["made"][k]["low"]]; T = [r for r in V if "truth" in r["made"]]; TT = [r for r in T if not r["kind"].endswith("clean")]; q = nearer(TT, k); o = olds(V, k); w = olds(V, "now")
                u = [U.get((r["special"] == "44", f"{r['id']}.{r['step']}"), {}) for r in V]; u = [v[k] - v["now"] for v in u if k in v]
                print(f"  {say(sex):10s} {name:16s} 3 high {share(hi, .5):5.1f} % low {share(lo, 1.5):5.1f} % of {len(hi)} | 4 voice {max(r['made'][k]['voice'] for r in V):4.0f} dB | 5 moved {100 * sum(r['made'][k]['moved']['s'] for r in V) / sum(r['voiced'] for r in V):4.1f} % of the voice | old() {w[0]}->{o[0]} of {o[1]}" + (f" | 2 new where none {new(T, 'now'):.1f} -> {new(T, k):.1f} %" if T else "") + (f" | from the truth {q[2]:+.2f} dB, nearer {q[0]} of {q[1]}" if TT else "") + (f" | 6 UTMOS worst {min(u):+.2f}, mean {np.mean(u):+.3f}, by .8: {sum(v <= -.8 for v in u)} of {len(u)}" if u else ""))
if __name__ == "__main__":
    if sys.argv[1] == "table": table()
    else:
        k, n = map(int, sys.argv[1].split("/"))
        for s in json.load(open(A["data"] + "/list.json"))[k::n]: one(A["data"], s)
        print("done")
