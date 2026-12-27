"""high_test.py -- voice over 400 Hz: the sounds, the truth and the tables of measurements/pitch-high-prereg-2026-12-23.md. Tests only, nothing here is trained on or shipped.

  python -I high_test.py sets  --ears=<wav folders by person> --vocalset=<folder of <singer>__<piece>__straight__*.wav> --esc=<esc50.zip> --speech=<rows of 48 kHz speech> --out=<dir>      -> <dir>/rows.json, s/
  python -I high_test.py truth --list=<rows.json> --swift=<swift-f0 model.onnx> --out=<dir> [--shard=0/2]                                            -> <dir>/<id>.npy, every 10 ms: Praat's autocorrelation, cross-correlation, SwiftF0 (Hz, 0: none), level dB
  python -I high_test.py score --list=<rows.json,..> --posts=<dir of scripts/pitch-net/high-voice.mjs> --truth=<dir> [--filter=<dir>] --limits=400,600,700 [--places=<json>]
         --filter: for posts made with --net, files <id>.f64 of 9 columns from an earlier run of the page's chain on the same rows; the first two and the filter's (the fifth) are as in high-voice.mjs. They must say the same pitch.
"""
import collections, glob, io, json, os, sys, zlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from scipy.signal import butter, resample_poly, sosfilt
from common import args, polite

FS, TOP, SEED = 48000, 1150.0, 20261223
CALLING = ("laugh", "angry", "agreeing", "singing")
QUIET = ("hiss, s-sounds, breath", "whisper")
PEOPLE = "breathing coughing sneezing clapping footsteps snoring drinking_sipping brushing_teeth"
rng = lambda *k: np.random.default_rng((SEED, zlib.crc32("|".join(map(str, k)).encode())))
db = lambda v: 10 ** (np.asarray(v) / 20)
rms = lambda x: np.sqrt(np.mean(np.square(x)) + 1e-20)


def loud(x): n = FS // 40; e = np.sqrt((x[:len(x) // n * n].reshape(-1, n) ** 2).mean(1)); return 20 * np.log10(np.percentile(e, 90) + 1e-9)
def soft_ends(x, s=.01): n = int(s * FS); x = x.copy(); x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n); return x


# ---------------------------------------------------------------- sounds
def whistle(g, n):
    """a tone of one or two partials that slides, with a little breath: 400-950 Hz"""
    t = np.arange(n) / FS; f = np.exp(np.interp(t, np.linspace(0, n / FS, 6), np.log(g.uniform(400, 950, 6) if g.random() < .5 else np.full(6, g.uniform(400, 950)) * g.uniform(.94, 1.06, 6)))); y = np.sin(2 * np.pi * np.cumsum(f) / FS); return y + db(-g.uniform(15, 40)) * np.sin(4 * np.pi * np.cumsum(f) / FS) + db(-30) * g.normal(size=n)


def beeps(g, n):
    y = np.zeros(n); f, m, every = g.uniform(400, 950), int(g.uniform(.08, .6) * FS), g.uniform(.3, 1.2); square = g.random() < .4
    for at in np.arange(.1, n / FS - .7, every): t = np.arange(m) / FS; s = np.sin(2 * np.pi * f * t); y[int(at * FS):int(at * FS) + m] += soft_ends(np.sign(s) * .6 if square else s, .004)
    return y


def hiss(g, n, kind):
    band = {"hiss": (1500, 9000), "s-sounds": (3500, 9500), "breath": (300, 3000)}[kind]; y = sosfilt(butter(2, band, "band", fs=FS, output="sos"), g.normal(size=n)); y /= rms(y); t = np.arange(n) / FS
    if kind == "hiss": return y
    w = np.zeros(n); at = .1
    while at < n / FS - .6: m = g.uniform(.08, .3) if kind == "s-sounds" else g.uniform(.4, 1.4); k = (t >= at) & (t < at + m); w[k] = np.sin(np.pi * (t[k] - at) / m) ** .7; at += m + g.uniform(.1, .6)
    return y * w


