"""make.py -- the sets of the closed check (measurements/closed-check-prereg-2026-12-25.md): people nobody has looked at, or practice people of the same kinds.

  python -I make.py --mode=practice --out=<dir> --data=<study folder>  [--sets=clean,live,..] [--jobs=2] [--few]
  python -I make.py --mode=closed --open=<commit that froze everything> --out=<dir> --data=<study folder> look          only says whether every closed file is there; opens none
  python -I make.py --mode=closed --open=<commit> ... pack                                                              the closed archive -> <out>/pack (then the sets as above)

Built with the makers of the two studies (../resonance/net-bench/make.py and confirm.py, ../pitch/net/sets.py and closures.py), on the processor. A finished set is left alone.
A set = the format of ../resonance/net-bench/common.py (<set>.i16, 16 kHz, <set>.json, .voice.u8, .f0.f16) and <set>.truth.npz: t (Hz per 10 ms, index i = i * .01 s, 0 no voice, NaN undecided),
k (kind of voice: 0 ordinary, 1 slow, 2 and 3 irregular, 4 doubled) and at (where each row's begin). In a row, page = 1: goes through replay.mjs; res = 1: with the resonance; cell: what it is scored as.
<out>/replay.json lists the rows for replay.mjs. People are numbered; no id of a corpus is written anywhere.
"""
import csv, glob, io, json, math, os, sys, time, zipfile, zlib
from concurrent.futures import ProcessPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); BENCH, PITCH = os.path.join(HERE, "..", "resonance", "net-bench"), os.path.join(HERE, "..", "pitch", "net")
arg = {k: (v or "1") for k, _, v in (a[2:].partition("=") for a in sys.argv[1:] if a.startswith("--"))}; D = arg.get("data", "."); CLOSED = arg.get("mode") == "closed"
sys.argv.append(f"--sim={D}/work/creak,{D}/work/suppress"); sys.path.insert(0, BENCH)
import numpy as np
from scipy.signal import resample_poly
import make as MK, confirm as CF, praat as PR
from common import GROUPS, GROUP_OF, HOP, SR, idle


def beside(name):
    """a module of the pitch study, which has a common.py of its own"""
    ours = sys.modules.pop("common"); sys.path.insert(0, PITCH)
    try: return __import__(name)
    finally: sys.path.remove(PITCH); sys.modules["common"] = ours
CL, PS, ER = beside("closures"), beside("sets"), beside("even_real"); PS.polite = ER.polite = lambda *a, **k: None

