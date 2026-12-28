"""make.py -- short things said one after the other, as streams for ../first-visit/log.mjs (measurements/training-short-words-plan-2026-12-28.md). Tests only.

  python -I make.py --data=<study folder> --out=<dir> [--few] <set> ..      sets: words, short, own, phrases, creaky, soft, hums, after, before, answers, talk; people: counts only

What people really say one by one: Norwegian readers (NST, close microphone) with single words, one word three times, letters and digits. Phrases: theirs, the HINT sentences of 14 Americans
(ALLSSTAR, with a phonetician's marks of creak), and what home readers (Common Voice, the development people of the resonance study) say between two rests of their own. Soft: AVID's soft
sentences. Hums ("mm-hm") are made, from the closed-mouth sounds of the same person. Free talk: Icelandic conversations (Spjallromur). Noises: ESC-50, folds 1-4.
-> <out>/<set>.i16 (16 kHz) and <set>.json rows { id, pack, start, n, person, sex, half, room, parts: turns [{ a, b: first and last sound (s), items: [{ a, b, f, v: first and last voice }], rests, cell, .. }] }
"""
import collections, csv, glob, importlib.util, io, json, os, re, sys, zipfile
HERE = os.path.dirname(os.path.abspath(__file__)); arg = {k: (v or "1") for k, _, v in (a[2:].partition("=") for a in sys.argv[1:] if a.startswith("--"))}; SETS = [a for a in sys.argv[1:] if not a.startswith("--")]
sys.argv = [sys.argv[0], "--data=" + arg["data"], "--out=" + arg["out"]]; spec = importlib.util.spec_from_file_location("first_visit", os.path.join(HERE, "..", "first-visit", "make.py")); F = importlib.util.module_from_spec(spec); spec.loader.exec_module(F)
import numpy as np, soundfile as sf
T, SR, VOICE, D, OUT, FEW, db, in_room = F.T, F.SR, F.VOICE, arg["data"], arg["out"], "few" in arg, F.db, F.in_room
draw = lambda *k: F.draw("short-words", *k); crc = lambda *k: F.crc("short-words", *k)
RESTS = {"short": (.3, .8), "middle": (.8, 1.3), "long": (1.3, 1.8)}; LEAST = 0 if "said" in SETS else .25; ROOMS = ("still", "desk", "loud", "quiet"); GAP = 5.6      # after a turn: the page has 5 s to notice the end


def bursts(y, gap, d=30):
    """[s, s] of what is louder than the rest: 20 ms levels within d dB of the loud ones and 8 over the recording's floor, rests under `gap` s joined"""
    l = 10 * np.log10(np.convolve(y ** 2, np.ones(320) / 320, "same")[::160] + 1e-12); on = l > max(np.percentile(l, 97) - d, np.percentile(l, 5) + 8); L, i, k = [], 0, int(gap * 100)
    while i < len(on):
        if not on[i]: i += 1; continue
        j = i
        while j < len(on) and on[j:j + k].any(): j += 1
        if j - i >= 6: L.append((i * .01, j * .01))
        i = j
    return L
