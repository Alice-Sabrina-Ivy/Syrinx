"""deciding_set.py -- the set that decides between a calmer pitch line and the page as it is: recordings nobody had used to choose a rule or a decoder for the pitch line when the list
was frozen (deciding-set.json). A rule is chosen elsewhere, on the exam's scenes and the development lists; here it is scored once.

  python -I scripts/line-truth/deciding_set.py --data=<study folder> --out=<dir> spent                            who is not free any more -> <dir>/spent.json
  python -I scripts/line-truth/deciding_set.py --data=<study folder> --out=<dir> --spent=<dir>/spent.json [--part=0/2] make     the sounds, their truth and one row file each
  python -I scripts/line-truth/deciding_set.py --out=<dir> freeze [--list=scripts/line-truth/deciding-set.json]     checks every row against the list, or writes it

group          who and what                                                                                                  truth
larynx         19 people of PTDB-TUG, the sentences the creak lists had left; real creak, phrase ends, doubled voice         laryngograph; undecided where Praat says otherwise
reading        Norwegian readers (NST), close microphone                                                                     Praat's two methods agree, else undecided
far            the same corpus, other people, the microphone on the table across the room                                    of the close microphone, moved to where the two sounds agree
soft           the same corpus, other people, 10-20 dB softer than a normal voice over the same room noise                   of the recording before
noisy          the same corpus, other people, in a room with ESC-50 noises (folds 1-4) or music (MUSAN, kept out of training) 5-15 dB under the voice    of the recording before
video          the same corpus, other people, a second talker out of a small speaker 14 dB under the voice                   of the recording before, first talker only
talk           Spjallromur, free talk of ten Icelanders over the web, from the 81st second on (the start had been heard)     Praat
home           readers of Common Voice and Samromur through their own microphones                                            Praat
deep and light the same corpora, other people: their voice an octave apart in turn, at pauses, inside words and for .15-.35 s    made (WORLD): Praat times the ratio
fry            the same corpora, other people: phrase ends (.12-.45 s) and some places inside made into single pulses, or doubled stretches, by the second creak maker    made: the pulses set
song           the same corpora, other people: their vowels sung as a tune with leaps of 3-14 semitones and yodels            made (WORLD): the tune
Truth: Hz per 10 ms, 0 none, NaN undecided; kind 0 ordinary, 1 slow, 2 slow and irregular, 3 irregular, 4 doubled. People are named by the first ten digits of the sha1 of their corpus' own name."""
import glob, hashlib, io, json, os, pickle, sys, zlib
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../pitch/net"))
import numpy as np
from scipy.ndimage import uniform_filter1d
from scipy.signal import butter, resample_poly, sosfilt
from common import SR, args, load, polite

A = args(); polite(1); OUT = A["out"]; os.makedirs(OUT + "/s", exist_ok=True); os.makedirs(OUT + "/rows", exist_ok=True)
sha = lambda s: hashlib.sha1(s.encode()).hexdigest()[:10]
rng_of = lambda *k: np.random.default_rng(zlib.crc32("|".join(map(str, ("deciding",) + k)).encode()))


