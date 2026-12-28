"""came-make.py -- takes for measurements/training-came-along-2026-12-27.md: ten of a person, each in every condition, so that any five can be the usual sayings and the others the tries.

  python -I came-make.py --data=<study folder> --out=<dir> --sets=home.choice,home.check,sitting,ears,avid,singers [--few] [--numbers=<json: "home.choice cdeep0" -> upload numbers of its takes>]
  python -I came-make.py ... --sets=sides.choice,sides.check,sides.used.0,..,sides.used.3      the addition of 2026-12-28 (used: the confirming people, with --people and --open as below)
  python -I came-make.py ... --sets=confirm.0,confirm.1,confirm.2,confirm.3 --people=<json: list -> {id: clips}> --open=<commit that froze everything> [--numbers=<json: start in the pack -> upload numbers of its clips>]

-> as make.py, for heard.mjs. A stream = one take as it is (k: lead), then the takes (k: ten) with their clip and, where known, their place in the order they were made (at)."""
import csv, glob, importlib.util, json, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
def module(name, f): spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, f)); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m); return m
K = module("take_make", "make.py")
import numpy as np
from scipy.signal import resample_poly
arg, D, SR, FEW, crc, draw, take, level, praat, world, trim = K.arg, K.D, K.SR, K.FEW, K.crc, K.draw, K.take, K.level, K.praat, K.world, K.trim
NUM = json.load(open(arg["numbers"])) if "numbers" in arg else {}; MIN_CLIPS, WANTED, SHARDS = 11, 44, 4
same = lambda y: y


def ten(o, name, me, L, number, conditions):
    """L: the usable takes; number: their upload numbers or None; conditions: name -> (what is done to a take, what to the lead, more for the row)"""
    if len(L) < 10: print("few takes", name, len(L)); return
    k = sorted(int(i) for i in draw(name, "ten").permutation(len(L))[:10]); at = {i: sorted(number[j] for j in k).index(number[i]) for i in k} if number else {}
    for c, (f, g, more) in conditions.items(): o.put(f"{name}-{c}", [("lead", k[-1], g(L[k[-1]]), {})] + [("ten", i, f(L[i], i), dict(at=at[i]) if at else {}) for i in k], me, c, **more)
    print(".", end="", flush=True)
def everything(name):
    """section 6 of the plan"""
    P = lambda *a: (lambda y, i: praat(y, *a), same, {}); seed = lambda i, c: crc(f"{name}{i}{c}"); far = lambda y: K.distance(y, name, False); web = lambda y: level(K.MIC.heard(y, "webcam", draw(name, "webcam"))[0]); breathy, creak = K.simulated("breathy"), K.simulated("creak")
    return {"0": (lambda y, i: y, same, {}), **{f"{v:+d}": P(v) for v in (-15, -10, -5, 5, 10, 15)}, "+10w": (lambda y, i: world(y, 10), same, {}), "-10w": (lambda y, i: world(y, -10), same, {}), "+2/+8": P(8, 2), "-2/-8": P(-8, -2), "pitch+4": P(0, 4), "pitch-4": P(0, -4),
            "louder": (lambda y, i: y * K.db(10), same, {}), "breathy": (lambda y, i: breathy(y, seed(i, "breathy")), same, {}), "breathy2": (lambda y, i: K.breath(y, np.random.default_rng(seed(i, "breathy2"))), same, {}), "creaky": (lambda y, i: creak(y, seed(i, "creaky")), same, {}),
            "far": (lambda y, i: far(y), far, {}), "nearer": (lambda y, i: K.distance(y, name, True), far, {}), **{f"web{v:+d}": (lambda y, i, v=v: web(praat(y, v) if v else y), web, {}) for v in (0, 10, -10)}}


def sides(name):
    """section 15 of the addition: voices of another kind, for either side of a comparison"""
    E = everything(name); light = K.simulated("light6"); sex = {"w": "F", "m": "M"}.get(name[0]) or SEX[name]; to = draw(name, "height").uniform(*((230, 320) if sex == "F" else (200, 280))); g = lambda i, c: np.random.default_rng(crc(f"{name}{i}{c}")); mine = lambda f: (lambda y, i: level(f(y, i)), same, {})
    def high(y): p = K.PS.praat(y)[1]; return level(K.PS.world(y, to / np.median(p[p > 0]))[0][:len(y)])
    return {c: E[c] for c in ("0", "+10", "-10", "+10w", "-10w", "web+0", "web+10", "web-10", "far", "+2/+8", "-2/-8", "pitch+4")} | {f"pitch+{v}": (lambda y, i, v=v: praat(y, 0, v), same, {}) for v in (8, 12)} | {c: E[c] for c in ("breathy", "breathy2", "creaky")} | {
        "half": mine(lambda y, i: K.breath(y, g(i, "breathy2"), .5)), "light": mine(lambda y, i: light(y, crc(f"{name}{i}light"))), "lightbreathy": mine(lambda y, i: K.RS.flute(high(y), g(i, "lightbreathy")))}