def item(x, a, b, lo=0., hi=None, **more):
    """a..b s of x with what is around it (at most .1 s before and .2 s after, never past lo and hi) -> { y, its first and last sound, its first and last voice (Praat, either method, 50 ms), said: s of voice in which his two methods agree, .. }.
    A tick or a breath that stands alone before the word is no sound of it (under 40 ms and .05 s or more before it, or .12 s or more before it), after the last one it is: a "t" or "k" that is let go.
    What is more than .35 s away from any voice is a breath"""
    p, q = max(lo, a - .1), min(hi if hi is not None else len(x) / SR, b + .2); y = x[int(p * SR):int(q * SR)].astype(float); y = y / T.active(y) * VOICE; both, one = (np.nan_to_num(w[5:]) > 0 for w in T.praat(np.r_[np.zeros(800), y, np.zeros(800)], 600)); v = np.flatnonzero(np.convolve(one, np.ones(5), "valid") > 4.5); a, b = a - p, b - p
    e = 10 * np.log10(np.convolve(y ** 2, np.ones(160) / 160, "same")[::80] + 1e-12); on = np.flatnonzero(e > np.percentile(e, 97) - 30); on = on[(on >= int(a * 200) - 4) & (on <= int(b * 200) + 4)]; k = 0
    while k < len(on):      # the runs of sound from the front on
        m = k
        while m + 1 < len(on) and on[m + 1] - on[m] <= 4: m += 1
        gap = on[m + 1] - on[m] if m + 1 < len(on) else 0
        if gap < 10 or (len(v) and v[0] * 2 <= on[m]) or (on[m] - on[k] >= 8 and gap < 24): a = max(a, on[k] / 200 - .005); break
        k = m + 1
    if len(v): a, b = max(a, v[0] * .01 - .35), min(b, (v[-1] + 5) * .01 + .35)
    return dict(y=y, a=a, b=b, f=max(a, v[0] * .01) if len(v) else None, v=min(b, (v[-1] + 5) * .01) if len(v) else None, said=round(float(both.sum() * .01), 2), **more)
spoken = lambda u: u["f"] is not None and u["said"] >= max(.08, LEAST * (u["b"] - u["a"]))      # a breath, a click, the noise at the beginning of a recording are no words
loud = lambda x, a, b: 20 * np.log10(T.rms(x[int(a * SR):int(b * SR)]) / T.active(x)) > -15


# ---------------------------------------------------------------- people and what they say
def nst():
    """each packed clip and its text: the pack keeps the order of the table and leaves out what was too short; matched by length (a monotone path, the length of a text by its kind)"""
    by = collections.defaultdict(list); [by[r["pid"]].append(r) for r in map(json.loads, open(D + "/work/data/meta/nst-test-close-1.json", encoding="utf8"))]; P = json.load(open(D + "/work/data/pack/nst-close.json")); X = np.memmap(D + "/work/data/pack/nst-close.i16", np.int16)
    C = dict(IS=(.57, .068, 0), IW=(.64, .067, 0), IN=(.84, .055, .04), CW=(.16, .049, .49), CA=(-.1, 0, .482), CD=(.385, .06, .169))
    for p in P:
        R = by[p["speaker"].split(":")[1]]; a = [m / SR for _, m in p["clips"][:-1]]; R = R[:2 * len(a) + 6]; want = [max(.4, np.dot(C[r["type"][:2]], (1, len(r["text"].replace(" ", "")), len(r["text"].split())))) for r in R]; n, m = len(a), len(R)
        c = np.full((n + 1, m + 1), np.inf); c[0] = 1.2 * np.arange(m + 1); back = np.zeros((n + 1, m + 1), bool)
        for i in range(1, n + 1):
            for j in range(i, m + 1): u, w = c[i - 1, j - 1] + min(6, (np.log(a[i - 1] / want[j - 1]) / .18) ** 2), c[i, j - 1] + 1.2; c[i, j], back[i, j] = min(u, w), w < u
        i, j, L = n, int(np.argmin(c[n])), []
        while i:
            if not back[i, j]: i -= 1; L.append((i, j - 1))
            j -= 1
        yield p["speaker"], p["sex"], [(R[j]["type"][:2], R[j]["text"], np.array(X[p["clips"][i][0]:sum(p["clips"][i])], float) / 32768) for i, j in L[::-1]]
