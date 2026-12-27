"""make.py -- the development sets of measurements/resonance-net-prereg-2026-12-21.md (section 3), once, with fixed seeds.

  python -I make.py --root=<study dir> --pack=<own-microphone readers> --split=<split.json> --pitch=<dev/conf pitches> --probe=<deep voices list> \
                    --hillenbrand=<tests/dsp/data> --sim=<dir>,<dir> --out=<bench dir> [--sets=live,pitch,...]

--root holds the earlier study's dev / conf / ears / vvd streams (scripts/resonance/desktop/prep*.py) and esc/esc50.zip. A finished set (its .json exists) is
skipped. The confirmation sets are not built here: --sets=confirm:* is refused without --open-confirmation=<commit that froze network, readout and constants>.
"""
import glob, io, json, math, os, re, sys, time, zipfile
from concurrent.futures import ProcessPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from common import *
A = args(jobs="2", seed="20261221", batch="12")
sys.path[:0] = [os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "net")] + [d for d in A.get("sim", "").split(",") if d]
import praat

dev = "cuda"
P100 = lambda e: float(100 * np.dot(WEIGHTS, e))      # per-formant ln changes -> percent of the measured quantity
TEACHER = (0.15, 0.08, 0.05, 0.05)                    # what people do when they brighten: F1 most; 7.25 %


def lazy():
    """torch and the simulators only where a set is really built (worker processes import this file too)"""
    global torch, S, FM, RB
    import torch, sounds as S, formants as FM, rebuild as RB
    torch.set_num_threads(2)


def read48(f, a=0.0, b=None):
    from scipy.signal import resample_poly
    y = np.fromfile(f, "<f4", count=-1 if b is None else int((b - a) * 48000), offset=int(a * 48000) * 4)
    return resample_poly(y.astype(np.float64), 1, 3).astype(np.float32)


nz = lambda y, lv=0.05: (y * lv / (np.sqrt(np.mean(np.square(y, dtype=float))) + 1e-9)).astype(np.float32)
T_ = lambda y: torch.from_numpy(np.asarray(y, np.float32)).to(dev)