SEX = {}
def s_sides(o, part):
    if part.startswith("used."): return s_confirm(o, part[5:], sides)
    for p in K.home(part): who = p["who"]["person"]; name = f"{part}-{who}"; SEX[name] = p["who"]["sex"]; ten(o, name, dict(p["who"], person=name), p["L"], None, sides(name))


def s_noise(o, part=""):
    """the choice half with a louder room under both sides: 20 and 12 dB under the voice instead of 30; noise.breath: another kind of voice in it"""
    for p in K.home("choice"):
        who = p["who"]["person"]; name = f"choice-{who}"; SEX[name] = p["who"]["sex"]; C = sides(name)
        if part: ten(o, name, dict(p["who"], person=name), p["L"], None, {f"n{under}{c}": (C[c][0], same, dict(room=-30. - under)) for under in (20, 12) for c in ("breathy2", "half", "light", "lightbreathy")}); continue
        ten(o, name, dict(p["who"], person=name), p["L"], None, {f"n{under}{v:+d}": ((lambda y, i, v=v: praat(y, v) if v else y), same, dict(room=-30. - under)) for under in (20, 12) for v in (0, 10, -10)})


def s_home(o, part):
    for p in K.home(part): who = p["who"]["person"]; name = f"{part}-{who}"; number = NUM.get(f"home.{part} {who}"); assert number is None or len(number) == len(p["L"]), name; ten(o, name, dict(p["who"], person=name), p["L"], number, everything(name))


def s_confirm(o, shard, conditions=everything):
    """Women and men by lot from the list, those with 11 clips or more first. Whoever has fewer than ten usable takes is replaced by the next"""
    if "open" not in arg: sys.exit("confirm: not without --open=<commit>")
    C = json.load(open(arg["people"])); R = {r["speaker"]: (r, f) for f in ("cv22", "sm") for r in json.load(open(f"{D}/work/data/pack2/{f}.json"))}
    for sex in "FM":
        Q = next(v for k, v in C.items() if k.startswith("women" if sex == "F" else "men")); taken = out = 0
        for s in sorted(Q, key=lambda s: (Q[s] < MIN_CLIPS, crc("came along " + s))):
            if taken == (2 if FEW else WANTED): break
            r, f = R[s]; assert r["sex"] == sex; number = NUM.get(str(r["start"])) if f == "cv22" else None; number = number if number and len(number) == len(r["clips"]) else None; L, N = [], []; x = np.fromfile(f"{D}/work/data/pack2/{f}.i16", np.int16, r["n"], offset=2 * r["start"]).astype(float) / 32768
            for j, (a, m) in enumerate(r["clips"]):
                y = take(x[a - r["start"]:a - r["start"] + m])
                if y is not None: L.append(y); N.append(number[j] if number else 0)
            if len(L) < 10: out += 1; continue
            taken += 1; name = f"{'w' if sex == 'F' else 'm'}{taken}"
            if (taken - 1) % SHARDS == int(shard): ten(o, name, dict(person=name, sex=sex, half="confirm", listed=Q[s] >= MIN_CLIPS), L, N if number else None, conditions(name))
        print(f"\n{sex}: {taken} people in all shards, {out} left out with fewer than ten usable takes", flush=True)


def s_sitting(o):
    P = f"{D}/work/data/pack"; J = json.load(open(f"{P}/nst-close.json", encoding="utf-8", errors="replace"))
    for k, r in enumerate(J[::12] if FEW else J):
        x = np.fromfile(f"{P}/nst-close.i16", "<i2", r["n"], offset=2 * r["start"]).astype(float) / 32768; L = [y for a, m in r["clips"] if (y := take(x[a - r["start"]:a - r["start"] + m], 2.4)) is not None]; A = everything(f"n{k}"); ten(o, f"n{k}", dict(person=f"n{k}", sex=r["sex"], half="all"), L, None, {c: A[c] for c in ("0", "+10", "-10", "pitch+4")})