SEED = 20261225; MK.A.update(seed=str(SEED), out=arg.get("out", "."), jobs=arg.get("jobs", "2")); MK.dev = "cpu"; _cond = MK.conditions
MK.conditions = lambda w, name, items, seed, conds: _cond(w, name, items, seed + 2000, conds)      # damage, rooms and creak that no set before had
OUT, nz, draw = MK.A["out"], MK.nz, lambda *k: np.random.default_rng([SEED, *k]); FEW = "few" in arg
def few(L): L = list(L); return L[:max(2, len(L) // 4)] if FEW else L      # --few: a quarter of everybody, to see that all of it runs
GRP = ("deep", "men", "women", "high")


# ---------------------------------------------------------------- truth
def truth10(x, ceiling=500):
    """ordinary speech: where Praat's two methods agree; more than an octave from the voice's middle is Praat's own error"""
    return PS.slips(PS.praat(np.asarray(x, float), ceiling)[0]).astype(np.float32)


def low10(x): return PS.not_doubled(truth10(x), np.asarray(x, float)).astype(np.float32)


def by_folds(x, e, quiet, ceiling=600):
    """microphone and laryngograph at 16 kHz -> pitch per 10 ms, kind, closures; undecided also where ordinary voice lies an octave off Praat's value, where the sound does not carry the rate, and where Praat hears a voice and the folds are silent"""
    t, a = CL.closures(e, CL.polarity(e), noise=quiet)
    if len(t) < 20: return None
    some = PS.praat(x, ceiling)[1]; c, k, _ = CL.truth(x, t, a, some); return checked(x, c, k, t, some), k.astype(np.int8), t, a


def checked(x, c, k, t, some):
    F = len(c); p = np.pad(some, (0, F))[:F]; q = np.nan_to_num(c); v = q > 0; e = np.abs(np.log2(np.where(v & (p > 0), q, 1) / np.where(v & (p > 0), p, 1))); c = c.astype(np.float32).copy()
    c[(v & (k == 0) & (e > .8) & (e < 1.25)) | (v & (ER.heard(x, q, t) == 0)) | (~v & (p > 0) & ~np.isnan(c))] = np.nan; return c


# ---------------------------------------------------------------- files
class Writer(MK.Writer):
    def __init__(w, name): super().__init__(name); w.T = {}
    def add(w, x, key, id, *a, truth=None, kinds=None, page=0, res=0, cell=None, **k):
        super().add(x, key, id, *a, **k); w.rows[-1].update(page=page, res=res, cell=cell)
        if truth is not None: w.T[len(w.rows) - 1] = truth, kinds
    def done(w, ref_from=None):
        t, k, at = [], [], [0]
        for i, r in enumerate(w.rows):
            n = r["n"] // 160; a, b = w.T.get(i, (None, None)); fit = lambda v, q: np.pad(np.asarray(v, float), (0, n), constant_values=q)[:n]
            a, b = np.full(n, np.nan) if a is None else fit(a, np.nan), np.zeros(n) if b is None else fit(b, 0); t.append(a.astype(np.float32)); k.append(b.astype(np.int8)); at.append(at[-1] + n)
            if ref_from is not None: r["ref_from_s"] = ref_from
        np.savez(w.base + ".truth.npz", t=np.concatenate(t), k=np.concatenate(k), at=np.array(at)); super().done()
MK.Writer = Writer


def suppressor(x, name, seed, loud, offset=0, tmp=None):
    """the two real programs of the live set (rnnoise, webrtc) are no longer on the study's PC: the simulator's own learned and Wiener suppressors stand in their cells"""
    return MK.S.damage(x, dict(rnnoise="rnn", webrtc="wiener")[name], 1.0, seed, 0.0, offset)


def quiet(s, rng, db=-80): return rng.normal(size=round(s * SR)) * 10 ** (db / 20)


# ---------------------------------------------------------------- the 48 voices
class Practice:
    """own-microphone readers that the resonance study kept for development (12 a group), 75 s of each"""
    begin, ref_from = 0, 40.0      # their long reading holds the text of the live program too: its clean place is read after it
    def __init__(v):
        P = f"{D}/work/data/pack2"; J = json.load(open(P + "/more.json")); n = len(json.load(open(f"{D}/train.json"))); S = json.load(open(f"{D}/work/resonet/split.json")); v.chosen = []; X = {}
        for g, name in enumerate(GRP):
            c = [J[i - n] for i in S["live"][name] + S["cal"][name] if i >= n]; c = [q for q in c if q["n"] >= 74.9 * SR and MK.BAND(float(q["f0"]), q["sex"]) == name]
            for k, j in enumerate(sorted(draw(1, g).permutation(len(c))[:3 if FEW else 12])):
                q = c[j]; X.setdefault(q["file"], np.memmap(f"{P}/{q['file']}", np.int16, "r")); i = len(v.chosen)
                v.chosen.append(dict(voice=f"v{i}", speaker=f"v{i}", sex=q["sex"], f0=float(q["f0"]), grp=name, src="own", dur=q["n"] / SR, k=k, get=v.getter(X[q["file"]], q)))
            print(name, min(12, len(c)), "of", len(c), flush=True)
    def getter(v, X, q): return lambda a=0.0, b=None: nz(np.asarray(X[q["start"] + int(a * SR):q["start"] + (q["n"] if b is None else min(q["n"], int(b * SR)))], np.float32) / 32767)
    live, pick = CF.Fresh.live, CF.Fresh.pick


class Fresh(CF.Fresh):
    begin, ref_from = 40, 1.0
    def __init__(v):
        CF.A["archive"] = OUT + "/pack"; keep = CF.draw; CF.draw = draw
        try: super().__init__()
        finally: CF.draw = keep
        for i, q in enumerate(v.chosen): q.update(voice=f"v{i}", speaker=f"v{i}")


def some(V, seed, n, groups=GRP): return [q for g in groups for q in V.pick(g, n, seed)]


def make_clean(V):
    """as recorded: pitch, the clean place of every voice, and an unchanged voice"""
    w = Writer("clean"); X = [(q, nz(q["get"](V.begin, V.begin + 75))) for q in V.live()]
    for (q, x), t in zip(X, MK.pool.map(low10, [x for _, x in X])): w.add(x, w.clean(q["voice"], x), q["voice"], kind="live", extra=dict(src="own", f0=q["f0"]), truth=t, page=1, res=1, cell="as recorded", **MK.who(q))
    w.done()


def make_live(V):
    """the live set's program (five states of 8 s): clean, and one condition of every group per voice, the conditions in turn within a pitch group"""
    w = Writer("live"); I = MK.live_items(V)
    for i in I: i["key"] = w.clean(i["id"], i["x"])
    T = dict(zip((i["id"] for i in I), MK.pool.map(truth10, [i["x"] for i in I]))); by = {"clean": I}
    for g, (name, cs) in enumerate(GROUPS.items()):
        cs = [c for c in cs if c != "clean"]
        for j, i in enumerate(I): by.setdefault(cs[(i["q"]["k"] + j // 12 + g) % len(cs)], []).append(i)
    for c, items in by.items():
        n = len(w.rows); MK.conditions(w, "live", items, 5, (c,)); cell = dict(everyday="room noise", voice="dull or breathy", damage="bad microphone", light="light over noise")[GROUP_OF[c]] if c != "clean" else "as recorded, changed"
        for j, i in enumerate(items):
            w.rows[n + j].update(page=1, res=1, cell=None if c == "creak" else cell)
            if c != "creak": w.T[n + j] = T[i["id"]], None      # the creak maker of this set does not tell its pitch
    w.done(V.ref_from)


def make_flute(V):
    """light voice (the pitch study's recipe): a source that falls 6-12 dB more per octave from the first partial on, breath, soft, over room noise; and usual voice 10 and 20 dB softer over the same noise"""
    w = Writer("flute")
    for k, q in enumerate(some(V, 31, 5)):
        z = q["get"](5, 25).astype(float); rng = draw(31, k); p = PS.praat(z)[1]; m = np.median(p[p > 0]); hi = rng.uniform(200, 270) if q["sex"] == "F" else rng.uniform(180, 240); y = PS.world(z, hi / m)[0]; c = truth10(y)
        s, br, f = rng.uniform(6, 12), rng.uniform(-22, -10), np.fft.rfftfreq(len(y), 1 / SR); y = np.fft.irfft(np.fft.rfft(y) * 10 ** (-s * np.log2(np.maximum(f, hi) / hi) / 20), len(y)); env = np.sqrt(PS.uniform_filter1d(y ** 2, 480))
        y = y + env * PS.shaped(len(y), rng, lambda f: -3 * np.log2(np.maximum(f, 1000) / 1000) - 20 * (f < 500)) * 10 ** (br / 20); w.add(PS.quieter(y, rng, rng.uniform(5, 18)), None, q["voice"] + "-flute", truth=c, page=1, cell="light voice", **MK.who(q))
    for k, q in enumerate(some(V, 32, 5)): z = q["get"](10, 30).astype(float); w.add(PS.quieter(z, draw(32, k), 10 if k % 2 else 20), None, q["voice"] + "-soft", truth=truth10(z), page=1, cell="soft voice", **MK.who(q))
    w.done()


def make_creaks(V):
    """simulated creak: the study's maker (doubled, or slow single pulses) and the second one, which never made training sound (every second period weaker, or natural periods set apart)"""
    if os.name == "nt": import ctypes; ctypes.windll.kernel32.GetCurrentProcess.restype = ctypes.c_int      # as the maker below expects it
    w = Writer("creaks"); G = PS.foreign(D + "/work/creak/gen.py"); C2 = PS.load(D + "/work/pitchnet/bench/creak2.py"); tmp = OUT + "/tmp"; os.makedirs(tmp, exist_ok=True); sim = np.vectorize(PS.SIM.get)
    for k, q in enumerate(some(V, 33, 6)):
        rng = draw(33, k); st = ("doubled", "fry")[k % 2]; f = f"{tmp}/{k}"; resample_poly(q["get"](0, 40).astype(float), 3, 1).astype("<f4").tofile(f + ".in"); fix = dict(target=float(np.exp(rng.uniform(*np.log((75, 125) if q["sex"] == "M" else (130, 215))))), p_on=.9) if st == "doubled" else {}
        G.make(f + ".in", 5, 25, 25000 + k, st, f, room=float(rng.uniform(-62, -50)), **fix); w.add(resample_poly(np.fromfile(f + ".f32", "<f4").astype(float), 1, 3), None, f"{q['voice']}-{st}", truth=np.load(f + ".cycle.npy"), kinds=sim(np.load(f + ".kind.npy")), page=1, cell="simulated creak", **MK.who(q))
        for p in glob.glob(glob.escape(f) + ".*"): os.remove(p)
    import parselmouth; from parselmouth.praat import call
    for k, q in enumerate(some(V, 34, 6)):
        z = q["get"](15, 35).astype(float); n = len(z) // 160 + 1; pp = call(parselmouth.Sound(z, SR), "To PointProcess (periodic, cc)", 60, 500); t = np.array([call(pp, "Get time from index", i + 1) for i in range(int(call(pp, "Get number of points")))]); ok, any_ = (np.pad(np.asarray(v, float), (0, n))[:n] for v in PS.praat(z)); ok = PS.slips(ok)
        nm, f = (("weak", C2.weak), ("apart", C2.apart))[k % 2]; y, P, K = f(z, [m for m in np.split(t, np.flatnonzero(np.diff(t) > .02) + 1) if len(m) > 2], draw(34, k)); K = K[:n]; r = CL.rate_track(np.sort(np.concatenate(P)), n)[0]; ch = K > 0; edge = PS.uniform_filter1d(ch.astype(float), 5)
        c = np.where(ch, np.where(r > 0, r, np.nan), ok); c = np.where(((edge > 0) & (edge < 1)) | (ch & (any_ <= 0)), np.nan, c); rg = draw(34, k, 1); y = y / PS.active(y) * .05 + PS.shaped(len(y), rg, PS.room) * 10 ** (rg.uniform(-62, -52) / 20)
        w.add(y, None, f"{q['voice']}-{nm}", truth=c, kinds=np.vectorize({0: 0, 2: 4, 3: 1}.get)(K), page=1, cell="simulated creak, second maker", **MK.who(q))
    os.rmdir(tmp); w.done()


# ---------------------------------------------------------------- other people
def make_real(V):
    """real creak and ordinary sentences with a laryngograph: the creak study's lists, the held-out part (practice: AVID's development part), 45 s of a row at most"""
    w = Writer("real"); num = {}
    for l in ("men_creak", "women_creak", "controls"):
        for r in few(r for r in json.load(open(f"{D}/work/creak/lists_real/{l}.json")) if (r["split"] != "train") == CLOSED and (CLOSED or r["corpus"] == "avid")):
            b = r["file"][:-4]; n = num.setdefault(r["speaker"], f"r{len(num)}"); x = resample_poly(np.fromfile(r["file"], "<f4", count=45 * 48000).astype(float), 1, 3); w.add(x, None, f"{n}-{l}", truth=np.load(b + ".cycle.npy"), kinds=np.load(b + ".kind.npy"), page=1, cell="real speech, folds known", voice=n, speaker=n, sex=r["sex"], grp="real")
    w.done()


def sentences(raw, out):
    """a person of ds005403 (laryngograph and microphone at 10 kHz, one sentence after another) -> the file that even_real.py reads: the sound moved onto the closures, closures, pitch, kind"""
    from scipy.ndimage import gaussian_filter1d; from scipy.signal import butter, sosfiltfilt
    HP, B = butter(2, 50, "hp", fs=SR, output="sos"), butter(4, [300, 3800], "band", fs=SR, output="sos"); z = np.load(raw); X = z["x"].astype(np.float32) * z["scale"].astype(np.float32)[None]; at = np.r_[0, np.cumsum(z["n"])]; W, P, R, T = [], [], [], []
    fold, mic = lambda a, b: resample_poly(X[a:b, 0] - X[a:b, 0].mean(), 8, 5).astype(float), lambda a, b: sosfiltfilt(HP, resample_poly(X[a:b, 1] - X[a:b, 1].mean(), 8, 5).astype(float))
    first = [fold(a, b) for a, b in zip(at[:40], at[1:41])]; pol = 1 if np.sum([CL.polarity(e) for e in first if len(e) > 8000]) >= 0 else -1
    def later(x, e):      # samples by which the sound comes after the closures: where its fresh starts line up with them
        n = len(x); a = gaussian_filter1d(np.abs(sosfiltfilt(B, x)), 8); a = np.maximum(np.gradient(gaussian_filter1d(a, 8)), 0); a = np.minimum(a / (a.std() + 1e-12), 6); b = CL._edge(e, pol)[0]; b = np.minimum(b / (np.percentile(b, 99.5) + 1e-12), 1); return int(np.argmax(np.fft.irfft(np.fft.rfft(a - a.mean(), 2 * n) * np.conj(np.fft.rfft(b - b.mean(), 2 * n)), 2 * n)[:int(.32 * SR)]))
    for a, b in zip(at[:-1], at[1:]):
        if b - a < 8000 or b > len(X): continue
        e, x = fold(a, b), mic(a, b); k = later(x, e); y = np.r_[x[k:], np.zeros(k)]; t, s = CL.closures(e, pol); F = len(y) // 160 + 1; q = np.pad(PS.praat(y, 500)[1], (0, F))[:F]; c, K, ir = CL.truth(y, t, s, q); v = np.nan_to_num(c); both = (q > 0) & (v > 0)
        W.append(y.astype(np.float32)); P.append(np.c_[t, s].astype(np.float32)); T.append((c, K, ir)); R.append(dict(egg_voiced=int((v > 0).sum()), both=int(both.sum()), right=int((both & (np.abs(np.log2(np.maximum(v, 1) / np.maximum(q, 1))) < .1)).sum())))
    o = {}
    for nm, L in (("w", W), ("p", P), ("c", [t[0] for t in T]), ("K", [t[1] for t in T]), ("irr", [t[2] for t in T])): o[nm], o[nm + "_n"] = np.concatenate(L), np.array([len(v) for v in L])
    o["w"] = np.round(o["w"] / (np.abs(o["w"]).max() + 1e-9) * 32000).astype(np.int16); np.savez(out + ".tmp.npz", rows=json.dumps(R), pol=pol, **o); os.replace(out + ".tmp.npz", out)


def make_read(V):
    """read sentences of ds005403 with a laryngograph: of each person the 12 with the most doubled or slow voice and 12 others"""
    S = PS.load(D + "/work/pitchdouble/split.py", "split_"); w = Writer("read"); E = D + "/work/pitchdouble/egg"; tmp = OUT + "/tmp-read"; os.makedirs(tmp, exist_ok=True); W = ",".join(s for s, x in S.NEURO_SEX.items() if x == "F")
    for k, s in enumerate(few(s for s in S.NEURO_SEX if S.neuro(s) == ("closed" if CLOSED else "dev"))):
        src = f"{E}/proc-neuro-{s}.npz"
        if not os.path.exists(src): src = f"{tmp}/proc-neuro-{s}.npz"; sentences(f"{E}/neuro-{s}.npz", src)
        ER.person(dict(zip(("in", "out", "each", "women"), (os.path.dirname(src), tmp, "12", W))), s); b = f"{tmp}/neuro-{s}"; sx = S.NEURO_SEX[s]
        w.add(resample_poly(np.fromfile(b + ".f32", "<f4").astype(float), 1, 3), None, f"n{k}", truth=np.load(b + ".cycle.npy"), kinds=np.load(b + ".kind.npy"), page=1, cell="real speech, folds known", voice=f"n{k}", speaker=f"n{k}", sex=sx, grp="read")
    w.done()
    for p in glob.glob(glob.escape(tmp) + "/*"): os.remove(p)
    os.rmdir(tmp)


def make_doubled(V):
    """held vowels that are doubled evenly (Saarbruecken database, voice patients), the persons of the closed fifth (practice: a development fifth); at most 4 a person, those with the most of it, one after the other"""
    S = PS.load(D + "/work/pitchdouble/split.py", "split_"); P = f"{D}/work/pitchdouble/svd/proc"; of = lambda f: json.loads(str(np.load(f)["rows"])); known = {r["spk"] for r in of(P + "/Diplophonie.npz")}; seen, by = set(), {}; h = lambda s: zlib.crc32(("svd" + str(s)).encode()) % 10
    for f in sorted(glob.glob(P + "/*.npz")):
        if os.path.basename(f) == "Diplophonie.npz": continue
        z = np.load(f); R = of(f); a, b, c = (np.r_[0, np.cumsum([r[k] for r in R])] for k in ("n", "F", "np")); Z = None
        for i, r in enumerate(R):
            if (r["rec"], r["what"]) in seen or r["spk"] in known: continue
            seen.add((r["rec"], r["what"]))
            if r["dbl"] < .2 or "phrase" in r["what"] or (S.svd(r["spk"], known) == "closed") != CLOSED or (not CLOSED and h(r["spk"]) not in (6, 7)): continue
            Z = Z or {k: z[k] for k in "xcKgp"}; by.setdefault(r["spk"], []).append((-r["dbl"], h(r["rec"] + r["what"]), r["sex"], Z["x"][a[i]:a[i + 1]] / 32768, Z["c"][b[i]:b[i + 1]], Z["K"][b[i]:b[i + 1]], Z["g"][b[i]:b[i + 1]] > 0, Z["p"][c[i]:c[i + 1], 0]))
    w = Writer("doubled"); rng = draw(36)
    for k, s in enumerate(few(sorted(by, key=lambda s: zlib.crc32(("cell" + s).encode())))):
        L = sorted(by[s], key=lambda q: q[:2])[:4]; x, t, K = [quiet(.5, rng)], [np.zeros(50)], [np.zeros(50)]
        for _, _, _, y, c, kd, g, p in L: F = len(y) // 160; some_ = PS.praat(y, 600)[1]; x += [y[:F * 160] * .3 / np.abs(y).max(), quiet(.5, rng)]; t += [checked(y, c, kd, p, some_)[:F], np.zeros(50)]; K += [np.where(g, 4, kd)[:F], np.zeros(50)]
        x = np.concatenate(x); w.add(x + quiet(len(x) / SR, rng)[:len(x)], None, f"d{k}", truth=np.concatenate(t), kinds=np.concatenate(K), page=1, cell="held doubled vowel", voice=f"d{k}", speaker=f"d{k}", sex=L[0][2], grp="doubled")
    w.done()


def make_svd(V):
    """healthy speakers of the Saarbruecken database, 18 or older with all nine vowels, whom no step has used (practice: the 200 of the first confirmation): `svd` as the resonance study has it (single vowels, what the
    formants did, only for the network's own line), and `healthy`: a sentence, then a, i, u at normal, low and high pitch, one after the other, pitch from the laryngograph"""
    if os.path.exists(f"{OUT}/svd.json"): return
    import datetime
    z = zipfile.ZipFile(D + "/work/data/raw/svd/healthy.zip"); names = set(z.namelist()); day = lambda s: datetime.date.fromisoformat(s[:10]) if s[4:5] == "-" else datetime.datetime.strptime(s[:10], "%d.%m.%Y").date(); C = {"F": {}, "M": {}}; want = [(v, p) for v in "aiu" for p in "nlh"]
    R = list(csv.DictReader(io.StringIO(z.read("overview.csv").decode("utf-8-sig")))); who = {r["AufnahmeID"]: r["SprecherID"] for r in R}; drawn = {who.get(i.filename.split("/")[0]) for i in [i for i in sorted(z.infolist(), key=lambda i: i.header_offset) if i.filename.lower().endswith(("-a_n.wav", "-a_n.nsp"))][:40]}      # the study of the drawn line
    for r in R:
        i = r["AufnahmeID"]; sx = {"w": "F", "m": "M"}.get(r["Geschlecht"].lower())
        try: age = (day(r["AufnahmeDatum"]) - day(r["Geburtsdatum"])).days / 365.25
        except ValueError: continue
        find = lambda e: next((n for n in (f"{i}/{i}-{e}", f"{i}/vowels/{i}-{e}", f"{i}/sentences/{i}-{e}") if n in names), None); f = {(v, p): find(f"{v}_{p}.nsp") for v, p in want}
        if sx and age >= 18 and all(f.values()): C[sx].setdefault(r["SprecherID"], dict(f, phrase=find("phrase.nsp")))
    w, u, jobs = Writer("svd"), Writer("healthy"), []; u_of = {"F": set(), "M": set()}; cal = json.load(open(D + "/ears/calib.json")); at16 = lambda n: (lambda x, sr: resample_poly(x / 32768., 16, sr // 1000))(*CL.nsp(z.read(n)))
    for g, sx in enumerate("FM"):
        ids = sorted(C[sx]); p = np.random.default_rng([20261222, 3, g]).permutation(len(ids)); p = p[100:] if CLOSED else p[:100]; p = [j for j in p if ids[j] not in drawn or not CLOSED]; print("healthy speakers,", sx, len(p), flush=True)
        for k, j in enumerate(few(np.array(p)[draw(37, g).permutation(len(p))[:100]])):
            f = C[sx][ids[j]]; X = {vp: at16(f[vp]) for vp in want}; jobs.append((f"s{sx}{k}", sx, {q: nz(x) for q, x in X.items()}, MK.pool.submit(PR.vowel_changes, {q: nz(x) for q, x in X.items()}, 5500 if sx == "F" else 5000, cal[sx])))
            if len(u_of[sx]) >= 40 or not f["phrase"]: continue
            rng = draw(38, g, k); s, t, K = [quiet(.5, rng)], [np.zeros(50)], [np.zeros(50)]; noise = None
            for q in ["phrase", *want]:
                egg = f[q].replace(".nsp", "-egg.egg")
                if egg not in names: continue
                x, e = at16(f[q]), at16(egg); m = min(len(x), len(e)); x, e = x[:m] - x[:m].mean(), e[:m]
                if q == "phrase": noise = CL.noise_level(e, CL.polarity(e))
                o = by_folds(x, e, noise) if len(x) > .4 * SR else None
                if o is None: continue
                F = len(x) // 160; s += [x[:F * 160] / PS.active(x) * .05, quiet(.5, rng)]; t += [o[0][:F], np.zeros(50)]; K += [np.where((o[1][:F] == 0) & (q != "phrase"), 9, o[1][:F]), np.zeros(50)]      # 9: a held vowel, right within 3 %
            u_of[sx].add(k); x = np.concatenate(s); u.add(x + quiet(len(x) / SR, rng)[:len(x)], None, f"s{sx}{k}", truth=np.concatenate(t), kinds=np.concatenate(K), page=1, cell="sentence and held vowels", voice=f"s{sx}{k}", speaker=f"s{sx}{k}", sex=sx, grp="healthy")
    for v, sx, X, f in jobs:
        m = f.result()
        for (o, p), x in X.items(): y = np.concatenate([np.zeros(SR // 4), x[:3 * SR], np.zeros(SR // 4)]); y = np.pad(y, (0, -len(y) % HOP)); w.add(y + 1e-4 * np.random.default_rng(0).normal(size=len(y)), None, f"{v}-{o}-{p}", kind=f"{o}-{p}", voice=v, speaker=v, sex=sx, grp="svd", extra=m.get(o) if p == "h" else None)
    u.done(); w.done()


def ears_rows():
    """who, and which sex. The closed ones come as the download left them: only the group that confirmed the earlier network ("reso"), not the one kept for the own-voice rule"""
    if CLOSED: return [dict(speaker=p, sex=x) for p, x in json.load(open(D + "/ears_closed/split.json"))["reso"].items()]
    return [r for f in sorted(glob.glob(glob.escape(D) + "/ears/**/ears.json", recursive=True)) for r in json.load(open(f))]
def ears_root(): d = f"{D}/ears_closed/reso" if CLOSED else f"{D}/ears/wav"; return d if glob.glob(glob.escape(d) + "/p*/*_regular.wav") else None


def make_ears(V):
    """the same people in their usual, a high, a low and a loud voice (EARS), 20 s each; the 40 closed ones have confirmed an earlier resonance network once"""
    import soundfile as sf
    w = Writer("ears"); R = ears_rows(); I = {r["speaker"]: r["sex"] for r in R}; ready = {(r["speaker"], r["var"]): r["file"] for r in R if "var" in r and "file" in r}; root = ears_root()
    def sound(p, q, nm):
        x, n = [], 0
        for f in sorted(glob.glob(glob.escape(f"{root}/{p}") + f"/rainbow_*_{nm}.wav")) if root else []:
            if n >= 20 * SR: break
            y, sr = sf.read(f); y = CF.trimmed((y if y.ndim == 1 else y[:, 0]).astype(np.float32), sr)
            if y is not None: x.append(y); n += len(y)
        return np.concatenate(x) if x else MK.read48(ready[(p, q)]) if os.path.exists(ready.get((p, q), "")) else np.zeros(0)
    for k, p in enumerate(few(sorted(I))):
        for q, nm in (("R", "regular"), ("H", "highpitch"), ("L", "lowpitch"), ("O", "loud")):
            x = sound(p, q, nm)[:20 * SR]
            if len(x) < 10 * SR: continue
            x = nz(x); w.add(x, w.clean(f"e{k}{q}", x), f"e{k}{q}", kind=q, truth=PS.not_doubled(truth10(x, 600 if q == "H" else 500), x.astype(float)), page=1, res=1, cell=dict(R="usual voice", H="high voice", L="low voice", O="loud voice")[q], voice=f"e{k}", speaker=f"e{k}", sex=I[p], grp="ears")
    if not w.rows: sys.exit("EARS: no recording found")
    w.done()


def make_silence(V):
    """nobody speaks: ESC-50 fold 5 without human sounds (practice: fold 1), 8 clips of a kind"""
    import soundfile as sf
    w = Writer("silence"); z = zipfile.ZipFile(D + "/esc/esc50.zip"); m = next(n for n in z.namelist() if n.endswith("esc50.csv")); by = {}
    for r in csv.DictReader(io.StringIO(z.read(m).decode())):
        if r["fold"] == ("5" if CLOSED else "1") and not 20 <= int(r["target"]) < 30: by.setdefault(r["category"], []).append(r["filename"])
    for c, f in few(sorted(by.items())):
        x = np.concatenate([resample_poly((lambda y: y if y.ndim == 1 else y[:, 0])(sf.read(io.BytesIO(z.read(m.rsplit("meta/", 1)[0] + "audio/" + n)))[0]), 160, 441) for n in sorted(f)]); w.add(x, None, c, truth=np.zeros(len(x) // 160), page=1, res=1, cell=PS.GROUPS[c], voice=c, speaker=c, sex="-", grp="none")
    w.done()


def make_leak(V): MK.make_pitch(V); patch("pitch", V)
def make_start(V): MK.make_start(V); patch("start", V)
def patch(s, V):
    f = f"{OUT}/{s}.json"; R = json.load(open(f)); [r.update(ref_from_s=V.ref_from) for r in R]; json.dump(R, open(f, "w"))


# ---------------------------------------------------------------- the closed archive
def look():
    """is everything there? Only names are asked for; no list and no sound is opened"""
    F = {"archive 9": D + "/closed_cv9/en_train_9.tar", "table of its readers": D + "/work/data/meta/cv22-en-train.tsv", "lengths of its clips": D + "/work/data/meta/cv22-en-dur.tsv", "packing": D + "/work/data/pack_more.py", "measuring": D + "/work/data/measure.py", "creak lists": D + "/work/creak/lists_real/men_creak.json",
         "doubled vowels": D + "/work/pitchdouble/svd/proc/Diplophonie.npz", "healthy vowels": D + "/work/data/raw/svd/healthy.zip", "noises": D + "/esc/esc50.zip", "creak maker": D + "/work/creak/gen.py", "second creak maker": D + "/work/pitchnet/bench/creak2.py", "microphones": D + "/work/suppress/suppress.py"}
    S = PS.load(D + "/work/pitchdouble/split.py", "split_"); E = D + "/work/pitchdouble/egg"; bad = [k for k, f in F.items() if not os.path.exists(f)]; people = [s for s in S.NEURO_SEX if S.neuro(s) == ("closed" if CLOSED else "dev")]; bad += [f"read sentences, person {k + 1}" for k, s in enumerate(people) if not any(os.path.exists(f"{E}/{p}neuro-{s}.npz") for p in ("", "proc-"))]
    if not ears_root(): bad.append("EARS")
    print("MISSING: " + ", ".join(bad) if bad else "everything is there"); return not bad


def pack():
    """the closed archive's readers with nothing in any other archive and 100 s or more -> <out>/pack, 125 s of each; their pitch and quality measured on the processor"""
    import _winapi, runpy
    root = OUT + "/root"; os.makedirs(root, exist_ok=True); old = sys.argv
    try:
        for n, to in (("raw", D + "/closed_cv9"), ("meta", D + "/work/data/meta")): _winapi.CreateJunction(os.path.abspath(to), os.path.abspath(f"{root}/{n}"))
        if not os.path.exists(OUT + "/pack/cv22conf.json"): sys.argv = ["pack_more.py", f"--root={root}", f"--out={OUT}/pack", "--cap=125", "--min=100", "cv22conf:en_train_9.tar"]; runpy.run_path(D + "/work/data/pack_more.py", run_name="__main__")
    finally:
        sys.argv = old; [os.rmdir(f"{root}/{n}") for n in ("raw", "meta") if os.path.lexists(f"{root}/{n}")]; os.rmdir(root)      # the links only
    measure(OUT + "/pack", "cv22conf")


def measure(folder, corpus):
    import torch; torch.set_num_threads(2)
    f = D + "/work/data/measure.py"; old, sys.argv = sys.argv, ["measure.py", folder, corpus]
    try: exec(compile(open(f, encoding="utf8").read().replace('dev = "cuda"', 'dev = "cpu"'), f, "exec"), {"__name__": "__main__"})
    finally: sys.argv = old


SETS = dict(clean=make_clean, live=make_live, flute=make_flute, creaks=make_creaks, real=make_real, read=make_read, doubled=make_doubled, svd=make_svd, ears=make_ears, silence=make_silence, pitch=make_leak, start=make_start)
OWN = ("clean", "live", "flute", "creaks", "pitch", "start")      # of the 48 voices
if __name__ == "__main__":
    idle(); words = [a for a in sys.argv[1:] if not a.startswith("--")]; os.makedirs(OUT, exist_ok=True)
    if CLOSED and len(arg.get("open", "")) < 7: sys.exit("closed until everything is frozen: --open=<commit>")
    if "look" in words: sys.exit(0 if look() else 4)
    if CLOSED: open(OUT + "/opened.txt", "a").write(f"{time.strftime('%Y-%m-%d %H:%M')} {arg['open']} {' '.join(words) or arg.get('sets', 'all sets')}\n")
    if "pack" in words: pack(); sys.exit()
    MK.lazy(); MK.torch.set_num_threads(2); MK.S.suppressor = suppressor; want = arg["sets"].split(",") if arg.get("sets") else list(SETS)
    with ProcessPoolExecutor(int(MK.A["jobs"]), initializer=PR.start) as MK.pool:
        V = (Fresh if CLOSED else Practice)() if set(want) & set(OWN) else None
        for s in want:
            if os.path.exists(f"{OUT}/{s}.json"): print(s, "is there"); continue
            t0 = time.time(); MK.torch.manual_seed(SEED); SETS[s](V); print(f"  {s} took {time.time() - t0:.0f} s", flush=True)
    L = [dict(id=f"{s}--{i}", pack=f"{s}.i16", start=r["start"], n=r["n"], res=bool(r["res"])) for s in (*SETS, "healthy") if os.path.exists(f"{OUT}/{s}.json") for i, r in enumerate(json.load(open(f"{OUT}/{s}.json"))) if r.get("page")]
    json.dump(L, open(OUT + "/replay.json", "w")); print("for the page:", len(L), "recordings,", round(sum(r["n"] for r in L) / SR / 60), "min, with the resonance", round(sum(r["n"] for r in L if r["res"]) / SR / 60))