def phrases(rows):
    P = []
    for r in (r for r in rows if r["var"] == "L"):
        x = np.fromfile(r["file"], "<f4", count=40 * FS, offset=4 * 60 * FS).astype(float); n = FS // 40; e = 20 * np.log10(np.sqrt((x[:len(x) // n * n].reshape(-1, n) ** 2).mean(1)) + 1e-9); q = np.percentile(e, 95) - 30; k = 40
        while k < len(e) - 160:                                                              # .8-2.5 s that end where a pause of .3 s begins
            if (e[k:k + 12] < q).all() and e[k - 1] >= q and (e[k - 32:k] >= q).mean() > .7: P.append(soft_ends(x[max(0, k - 80) * n:k * n + n // 2] * db(-26 - loud(x)))); k += 80
            k += 1
    return P


def sets(a):
    import csv, zipfile, soundfile as sf
    from sets import GROUPS
    out = a["out"]; os.makedirs(out + "/s", exist_ok=True); rows = []
    def put(id, group, sex, spk, x, **more):
        x = np.asarray(x, float) + rng("room", id).normal(size=len(x)) * db(-78); m = np.abs(x).max(); x = x * min(1, .98 / m); f = f"{out}/s/{id}.f32"; x.astype("<f4").tofile(f); rows.append(dict(id=id, group=group, sex=sex, spk=spk, file=f, fmt="f32", sr=FS, start=0, n=len(x), **more))
    for spk, sex in json.load(open(a["ears"] + "/speakers.json")).items():
        S = lambda k, v: sf.read(f"{a['ears']}/{spk}/rainbow_{k:02d}_{v}.wav")[0]; usual = S(2, "regular"), S(8, "regular"); g = db(-26 - loud(np.concatenate(usual)))
        for cell, v, K in (("high", "highpitch", (1, 2, 3, 5, 6, 7, 8)), ("loud", "loud", (1, 2, 3, 4, 6, 7, 8))):
            X, T, n = [np.zeros(FS // 2)], [], FS // 2
            for name, x in [("usual", usual[0]), *((cell, S(k, v)) for k in K[:3]), ("usual", usual[1]), *((cell, S(k, v)) for k in K[3:])]: x = soft_ends(x * g); T.append(dict(name=name, start=n / FS, end=(n + len(x)) / FS)); X += [x, np.zeros(FS // 2)]; n += len(x) + FS // 2
            put(f"{cell}-{spk}", cell, sex, spk, np.concatenate(X), turns=T)
    for f in sorted(glob.glob(a["vocalset"] + "/*__straight__*.wav")):
        w = os.path.basename(f)[:-4].split("__")
        if w[0] in ("male3", "male11") or w[-1][-1] not in "eo": continue
        x, sr = sf.read(f); x = x if x.ndim == 1 else x[:, 0]; x = resample_poly(x - x.mean(), 160, 147) if sr == 44100 else x; put(f"sing-{w[0]}-{w[1]}-{w[-1][-1]}", "singers", "F" if w[0][0] == "f" else "M", w[0], np.concatenate([np.zeros(int(.6 * FS)), x[:20 * FS]]))
    # noises, each just after a phrase
    P = phrases(json.load(open(a["speech"])))
    z = zipfile.ZipFile(a["esc"]); m = next(n for n in z.namelist() if n.endswith("esc50.csv")); D = {}; G = {**GROUPS, **{c: "people without a voice" for c in PEOPLE.split()}}
    for r in csv.DictReader(io.StringIO(z.read(m).decode())):
        if r["fold"] != "5" and r["category"] in G: D.setdefault(r["category"], []).append(r["filename"])
    clip = lambda n: (lambda y, sr: resample_poly(y if y.ndim == 1 else y[:, 0], 160, 147))(*sf.read(io.BytesIO(z.read(m.rsplit("meta/", 1)[0] + "audio/" + n))))
    cells = {(c, G[c]): [clip(n) for n in np.random.default_rng(0).permutation(f)[8:24]] for c, f in D.items()}  # the bench has the first eight
    for c, f in (("whistle", whistle), ("beeps", beeps)): cells[c, "whistles and beeps"] = [f(rng(c, i), 5 * FS) for i in range(16)]
    for c in ("hiss", "s-sounds", "breath"): cells[c, QUIET[0]] = [hiss(rng(c, i), 5 * FS, c) for i in range(16)]
    turn = 0; order = rng("phrases").permutation(len(P))
    for (c, group), L in cells.items():
        X, T, n = [np.zeros(FS // 2)], [], FS // 2
        for i, y in enumerate(L): p = P[order[turn % len(P)]]; turn += 1; y = soft_ends(y / (np.abs(y).max() + 1e-9)); y = y * db(-26 - 6 * (i % 3) - loud(y)) if loud(y) > -60 else y * .05; gap = int(.15 * FS); T.append(dict(start=(n + len(p) + gap) / FS, end=(n + len(p) + gap + len(y)) / FS)); X += [p, np.zeros(gap), np.clip(y, -.9, .9), np.zeros(FS // 5)]; n += len(p) + gap + len(y) + FS // 5
        put(f"noise-{c}", "noise", "-", c, np.concatenate(X), kind=group, clips=T)
    json.dump(rows, open(out + "/rows.json", "w"), indent=0); T = collections.Counter()
    for r in rows: T[r["group"], r["sex"]] += r["n"] / FS / 60
    print(len(P), "phrases;", {k: round(v, 1) for k, v in T.items()}, "min")


# ---------------------------------------------------------------- truth
def heard(r, sr=16000):
    b = 2 if r["fmt"] == "i16" else 4; x = np.fromfile(r["file"], "<i2" if b == 2 else "<f4", count=r["n"], offset=r["start"] * b).astype(np.float32); x = x / 32768 if b == 2 else x; return x if r["sr"] == sr else resample_poly(x, sr, r["sr"]).astype(np.float32)


def at(T, t, v): j = np.clip(np.searchsorted(t, T), 1, len(t) - 1); j = np.where(np.abs(t[j - 1] - T) <= np.abs(t[j] - T), j - 1, j); return np.where(np.abs(t[j] - T) <= .0081, v[j], 0)
def praat(x, m, T): import parselmouth; p = getattr(parselmouth.Sound(x.astype(float), 16000), "to_pitch_" + m)(time_step=.01, pitch_floor=60., pitch_ceiling=TOP, silence_threshold=.002); return at(T, p.xs(), p.selected_array["frequency"])
def levels(x, F): return 10 * np.log10(np.convolve(np.pad(x * x, 200), np.ones(400) / 400, "valid")[::160][:F] + 1e-12)


def truth(a):
    import onnxruntime as ort
    o = ort.SessionOptions(); o.intra_op_num_threads = 1; net = ort.InferenceSession(a["swift"], o, providers=["CPUExecutionProvider"]); inp = net.get_inputs()[0].name; k, n = map(int, a.get("shard", "0/1").split("/")); os.makedirs(a["out"], exist_ok=True)
    for r in json.load(open(a["list"]))[k::n]:
        f = f"{a['out']}/{r['id']}.npy"
        if os.path.exists(f): continue
        x = heard(r); F = len(x) // 160 + 1; T = np.arange(F) * .01; C = [praat(x, m, T) for m in ("ac", "cc")]
        q, c = (np.asarray(v).ravel() for v in net.run(None, {inp: x[None]})[:2]); C.append(at(T, (np.arange(len(q)) * 256 + 127.5) / 16000, np.where((c > .9) & (q > 45) & (q < TOP), q, 0)))
        C.append(levels(x, F)); np.save(f + ".part.npy", np.stack([np.pad(v[:F], (0, max(0, F - len(v)))) for v in C], 1).astype("<f4")); os.replace(f + ".part.npy", f)
    print("done")


# ---------------------------------------------------------------- tables
def grid(t, hz, F):
    """values every 12.5 ms -> every 10 ms, along the straight line between neighbours; 0 where there is none"""
    T = np.arange(F) * .01; j = np.clip(np.searchsorted(t, T), 1, len(t) - 1); a, b = hz[j - 1], hz[j]; w = np.clip((T - t[j - 1]) / np.maximum(t[j] - t[j - 1], 1e-9), 0, 1)
    o = np.where((a > 0) & (b > 0), np.exp((1 - w) * np.log(np.maximum(a, 1)) + w * np.log(np.maximum(b, 1))), np.where(w < .5, a, b)); o[(T < t[0] - .007) | (T > t[-1] + .007)] = 0; return o


def runs(m, gap=0):
    d = np.diff(np.r_[0, m.astype(int), 0]); o = []
    for i, j in zip(np.flatnonzero(d == 1), np.flatnonzero(d == -1)):
        if o and i - o[-1][1] <= gap: o[-1][1] = j
        else: o.append([i, j])
    return o


def level(t, v, at, s=1.5, least=1):
    """median of the values > 0 in the s seconds before each moment of `at`; 0: fewer than `least`"""
    k = v > 0; t, v = t[k], v[k]; i, j = np.searchsorted(t, at - s, "right"), np.searchsorted(t, at + 1e-9, "right"); return np.array([np.median(v[p:q]) if q - p >= least else 0 for p, q in zip(i, j)])


near = lambda x, y, st=1.: (x > 0) & (y > 0) & (np.abs(12 * np.log2(np.maximum(x, 1e-9) / np.maximum(y, 1e-9))) <= st)



def score(a):
    L = [int(v) for v in a["limits"].split(",")]; rows = [r for f in a["list"].split(",") for r in json.load(open(f))]; C = collections.defaultdict(collections.Counter); E = collections.defaultdict(list); N = collections.defaultdict(collections.Counter); who = collections.defaultdict(set); places = []
    for r in rows:
        f = f"{a['posts']}/{r['id']}.f64"
        if not os.path.exists(f): print("no posts:", r["id"]); continue
        v = np.fromfile(f).reshape(-1, 8 + len(L))
        if v[0, 4] == -2: w = np.fromfile(f"{a['filter']}/{r['id']}.f64").reshape(-1, 9); v = v[len(v) - len(w):]; assert np.array_equal(w[:, 0], v[:, 0]) and np.array_equal(w[:, 1], np.where(v[:, 1] > 400, 0, v[:, 1])), r["id"]; v[:, 4] = w[:, 4]
        t, hz, shown = v[:, 0], v[:, 1], v[:, 4] != 0
        if r["group"] == "noise" or r["group"] == "whisper":
            for q in r.get("clips", [dict(start=.5, end=t[-1])]):
                k = (t >= q["start"]) & (t < q["end"]); late = k & (t >= q["start"] + 2.2)
                for key in ((r.get("kind", "whisper"), r["spk"]), (r.get("kind", "whisper"), "")) if r["group"] == "noise" else (("whisper", ""),):
                    n = N[key]; n["n"] += k.sum(); n["late"] += late.sum()
                    for l in L: d = k & (hz > 0) & (hz <= l); n["page", l] += (d & shown).sum(); n["alone", l] += (d & shown & late).sum(); n["raw", l] += d.sum()
            continue
        R = np.load(f"{a['truth']}/{r['id']}.npy"); F = len(R); T = np.arange(F) * .01; c = R[:, 2]; ok = (near(c, R[:, 0]) | near(c, R[:, 1])) & (R[:, 3] > np.percentile(R[:, 3], 97) - 30) & (T > .5); c = np.where(ok, c, 0)
        G = {l: grid(t, np.where(shown & (hz <= l), hz, 0), F) for l in L}
        cells = [("speech: " + r["group"], np.ones(F, bool))]
        if r["group"] in ("practice", "high", "loud"):
            name = lambda *w: np.any([(T >= q["start"]) & (T < q["end"]) for q in r["turns"] if q["name"] in w] or [np.zeros(F, bool)], 0)
            cells = [("practice", np.ones(F, bool)), ("calling", name(*CALLING)), ("practice, high part", name("high"))] if r["group"] == "practice" else [(r["group"], name(r["group"]))]
        elif r["group"] == "singers": cells = [("singers", np.ones(F, bool))]
        lv = {}
        if r["group"] in ("high", "singers"): want = level(T, c, T, least=30); lv = {l: level(t, np.where(shown & (hz <= l), hz, 0), T) for l in L}
        for name, m in cells:
            q = C[name, r["sex"]]; o = m & (c > 400); q["voice"] += (m & ok).sum() * .01; q["over"] += o.sum() * .01
            if o.sum() >= 20: who[name, r["sex"]].add(r["spk"])
            for l in L:
                g = G[l]; q["none", l] += (o & (g == 0)).sum() * .01; H = [h for h in runs(m & (c > 330) & (g == 0), 2) if h[1] - h[0] >= 3]; q["breaks", l] += len(H); d = o & (g > 0); q["drawn", l] += d.sum() * .01; q["right", l] += (d & near(g, c)).sum() * .01; q["octave", l] += (d & (near(2 * g, c) | near(g, 2 * c))).sum() * .01
                own = np.interp(T, t, (v[:, 8 + L.index(l)] == 0).astype(float)) > .5; q["grey", l] += (m & ok & own).sum() * .01
                if l == L[-1]: places += [dict(id=r["id"], cell=name, a=h[0] * .01, b=h[1] * .01, what="hole") for h in H] + [dict(id=r["id"], cell=name, a=h[0] * .01, b=h[1] * .01, what="wrong") for h in runs(d & ~near(g, c), 1) if h[1] - h[0] >= 3]
                if lv and name in ("high", "singers"): k = m & ok & (want > 350); s = lv[l][k]; E[name, r["sex"], l] += [np.where(s > 0, np.abs(12 * np.log2(np.maximum(s, 1) / want[k])), np.nan)]
            j = np.clip(np.round(t / .01).astype(int), 1, F - 2); tr = np.stack([near(hz, R[j + i, n]) for i in (-1, 0, 1) for n in range(3)]).any(0)
            for l in L[1:]:
                for x, y in runs(shown & (hz > 400) & (hz <= l) & m[np.minimum(j, F - 1)]):
                    if y - x >= 2 and tr[x:y].mean() < .5: q["stray", l] += 1; q["stray s", l] += (y - x) * .0125; places += [dict(id=r["id"], cell=name, a=float(t[x]), b=float(t[y - 1]), what="stray", hz=float(np.median(hz[x:y])))] if l == L[-1] else []
    per = lambda v, q: 60 * v / max(q["voice"], 1e-9); pc = lambda x, y: 100 * x / max(y, 1e-9)
    print("voice over 400 Hz: s (% of voice, people) | no line, % | breaks a minute of voice | right within 1 st, % | octave off, % | stray pieces and s a minute | grey s a minute;  limits", L)
    for (name, sex), q in sorted(C.items()): print(f"{name[:34]:34s} {sex:2s} voice {q['voice']/60:6.1f} min, over {q['over']:6.1f} s ({pc(q['over'], q['voice']):4.1f} %, {len(who[name, sex])})", *(" | " + " / ".join(z(l) for l in L) for z in (lambda l: f"{pc(q['none', l], q['over']):5.1f}", lambda l: f"{per(q['breaks', l], q):5.2f}", lambda l: f"{pc(q['right', l], q['drawn', l]):5.1f}", lambda l: f"{pc(q['octave', l], q['drawn', l]):4.2f}", lambda l: f"{per(q['stray', l], q):.2f} {per(q['stray s', l], q):.3f}", lambda l: f"{per(q['grey', l], q):.2f}")))
    for (name, sex, l), e in sorted(E.items()): e = np.concatenate(e); print(f"number, own level over 350 Hz: {name} {sex} limit {l}: {len(e) * .01:.0f} s, no number {100 * np.isnan(e).mean():.1f} %, middle error {np.nanmedian(e):.2f} st, over 1 st {100 * np.nanmean(e > 1):.1f} %")
    print("\nnoise, % of the time with a line: on the page | alone, the filter closed | without the filter")
    kinds = [k for k in N if k[1]]; row = lambda name, n: print(f"{name[:40]:40s} {n['n'] / 80 / 60:5.1f} min", *(" | " + " / ".join(f"{pc(n[w, l], n[d]):5.1f}" for l in L) for w, d in (("page", "n"), ("alone", "late"), ("raw", "n"))))
    for k, n in sorted(N.items()): row(f"{k[0]}{': ' + k[1] if k[1] else ''}", n)
    print("mean of all kinds, page:", " / ".join(f"{np.mean([pc(N[k]['page', l], N[k]['n']) for k in kinds]):.2f}" for l in L)); q = [N[k] for k in N if k[1] == "" and k[0] in QUIET]; print("hiss, s-sounds, breath, whisper together:", " / ".join(f"{pc(sum(n['page', l] for n in q), sum(n['n'] for n in q)):.2f}" for l in L))
    if "places" in a: json.dump(places, open(a["places"], "w"), indent=0)


if __name__ == "__main__": polite(1); dict(sets=sets, truth=truth, score=score)[sys.argv[1]](args(sys.argv[2:]))