class Writer:
    def __init__(w, name):
        w.name, w.base = name, f"{A['out']}/{name}"
        w.rows, w.at, w.g, w.jobs, w.keys = [], 0, 0, {}, []
        w.f = open(w.base + ".i16.part", "wb")

    def clean(w, key, x):
        """the undamaged sound behind one or more rows: its pitch and voice are measured once"""
        if key not in w.jobs:
            w.jobs[key] = pool.submit(praat.track, np.asarray(x[:len(x) // HOP * HOP], np.float32))
        return key

    def add(w, x, key, id, cond="clean", group=None, seen=0, steps=((0, 0.0),), kind=None, ref=None, ref_from_s=1.0, extra=None, **who):
        n = len(x) // HOP * HOP
        y = np.clip(np.nan_to_num(np.asarray(x[:n], np.float32)), -1, 1)
        (np.round(y * 32767)).astype("<i2").tofile(w.f)
        w.rows.append(dict(id=id, set=w.name, speaker=who.get("speaker"), voice=who.get("voice"), sex=who["sex"], grp=who.get("grp"), cond=cond, group=group, seen=seen, start=w.at, n=n, gstart=w.g,
                           steps=[[round(float(a), 3), round(float(p), 3)] for a, p in steps], kind=kind, ref=ref, ref_from_s=ref_from_s, extra=extra or {}))
        w.at += n; w.g += n // HOP; w.keys.append(key)

    def done(w):
        w.f.close()
        with open(w.base + ".voice.u8", "wb") as fv, open(w.base + ".f0.f16", "wb") as fp:
            for r, k in zip(w.rows, w.keys):
                T = r["n"] // HOP
                v, f = (np.ones(T, np.uint8), np.zeros(T, np.float16)) if k is None else w.jobs[k].result()
                np.pad(v, (0, max(0, T - len(v))))[:T].tofile(fv)
                np.pad(f, (0, max(0, T - len(f))))[:T].astype(np.float16).tofile(fp)
        os.replace(w.base + ".i16.part", w.base + ".i16")
        json.dump(w.rows, open(w.base + ".json.part", "w"))
        os.replace(w.base + ".json.part", w.base + ".json")
        print(f"{w.name}: {len(w.rows)} streams, {w.at / SR / 3600:.2f} h", flush=True)


# ---- voices ---------------------------------------------------------------------------------------------------------------------
BAND = lambda f, x: "deep" if x == "M" and f < 98 else "men" if x == "M" and 100 <= f < 150 else "women" if x == "F" and 165 <= f < 210 else "high" if x == "F" and f >= 215 else None


class Voices:
    def __init__(v):
        J = lambda f: json.load(open(f))
        v.root = A["root"]
        v.L = {r["id"]: r for s in ("dev", "conf") for r in J(f"{v.root}/{s}/{s}.json") if r["var"] == "L"}
        v.f0 = {i: f for i, _, f in J(A["pitch"])}
        v.lib, v.more = J(v.root + "/train.json"), J(A["pack"] + "/more.json")
        v.split = J(A["split"])
        v.mm = {}

    def devconf(v, id):
        r = v.L[id]
        f = float(v.f0[id])
        return dict(voice=id[:-2], speaker=id[:-2], sex=r["sex"], f0=f, grp=BAND(f, r["sex"]), src="devconf", get=lambda a=0.0, b=None: nz(read48(r["file"], a, b)))

    def pack(v, i):
        n = len(v.lib)
        q = v.lib[i] if i < n else v.more[i - n]
        name = "train.i16.npy" if i < n else q["file"]
        if name not in v.mm:
            v.mm[name] = np.load(f"{v.root}/{name}", mmap_mode="r") if i < n else np.memmap(f"{A['pack']}/{name}", np.int16, "r")
        X, st = (v.mm[name][q["row"]], 0) if i < n else (v.mm[name], q["start"])
        f = float(q.get("f0") or 0)
        return dict(voice=f"r{i}", speaker=f"r{i}", sex=q["sex"], f0=f, grp=BAND(f, q["sex"]), src="libri" if i < n else q["src"], dur=q["n"] / SR,
                    get=lambda a=0.0, b=None: nz(np.asarray(X[st + int(a * SR):st + (q["n"] if b is None else min(q["n"], int(b * SR)))], np.float32) / 32767))

    def pick(v, grp, n, seed, skip=()):
        ids = sorted(i for i in v.L if BAND(float(v.f0[i]), v.L[i]["sex"]) == grp and i[:-2] not in skip)
        rg = np.random.default_rng([int(A["seed"]), seed, ["deep", "men", "women", "high"].index(grp)])
        assert len(ids) >= n, (grp, len(ids))
        return [v.devconf(ids[k]) for k in sorted(rg.permutation(len(ids))[:n])]

    def live(v):
        """48 voices: 6 dev / conf + 6 held-out own-microphone readers per group"""
        return [dict(q, k=k) for g in ("deep", "men", "women", "high") for k, q in enumerate(x for p in zip(v.pick(g, 6, 1), (v.pack(i) for i in v.split["live"][g])) for x in p)]

    def probe(v):
        """the diagnosis's 34 voices: 10 men, 10 women (dev), 14 deep"""
        ids = [r["id"] for x in "MF" for r in [q for q in v.L.values() if q["id"].startswith("dev") and q["sex"] == x][:10]]
        o = [dict(v.devconf(i), grp="men" if v.L[i]["sex"] == "M" else "women", at=5.0) for i in ids]
        for r in json.load(open(A["probe"])):
            if r["kind"] == "clean":
                o.append(dict(voice="deep-" + r["speaker"], speaker=r["speaker"], sex="M", grp="deep", f0=0.0, at=2.0, get=lambda a=0.0, b=None, f=r["file"]: nz(read48(f, a, b))))
        for q in o:
            q["x"] = q["get"](q["at"], q["at"] + 10)
        for q, f in zip(o, pool.map(praat.median_pitch, [q["x"] for q in o])):
            q["f0"] = f
        return o


who = lambda q: {k: q.get(k) for k in ("voice", "speaker", "sex", "grp")}
LOUD = lambda q: 0.0 if q["grp"] == "deep" else 3.0 if q["sex"] == "M" else 5.0      # dB the voice is louder than the deep ones, as the damaged test lists


def exchange(x, e, f0):
    """x (N,) of one person, e = wanted ln change of each formant, one row per variant (M, 4) -> (M, N)"""
    t = T_(x)[None]
    F, Bw, ok = FM.best(t)[:3]
    F, Bw = FM.smooth(F, ok, 3), FM.smooth(Bw, ok, 5)
    e = torch.tensor(np.atleast_2d(e), dtype=torch.float32, device=dev)
    ask = FM.ask_for(e, torch.full((len(e),), float(f0), device=dev))
    return torch.cat([FM.exchange(t, F, Bw, ask[k:k + 1]) for k in range(len(e))]).cpu().numpy()


def join(parts):
    """states one after the other, 5 ms fades"""
    r = np.linspace(0, 1, 80, dtype=np.float32)
    out = []
    for p in parts:
        p = nz(p).copy(); p[:80] *= r; p[-80:] *= r[::-1]; out.append(p)
    return np.concatenate(out)


def program(q, x, plan):
    """x of one voice cut into len(plan) states; plan entries: ("all", percent) | ("teacher", sign) | ("pitch", semitones) -> sound, steps, pitch factor per state"""
    n = len(x) // len(plan)
    fut, out, steps, fac = {}, [None] * len(plan), [], []
    for k, (kind, v) in enumerate(plan):
        z = x[k * n:(k + 1) * n]
        if kind == "teacher":
            fut[k] = pool.submit(praat.change, z)
        else:
            fut[k] = pool.submit(praat.change, z, math.exp(v / 100) if kind == "all" else 1.0, v if kind == "pitch" and v else None)
        steps.append((k * n / SR, v if kind == "all" else v * P100(TEACHER) if kind == "teacher" else 0.0))
        fac.append(2 ** (v / 12) if kind == "pitch" else 1.0)
    for k, (kind, v) in enumerate(plan):
        z = fut[k].result()
        out[k] = exchange(nz(z), [v * e for e in np.array(TEACHER)], q["f0"])[0] if kind == "teacher" else z
    return join(out), steps, fac


def pitches(q, fac, n):
    """(steps,) the voice's median pitch at every step of a program"""
    T = n // HOP
    return np.repeat(np.array(fac) * q["f0"], int(np.ceil(T / len(fac))))[:T].astype(np.float32)


def conditions(w, name, items, seed, conds):
    """items: (who, id, sound, key, steps, f0 per step, kind, ref); every condition of the live set over all of them"""
    B = int(A["batch"])
    for c in conds:
        for a in range(0, len(items), B):
            it = items[a:a + B]
            x, f = T_(np.stack([i["x"] for i in it])), T_(np.stack([i["f0"] for i in it]))
            with torch.no_grad():
                y = S.condition(x, c, f, seed, torch.tensor([LOUD(i["q"]) for i in it]), a, A["out"]).cpu().numpy()
            for i, z in zip(it, y):
                w.add(z, i["key"], f"{i['id']}~{c}", c, GROUP_OF.get(c), int(c in SEEN), i["steps"], i.get("kind"), i.get("ref"), extra=i.get("extra"), **who(i["q"]))
        torch.cuda.empty_cache()


# ---- the sets -------------------------------------------------------------------------------------------------------------------
def ref_of(q):
    return f"steady/{q['voice']}-L" if q["src"] == "devconf" else f"clean/{q['voice']}"


def make_clean(V):
    """long unchanged readings of the held-out readers: the clean place of the live and calibration voices, and the place scale"""
    w = Writer("clean")
    for part, ids in (("live", [i for g in V.split["live"].values() for i in g]), ("cal", [i for g in V.split["cal"].values() for i in g])):
        a = 40.0 if part == "live" else 24.0      # what the programs do not use
        for i in ids:
            q = V.pack(i); x = q["get"](a, min(q["dur"], a + 60)); x = nz(x[:len(x) // HOP * HOP])
            w.add(x, w.clean(q["voice"], x), q["voice"], kind=part, extra=dict(src=q["src"], f0=q["f0"]), **who(q))
    w.done()


def make_steady(V):
    w = Writer("steady")
    for s in ("dev", "conf"):
        for r in json.load(open(f"{V.root}/{s}/{s}.json")):
            if r["var"] not in ("L", "U6", "D6", "U12", "D12"):
                continue
            x = read48(r["file"])
            p = dict(L=0, U6=100 * math.log(1.06), D6=-100 * math.log(1.06), U12=100 * math.log(1.12), D12=-100 * math.log(1.12))[r["var"]]
            w.add(x, w.clean(r["id"], x), r["id"], kind=r["var"], steps=((0, 0),) if r["var"] == "L" else ((0, 0), (24, p)), voice=f"{s}{r['speaker']}", speaker=f"{s}{r['speaker']}", sex=r["sex"], grp=s, ref=f"steady/{s}{r['speaker']}-L")
    w.done()


def live_items(V):
    out = []
    for j, q in enumerate(V.live()):
        k = q["k"]; rg = np.random.default_rng([int(A["seed"]), 7, j])
        a, b = [(5, 12), (8, 8), (12, 5)][(k // 2) % 3]
        plan = [("all", 0), ("all", a), ("all", -b), ("teacher", (1, -1)[(k // 2 + k) % 2]), ("pitch", (4, 8)[(k // 2 + k // 6) % 2] * (1 if q["sex"] == "M" else -1))]
        plan = [plan[i] for i in rg.permutation(5)]
        x, steps, fac = program(q, q["get"](0, 40), plan)
        out.append(dict(q=q, id=q["voice"], x=x, steps=steps, f0=pitches(q, fac, len(x)), ref=ref_of(q), extra=dict(plan=plan)))
    return out


def make_live(V):
    w = Writer("live"); items = live_items(V)
    for i in items: i["key"] = w.clean(i["id"], i["x"])
    conditions(w, "live", items, 5, CONDS)
    w.done()


def make_pitch(V):
    w = Writer("pitch"); items = []
    for q in [q for g in ("deep", "men", "women", "high") for q in V.pick(g, 6, 2)]:
        x = q["get"](10, 22)
        for hz, f in [(hz, pool.submit(praat.change, x, 1.0, None, hz)) for hz in (100, 140, 190, 230)]:
            y = nz(f.result()); i = f"{q['voice']}-{hz}"
            items.append(dict(q=q, id=i, x=y, steps=((0, 0),), f0=np.full(len(y) // HOP, hz, np.float32), key=w.clean(i, y), kind=hz, ref=ref_of(q)))
    conditions(w, "pitch", items, 11, ("clean", "light12", "light6", "light0", "webcam", "codec"))
    w.done()


def make_switches(V):
    """two voices of one person in turn, 5 s each. low = 100 Hz, high = 210 Hz; formants -6 / +6 %"""
    w = Writer("switches")
    for j, q in enumerate(V.pick(g, 3, 3)[i] for g in ("deep", "men", "women", "high") for i in range(3)):
        x = q["get"](0, 40); n = 5 * SR; own = q["f0"]
        for kind, (ha, fa), (hb, fb) in (("same", (100, -6), (210, 6)), ("pitch", (100, 0), (210, 0)), ("formants", (0, -6), (0, 6)), ("opposite", (100, 6), (210, -6)), ("light", (100, -6), (210, 6))):
            f = [pool.submit(praat.change, x[k * n:(k + 1) * n], math.exp((fa, fb)[k % 2] / 100), None, (ha, hb)[k % 2] or None) for k in range(8)]
            y = join([z.result() for z in f]); key = w.clean(f"{q['voice']}-{kind}", y); st = [(5 * k, (fa, fb)[k % 2]) for k in range(8)]
            if kind == "light":
                P = [nz(z.result()) for z in f]; g = torch.Generator(dev).manual_seed(j)
                P = [S.unit(S.shelf(T_(p)[None], torch.tensor([210.0], device=dev), 18.0))[0].cpu().numpy() if k % 2 else p for k, p in enumerate(P)]
                y = S.unit(S.noise(T_(join(P))[None], 15, 50, 8000, gen=g))[0].cpu().numpy()
            w.add(y, key, f"{q['voice']}-{kind}", cond="light" if kind == "light" else "clean", kind=kind, steps=st, ref=ref_of(q), extra=dict(f0=own), **who(q))
    w.done()


def make_light(V):
    """light voices built two unrelated ways, the upper part 12, 6, 0, -6 dB over the room noise, unchanged and +/-8 %"""
    w = Writer("light"); D = 8 * SR; mv = (0.0, 8.0, -8.0)
    for j, q in enumerate(q for g in ("deep", "men", "women", "high") for q in V.pick(g, 8, 4)):
        x = q["get"](30, 38); k = j % 8; g = torch.Generator(dev).manual_seed(100 + j)
        f = [pool.submit(praat.change, x, math.exp(m / 100)) for m in mv]
        X = S.unit(T_(np.stack([nz(z.result()) for z in f])))
        f0 = torch.full((3,), q["f0"], device=dev)
        keys = [w.clean(f"{q['voice']}-A{m:+.0f}", z) for m, z in zip(mv, X.cpu().numpy())]
        down, part = (18.0, 24.0)[k % 2], (1.5, 2.5, 3.5)[k % 3]
        a = S.shelf(X, f0, down, part); R = {"A": a, "A+air": S.air(a, S.above(f0, part, 0.06, S.spectrum(X).shape[2], dev), 0.0, g)}
        M = RB.Model(x, praat.pitch10(x)); fc = (600.0, 1000.0)[(k // 2) % 2]
        B = [M.speak(m / 100) for m in mv]; kb = [w.clean(f"{q['voice']}-B{m:+.0f}", z) for m, z in zip(mv, B)]
        for m, z, key in zip(mv, B, kb):
            w.add(nz(z), key, f"{q['voice']}-B{m:+.0f}~plain", cond="plain", kind="B", steps=((0, m),), ref=f"light/{q['voice']}-B+0~plain", ref_from_s=0.5, extra=dict(fc=fc), **who(q))
        B = S.unit(T_(np.stack(B))); fr = S.freqs(dev).clamp(min=30); Z = S.spectrum(B); n = B.shape[1]
        z = S.spectrum(torch.randn(1, n, device=dev, generator=g))[0]; up = torch.sigmoid(torch.log(fr / fc) / 0.1)
        hi = S.back(torch.stack([M.breath(m / 100, 1024, 256, z) for m in mv]) * up[None, :, None], n)
        lo = S.back(Z * S.db(-24 * torch.log2((fr / fc).clamp(min=1)))[None, :, None], n)
        R["B"] = lo + hi * torch.sqrt(S.bandpower(B, 800, 5000) / S.bandpower(hi, 800, 5000)) * S.db(-20.0)
        for kind, y in R.items():
            for snr in (12, 6, 0, -6):
                Y = S.unit(S.noise(y, snr, gen=g)).cpu().numpy()
                for m, z_, key in zip(mv, Y, kb if kind == "B" else keys):
                    w.add(z_, key, f"{q['voice']}-{kind}{m:+.0f}~{snr}", cond=f"light{snr}", kind=kind, steps=((0, m),), ref=f"light/{q['voice']}-B+0~plain" if kind == "B" else ref_of(q), ref_from_s=0.5 if kind == "B" else 1.0,
                          extra=dict(fc=fc) if kind == "B" else dict(down=down, partials=part), **who(q))
    w.done()


def make_start(V):
    """the first seconds: four starting places per live voice, each at the start of a stretch of speech"""
    w = Writer("start"); L = V.live(); X = [q["get"](0, 40) for q in L]
    for j, (q, x, (v, _)) in enumerate(zip(L, X, pool.map(praat.track, X))):
        on = [i for i in range(15, len(v) - 360) if v[i] and not v[i - 1]]
        rg = np.random.default_rng([int(A["seed"]), 13, j])
        on = [on[k] for k in sorted(rg.permutation(len(on))[:4])]
        for k, i in enumerate(on):
            a = max(0, i * HOP - 1600)
            y = x[a:a + 7 * SR]
            key = w.clean(f"{q['voice']}-{k}", y)
            g = torch.Generator(dev).manual_seed(1000 + 10 * j + k)
            for c, z in (("clean", nz(y)), ("room", S.unit(S.noise(T_(y)[None], 10, 50, 8000, gen=g))[0].cpu().numpy())):
                w.add(z, key, f"{q['voice']}-{k}~{c}", c, "everyday", ref=ref_of(q), **who(q))
    w.done()


def make_pairs(V):
    """two readings of 5 s on one microphone, with a 5 % step between them and without"""
    w = Writer("pairs"); items = []
    for j, q in enumerate(V.live()):
        x = q["get"](20, 30); s = (5.0, -5.0)[j % 2]; n = 5 * SR
        a, b, c = (pool.submit(praat.change, z, math.exp(p / 100)) for z, p in ((x[:n], 0), (x[n:], 0), (x[n:], s)))
        for k, y, p in (("same", join([a.result(), b.result()]), 0.0), ("step", join([a.result(), c.result()]), s)):
            i = f"{q['voice']}-{k}"
            items.append(dict(q=q, id=i, x=y, steps=((0, 0), (5, p)), f0=np.full(len(y) // HOP, q["f0"], np.float32), key=w.clean(i, y), kind=k, ref=ref_of(q)))
    conditions(w, "pairs", items, 17, GROUPS["everyday"])
    w.done()


SINGLE = [("base", (0, 0, 0, 0))] + [(f"F{k + 1}{'+' if s > 0 else '-'}", tuple(s * 0.08 if i == k else 0 for i in range(4))) for k in range(4) for s in (1, -1)]


def make_moves(V):
    """each formant alone and all four, on real voices (the mover) and on rebuilt speech (exact)"""
    w = Writer("moves")
    for q in V.probe():
        x = q["x"]; Y = exchange(x, [e for _, e in SINGLE[1:]], q["f0"]); key = w.clean(q["voice"], x)
        for (n, e), y in zip(SINGLE, [x, *Y]):
            w.add(nz(y), key, f"{q['voice']}-{n}", kind="voice", steps=((0, P100(e)),), ref=f"moves/{q['voice']}-base", ref_from_s=0.5, extra=dict(move=n), **who(q))
        for p, f in [(p, pool.submit(praat.change, x, math.exp(p / 100))) for p in (0, 6, -6, 8, -8, 12, -12)]:
            w.add(nz(f.result()), key, f"{q['voice']}-all{p:+d}", kind="praat", steps=((0, p),), ref=f"moves/{q['voice']}-all+0", ref_from_s=0.5, extra=dict(move="all"), **who(q))
    for q in [q for g in ("deep", "men", "women", "high") for q in V.pick(g, 4, 5)]:
        x = q["get"](50, 60); M = RB.Model(x, praat.pitch10(x)); key = None
        for n, e in SINGLE + [("all+8", 0.08), ("all-8", -0.08)]:
            y = M.speak(np.array(e) if n[:3] != "all" else e); key = key or w.clean(q["voice"] + "-twin", y)
            y = nz(y) + 1.5e-5 * np.random.default_rng(3).normal(size=len(y)).astype(np.float32)
            w.add(y, key, f"{q['voice']}-twin-{n}", kind="twin", steps=((0, P100(e) if n[:3] != "all" else 100 * e),), ref=f"moves/{q['voice']}-twin-base", ref_from_s=0.5, extra=dict(move="all" if n[:3] == "all" else n), **who(q))
    w.done()


def make_source(V):
    """changes that are not formants: nothing may move"""
    w = Writer("source")
    for j, q in enumerate(V.probe()):
        x = q["x"]
        t = T_(x)[None]
        f0 = torch.tensor([q["f0"]], device=dev)
        g = torch.Generator(dev).manual_seed(j)
        Y = {"base": x}
        key = w.clean(q["voice"], x)
        keys = {}
        v, tr = praat.track(x)
        f_ = torch.from_numpy(np.interp(np.arange(len(tr)), np.flatnonzero(tr > 0), tr[tr > 0]).astype(np.float32))[None].to(dev)
        for d in (6, -6, 9): Y[f"tilt{d:+d}"] = S.tilt(t, float(d), torch.tensor([100.0], device=dev))
        X = S.spectrum(t); fr = S.freqs(dev)[None, :, None]; F = S.frames(f_, X.shape[2])[:, None]
        Y["H1+12"] = S.back(X * S.db(12 * (1.5 - (fr - F).abs() / (0.45 * F)).clamp(0, 1)), len(x)); f = S.freqs(dev)
        # white noise through the voice's envelope, 6 dB per octave flatter than the voice: 3 dB under it
        Z = S.spectrum(torch.randn(t.shape, device=dev, generator=g)) * torch.exp(S.envelope(X, 1024, 18)) * S.db(6 * torch.log2(f.clamp(300, 3000) / 1000))[None, :, None]
        n = S.back(Z, len(x)); Y["air3"] = t + S.unit(n) / 0.05 * t.pow(2).mean().sqrt() * S.db(-3.0)
        for st in ("doubled", "fry"): Y[f"creak-{st}"] = S.creak(t, 40 + j, st)
        P = {"psola": dict(), "pitch+4": dict(semitones=4), "pitch-4": dict(semitones=-4), "tempo+15": dict(duration=1 / 1.15), "tempo-15": dict(duration=1 / 0.85)}
        P |= {f"pitch{h}": dict(hz=h) for h in ((70, 140) if q["sex"] == "M" else (150, 270))}
        for k, r in [(k, pool.submit(praat.change, x, **a)) for k, a in P.items()]:
            Y[k] = r.result(); keys[k] = w.clean(f"{q['voice']}-{k}", Y[k])
        for k in ("psola", "tempo+15", "tempo-15"):
            y = T_(nz(Y[k]))[None]; Y[f"light6-{k}"] = S.noise(S.shelf(y, f0, 18.0), 6, gen=g); keys[f"light6-{k}"] = keys[k]
        for k, y in Y.items():
            y = nz(y if isinstance(y, np.ndarray) else y[0].cpu().numpy())
            w.add(y, keys.get(k, key), f"{q['voice']}-{k}", kind=k, cond="light6" if k.startswith("light6") else "clean", ref_from_s=0.5, ref=f"source/{q['voice']}-" + ("light6-psola" if k.startswith("light6") else "psola" if k in P else "base"), **who(q))
        w.add(nz(x, 0.005), key, f"{q['voice']}-level-20", kind="level-20", ref=f"source/{q['voice']}-base", ref_from_s=0.5, **who(q))
    w.done()


def make_mics(V):
    """six made-up microphone curves at 50, 20 and 10 dB, each with every formant moved alone"""
    w = Writer("mics"); g = torch.Generator(dev).manual_seed(5); n = 6 * SR
    f = torch.fft.rfftfreq(n, 1 / SR).to(dev).clamp(min=60)
    z = torch.fft.irfft(torch.fft.rfft(torch.randn(1, n, device=dev, generator=g)) / f ** 0.5, n)
    z = z / z.std()
    for q in V.probe():
        x = q["x"][:n]
        X = T_(np.stack([nz(y) for y in (x, *exchange(x, [e for _, e in SINGLE[1:]], q["f0"]))]))
        key = w.clean(q["voice"], x)
        for snr in (50, 20, 10):
            for m, c in S.MICS.items():
                Y = S.unit(S.through(X + z * 0.05 * S.db(-float(snr)), c)).cpu().numpy()
                for (k, e), y in zip(SINGLE, Y):
                    w.add(y, key, f"{q['voice']}-{m}-{snr}-{k}", cond=f"{m} {snr}", kind=m, steps=((0, P100(e)),), ref=f"mics/{q['voice']}-flat-50-base", ref_from_s=0.5, extra=dict(move=k, snr=snr), **who(q))
    w.done()


DAMAGE = [("webcam05", "webcam", 0.5), ("webcam", "webcam", 1.0), ("webcam15", "webcam", 1.5)] + [(k, k, 1.0) for k in ("wiener", "rnn", "gate", "lowcut", "agc", "codec", "mix")] + [("real-" + k, k, None) for k in ("rnnoise", "webrtc", "afftdn", "dfn3")]


def make_damage(V):
    w = Writer("damage")
    Q = V.probe()
    mv = (0, 8, -8)
    loud = torch.tensor([LOUD(q) for q in Q])
    f = {(j, m): pool.submit(praat.change, q["x"], math.exp(m / 100)) for j, q in enumerate(Q) for m in mv}
    X = {m: np.stack([nz(f[(j, m)].result()) for j in range(len(Q))]) for m in mv}
    keys = {(j, m): w.clean(f"{q['voice']}{m:+d}", X[m][j]) for j, q in enumerate(Q) for m in mv}
    for s, (name, kind, st) in enumerate([("clean", None, 0)] + DAMAGE):
        for m in mv:
            y = X[m]
            if kind:
                with torch.no_grad():      # the same draw for the three versions of a voice: one microphone
                    t = T_(X[m])
                    y = S.unit(S.damage(t, kind, st, 300 + s, loud) if st else torch.cat([S.suppressor(t[a:a + 17], kind, 300 + s, loud[a:a + 17], a, A["out"]) for a in (0, 17)])).cpu().numpy()
            for j, q in enumerate(Q):
                w.add(y[j], keys[(j, m)], f"{q['voice']}{m:+d}~{name}", cond=name, group="damage" if kind else "everyday", seen=int(kind in ("wiener", "rnn", "gate", "lowcut", "agc", "codec")), kind=name, steps=((0, m),), ref=f"damage/{q['voice']}+0~clean", ref_from_s=0.5, **who(q))
        torch.cuda.empty_cache()
    w.done()


def make_background(V):
    """the user stops for 6 s; something else is heard. And: only the background between words changes / only the voice does (the earlier study's gap and vox)"""
    import soundfile as sf
    from scipy.signal import resample_poly
    w = Writer("background")
    rg = np.random.default_rng([int(A["seed"]), 19])
    L = [V.devconf(i) for i in V.L if i.startswith("dev")]
    zf = zipfile.ZipFile(V.root + "/esc/esc50.zip")
    es = [f for f in sorted(zf.namelist()) if f.endswith(".wav") and os.path.basename(f)[0] in "1234"]; X = [q["get"](0, 40) for q in L]
    for j, (q, x) in enumerate(zip(L, X)):
        o = nz(X[(j + 5) % len(L)][20 * SR:26 * SR]); G = []
        for k in range(3):
            name = es[rg.integers(len(es))]
            e, sr = sf.read(io.BytesIO(zf.read(name)))
            e = e if e.ndim == 1 else e[:, 0]
            g = math.gcd(sr, SR)
            G.append((f"esc{k}", nz(np.resize(resample_poly(e, SR // g, sr // g), 6 * SR)) * 10 ** (-12 / 20), "esc", os.path.basename(name)))
        G += [("voice-12", o * 10 ** (-12 / 20), "voice", None), ("voice-6", o * 10 ** (-6 / 20), "voice-6", None)]
        c = np.concatenate([x[:10 * SR], np.zeros(6 * SR, np.float32), x[10 * SR:14 * SR]]); key = w.clean(q["voice"], c)
        for n, g, kind, file in G:
            y = c.copy()
            y[10 * SR:16 * SR] = g
            w.add(y, key, f"{q['voice']}-{n}", kind=kind, ref=ref_of(q), extra=dict(file=file, off=10.0, on=16.0), **who(q))
    w.done()


def make_gap(V):
    w = Writer("gap")
    for s in ("gap", "vox"):
        for r in json.load(open(f"{V.root}/{s}/{s}.json")):
            x = read48(r["file"])
            w.add(x, w.clean(r["id"], x), r["id"], kind=s, steps=((0, 0), (24, 0 if s == "gap" else (1 if r["var"] == "U12" else -1) * 100 * math.log(1.12))), voice=f"dev{r['speaker']}", speaker=r["speaker"], sex=r["sex"], grp="dev", extra=dict(sign=1 if r["var"] == "U12" else -1))
    w.done()


def make_ears(V):
    """EARS (evaluation only): the same passage in a normal, high, low and loud voice; change measured on the formants, without the error high pitch causes"""
    w = Writer("ears"); E = json.load(open(V.root + "/ears/ref_cal.json")); art = json.load(open(A["artefact"]))
    for r in json.load(open(V.root + "/ears/ears.json")):
        p, k = r["speaker"], r["var"]
        if k not in ("R", "H", "L", "O"): continue
        x = read48(r["file"]); m = None
        if k != "R":
            f = np.array(E[p][k]["f"])
            a = np.array(art[p][k][:4]) if k in "HL" else np.zeros(4)
            m = dict(measured=float((f - a) @ np.array(WEIGHTS)), raw=float(f @ np.array(WEIGHTS)), old=float(np.mean(f[:3])))
        w.add(x, w.clean(r["id"], x), r["id"], kind=k, voice=p, speaker=p, sex=r["sex"], grp="ears", extra=m)
    w.done()


def make_teachers(V):
    """three voice teachers (evaluation only): pitch x resonance x weight"""
    w = Writer("teachers")
    for r in json.load(open(V.root + "/vvd/vvd.json")):
        if "step" in r["var"]: continue
        x = read48(r["file"])
        w.add(x, w.clean(r["id"], x), r["id"], kind=r["var"], voice=r["speaker"], speaker=r["speaker"], sex="F", grp="teachers")
    F = [[n, "-".join(a), "-".join(b), float(np.dot(WEIGHTS, [float(v) for v in d[:4]])), float(np.mean([float(v) for v in d[:3]]))] for n, a, b, d in json.load(open(V.root + "/vvd/formants.json"))]
    w.rows[0]["extra"]["pairs"] = F
    w.done()


def make_place(V):
    """Hillenbrand et al.: 45 men, 48 women, 12 vowels, hand-measured F1-F4"""
    import soundfile as sf
    from scipy.signal import resample_poly
    w = Writer("place"); D = A["hillenbrand"]; M = {}
    for l in open(D + "/vowdata.dat", errors="ignore"):
        p = l.split()
        if len(p) > 7 and re.match(r"^[mw]\d\d[a-z]{2}", p[0]): M[p[0][:5]] = [float(v) for v in p[3:7]]
    for f in sorted(glob.glob(D + "/men/*.wav") + glob.glob(D + "/women/*.wav")):
        b = os.path.basename(f)[:5]
        if b not in M or min(M[b]) <= 0: continue
        x, sr = sf.read(f)
        x = resample_poly(x, SR, sr) if sr != SR else x
        x = np.concatenate([np.zeros(SR // 4), nz(x)[:SR], np.zeros(SR // 4)])
        x = np.pad(x, (0, SR * 3 // 2 + HOP - len(x))) + 1e-4 * np.random.default_rng(0).normal(size=SR * 3 // 2 + HOP)      # as the diagnosis read them
        w.add(x, None, b, kind=b[3:5], voice=b[:3], speaker=b[:3], sex="F" if b[0] == "w" else "M", grp="hillenbrand", extra=dict(measured=100 * float(np.log(M[b]) @ np.array(WEIGHTS)), old=100 * float(np.mean(np.log(M[b][:3])))))
    w.done()


def make_cal(V):
    """136 held-out readers, 24 s each: three states of the live program, one condition each (everyday, voice, light by the shelf, TRAINED damage). Sets the constants of the stated error"""
    import cheapmic, suppress as SP
    w = Writer("cal"); rg = np.random.default_rng([int(A["seed"]), 23]); items = []
    for j, i in enumerate(i for g in V.split["cal"].values() for i in g):
        q = V.pack(i)
        a, b = [(5, 12), (8, 8), (12, 5)][j % 3]
        q["f0"] = q["f0"] or praat.median_pitch(q["get"](0, 24))
        q["grp"] = q["grp"] or ("men" if q["sex"] == "M" else "women")
        full = [("all", 0), ("all", a), ("all", -b), ("teacher", (1, -1)[j % 2]), ("pitch", (4, 8)[j // 2 % 2] * (1 if q["sex"] == "M" else -1))]
        plan = [full[k] for k in rg.permutation(5)[:3]]
        x, steps, fac = program(q, q["get"](0, 24), plan)
        items.append(dict(q=q, id=q["voice"], x=x, steps=steps, f0=pitches(q, fac, len(x)), ref=f"clean/{q['voice']}", key=w.clean(q["voice"], x), extra=dict(plan=plan)))
    order = rg.permutation(len(items)); pools = [GROUPS["everyday"], GROUPS["voice"], ("trained",), GROUPS["light"]]
    for n, j in enumerate(order):
        i = items[j]
        g = ("everyday", "voice", "damage", "light")[n % 4]
        c = pools[n % 4][(n // 4) % len(pools[n % 4])]
        x, f = T_(i["x"])[None], T_(i["f0"])[None]
        with torch.no_grad():
            if c == "trained":
                P, kinds = cheapmic.draw_train(1, float(rg.uniform(0.3, 1.4)), 900 + n)
                y = SP.damage_batch(x, SR, params=P, seed=900 + n)
                c = "trained:" + kinds[0]
                y = S.unit(y if torch.isfinite(y).all() and y.abs().max() > 1e-6 else x)
            else: y = S.condition(x, c, f, 900 + n, torch.tensor([LOUD(i["q"])]), 0, A["out"])
        w.add(y[0].cpu().numpy(), i["key"], f"{i['id']}~{c}", c, g, 1, i["steps"], None, i["ref"], extra=i["extra"], **who(i["q"]))
    w.done()


SETS = dict(steady=make_steady, clean=make_clean, live=make_live, cal=make_cal, background=make_background, switches=make_switches, pitch=make_pitch, light=make_light, start=make_start, pairs=make_pairs, moves=make_moves,
            source=make_source, damage=make_damage, mics=make_mics, ears=make_ears, teachers=make_teachers, place=make_place, gap=make_gap)
if __name__ == "__main__":
    idle(); os.makedirs(A["out"], exist_ok=True)
    want = A["sets"].split(",") if A.get("sets") else list(SETS)
    if any(s.startswith("confirm") for s in want) and "open_confirmation" not in A:
        sys.exit("the confirmation sets stay closed until network, readout and constants are frozen: --open-confirmation=<commit>")
    lazy()
    with ProcessPoolExecutor(int(A["jobs"]), initializer=praat.start) as pool:
        V = Voices()
        for s in want:
            if os.path.exists(f"{A['out']}/{s}.json"): print(s, "exists"); continue
            t0 = time.time()
            torch.manual_seed(int(A["seed"]))
            SETS[s](V)
            print(f"  {s} took {time.time() - t0:.0f} s, GPU peak {torch.cuda.max_memory_allocated() / 1e9:.1f} GB", flush=True)