def s_ears(o, part="loud"):
    """eight passages in the usual voice in pieces of 3 to 4 s and the same words said loudly, these also 10 % up and down (cut as make.py's ears); ears.own: in people's own high and low voice instead"""
    import soundfile as sf
    sex = {r["speaker"]: r["sex"] for r in json.load(open(D + "/ears/ears.json"))}; P = sorted(sex, key=lambda p: crc("take" + p))
    for p in P[::13] if FEW else P:
        def get(i, st): y, sr = sf.read(f"{D}/ears/wav/{p}/rainbow_{i:02d}_{st}.wav"); y = y if y.ndim == 1 else y[:, 0]; y = trim(resample_poly(y, 1, sr // SR)); return y - y.mean()
        ways = ("loud",) if part == "loud" else ("highpitch", "lowpitch"); W = {c: [] for c in ("0", *ways, *(("loud+10", "loud-10") if part == "loud" else ()))}
        for i in range(1, 9):
            u = get(i, "regular"); n = max(1, round(len(u) / SR / 3.5)); e = np.convolve(u ** 2, np.ones(480) / 480, "same"); cuts = [0]
            for k in range(1, n): c = int(k * len(u) / n); a, b = max(cuts[-1] + 3 * SR, c - SR // 2), min(len(u) - 3 * SR, c + SR // 2); cuts.append(a + int(e[a:b].argmin()) if b > a + 800 else c)
            cuts.append(len(u)); sounds = {"0": (u, cuts)}
            for st in ways: y = get(i, st); w = K.along(u, y); sounds[st] = (y, [0] + [int(w[min(len(w) - 1, np.searchsorted(w[:, 0], q / 320)), 1] * 320) for q in cuts[1:-1]] + [len(y)])
            if part == "loud": y, there = sounds["loud"]; sounds |= {f"loud{v:+d}": (np.pad(praat(y, v), (0, 1600))[:len(y)], there) for v in (10, -10)}
            for k in range(n):
                if min(at[k + 1] - at[k] for _, at in sounds.values()) < 1.5 * SR: continue
                for c, (z, at) in sounds.items(): y = z[at[k]:at[k + 1]]; W[c].append(("ten", 10 * i + k, level(y), dict(own=round(20 * math.log10(K.PS.active(y) / K.PS.active(u)), 2))))
        for c, L in W.items(): o.put(f"{p}-{c}", [("lead", W["0"][-1][1], W["0"][-1][2], {})] + L, dict(person=p, sex=sex[p], half="all"), c)
        print(".", end="", flush=True)


def s_avid(o):
    """every sentence soft, normal, loud, very loud in a row; two neighbours make a take of about 3 s; all brought to one level"""
    keep = sys.argv; sys.argv = [keep[0], f"--data={D}", f"--out={arg['out']}"]; V = module("first_visit", "../first-visit/make.py"); sys.argv = keep
    sex = {r["Speaker_ID"]: r["Gender"][0] for r in csv.DictReader(open(D + "/work/creak/data/avid/AVID/Repository 2/Metadata_with_labels_SENT.csv"))}; P = [v for v in range(1, 51) if v % 3]
    for v in P[::12] if FEW else P:
        x, sr = V.read(f"{D}/work/creak/data/avid/raw/spk{v:02d}.flac"); f = np.fft.rfftfreq(20 * sr, 1 / sr); E = [np.abs(np.fft.rfft(x[60 * sr:80 * sr, c])) ** 2 for c in (0, 1)]; y = V.to16(x[:, int(np.argmax([e[f > 4000].sum() / e.sum() for e in E]))], sr); Q = V.quads(y); L = []
        for i in range(0, len(Q) - 1, 2):
            for j, w in enumerate(("soft", "normal", "loud", "veryloud")): u = [y[max(0, int((q[j][0] - .05) * SR)):int((q[j][1] + .05) * SR)] for q in Q[i:i + 2]]; L.append(("ten", i // 2, level(np.r_[u[0], np.zeros(int(.2 * SR)), u[1]]), dict(way=w)))
        if len(L) >= 12: o.put(f"a{v}", [("lead", -1, L[0][2], {})] + L, dict(person=f"a{v}", sex=sex[str(v)], half="all"), "ways")
def s_singers(o):
    """one arpeggio on "a", plain and breathy, the first 3 to 3.6 s"""
    import soundfile as sf
    for f in sorted(glob.glob(f"{D}/work/pitchdouble/round3/attack-line/dl/vs/*__arpeggios__breathy__*_a.wav")):
        s = os.path.basename(f).split("__")[0]; plain = glob.glob(f"{D}/work/resonet4/break/vocalset/{s}__arpeggios__straight__*_a.wav"); L = []
        for way, q in (("plain", plain[0] if plain else None), ("breathy", f)):
            if not q: continue
            y, sr = sf.read(q); y = y if y.ndim == 1 else y[:, 0]; m = math.gcd(sr, SR); z = take(resample_poly(y, SR // m, sr // m))
            if z is not None: L.append(("ten", 0, z, dict(way=way)))
        if len(L) == 2: o.put(s, [("lead", -1, L[0][2], {})] + L, dict(person=s, sex="F" if s[0] == "f" else "M", half="all"), "ways")


if __name__ == "__main__":
    K.PS.polite(); os.makedirs(arg["out"], exist_ok=True)
    try: import ctypes; ctypes.windll.kernel32.SetPriorityClass(ctypes.windll.kernel32.GetCurrentProcess(), 0x4000)
    except Exception: pass
    for s in arg["sets"].split(","): a, _, b = s.partition("."); o = K.Out(s); globals()["s_" + a](o, *([b] if b else [])); o.done()
