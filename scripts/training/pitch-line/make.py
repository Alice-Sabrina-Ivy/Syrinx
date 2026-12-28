"""make.py -- the recordings of measurements/training-pitch-line-plan-2026-12-28.md, as streams for ../first-visit/log.mjs: the same words said again, by people who did not mean to change anything.

  python -I make.py --data=<study folder> --out=<dir> [--few] <set> ..      sets: avid, avidmouth, ears, earsmouth, ends, teachers, creaky; then praat (adds Praat's pitch to ears and teachers)

Only people who were open before. -> <out>/<set>.i16 (16 kHz) and <set>.json, rows as ../first-visit/make.py writes them; a part has text (which words) and way (soft, normal, ..), and in
the mouth sets pct. half: "choose" or "count", by lot. The sounds are test sounds; nothing is trained on them."""
import csv, glob, importlib.util, json, math, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ARGS = sys.argv[1:]; arg = {k: (v or "1") for k, _, v in (a[2:].partition("=") for a in ARGS if a.startswith("--"))}; SETS = [a for a in ARGS if not a.startswith("--")]
def module(name, f): spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, "..", f)); m = importlib.util.module_from_spec(spec); sys.argv = [f, f"--data={arg['data']}", f"--out={arg['out']}"]; spec.loader.exec_module(m); return m
def alone(name, f):
    """a script whose own helpers have the names of others that are loaded already"""
    old = {k: sys.modules.pop(k) for k in ("common", "sets", "make", "mic_sets", "praat", "confirm") if k in sys.modules}; m = module(name, f); sys.modules.update(old); return m
F = module("first_visit", "first-visit/make.py"); np, sf, T = F.np, F.sf, F.T
D, OUT, FEW, SR = arg["data"], arg["out"], "few" in arg, 16000; os.makedirs(OUT, exist_ok=True); crc, draw = F.crc, F.draw
WAYS = ("soft", "normal", "loud", "veryloud"); AVID = D + "/work/creak/data/avid"


def lot(L, name):
    """[(id, sex)] -> {id: (person, sex, half)}: every other one chooses, by sex; the lot is thrown with the id"""
    R = {}
    for sex in "FM":
        for i, p in enumerate(sorted((p for p, s in L if s == sex), key=lambda p: crc("pitch line", name, p))): R[p] = (f"{name}-{'w' if sex == 'F' else 'm'}{i + 1:02d}", sex, ("choose", "count")[i % 2])
    return R
def mouth(x, pct):
    """the sound pct brighter, the pitch as it was (Praat's Change gender: formants only)"""
    import parselmouth; from parselmouth.praat import call
    y = call(parselmouth.Sound(np.asarray(x, float), SR), "Change gender", 50, 600, 1 + pct / 100, 0, 1, 1).values[0]; y = np.pad(y, (0, max(0, len(x) - len(y))))[:len(x)]; return y * T.active(x) / T.active(y)
def stream(o, id, parts, room, **who):
    """parts: [(sound, row)], .02 a usual voice; room 1: a microphone at a desk"""
    s = F.Stream()
    for y, row in parts: s.add(y, **row).rest(1.4)
    person = who["person"]; x = s.sound(draw(person, "still"), -70); o.put(f"{id}-{room}", F.in_room(x, draw(person, "room")) if room else x, room=room, parts=s.parts, **who)


# ---------------------------------------------------------------- avid: soft, normal, loud, very loud, one after the other
SYLLABLES = [4, 5, 5, 5, 6, 5, 5, 7, 6, 4, 6, 6, 5, 6, 9, 9, 12, 7, 7, 8, 9, 10, 8, 8, 9]
def sounds_of(e, gap=12):
    on = e > max(np.percentile(e, 10) + 9, np.percentile(e, 99) - 50); L, i = [], 0
    while i < len(on):
        if not on[i]: i += 1; continue
        j = i
        while j < len(on) and on[j:j + gap].any(): j += 1
        while not on[j - 1]: j -= 1
        if j - i >= 12: L.append((i, j))
        i = j
    return L