def tiers(f):
    b = open(f, "rb").read(); t = b.decode("utf-16" if b[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8", "replace").replace("\r", "")
    return {re.search(r'name = "(.*?)"', p).group(1): [(float(a), float(b), c) for a, b, c in re.findall(r'xmin = (-?[\d.]+)\s*\n\s*xmax = ([\d.]+)\s*\n\s*text = "(.*?)"', p)] for p in re.split(r"item \[\d+\]:", t)[1:]}
def people():
    """-> [{ person, sex, half, from, words, bits, phrases, own }]; halves by lot, women and men each"""
    P = []
    for who, sex, L in nst():
        q = dict(p=who, sex=sex, src="n", words=[], bits=[], phrases=[], own=[])
        for kind, text, x in L:
            w = text.split(); end = len(x) / SR
            if kind == "CW":
                B = bursts(x, .08)
                if len(B) == 3: E = [0, *((B[i][1] + B[i + 1][0]) / 2 for i in (0, 1)), end]; I = [item(x, *B[i], E[i], E[i + 1], word=w[0]) for i in range(3)]; q["words"] += [u for u, b in zip(I, B) if spoken(u) and loud(x, *b)]; q["own"] += [(x, B, w[0])] if all(spoken(u) and loud(x, *b) for u, b in zip(I, B)) else []
            elif kind in ("IW", "IS") and len(w) <= 4 and not (kind == "IS" and len(w) == 1):
                B = bursts(x, .35)
                u = item(x, B[0][0], B[-1][1], word=text) if B else None
                if u and spoken(u): q["words" if len(w) == 1 else "phrases"].append(u)
            elif kind in ("CA", "CD"):
                B = bursts(x, .08)
                for i, (a, b) in enumerate(B):
                    lo, hi = (B[i - 1][1] + a) / 2 if i else 0, (b + B[i + 1][0]) / 2 if i + 1 < len(B) else end
                    if .1 <= b - a <= .5 and (not i or a - B[i - 1][1] >= .1) and (i + 1 == len(B) or B[i + 1][0] - b >= .1): q["bits"] += [u for u in [item(x, a, b, lo, hi, word=f"{kind}{len(q['bits'])}")] if spoken(u) and loud(x, a, b)]
        P.append(q)
    for f in sorted(glob.glob(D + "/work/creak/data/allsstar/*.TextGrid")):
        G = tiers(f); x, sr = sf.read(f[:-8] + "wav"); assert sr == SR; W, C = next(v for k, v in G.items() if "word" in k), G["creak-gold"]; q = dict(p=os.path.basename(f), sex=os.path.basename(f)[8], src="h", words=[], bits=[], phrases=[], own=[]); R = []      # his marks: m ordinary, c creak, nothing between two sentences
        for a, b, w in C:
            if w not in ("m", "c"): R.append([]) if R and R[-1] else None
            elif R: R[-1].append((a, b, w))
            else: R = [[(a, b, w)]]
        R = [r for r in R if r]; E = [0, *((R[i][-1][1] + R[i + 1][0][0]) / 2 for i in range(len(R) - 1)), len(x) / SR]
        for i, r in enumerate(R):
            a, b = r[0][0], r[-1][1]
            if .6 <= b - a <= 2.4: q["phrases"].append(item(x, a, b, E[i], E[i + 1], word=" ".join(w for u, v, w in W if w.lower() not in ("sp", "", "sil") and a < (u + v) / 2 < b).lower(), creak=round(sum(max(0, min(b, v) - max(b - .3, u)) for u, v, w in r if w == "c") / .3, 2)))
        P.append(q)
    n0 = len(json.load(open(D + "/train.json"))); Mo = json.load(open(D + "/work/data/pack2/more.json")); C = {r["speaker"]: r for f in ("cv22", "sm") for r in json.load(open(f"{D}/work/data/pack2/{f}.json"))}; J = json.load(open(D + "/work/resonet/split.json"))
    for g in ("deep", "men", "women", "high"):
        for j, i in enumerate(J["cal"][g][:13]):
            r = Mo[i - n0]; c = C[r["speaker"]]; x = np.fromfile(f"{D}/work/data/pack2/{r['file']}", np.int16, r["n"], offset=2 * r["start"]).astype(float) / 32768; q = dict(p=f"home{g}{j}", sex="F" if g in ("women", "high") else "M", src="r", words=[], bits=[], phrases=[], own=[], whole=[])
            for a, m in c["clips"]:
                a -= c["start"]; y = x[a:a + m]
                if a + m > r["n"] or m < SR: continue
                y = y - y.mean(); B = bursts(y, .15, 32); E = [0, *((B[k][1] + B[k + 1][0]) / 2 for k in range(len(B) - 1)), m / SR]; q["phrases"] += [u for u in (item(y, *b, E[k], E[k + 1], word=f"{a}-{k}") for k, b in enumerate(B) if .5 <= b[1] - b[0] <= 2.2 and loud(y, *b)) if spoken(u)]
                if B: q["whole"].append((y, B[0][0], B[-1][1]))
            P.append(q)
    n = collections.Counter()
    for q in sorted(P, key=lambda q: crc(q["p"])): k = q["src"], q["sex"]; n[k] += 1; q["half"] = "look" if n[k] % 2 else "score"; q["person"] = f"{q['src']}{'w' if q['sex'] == 'F' else 'm'}{n[k]:02d}"
    P.sort(key=lambda q: q["person"]); return P[::9] if FEW else P


# ---------------------------------------------------------------- streams
class Turns(F.Stream):
    def __init__(s): super().__init__(); s.turns = []; s.extra = []
    def turn(s, L, rests, **more):
        """the items one after the other; rests: silence between the last sound of one and the first of the next"""
        I = []
        for k, u in enumerate(L):
            end = s.t / SR
            if k: gap = I[-1]["b"] + rests[k - 1] - u["a"] - end        # what is around an item may reach into the rest
            else: gap = 0
            at = s.t + int(round(gap * SR)); y = u["y"].copy(); m = min(160, len(y) // 4); y[:m] *= np.linspace(0, 1, m); y[-m:] *= np.linspace(1, 0, m); s.extra.append((at, y)); t = at / SR; s.t = max(s.t, at + len(y)); r = lambda v: None if v is None else round(t + v, 3); I.append(dict(a=r(u["a"]), b=r(u["b"]), f=r(u["f"]), v=r(u["v"]), **{k: u[k] for k in ("word", "creak", "say") if k in u}))
        s.turns.append(dict(a=I[0]["a"], b=I[-1]["b"], items=I, rests=[round(v, 2) for v in rests], **more)); s.t = max(s.t, int(I[-1]["b"] * SR)); s.rest(GAP); return s
    def rest(s, sec): s.t += int(sec * SR); return s
    def noise(s, at, y): s.extra.append((int(at * SR), y)); return s
    def clean(s):
        x = np.zeros(s.t)
        for a, y in s.extra: a = max(0, a); k = min(len(y), len(x) - a); x[a:a + k] += y[:k]
        return x
def placed(x, room, g):
    n = len(x)
    if room == "desk": return in_room(x + T.shaped(n, g, T.room) * db(-74), g)
    if room == "loud": return x + T.shaped(n, g, T.room) * VOICE * db(-12)
    return x * (db(-15) if room == "quiet" else 1) + T.shaped(n, g, T.room) * db(-70)
def put(o, q, s, room, tag=""): o.put(f"{o.name}-{q['person']}-{room}{tag}", placed(s.clean(), room, draw(o.name, q["person"], room, "room")), person=q["person"], sex=q["sex"], half=q["half"], room=room, parts=s.turns)
def pick(L, n, g):
    """n of them, different words as long as there are some"""
    I = [L[i] for i in g.permutation(len(L))]; seen, first, more = set(), [], []
    for u in I: (more if u["word"] in seen else first).append(u); seen.add(u["word"])
    return (first + more)[:n]
near = lambda y, g, s=2.: y * db(g.uniform(-s, s))
def said(L, g): return [dict(u, y=near(u["y"], g)) for u in L]
def three(o, q, pool, room, tag="", cells=RESTS):
    s = Turns(); g = draw(o.name, q["person"], room)
    for c in g.permutation(list(cells)): s.turn(said(pick(pool, 3, g), g), g.uniform(*cells[c], 2), cell=str(c))
    put(o, q, s, room, tag)

def s_words(o, P):
    """whole words, filled up with letters and digits where somebody said fewer than three"""
    for q in P:
        L = q["words"] + q["bits"][:max(0, 3 - len(q["words"]))]
        if q["words"] and len(L) >= 3:
            for room in ROOMS: three(o, q, L, room)
def s_short(o, P):
    for q in P:
        if len(q["bits"]) >= 3:
            for room in ROOMS: three(o, q, q["bits"], room)
def s_own(o, P):
    """one word three times as they said it, with the rests they made"""
    for q in P:
        for room in ("still", "desk"):
            s = Turns()
            for x, B, w in q["own"]:
                y = x / T.active(x) * VOICE; whole = item(x, B[0][0], B[-1][1], word=w); s.turn([whole], [], cell="own"); t = s.turns[-1]; a = t["a"] - B[0][0]; t["items"] = [dict(a=round(a + u, 3), b=round(a + v, 3), f=None, v=None, word=w) for u, v in B]; t["rests"] = [round(B[i + 1][0] - B[i][1], 2) for i in (0, 1)]
            if s.turns: put(o, q, s, room)
def s_phrases(o, P):
    for q in P:
        if len(q["phrases"]) >= 3:
            for room in ("still", ROOMS[1 + crc("room", q["person"]) % 3]): three(o, q, q["phrases"], room)
def s_creaky(o, P):
    for q in P:
        L = [u for u in q["phrases"] if u.get("creak", 0) >= .33]
        if q["src"] == "h" and len(L) >= 3:
            for room in ROOMS: three(o, q, L, room)
def s_soft(o, P):
    """AVID: the soft one of each four, as much softer than the normal ones as it was; every sentence a phrase"""
    sex = {r["Speaker_ID"]: r["Gender"][0] for r in csv.DictReader(open(D + "/work/creak/data/avid/AVID/Repository 2/Metadata_with_labels_SENT.csv"))}; n = collections.Counter(); L = sorted((v for v in range(1, 51) if v % 3), key=lambda v: crc("avid", v))
    for v in L[::6] if FEW else L:
        x, sr = F.read(f"{D}/work/creak/data/avid/raw/spk{v:02d}.flac"); f = np.fft.rfftfreq(20 * sr, 1 / sr); E = [np.abs(np.fft.rfft(x[60 * sr:80 * sr, c])) ** 2 for c in (0, 1)]; y = F.to16(x[:, int(np.argmax([p[f > 4000].sum() / p.sum() for p in E]))], sr); Q = F.quads(y); sx = sex[str(v)]; n[sx] += 1
        if len(Q) < 3: print("left out:", sx, len(Q), "sentences"); continue
        at = lambda q: y[int(q[0] * SR):int(q[1] * SR)]; usual = np.median([T.active(at(q[1])) for q in Q]); q = dict(person=f"a{'w' if sx == 'F' else 'm'}{n[sx]:02d}", sex=sx, half="look" if n[sx] % 2 else "score"); I = []
        for k, u in enumerate(Q): w = item(y, *u[0][:2], word=str(k)); w["y"] *= T.active(at(u[0])) / usual; I.append(w)
        for room in ("still", "desk"): three(o, q, I, room)

def hum(q, g):
    """"mm-hm" of a person: two closed-mouth sounds and a breath between, from the mean spectrum of their own closed-mouth moments (m, n, ng), WORLD"""
    import pyworld as pw
    if "nose" not in q:
        S, A, H = [], [], []
        for u in (q["phrases"] + q["words"])[:24]:
            y = np.ascontiguousarray(u["y"]); f, t = pw.harvest(y, SR, f0_floor=60, f0_ceil=500); sp, ap = pw.cheaptrick(y, f, t, SR), pw.d4c(y, f, t, SR); h = np.fft.rfftfreq(2 * (sp.shape[1] - 1), 1 / SR); r = 10 * np.log10(sp[:, (h > 80) & (h < 600)].sum(1) / sp[:, (h > 700) & (h < 4000)].sum(1)); l = 10 * np.log10(sp.sum(1)); H += list(f[f > 0]); on = (f > 0) & (r > 15) & (l > np.percentile(l, 90) - 25); on &= np.convolve(on, np.ones(7), "same") > 6.5; S += list(np.log(sp[on])); A += list(ap[on])
        q["nose"] = (np.exp(np.mean(S, 0)), np.mean(A, 0), float(np.median(H))) if len(S) >= 12 else None
    if q["nose"] is None: return None
    sp, ap, hz = q["nose"]; hz *= g.uniform(.9, 1.05); one, breath, two = g.uniform(.18, .32), g.uniform(.07, .12), g.uniform(.2, .4); up = 2 ** (g.uniform(2, 5) / 12)
    def tone(s, f): n = len(f); e = np.minimum(1, np.minimum(np.arange(n) / 6, (n - 1 - np.arange(n)) / 10 + .05)); y = pw.synthesize(np.ascontiguousarray(f), np.outer(e ** 2, sp), np.tile(ap, (n, 1)), SR); return y
    a = tone(one, np.linspace(hz, hz * 2 ** (-1 / 12), int(one * 200))); b = tone(two, hz * np.linspace(1, up, int(two * 200)) ** 1); m = int(breath * SR); h = T.shaped(m, g, lambda f: -6 * np.log2(np.maximum(f, 300) / 300)) * np.hanning(m) * np.sqrt(np.mean(a ** 2)) * db(-20); y = np.r_[np.zeros(800), a, h, b, np.zeros(800)]
    B = bursts(y, .2); return item(y, B[0][0], B[-1][1], word="mm-hm")
def joined(L, rests, word):
    """several pieces as one item ("Mm-hm, yeah")"""
    s = Turns(); s.t = int(.1 * SR); s.turn(L, rests); x = s.clean(); t = s.turns[0]; V = [v for i in t["items"] for v in (i["f"], i["v"]) if v is not None]; return dict(y=x[:int((t["b"] + .2) * SR)], a=t["a"], b=t["b"], f=min(V, default=None), v=max(V, default=None), word=word)
def s_hums(o, P):
    for q in P:
        if len(q["phrases"]) < 2: continue
        for room in ("still", ROOMS[1 + crc("hum", q["person"]) % 3]):
            s = Turns(); g = draw("hums", q["person"], room)
            for c in g.permutation(list(RESTS)):
                H = [hum(q, g) for _ in range(3)]
                if H[0] is None: break
                H = [dict(u, y=u["y"] * db(g.uniform(-10, -3))) for u in H]; w = pick(q["words"] or q["phrases"], 1, g)[0]; p = pick(q["phrases"], 1, g)[0]
                s.turn([H[0], joined([H[1], w], [g.uniform(.08, .3)], "mm-hm, yeah"), joined([H[2], p], [g.uniform(.08, .3)], "mm-hm, that works")], g.uniform(*RESTS[c], 2), cell=str(c))
            if s.turns: put(o, q, s, room)

KINDS = {"breathing": (-25, -12), "coughing": (-8, 4), "door_wood_creaks": (-20, -6), "keyboard_typing": (-25, -10), "footsteps": (-25, -10), "drinking_sipping": (-25, -12), "mouse_click": (-25, -10)}      # dB to the voice
def noises():
    z = zipfile.ZipFile(D + "/esc/esc50.zip"); m = next(n for n in z.namelist() if n.endswith("esc50.csv")); L = collections.defaultdict(list)
    for r in csv.DictReader(io.StringIO(z.read(m).decode())):
        if r["fold"] != "5" and r["category"] in KINDS: L[r["category"]].append(r["filename"])
    def get(kind, g):
        """what sounds first in one of its recordings: a cough at most 2 s, the others 3 s"""
        while True:
            x, sr = sf.read(io.BytesIO(z.read(m.rsplit("meta/", 1)[0] + "audio/" + L[kind][g.integers(len(L[kind]))]))); y = F.to16(x, sr); B = bursts(y, .4, 25)
            if not B: continue
            a, b = B[0][0], min(B[0][1] if kind == "coughing" else len(y) / SR, B[0][0] + (2 if kind == "coughing" else 3)); w = y[int(max(0, a - .02) * SR):int(b * SR)]
            if len(w) < 800: continue
            k = 240; w[:k] *= np.linspace(0, 1, k); w[-k:] *= np.linspace(1, 0, k); return w / T.active(w) * VOICE * db(g.uniform(*KINDS[kind]))
    return get
def s_after(o, P):
    get = noises()
    for q in P:
        if q["src"] != "n" or len(q["words"] + q["bits"]) < 3: continue
        s = Turns(); g = draw("after", q["person"])
        for kind in g.permutation(list(KINDS)): s.turn(said(pick(q["words"] + q["bits"], 3, g), g), g.uniform(.3, 1.3, 2), cell=str(kind)); t = s.turns[-1]; at = t["b"] + g.uniform(.2, 1.5); y = get(str(kind), g); s.noise(at, y); t["noise"] = [round(at, 3), round(at + len(y) / SR, 3)]; s.rest(3.2)
        put(o, q, s, "still")
def s_before(o, P):
    get = noises()
    for q in P:
        if q["src"] != "n" or len(q["words"] + q["bits"]) < 3: continue
        s = Turns(); g = draw("before", q["person"])
        for kind in g.permutation(["breathing", "coughing", "door_wood_creaks", "nothing"]):
            y = get(str(kind), g)[:2 * SR] if kind != "nothing" else np.zeros(800); at = s.t / SR + .3; s.noise(at, y); s.rest(.3 + len(y) / SR + g.uniform(.3, 1.8)); s.turn(said(pick(q["words"] + q["bits"], 3, g), g), g.uniform(.3, 1.3, 2), cell=str(kind)); s.turns[-1]["noise"] = [round(at, 3), round(at + len(y) / SR, 3)]
        put(o, q, s, "still")

def spjall():
    n = collections.Counter(); X = np.memmap(D + "/work/data/pack/spjall.i16", np.int16)
    for r in sorted(json.load(open(D + "/work/data/pack/spjall.json")), key=lambda r: crc(r["speaker"])): n[r["sex"]] += 1; yield dict(person=f"t{'w' if r['sex'] == 'F' else 'm'}{n[r['sex']]:02d}", sex=r["sex"], half="look" if n[r["sex"]] % 2 else "score"), [np.array(X[a:a + m], float) / 32768 for a, m in r["clips"]]
def s_answers(o, P):
    """answers in one's own words, or read: one word; one phrase; a word, a phrase, a word ("No, that's all, thanks.") with a comma's rests or with thinking; and what people really say in one go in a conversation"""
    for q in P:
        w, p = q["words"] + q["bits"][:3], q["phrases"]; room = ROOMS[crc("answers", q["person"]) % 4]; s = Turns(); g = draw("answers", q["person"])
        if w: s.turn(said(pick(q["words"] or w, 1, g), g), [], cell="one word")
        if p: s.turn(said(pick(p, 1, g), g), [], cell="one phrase")
        if p and w: a, b = pick(w, 2, g) if len(w) > 1 else (w[0], w[0]); u = pick(p, 1, g)[0]; s.turn(said([a, u, b], g), g.uniform(.12, .5, 2), cell="commas"); s.turn(said([a, u, b], g), g.uniform(.8, 1.6, 2), cell="thinking")
        elif len(p) > 2: s.turn(said(pick(p, 3, g), g), g.uniform(.12, .5, 2), cell="commas"); s.turn(said(pick(p, 3, g), g), g.uniform(.8, 1.6, 2), cell="thinking")
        if s.turns: put(o, q, s, room)
    for q, C in spjall():
        for room in ("still", "desk"):
            s = Turns()
            for i, x in enumerate(C):
                B = bursts(x - x.mean(), .2, 32); gaps = [B[k + 1][0] - B[k][1] for k in range(len(B) - 1)]
                if B and B[-1][1] - B[0][0] <= 14 and max(gaps, default=0) <= 1.8: s.turn([item(x - x.mean(), B[0][0], B[-1][1], word=str(i))], [], cell="free talk"); s.turns[-1]["inner"] = round(max(gaps, default=0), 2)
            put(o, q, s, room)
def s_talk(o, P):
    """for the next question: a minute or more of talk, sentence after sentence, with rests of .3-5 s; voice: where Praat hears one (rests under .15 s joined)"""
    def one(q, C, room):
        s = Turns(); g = draw("talk", q["person"], room); V = []
        for y, a, b in C:
            u = item(y, a, b, word="-"); m = Turns(); s.turn([u], []); s.t -= int(GAP * SR); s.rest(np.exp(g.uniform(np.log(.3), np.log(5)))); t0 = s.turns[-1]["a"] - u["a"]; v = np.flatnonzero(T.praat(u["y"], 600)[1] > 0) * .01
            for t in v:
                if V and t0 + t - V[-1][1] < .15: V[-1][1] = round(t0 + t + .01, 2)
                else: V.append([round(t0 + t, 2), round(t0 + t + .01, 2)])
        s.rest(4); s.turns = [dict(a=s.turns[0]["a"], b=s.turns[-1]["b"], items=[], rests=[], cell="talk", voice=[v for v in V if v[1] - v[0] >= .05])]; put(o, q, s, room)
    for q in P:
        if q.get("whole"): one(q, q["whole"], ("still", "desk", "loud")[crc("talk", q["person"]) % 3])
    for q, C in spjall(): L = [(x - x.mean(), *(lambda B: (B[0][0], B[-1][1]))(bursts(x - x.mean(), .2, 32))) for x in C]; [one(q, L, room) for room in ("still", "desk")]


if __name__ == "__main__":
    P = people(); c = collections.defaultdict(collections.Counter)
    for q in P:
        k = q["src"] + q["sex"]; c[k]["people"] += 1
        for w in ("words", "bits", "phrases", "own"): c[k][w] += len(q[w]); c[k][w + ">=3"] += len(q[w]) >= 3
        c[k]["words set"] += bool(q["words"]) and len(q["words"] + q["bits"]) >= 3
        c[k]["creaky ends"] += sum(u.get("creak", 0) >= .33 for u in q["phrases"])
    for k, v in c.items(): print(k, dict(v))
    for w in ("words", "bits", "phrases"): L = [u for q in P for u in q[w]]; print(w, len(L), "seconds", np.round(np.percentile([u["b"] - u["a"] for u in L], [5, 50, 95]), 2), "first voice after", np.round(np.percentile([u["f"] - u["a"] for u in L if u["f"] is not None], [5, 50, 95]), 2), "no voice for Praat", sum(u["f"] is None for u in L))
    r = [B[i + 1][0] - B[i][1] for q in P for _, B, _ in q["own"] for i in (0, 1)]; print("rests of their own between three words", len(r), np.round(np.percentile(r, [5, 50, 95, 100]), 2))
    if "said" in SETS:      # not a set: { "person|word": the least share of a piece that has a voice }, for the sets made before amendment 2; the scorer leaves out what has under .25
        N = {}; [N.__setitem__(k, min(N.get(k, 9), round(u["said"] / (u["b"] - u["a"]), 3))) for q in P for w in ("words", "bits", "phrases") for u in q[w] for k in [f"{q['person']}|{u['word']}"]]; json.dump(N, open(OUT + "/said.json", "w")); print("pieces with too little voice", sum(v < .25 for v in N.values()), "of", len(N))
    for name in SETS:
        if name not in ("people", "said"): o = F.Out(name); globals()["s_" + name](o, P); o.done(); print("   ", dict(collections.Counter((t["cell"]) for r in o.rows for t in r["parts"])), flush=True)