def put(id, x, truth, kind, group, sex, person, source, closures=None, at=SR, **more):
    x = np.asarray(x, float); y = x if at == 48000 else resample_poly(x, 48000 // at, 1); y = (y * min(1, .97 / (np.abs(y).max() + 1e-9))).astype("<f4"); F = len(y) // 480; fit = lambda v: np.pad(np.asarray(v, np.float32), (0, max(0, F - len(v))))[:F]; T, K = fit(truth), fit(kind); b = f"{OUT}/s/{id}"
    T = np.where(np.arange(F) < 30, np.where(T > 0, np.nan, T), T).astype(np.float32); y.tofile(b + ".f32"); np.save(b + ".truth.npy", T); np.save(b + ".kind.npy", K); h = hashlib.sha256(y.tobytes() + T.tobytes() + K.tobytes())
    if closures is not None: c = np.asarray(closures, np.float32); np.save(b + ".closures.npy", c); h.update(c.tobytes())
    json.dump(dict(id=id, group=group, sex=sex, speaker=person, source=source, seconds=round(F / 100, 2), known=round(float((T > 0).sum()) / 100, 2), creak=round(float(((K > 0) & (T > 0)).sum()) / 100, 2), undecided=round(float(np.isnan(T).sum()) / 100, 2), sha256=h.hexdigest(), **more), open(f"{OUT}/rows/{id}.json", "w"))


def make():
    from sets import active, esc, praat, quieter, room, shaped, slips, world
    from mic_sets import heard
    D = A["data"]; W = D + "/work"; PD = W + "/pitchdouble"; jl = lambda f: json.load(open(f, encoding="utf8")); todo = []
    # ---------------------------------------------------------------- larynx
    P = W + "/creak/data/ptdb/SPEECH DATA"; used = {}
    for l in ("men_creak", "women_creak", "controls", "creak_more"):
        for r in jl(W + f"/creak/lists_real/{l}.json"):
            if r["corpus"] == "ptdb": used.setdefault(r["speaker"][5:], set()).update(p[0] for p in r["parts"])
    def larynx(s):
        import soundfile as sf; o = pickle.load(open(W + f"/creak/real/tr/ptdb-{s}.pkl", "rb")); X, T, K, C, n, names = [], [], [], [], 0, []
        for r in o:
            if r["utt"] in used[s]: continue
            f = f"{P}/{'MALE' if s[0] == 'M' else 'FEMALE'}/MIC/{s}/mic_{s}_{r['utt']}.wav"
            if not os.path.exists(f): continue
            x, sr = sf.read(f); v = np.flatnonzero(r["rate"] > 0)
            if len(v) < 40: continue
            a, b = max(0, v[0] - 45), min(len(r["rate"]) - 1, v[-1] + 60, len(x) // 480); y = x[a * 480:b * 480].copy(); e = np.linspace(0, 1, 480); y[:480] *= e; y[-480:] *= e[::-1]; X.append(y); T.append(r["rate"][a:b]); K.append(r["kind"][a:b]); p = r["pulses"]; p = p[(p[:, 0] >= a * .01) & (p[:, 0] < b * .01)]; C.append(np.c_[p[:, 0] - a * .01 + n * .01, p[:, 1]]); n += b - a; names.append(r["utt"])
        x = np.concatenate(X); x = x / active(x, 48000) * .05; T, K = np.concatenate(T).astype(float), np.concatenate(K); p = praat(resample_poly(x, 1, 3), 600)[0]; p = np.pad(np.nan_to_num(p), (0, len(T)))[:len(T)]; T[(K == 0) & (p > 0) & (T > 0) & (np.abs(np.log2(np.maximum(T, 1) / np.maximum(p, 1))) > .25)] = np.nan      # ordinary voice, and the sound says another pitch than the folds: undecided
        put(f"larynx-{s}", x + rng_of(s).normal(0, 10 ** (-80 / 20), len(x)), T, K, "larynx", s[0], sha("ptdb:" + s), "PTDB-TUG", np.concatenate(C), at=48000, sentences=names)
    todo += [(larynx, (s,)) for s in sorted(used)]
    # ---------------------------------------------------------------- NST: 49 people the hunt had not heard
    N = {k: jl(W + f"/data/pack/nst-{k}.json") for k in ("close", "distant")}; M = {k: np.memmap(W + f"/data/pack/nst-{k}.i16", "<i2", "r") for k in N}; heardby = {r["spk"] for r in jl(PD + "/round5/hunt-pitch/rows.json")}
    who = {x: sorted((r for r in N["close"] if r["sex"] == x and not any(h in r["speaker"] for h in heardby if h.startswith("no"))), key=lambda r: sha("deciding" + r["speaker"])) for x in "FM"}; far = {r["speaker"].split(":")[1]: r for r in N["distant"]}
    sound = lambda k, r: np.asarray(M[k][r["start"]:r["start"] + r["n"]], float) / 32768
    def second(k):
        """a talker for the loudspeaker: of the readers whose sex nobody wrote down"""
        J = [r for r in CV["cv22"] if r["sex"] == "" and r["n"] > 960000]; r = sorted(J, key=lambda r: sha("video" + r["speaker"]))[k]; return np.asarray(CVM["cv22"][r["start"]:r["start"] + r["n"]], float) / 32768, sha(r["speaker"])
    def nst(group, x, k, r):
        g = rng_of(group, r["speaker"]); z = sound("close", r); z = z / active(z) * .05; c = slips(praat(z)[0]); id = f"{group}-{x}{k}"; who1 = sha(r["speaker"]); src = "NST Norwegian"; K = np.zeros(len(c)); more = {}
        if group == "reading": y = z
        if group == "soft": db = float(g.uniform(10, 20)); y = quieter(z, g, db); more = dict(softer_db=round(db, 1))
        if group == "noisy":
            u, m, files = [], 0, []
            if k % 2: J = [q for q in jl(W + "/pitchnet/musan/pack/noise.json") if q["kind"] == "music" and not q["train"] and q["n"] > 90 * SR]; Q = np.memmap(W + "/pitchnet/musan/pack/noise.i16", "<i2", "r"); q = J[g.integers(len(J))]; o = int(g.integers(q["n"] - 80 * SR)); u, files = [np.asarray(Q[q["start"] + o:q["start"] + o + len(z)], float)], [os.path.basename(q["file"])]
            else:
                E, clip = esc(dict(data=D)); L = sorted(sum((v for v in E.values()), []))
                while m < len(z): f = L[g.integers(len(L))]; v = resample_poly(clip(f), 160, 441); v = v / (np.sqrt((v ** 2).mean()) + 1e-4); u.append(v); m += len(v); files.append(f)
            u = np.concatenate(u)[:len(z)]; u = u / np.sqrt((u ** 2).mean())
            db = float(g.uniform(5, 15)); y, _ = heard(z, "room", g); y = y / active(y) * .05; y = y + u * active(y) * 10 ** (-db / 20); more = dict(noise_db=round(-db, 1), noise=files)
        if group == "video":
            v, other = second(2 * k + (x == "M")); v = np.resize(v, len(z)); v = sosfilt(butter(2, [250, 6500], "band", fs=SR, output="sos"), v); v, _ = heard(v, "room", g); y = z + v / active(v) * .05 * 10 ** (-14 / 20); more = dict(other=other)
        if group == "far":
            q = far[r["speaker"].split(":")[1]]; w = sound("distant", q); y = w / active(w) * .035; lev = lambda s: 10 * np.log10(uniform_filter1d(s ** 2, 400)[::160] + 1e-9); Lc, Lf = lev(z), lev(w); t = np.full(len(w) // 160 + 1, np.nan); got = 0
            for e, (b, m) in enumerate(q["clips"]):      # the same sentences, cut a little differently, one or the other missing
                b -= q["start"]; h = Lf[b // 160:(b + m) // 160]; best = (-1, 0, 0)
                for a, n in r["clips"][max(0, e - 2):e + 3]:
                    a -= r["start"]; p = Lc[a // 160:(a + n) // 160]
                    for s in range(-60, 61):
                        i0, i1 = max(0, s), min(len(h), len(p) + s)
                        if i1 - i0 > 60: best = max(best, (np.corrcoef(h[i0:i1], p[i0 - s:i1 - s])[0, 1], s, a, n))
                if best[0] < .85: continue
                # to the sample: the two sounds themselves (the way to the far microphone delays the sound; the page hears the far one)
                s, a, n = best[1:]; p = Lc[a // 160:(a + n) // 160]; i0, i1 = max(0, s), min(len(h), len(p) + s); u, v = w[b + i0 * 160:b + i1 * 160], z[a + (i0 - s) * 160:a + (i1 - s) * 160]; m2 = min(len(u), len(v)); u, v = u[:m2], v[:m2]; f = np.fft.irfft(np.fft.rfft(u, 2 * m2) * np.conj(np.fft.rfft(v, 2 * m2)), 2 * m2); L = np.r_[f[-320:], f[:321]]; d = int(np.argmax(np.abs(L))) - 320; j = np.arange(b // 160 + i0, b // 160 + i1); src10 = np.round(j - b // 160 - s + a // 160 - d / 160).astype(int); ok = (src10 >= 0) & (src10 < len(c)) & (j < len(t)); t[j[ok]] = c[src10[ok]]; got += 1
            c = t; K = np.zeros(len(c)); more = dict(clips=f"{got} of {len(q['clips'])}")
        put(id, y, c, K, group, x, who1, src, **more)
    # ---------------------------------------------------------------- Common Voice and Samromur: whoever is left
    CV = {k: jl(W + f"/data/pack2/{k}.json") for k in ("cv22", "sm")}; CVM = {k: np.memmap(W + f"/data/pack2/{k}.i16", "<i2", "r") for k in CV}; ST = {r["speaker"]: r for k in CV for r in jl(W + f"/data/pack2/{k}.stats.json")}
    S = jl(A["spent"]); gone, hashes = set(S["speakers"]), set(S["hashes"])
    free = {x: sorted((r for k in CV for r in CV[k] if r["sex"] == x and r["speaker"] not in gone and sha(r["speaker"]) not in hashes and r["n"] >= 50 * SR and ST[r["speaker"]]["odd"] < .1), key=lambda r: sha("deciding" + r["speaker"])) for x in "FM"}
    def voice(r, sec): k = r["speaker"].split(":")[0]; z = np.asarray(CVM[k][r["start"]:r["start"] + min(r["n"], int(sec * SR))], float) / 32768; return z / active(z) * .05
    def runs(m): return np.flatnonzero(np.diff(np.r_[0, m.astype(int), 0])).reshape(-1, 2)
    def reader(group, x, k, r):
        g = rng_of(group, r["speaker"]); z = voice(r, 60 if group != "song" else 40); c0, some = praat(z); c = slips(c0); K = np.zeros(len(c)); more = {}; v = some[some > 0]; med = float(np.median(v)); src = "Common Voice 22" if r["speaker"].startswith("cv") else "Samromur"
        if group == "home": y = z
        if group == "deep and light":
            sec = len(z) / SR; base = np.clip(med, 85, 130) if x == "M" else np.clip(med, 170, 240); hi = 2 ** g.uniform(.75, 1.15); lo = 1.; lo, hi = (1 / hi, 1.) if x == "F" else (lo, hi); at = [0.]
            while at[-1] < sec: at.append(at[-1] + (g.uniform(.15, .35) if len(at) > 1 and g.random() < .3 else g.uniform(.8, 3)))
            at = np.array(at); ways = np.where(np.searchsorted(at, np.arange(int(sec / .005) + 2) * .005, side="right") % 2, lo, hi) * base / med; ways = np.exp(uniform_filter1d(np.log(ways), 7)); y, _, _ = world(z, ways); T = np.arange(len(c)) * .01; c = c * np.where(np.searchsorted(at, T, side="right") % 2, lo, hi) * base / med
            for t in at[1:]:
                w = g.choice([0, 0, 0, .1, .2])
                if w: i0, i1 = int((t - w / 2) * SR), int((t + w / 2) * SR); h = np.ones(i1 - i0 + 320); h[:160] = np.linspace(1, 0, 160); h[160:-160] = 0; h[-160:] = np.linspace(0, 1, 160); j = np.arange(i0 - 160, i0 - 160 + len(h)); ok = (j >= 0) & (j < len(y)); y[j[ok]] *= h[ok]; c[(T >= t - w / 2) & (T <= t + w / 2)] = 0
                c[(np.abs(T - t) < .021) | (np.abs(T - t + w / 2) < .021) | (np.abs(T - t - w / 2) < .021)] = np.nan
            y = y / active(y) * .05 + shaped(len(y), g, room) * 10 ** (-60 / 20); more = dict(changes=len(at) - 1)
        if group == "fry":
            import parselmouth; from parselmouth.praat import call; from closures import rate_track
            C = load(D + "/work/pitchnet/bench/creak2.py", "creak2"); pp = call(parselmouth.Sound(z, SR), "To PointProcess (periodic, cc)", 60, 500); t = np.array([call(pp, "Get time from index", i + 1) for i in range(int(call(pp, "Get number of points")))]); marks = [m for m in np.split(t, np.flatnonzero(np.diff(t) > .02) + 1) if len(m) > 2]; style = "weak" if k % 3 == 2 else "apart"
            if style == "weak": y, Q, H = C.weak(z, marks, g, .5)
            else:                                    # the last .12-.45 s before a pause, and one place in six inside
                cut, whole = [], []
                for i, m in enumerate(marks):
                    end = i + 1 == len(marks) or marks[i + 1][0] - m[-1] > .2; d = g.uniform(.13, .45)
                    if m[-1] - m[0] > d + .1 and (end or g.random() < 1 / 6): j = int(np.searchsorted(m, m[-1] - d)); cut.append(m[j:]); whole.append(m[:j + 1])
                    else: whole.append(m)
                y, Q, H = C.apart(z, cut, g, 1.); Q = whole + list(Q)
            n = len(c); q = rate_track(np.unique(np.concatenate(Q)), n)[0]; H = np.pad(H, (0, n))[:n]; ch = H > 0; edge = uniform_filter1d(ch.astype(float), 5); c = np.where(ch, np.where(q > 0, q, np.nan), c); c = np.where((edge > 0) & (edge < 1), np.nan, c); K = np.where(H == 2, 4, np.where(H == 3, 1, 0)); y = y / active(y) * .05 + shaped(len(y), g, room) * 10 ** (g.uniform(-66, -56) / 20); more = dict(style=style)
        if group == "song":
            import pyworld as pw
            f, tt = pw.harvest(z, SR, f0_floor=60, f0_ceil=500); f = pw.stonemask(z, f, tt, SR); sp, ap = pw.cheaptrick(z, f, tt, SR), pw.d4c(z, f, tt, SR); on = f > 0; slow = np.where(uniform_filter1d(on.astype(float), 9) > .99, .45, .9); pos = [0.]      # vowels held about twice as long
            while pos[-1] < len(f) - 2: pos.append(pos[-1] + slow[int(pos[-1])])
            j = np.array(pos[:-1]).astype(int); on = on[j]; n = len(j); lo, hi = (100, 330) if x == "M" else (190, 560); tune = np.zeros(n); i, note = 0, float(np.exp(g.uniform(*np.log((lo * 1.2, hi / 1.6))))); how = []; yodel = 0; back = note
            while i < n:
                if yodel: d = int(g.uniform(.12, .28) / .005); note = back * (2 ** (g.uniform(8, 12) / 12) if yodel % 2 else 1); yodel -= 1
                else:
                    d = int(g.uniform(.25, .9) / .005); step = float(g.choice([2, 3, 4, 5, 7, 8, 9, 12, 14], p=[.18, .14, .14, .12, .12, .08, .08, .1, .04])) * g.choice([-1, 1]); note = note * 2 ** (step / 12) if lo <= note * 2 ** (step / 12) <= hi else note * 2 ** (-step / 12); note = float(np.clip(note, lo, hi)); back = note; yodel = 6 if g.random() < .08 and note * 1.8 < hi * 1.3 else 0
                e = min(n, i + d); vib = g.uniform(0, .5) * np.sin(2 * np.pi * g.uniform(4.8, 6.2) * np.arange(e - i) * .005); tune[i:e] = np.log(note) + vib / 12 * np.log(2) * np.minimum(1, np.arange(e - i) / 40); i = e
            tune = np.exp(uniform_filter1d(tune, 7)); y = pw.synthesize(np.where(on, tune, 0.), sp[j].copy(), ap[j].copy(), SR); F = len(y) // 160 + 1; h = np.minimum(np.arange(F) * 2, n - 1); solid = uniform_filter1d(on.astype(float), 9)[h]; c = np.where(solid > .99, tune[h], np.where(solid < .01, 0, np.nan)); K = np.zeros(F); L = 10 * np.log10(uniform_filter1d(y ** 2, 480)[np.minimum(np.arange(F) * 160, len(y) - 1)] + 1e-12); c = np.where((c > 0) & (L < np.percentile(L, 97) - 35), np.nan, c); y = y / active(y) * .05 + shaped(len(y), g, room) * 10 ** (-60 / 20)
        put(f"{group.replace(' ', '-')}-{x}{k}", y, c, K, group, x, sha(r["speaker"]), src, **more)
    plan = dict(nst=[("reading", 5), ("far", 5), ("soft", 4), ("noisy", 5), ("video", 4)], cv=[("home", 4), ("deep and light", 5), ("fry", 6), ("song", 4)])
    for x in "FM":
        L = list(who[x])
        for group, n in plan["nst"]: todo += [(nst, (group, x, k, L.pop(0))) for k in range(n)]
        L = list(free[x]) + who[x][sum(n for _, n in plan["nst"]):]; print(x, len(who[x]), "NST people,", len(free[x]), "of Common Voice and Samromur left", flush=True)
        for group, n in plan["cv"]:
            for k in range(n):
                if not L: print("nobody left for", group, x, k); continue
                r = L.pop(0)
                if r["speaker"].startswith("nst"): print("skipped: only NST left for", group, x, k); continue
                todo.append((reader, (group, x, k, r)))
    # ---------------------------------------------------------------- free talk
    def talk(who1, sex):
        import pyarrow.parquet as pq, soundfile as sf
        t = sorted((r for r in pq.ParquetFile(W + "/data/pilot/spjall-test.parquet").read(columns=["speaker_id", "audio", "meta_start", "duration"]).to_pylist() if r["speaker_id"] == who1), key=lambda r: float(r["meta_start"])); g = rng_of("talk", who1); X, n, sofar, last = [], 0, 0, None
        for r in t:
            sofar += r["duration"]
            if sofar - r["duration"] < 81: continue
            x, sr = sf.read(io.BytesIO(r["audio"]["bytes"])); x = x if x.ndim == 1 else x[:, 0]; x = x if sr == SR else resample_poly(x, SR, sr); gap = .3 if last is None else float(np.clip(float(r["meta_start"]) - last, .05, 1.2)); last = float(r["meta_start"]) + r["duration"]; e = np.linspace(0, 1, 80); x = x.copy(); x[:80] *= e; x[-80:] *= e[::-1]; X += [np.zeros(int(gap * SR)), x]; n += len(x)
            if n > 110 * SR: break
        x = np.concatenate(X); x = x / active(x) * .05 + g.normal(0, 10 ** (-70 / 20), len(x)); c = praat(x)[0]; put(f"talk-{sha('spjall:' + who1)}", x, slips(c), np.zeros(len(c)), "talk", sex, sha("spjall:" + who1), "Spjallromur")
    todo += [(talk, q) for q in (("a_01119679", "F"), ("b_01119679", "M"), ("a_0f2c315c", "M"), ("a_2284fd64", "F"), ("b_2284fd64", "M"), ("b_2f1655ff", "F"), ("b_54ddefa8", "M"), ("a_7faf84e8", "M"), ("b_7faf84e8", "F"), ("a_f123a375", "F"))]
    i, n = map(int, A.get("part", "0/1").split("/")); todo = [q for q in todo if "only" not in A or q[0].__name__ in A["only"].split(",") or q[1][0] in A["only"].split(",")]
    for f, q in todo[i::n]: f(*q); print(f.__name__, *[v if isinstance(v, (str, int)) else "" for v in q], flush=True)


def spent():
    """everybody of Common Voice and Samromur who stands in a list of the study, written down once: the other lists go on growing"""
    W = A["data"] + "/work"; gone, hashes = set(), set()
    def walk(v):
        if isinstance(v, dict): [walk(q) for q in v.values()]
        elif isinstance(v, list): [walk(q) for q in v]
        elif isinstance(v, str) and v[:4] in ("cv22", "sm:0", "sm:1"): gone.add(v)
        elif isinstance(v, str) and len(v) == 10: hashes.add(v)
    for f in [W + f"/data/{q}.json" for q in ("pack/more", "pack2/more", "pack/cv22", "pack/sm")] + sorted(glob.glob(W + "/pitchdouble/round[5-9]/**/*.json", recursive=True)):
        q = f.replace("\\", "/")
        if "/calm-truth/" in q or "/priv" in q or "/private" in q: continue
        try:
            if os.path.getsize(f) < 4e7: walk(json.load(open(f, encoding="utf8")))
        except (ValueError, OSError): pass
    json.dump(dict(speakers=sorted(gone), hashes=sorted(hashes)), open(OUT + "/spent.json", "w")); print(len(gone), "people,", len(hashes), "hashes")


def freeze():
    rows = [json.load(open(f)) for f in sorted(glob.glob(OUT + "/rows/*.json"))]; whole = hashlib.sha256("".join(r["sha256"] for r in rows).encode()).hexdigest(); f = A.get("list", os.path.join(os.path.dirname(os.path.abspath(__file__)), "deciding-set.json"))
    if os.path.exists(f): old = json.load(open(f)); bad = [r["id"] for r, q in zip(rows, old["rows"]) if r["sha256"] != q["sha256"]]; assert whole == old["sha256"] and len(rows) == len(old["rows"]), f"not the frozen set: {bad[:5]}"; print("the frozen set,", whole)
    else: open(f, "w", newline="\n").write('{"sha256": "' + whole + '",\n "rows": [\n' + ",\n".join(json.dumps(r) for r in rows) + "\n]}\n"); print("frozen", len(rows), "rows,", whole)
    json.dump([dict(r, file=f"{OUT}/s/{r['id']}.f32", sure=r["group"] in ("deep and light", "fry", "song")) for r in rows], open(OUT + "/rows.json", "w"), indent=0)
    for g in sorted({r["group"] for r in rows}) + [None]: q = [r for r in rows if g in (None, r["group"])]; print(str(g or "all").ljust(15), *(f"{x}: {len({r['speaker'] for r in q if r['sex'] == x})} people, {sum(r['known'] for r in q if r['sex'] == x) / 60:.1f} min known, creak {sum(r['creak'] for r in q if r['sex'] == x):.0f} s" for x in "FM"), f"| {sum(r['seconds'] for r in q) / 60:.1f} min of sound, undecided {sum(r['undecided'] for r in q) / 60:.1f}")


dict(spent=spent, make=make, freeze=freeze)[sys.argv[-1]]()
