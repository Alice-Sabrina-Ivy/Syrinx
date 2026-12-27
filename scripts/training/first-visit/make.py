"""make.py -- the recordings the first visit's rules are tried on (measurements/training-first-visit-plan-2026-12-27.md), as streams for log.mjs.

  python -I make.py --data=<study folder> --out=<dir> [--few] <set> ..      sets: ends, talk, ears, avid, long, creak, fry, beside; then voiced, middles, texts (add what other rulers say)
Only people who were open before: EARS (its open part), AVID speakers whose number is no multiple of 3, readers kept for development by the resonance study, Icelandic conversations
(Spjallromur). People are numbered in the tables; no id of a corpus is written there.
-> <out>/<set>.i16 (16 kHz) and <set>.json rows { id, pack, start, n, person, sex, half ("look": seen while the rules were made, "score": not), room, parts: [{ a, b (s), .. }] }
"""
import collections, csv, glob, json, os, sys, zlib
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "..", "pitch", "net"))
arg = {k: (v or "1") for k, _, v in (a[2:].partition("=") for a in sys.argv[1:] if a.startswith("--"))}; SETS = [a for a in sys.argv[1:] if not a.startswith("--")]; sys.argv = sys.argv[:1]
import numpy as np, soundfile as sf
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt
import sets as T, mic_sets as M
D, OUT, FEW, SR = arg["data"], arg["out"], "few" in arg, 16000
try:
    import ctypes; k = ctypes.windll.kernel32; k.GetCurrentProcess.restype = ctypes.c_void_p; k.SetPriorityClass(ctypes.c_void_p(k.GetCurrentProcess()), 0x40)
except Exception: pass
crc = lambda *k: zlib.crc32("|".join(map(str, k)).encode()); draw = lambda *k: np.random.default_rng((20261227, crc(*k))); db = lambda v: 10 ** (v / 20)
VOICE = .02  # -34 dBFS: a usual voice; a very loud one still fits


def read(f):
    x, sr = sf.read(f, always_2d=True); return x, sr