def locate(y, levels, most=6):
    """Which stretch is which of the 100 sentences? levels: what the corpus says of each file, in the order they were spoken. The cheapest way through: a stretch (up to `most` sounds with rests
    under .9 s) whose level fits the file's, 10 ms steps; one offset a person. -> [[sentence 1..25, way, from s, to s, level off by dB]]"""
    n = 160; p = np.add.reduceat(y[:len(y) // n * n] ** 2, np.arange(0, len(y) // n * n, n)) / n; e = 10 * np.log10(np.convolve(p, np.ones(3) / 3, "same") + 1e-12); G = sounds_of(e); cs = np.r_[0, np.cumsum(p)]; N = len(G)
    level = lambda a, b: 10 * np.log10((cs[G[b][1]] - cs[G[a][0]]) / (G[b][1] - G[a][0]) + 1e-12); fits = lambda a, m: a + m < N and all(G[k + 1][0] - G[k][1] < 90 for k in range(a, a + m))
    J = [[(m, level(a, a + m), (G[a + m][1] - G[a][0]) * .01) for m in range(most) if fits(a, m)] for a in range(N)]; middle = np.median([level(k, k) for k in range(N)]) - np.median([l for _, _, l in levels]); best = None
    for off in np.arange(middle - 14, middle + 14.1, 1.):
        for _ in range(2):      # again with the offset it has found
            K = len(levels); C = np.full((K + 1, N + 1), 1e9); C[0] = np.minimum(np.arange(N + 1), 40) * .5; B = {}
            for k, (i, w, l) in enumerate(levels):
                for a in range(N):
                    if C[k + 1, a] + 4 < C[k + 1, a + 1]: C[k + 1, a + 1] = C[k + 1, a] + 4; B[k + 1, a + 1] = None
                    if C[k, a] >= 1e8: continue
                    for m, v, d in J[a]:
                        q = C[k, a] + min(25, ((v - l - off) / 1.2) ** 2) + .7 * (np.log(d / (SYLLABLES[i] * .17 + .25)) / .3) ** 2
                        if q < C[k + 1, a + m + 1]: C[k + 1, a + m + 1] = q; B[k + 1, a + m + 1] = (a, m, v)
            total = [C[k].min() - 9 * k for k in range(K + 1)]; k = int(np.argmin(total)); j = int(np.argmin(C[k])); cost, L = total[k], []      # the recording was cut at 240 s: not all are there
            while k > 0:
                if B[k, j] is None: j -= 1; continue
                a, m, v = B[k, j]; L.append((k - 1, a, m, v)); k -= 1; j = a
            L = L[::-1]; new = float(np.median([v - levels[k][2] for k, a, m, v in L]))
            if best is None or cost < best[0]: best = (cost, L, new)
            off = new
    _, L, off = best; return [[levels[k][0] + 1, levels[k][1], round(G[a][0] * .01, 2), round(G[a + m][1] * .01, 2), round(float(v - levels[k][2] - off), 2)] for k, a, m, v in L]
def avid_people():
    """[(speaker, his 16 kHz speech, {sentence: {way: (from, to)}})] with the lot; the stretches are found once and kept in <out>/avid-where.json"""
    R = {}; keep = OUT + "/avid-where.json"
    for r in csv.DictReader(open(AVID + "/AVID/Repository 2/Metadata_with_labels_SENT.csv")): m = re.match(r"sp(\d+)_s(\d)_sen(\d+)_([a-z]+)", r["Filename"]); R[int(m[1]), int(m[2]), int(m[3]), m[4]] = (float(r["L_eqZF"]), r["Gender"][0])
    P = [v for v in range(1, 51) if v % 3]; where = json.load(open(keep)) if os.path.exists(keep) else {}; L = lot([(v, R[v, 1, 1, "soft"][1]) for v in P], "avid")
    for v in P[::9] if FEW else P:
        x, sr = F.read(f"{AVID}/raw/spk{v:02d}.flac"); y = F.to16(x[:, 0], sr)
        if str(v) not in where: where[str(v)] = locate(y, [(i, w, R[v, 1, i + 1, w][0] if (v, 1, i + 1, w) in R else R[v, 1, i + 1, "normal"][0] + 7) for i in range(25) for w in WAYS]); json.dump(where, open(keep, "w"))
        by = {}
        for i, w, a, b, q in where[str(v)]:
            if abs(q) <= 1.5: by.setdefault(i, {})[w] = (a, b)
        whole = [i for i, d in sorted(by.items()) if all(w in d for w in WAYS[:3])]; pairs = [(whole[k], whole[k + 1]) for k in range(0, len(whole) - 1, 2)]
        if len(pairs) < 4: print("left out:", L[v][0], len(pairs), "takes"); continue
        y = y * F.VOICE / np.median([T.active(y[int(by[i]["normal"][0] * SR):int(by[i]["normal"][1] * SR)]) for i in whole]); piece = lambda i, w: y[max(0, int((by[i][w][0] - .05) * SR)):int((by[i][w][1] + .05) * SR)]
        yield dict(zip(("person", "sex", "half"), L[v])), [(np.r_[piece(i, w), np.zeros(int(.2 * SR)), piece(j, w)], dict(text=k, way=w)) for k, (i, j) in enumerate(pairs) for w in WAYS if w in by[i] and w in by[j]]
def s_avid(o):
    for who, L in avid_people():
        for room in (0, 1): stream(o, who["person"], L, room, **who)
def s_avidmouth(o):
    for who, L in avid_people(): stream(o, "mouth-" + who["person"], [(mouth(y, p), dict(q, pct=p)) for y, q in L if q["way"] != "veryloud" for p in (10, -10)], 0, **who)


# ---------------------------------------------------------------- ears: the same words usual, loud, low, high
def ears_people():
    sex = {r["speaker"]: r["sex"] for r in json.load(open(D + "/ears/ears.json"))}; L = lot(sorted(sex.items()), "ears"); K = alone("take_make", "take-reading/make.py")
    for p in sorted(L)[::9] if FEW else sorted(L):
        W, k = [], None
        for i in range(1, 9):
            Y = {}
            for st in ("regular", "loud", "lowpitch", "highpitch"): x, sr = F.read(f"{D}/ears/wav/{p}/rainbow_{i:02d}_{st}.wav"); y = F.to16(x[:, 0], sr); a, b = F.edges(y); Y[st] = y[max(0, a - 400):b + 400]
            u = Y["regular"]; e = np.convolve(u ** 2, np.ones(1600) / 1600, "same"); cuts = [0]      # 3 to 4.5 s, cut at the quietest moment
            while len(u) - cuts[-1] > 4.5 * SR and len(cuts) < 3: a = cuts[-1] + 3 * SR; cuts.append(a + int(e[a:min(len(u), cuts[-1] + int(4.5 * SR))].argmin()))
            if len(u) - cuts[-1] <= 4.5 * SR and len(u) - cuts[-1] >= 2.5 * SR and len(cuts) < 3: cuts.append(len(u))
            for st, y in Y.items():
                w = None if st == "regular" else K.along(u, y); to = lambda q: q if w is None else 0 if q == 0 else len(y) if q == len(u) else int(w[min(len(w) - 1, np.searchsorted(w[:, 0], q / 320)), 1] * 320)
                W += [(y[to(cuts[n]):to(cuts[n + 1])], dict(text=10 * i + n, way=st)) for n in range(len(cuts) - 1)]
        k = F.VOICE / np.median([T.active(y) for y, q in W if q["way"] == "regular"]); yield dict(zip(("person", "sex", "half"), L[p])), [(y * k, q) for y, q in W if len(y) > SR]
def s_ears(o):
    for who, L in ears_people():
        stream(o, who["person"], L, 0, **who); stream(o, who["person"], [(y, q) for y, q in L if q["way"] != "highpitch"], 1, **who)
def s_earsmouth(o):      # the first piece of every passage
    for who, L in ears_people(): stream(o, "mouth-" + who["person"], [(mouth(y, p), dict(q, pct=p)) for y, q in L if q["way"] != "highpitch" and q["text"] % 10 == 0 for p in (10, -10)], 0, **who)


def s_ends(o):
    """the home readers of the first visit, still room only: other words"""
    class Still:
        def put(q, id, x, **row):
            if row["room"] == 0: o.put(id, x, **{**row, "person": "ends-" + row["person"]})
    F.FEW = FEW; F.s_ends(Still())
def s_teachers(o):
    """three teachers, both sentences of every setting; what the three stand for is what they meant, not a measured truth"""
    V = ("low", "med", "high")
    for sp in ("001", "002", "003"):
        def get(k):
            L = []
            for f in ("key", "hit"):
                n = f"{D}/vvd/repo/resources/audios/vvd_files/{sp}/{'-'.join(k)}/{f}.wav"
                if not os.path.exists(n): return None
                x, sr = F.read(n); y = F.to16(x.mean(1), sr); a, b = F.edges(y); L.append(y[max(0, a - 400):b + 400])
            return np.r_[L[0], np.zeros(SR // 5), L[1]]
        L = [(y, dict(text=0, way=f"{a}-{w}", res=r)) for a in V for w in V for r in V if (y := get((a, r, w))) is not None]; k = F.VOICE / np.median([T.active(y) for y, _ in L]); stream(o, "teachers-" + sp, [(y * k, q) for y, q in L], 0, person="teachers-" + sp, sex="F", half="count")
def s_creaky(o):
    """the creakiest two neighbouring sentences (laryngograph) of each of avid's open creaky speakers"""
    for r in json.load(open(D + "/work/creak/lists_real/all.json")):
        if r["corpus"] != "avid" or r["split"] != "train" or r["var"] != "creak": continue
        y = F.resample_poly(np.fromfile(r["file"], "<f4").astype(float), 1, 3); y = y / T.active(y) * F.VOICE; hz, kind = (np.load(r["file"][:-4] + e) for e in (".npy", ".kind.npy")); best = None
        for p, q in zip(r["parts"], r["parts"][1:]):
            a, b = p[2], q[2] + q[3] / 100; i = slice(int(100 * a), int(100 * b)); h = hz[i]; voice = np.isnan(h) | (np.nan_to_num(h) > 0); share = float((np.nan_to_num(kind[i]) > 0)[voice].mean()) if voice.any() else 0
            if b - a < 8 and (best is None or share > best[0]): best = (share, a, b)
        if best: stream(o, "creaky-" + r["id"][5:10], [(y[max(0, int(best[1] * SR)):int(best[2] * SR)], dict(text=0, way="creak", share=round(best[0], 3)))], 0, person="creaky-" + r["id"][5:10], sex=r["sex"], half="count")

def s_praat(o):
    """not a set: the middle pitch (semitones over 1 Hz) of the parts of ears and teachers by Praat, where both its methods agree, as judge.js takes it: without the highest and the lowest fifth"""
    for name in ("ears", "teachers"):
        R = json.load(open(f"{OUT}/{name}.json"))
        for r in R:
            if r["room"]: continue
            x = np.fromfile(f"{OUT}/{name}.i16", np.int16, r["n"], offset=2 * r["start"]).astype(float) / 32768
            for p in r["parts"]: v = T.praat(x[int(p["a"] * SR):int(p["b"] * SR)], 800 if p["way"] == "highpitch" else 500)[0]; v = np.sort(12 * np.log2(v[np.nan_to_num(v) > 0])); k = len(v) // 5; p["st"] = round(float(v[k:len(v) - k].mean()), 3) if len(v) >= 20 else None
        json.dump(R, open(f"{OUT}/{name}.json", "w"))
    sys.exit()


for name in SETS: o = None if name == "praat" else F.Out(name); globals()["s_" + name](o); o.done()