def to16(x, sr): g = np.gcd(sr, SR); y = resample_poly(x, SR // g, sr // g); return y - y.mean()
def edges(y, d=32, gap=0):
    """where the sound begins and ends: 30 ms levels within d dB of the loud ones"""
    n = 160; e = np.convolve(y ** 2, np.ones(480) / 480, "same")[::n]; p = np.flatnonzero(e > np.percentile(e, 97) * 10 ** (-d / 10)); return p[0] * n, min(len(y), (p[-1] + 1) * n)


class Out:
    def __init__(o, name): o.name, o.f, o.rows, o.at = name, open(f"{OUT}/{name}.i16", "wb"), [], 0
    def put(o, id, x, **row):
        n = len(x) // 1200 * 1200; y = np.clip(np.round(x[:n] * 32768), -32768, 32767).astype(np.int16); o.f.write(y.tobytes()); o.rows.append(dict(id=id, pack=f"{o.name}.i16", start=o.at, n=n, **row)); o.at += n
    def done(o): o.f.close(); json.dump(o.rows, open(f"{OUT}/{o.name}.json", "w")); print(o.name, len(o.rows), "streams", round(o.at / SR / 60, 1), "min", dict(collections.Counter(r["sex"] for r in o.rows)), flush=True)

class Stream:
    """pieces with rests over a still room"""
    def __init__(s): s.L, s.t, s.parts = [], 0, []; s.rest(1.)
    def rest(s, sec): n = int(sec * SR); s.L.append(np.zeros(n)); s.t += n; return s
    def add(s, y, **more):
        y = y.copy(); m = 160; y[:m] *= np.linspace(0, 1, m); y[-m:] *= np.linspace(1, 0, m); s.parts.append(dict(a=round(s.t / SR, 3), b=round((s.t + len(y)) / SR, 3), **more)); s.L.append(y); s.t += len(y); return s
    def sound(s, g, room=-74): x = np.concatenate(s.L); return x + T.shaped(len(x), g, T.room) * db(room)
in_room = lambda x, g: M.heard(x, "room", g)[0] / .05 * T.rms(x)      # a microphone at a desk: low cut, the desk, a tail, noise 18-30 dB under the voice; the loudness stays
def at_arm(y, g, near):
    """the same small room; near: the mouth at half the distance: the direct sound twice as strong, with a directional microphone's extra bass, the tail as it was"""
    t60, drr = g.uniform(.2, .5), g.uniform(4, 12); t = np.arange(SR // 2) / SR; h = g.normal(size=len(t)) * 10 ** (-3 * t / t60) * (t > .004); h *= db(-drr) / np.sqrt((h ** 2).sum()); tail = fftconvolve(y, h)[:len(y)]
    return 2 * (y + .4 * sosfilt(butter(1, 200, "low", fs=SR, output="sos"), y)) + tail if near else y + tail


def ears_people():
    sex = {r["speaker"]: r["sex"] for r in json.load(open(D + "/ears/ears.json"))}; L = sorted(sex, key=lambda p: crc("first-visit", p)); n = collections.Counter(); R = []
    for p in L: n[sex[p]] += 1; R.append(dict(p=p, sex=sex[p], person=f"e{'w' if sex[p] == 'F' else 'm'}{n[sex[p]]:02d}", half="look" if n[sex[p]] <= 8 else "score"))
    return R[::5] if FEW else R
def ears_file(p, i, st): x, sr = read(f"{D}/ears/wav/{p}/rainbow_{i:02d}_{st}.wav"); y = to16(x[:, 0], sr); a, b = edges(y); return y[max(0, a - 800):b + 1600]
def cut(y, lo=2.8, hi=4.8):
    """the first words, up to the longest rest between lo and hi seconds"""
    if len(y) <= hi * SR: return y
    e = np.convolve(y ** 2, np.ones(1600) / 1600, "same"); a = int(lo * SR); return y[:a + int(np.argmin(e[a:int(hi * SR)])) + 400]

def s_ears(o):
    for q in ears_people():
        W = {(i, st): ears_file(q["p"], i, st) for i in range(1, 9) for st in (("regular", "loud", "highpitch", "lowpitch") if i <= 4 else ("regular", "loud"))}; k = VOICE / np.median([T.active(W[(i, "regular")]) for i in range(1, 9)]); s = Stream()
        for (i, st), y in W.items(): s.add(cut(y) * k, text=i, way=st).rest(1.2)
        for i in range(1, 9):
            for near in (0, 1): s.add(at_arm(cut(W[(i, "regular")]) * k, draw(q["person"], "arm"), near), text=i, way="near" if near else "arm").rest(1.2)
        x = s.sound(draw(q["person"], "still"), -70)
        for room in (0, 1): o.put(f"ears-{q['person']}-{room}", in_room(x, draw(q["person"], "room")) if room else x, person=q["person"], sex=q["sex"], half=q["half"], room=room, parts=s.parts)
def s_long(o):
    for q in ears_people():
        s = Stream(); W = [ears_file(q["p"], i, "regular") for i in range(1, 9)]; k = VOICE / np.median([T.active(y) for y in W])
        for i, y in enumerate(W): s.add(y * k, text=i + 1, way="regular").rest(.6)
        o.put(f"long-{q['person']}", s.sound(draw(q["person"], "long"), -70), person=q["person"], sex=q["sex"], half=q["half"], room=0, parts=s.parts)

def quads(y):
    """AVID: each sentence soft, normal, loud, very loud. Four neighbours that become louder from one to the next by 1.5 dB or more and last about as long"""
    n = int(.02 * SR); e = 10 * np.log10(np.convolve(y ** 2, np.ones(n) / n, "same")[::n] + 1e-12); on = e > max(np.percentile(e, 10) + 14, np.percentile(e, 99) - 45); S, i = [], 0
    while i < len(on):
        if not on[i]: i += 1; continue
        j = i
        while j < len(on) and on[j:j + 22].any(): j += 1
        if (j - i) * .02 >= .5: S.append((i * .02, j * .02, float(np.percentile(e[i:j], 85))))
        i = j
    Q, i = [], 0
    while i + 4 <= len(S):
        q = S[i:i + 4]; l = [v[2] for v in q]; d = [v[1] - v[0] for v in q]
        if min(np.diff(l)) >= 1.5 and max(d) <= 1.6 * min(d) and q[3][0] - q[0][0] < 22: Q.append(q); i += 4
        else: i += 1
    return Q
def s_avid(o):
    sex = {r["Speaker_ID"]: r["Gender"][0] for r in csv.DictReader(open(D + "/work/creak/data/avid/AVID/Repository 2/Metadata_with_labels_SENT.csv"))}; n = collections.Counter(); L = sorted((v for v in range(1, 51) if v % 3), key=lambda v: crc("first-visit", v))
    for v in L[::5] if FEW else L:
        x, sr = read(f"{D}/work/creak/data/avid/raw/spk{v:02d}.flac"); f = np.fft.rfftfreq(20 * sr, 1 / sr); P = [np.abs(np.fft.rfft(x[60 * sr:80 * sr, c])) ** 2 for c in (0, 1)]; c = int(np.argmax([p[f > 4000].sum() / p.sum() for p in P])); y = to16(x[:, c], sr); Q = quads(y); sx = sex[str(v)]; n[sx] += 1
        if len(Q) < 4: print("left out:", sx, len(Q), "sentences found"); continue
        y *= VOICE / np.median([T.active(y[int(q[1][0] * SR):int(q[1][1] * SR)]) for q in Q]); person = f"a{'w' if sx == 'F' else 'm'}{n[sx]:02d}"; s = Stream()
        for i in range(0, len(Q) - 1, 2):      # two neighbours make one take, about 3 s
            for j, w in enumerate(("soft", "normal", "loud", "veryloud")): u = [y[max(0, int((q[j][0] - .05) * SR)):int((q[j][1] + .05) * SR)] for q in Q[i:i + 2]]; s.add(np.r_[u[0], np.zeros(int(.2 * SR)), u[1]], text=i // 2, way=w).rest(1.2)
        x = s.sound(draw(person, "still"), -74)
        for room in (0, 1): o.put(f"avid-{person}-{room}", in_room(x, draw(person, "room")) if room else x, person=person, sex=sx, half="look" if n[sx] % 3 == 0 else "score", room=room, parts=s.parts)

def s_ends(o):
    """single sentences read at home, and the first sentence of the rainbow text: where does the page think they end?"""
    n0 = len(json.load(open(D + "/train.json"))); Mo = json.load(open(D + "/work/data/pack2/more.json")); C = {r["speaker"]: r for f in ("cv22", "sm") for r in json.load(open(f"{D}/work/data/pack2/{f}.json"))}; J = json.load(open(D + "/work/resonet/split.json")); k = 0
    for g in ("deep", "men", "women", "high"):
        for j, i in enumerate(J["cal"][g][::6] if FEW else J["cal"][g]):
            q = Mo[i - n0]; c = C[q["speaker"]]; x = np.fromfile(f"{D}/work/data/pack2/{q['file']}", np.int16, q["n"], offset=2 * q["start"]).astype(float) / 32768; L = [(a - c["start"], m) for a, m in c["clips"] if a + m - c["start"] <= q["n"] and 2 * SR <= m <= 11 * SR]; person = f"r{g}{j:02d}"; me = dict(person=person, sex="F" if g in ("women", "high") else "M", half="look" if j % 2 else "score")
            for room, part in ((0, L[:8]), (1, L[:4]), (2, L[4:8])):      # still; at a desk; a loud room, 12 dB under the voice
                s = Stream()
                for a, m in part: y = x[a:a + m]; y = y - y.mean(); a, b = edges(y); s.add(y[max(0, a - 1600):b + 1600] / T.active(y) * VOICE, text=0, said=[round((a - max(0, a - 1600)) / SR, 3), round((b - max(0, a - 1600)) / SR, 3)]).rest(3.2)
                if part: z = s.sound(draw(person, "ends", room), -70); o.put(f"ends-{person}-{room}", in_room(z, draw(person, "room")) if room == 1 else z + T.shaped(len(z), draw(person, "loud"), T.room) * VOICE * db(-12) if room == 2 else z, room=room, parts=s.parts, **me)
def s_talk(o):
    for i, r in enumerate(json.load(open(D + "/work/data/pack/spjall.json"))):
        x = np.fromfile(D + "/work/data/pack/spjall.i16", np.int16, r["n"], offset=2 * r["start"]).astype(float) / 32768; s = Stream()
        for a, m in r["clips"]:
            a -= r["start"]
            if m >= 2 * SR and a + m <= r["n"]: y = x[a:a + m]; y = y - y.mean(); p, q = edges(y); s.add(y / T.active(y) * VOICE, text=0, said=[round(p / SR, 3), round(q / SR, 3)]).rest(3.2)
        o.put(f"talk-{i}", s.sound(draw("talk", i), -70), person=f"t{i}", sex=r["sex"], half="score", room=0, parts=s.parts)

def s_creak(o):
    """sentences with real creak and the same people's ordinary ones, with the laryngograph's truth"""
    for r in json.load(open(D + "/work/creak/lists_real/all.json")):
        if r["corpus"] != "avid" or r["split"] != "train": continue
        y = np.fromfile(r["file"], "<f4").astype(float)[:]; y = resample_poly(y, 1, 3); y = y / T.active(y) * VOICE; c = np.load(r["file"][:-4] + ".sub.npy"); np.save(f"{OUT}/truth-{r['id']}.npy", c); o.put(f"creak-{r['id'][5:]}", y + T.shaped(len(y), draw(r["id"]), T.room) * db(-74), person=r["id"][5:10], sex=r["sex"], half="look" if int(r["id"][8:10]) % 2 else "score", room=0, way=r["var"], truth=f"truth-{r['id']}.npy", parts=[dict(a=round(p[2], 3), b=round(p[2] + p[3] / 100, 3), text=i, way=r["var"]) for i, p in enumerate(r["parts"])])

def s_fry(o):
    """takes that are nearly all creak: the uneven and slow stretches (laryngograph, 60 ms or more) of a person's real creaky sentences, put one after the other, a short rest every .7 s"""
    for r in json.load(open(D + "/work/creak/lists_real/all.json")):
        if r["corpus"] != "avid" or r["split"] != "train" or r["var"] != "creak": continue
        y = resample_poly(np.fromfile(r["file"], "<f4").astype(float), 1, 3); y = y / T.active(y) * VOICE; k = np.r_[0, np.nan_to_num(np.load(r["file"][:-4] + ".kind.npy")) > 0, 0].astype(int); on, off = np.flatnonzero(np.diff(k) == 1), np.flatnonzero(np.diff(k) == -1); L, n, s = [], 0, Stream()
        for a, b in zip(on, off):
            if b - a < 6: continue
            z = y[max(0, a * 160 - 80):b * 160 + 80].copy(); m = min(80, len(z) // 3); z[:m] *= np.linspace(0, 1, m); z[-m:] *= np.linspace(1, 0, m); L.append(z); n += len(z)
            if sum(map(len, L)) % (SR * 7 // 10) < len(z): L.append(np.zeros(int(.12 * SR)))
            if n >= 1.8 * SR: s.add(np.concatenate(L), text=len(s.parts), way="fry").rest(2.4); L, n = [], 0
        if n >= 1.2 * SR: s.add(np.concatenate(L), text=len(s.parts), way="fry").rest(2.4)
        if s.parts: o.put("fry-" + r["id"][5:10], s.sound(draw(r["id"], "fry"), -74), person=r["id"][5:10], sex=r["sex"], half="look" if int(r["id"][8:10]) % 2 else "score", room=0, parts=s.parts)

def s_voiced(o):
    """not a set: adds to the parts of ends and talk where a voice is last heard (Praat, both methods, 50 ms or more), from the still sound: what comes after it is often the click that ends a recording"""
    for name in ("ends", "talk"):
        R = json.load(open(f"{OUT}/{name}.json")); done = {}
        for r in R:
            if r["room"] == 0:
                x = np.fromfile(f"{OUT}/{name}.i16", np.int16, r["n"], offset=2 * r["start"]).astype(float) / 32768
                for i, p in enumerate(r["parts"]): v = np.convolve(T.praat(x[int(p["a"] * SR):int(p["b"] * SR)])[0] > 0, np.ones(5), "valid") > 4.5; k = np.flatnonzero(v); done[r["person"], i] = round((k[-1] + 5) * .01, 2) if len(k) else p["said"][1]
        for r in R:
            for i, p in enumerate(r["parts"]): p["voiced"] = done[r["person"], i + (4 if r["room"] == 2 else 0)]
        json.dump(R, open(f"{OUT}/{name}.json", "w"))
    for name in ("long", "talk"):      # and the middle of the whole recording's pitch
        R = json.load(open(f"{OUT}/{name}.json"))
        for r in R: v = T.praat(np.fromfile(f"{OUT}/{name}.i16", np.int16, r["n"], offset=2 * r["start"]).astype(float) / 32768)[0]; r["praatHz"] = round(float(np.median(v[v > 0])), 2)
        json.dump(R, open(f"{OUT}/{name}.json", "w"))
    sys.exit()

def s_beside(o):
    """amendment 7, C: the home readers' sentences (ends must be there) with another reader of the same half beside them, a woman's and a man's voice in turn:
    12 and 20 dB softer from the sentence's beginning until 5 s after its end, and 12 dB softer from 2 s before it"""
    R = [r for r in json.load(open(f"{OUT}/ends.json")) if r["room"] == 0]; X = {r["person"]: np.fromfile(f"{OUT}/ends.i16", np.int16, r["n"], offset=2 * r["start"]).astype(float) / 32768 for r in R}
    for r in R:
        L = [(i, p) for i, p in enumerate(r["parts"]) if p["voiced"] <= 6][:3]; s = []; parts = []; t = 0; g = draw(r["person"], "beside")
        for n, (i, p) in enumerate(L):
            y = X[r["person"]][int(p["a"] * SR):int(p["b"] * SR)]; q = [v for v in R if v["half"] == r["half"] and v["person"] != r["person"] and v["sex"] == "FM"[(n + crc(r["person"])) % 2]]; q = q[int(g.integers(len(q)))]
            talk = np.concatenate([X[q["person"]][int(v["a"] * SR):int((v["a"] + v["voiced"] + .3) * SR)] for v in q["parts"] * 3])
            for how, d, lead in (("12", -12, 0), ("20", -20, 0), ("before", -12, 2)):
                m = lead * SR; z = np.zeros(int(2.5 * SR) + m + len(y) + 8 * SR); a = int(2.5 * SR) + m; z[a:a + len(y)] += y; k = talk[:m + int(p["voiced"] * SR) + 5 * SR]; z[a - m:a - m + len(k)] += k * db(d)
                parts.append(dict(a=round((t + a) / SR, 3), b=round((t + a + len(y)) / SR, 3), voiced=p["voiced"], how=how, alone=i, other=q["sex"], text=i)); s.append(z); t += len(z)
        x = np.concatenate(s) if s else np.zeros(0)
        if parts: o.put("beside-" + r["person"], x + T.shaped(len(x), g, T.room) * db(-74), person=r["person"], sex=r["sex"], half=r["half"], room=0, parts=parts)

def s_middles(o):
    """not a set: the middle pitch (semitones over 1 Hz, the mean without the highest and the lowest fifth) of the parts by rulers the page does not use: Praat, both methods, for ears (still room);
    the laryngograph for creak: over all voiced moments and over the ordinary ones only, and the share of creaky ones"""
    def mid(f): v = np.sort(12 * np.log2(f[f > 0])); k = len(v) // 5; return round(float(v[k:len(v) - k].mean()), 3) if len(v) >= 20 else None
    R = json.load(open(f"{OUT}/ears.json"))
    for r in R:
        if r["room"]: continue
        x = np.fromfile(f"{OUT}/ears.i16", np.int16, r["n"], offset=2 * r["start"]).astype(float) / 32768
        for p in r["parts"]: p["st"] = mid(T.praat(x[int(p["a"] * SR):int(p["b"] * SR)], 800 if p["way"] == "highpitch" else 500)[0])
    json.dump(R, open(f"{OUT}/ears.json", "w")); R = json.load(open(f"{OUT}/creak.json")); S = {r["id"][5:]: r["file"][:-4] for r in json.load(open(D + "/work/creak/lists_real/all.json"))}
    for r in R:
        hz, kind = (np.nan_to_num(np.load(S[r["id"][6:]] + e)) for e in (".npy", ".kind.npy"))
        for p in r["parts"]: a, b = int(p["a"] * 100), int(p["b"] * 100); h, k = hz[a:b], kind[a:b]; p["st"], p["ordinary"], p["creaky"] = mid(h), mid(h[k == 0]), round(float((k[h > 0] > 0).mean()), 3) if (h > 0).any() else 0
    json.dump(R, open(f"{OUT}/creak.json", "w")); sys.exit()

def s_texts(o):
    """not a set: texts.json { person: [[seconds from the reader's beginning, seconds, sentence], ..] } for the English home readers of ends, by Common Voice's own tables. Their clips lie in
    the pack in the archive's order, drawn as work/data/pack_more.py draws them; the edges were cut, so a clip is a little shorter than its table says. A reader where one does not fit is left out"""
    csv.field_size_limit(10 ** 9); W = D + "/work/data"; n0 = len(json.load(open(D + "/train.json"))); Mo = json.load(open(W + "/pack2/more.json")); C = {r["speaker"]: r for r in json.load(open(W + "/pack2/cv22.json"))}; J = json.load(open(D + "/work/resonet/split.json"))
    P = {Mo[i - n0]["speaker"].split(":", 1)[1]: f"r{g}{j:02d}" for g in ("deep", "men", "women", "high") for j, i in enumerate(J["cal"][g])}; dur = dict(l.rstrip("\n").split("\t") for l in open(W + "/meta/cv22-en-dur.tsv", encoding="utf8")); by = collections.defaultdict(list); out = {}
    with open(W + "/meta/cv22-en-train.tsv", encoding="utf8") as f:
        r = csv.reader(f, delimiter="\t", quoting=csv.QUOTE_NONE); h = next(r); who, path, text = (h.index(c) for c in ("client_id", "path", "sentence"))
        for i, x in enumerate(r):
            if i // 40000 in (4, 5, 6) and x[who] in P: by[x[who]].append((x[path], int(dur.get(x[path], 0)) / 1000, i, x[text]))
    for s, L in by.items():
        __import__("random").Random(s).shuffle(L); t = 0; w = []
        for q in L:
            if t >= 75 * 1.15: break
            w.append(q); t += q[1]
        w.sort(key=lambda q: q[2]); clips = C["cv22:" + s]["clips"][:-1]
        if len(w) > len(clips) and all(-.05 < w[i][1] - m / SR < 2.5 for i, (a, m) in enumerate(clips)): out[P[s]] = [[round((a - C["cv22:" + s]["start"]) / SR, 3), round(m / SR, 3), w[i][3]] for i, (a, m) in enumerate(clips)]
    json.dump(out, open(f"{OUT}/texts.json", "w")); print("texts of", len(out), "of", len(P), "readers"); sys.exit()

os.makedirs(OUT, exist_ok=True)
for name in SETS: o = Out(name); globals()["s_" + name](o); o.done()
