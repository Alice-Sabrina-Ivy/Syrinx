"""make.py -- sentences of ten to fourteen syllables, whole, broken off, and with a breath in the middle, as streams for ../first-visit/log.mjs
(measurements/training-whole-sentence-plan-2026-12-28.md). Tests only.

  python -I make.py --data=<study folder> --out=<dir> [--numbers=<numbers.json>] <set> ..      sets: texts, reads, room, half, breath, pairs, again, machine (needs --spoken=<dir of speak.ps1>),
                                                                                          cough [--without=<rows.json>: people who are not to be in it]

Readers of Common Voice at home, whose sentences are known from its table. Score: only readers no network was made with; look: readers from its training. To both the resonance
study's development people (no network was made with them either), in the halves they had before. Pairs: HINT sentences of 14 Americans (ALLSSTAR), two in a row, with a phonetician's marks of
creak. Again: the same words by one person in another voice (EARS). Nobody's id is written; people are numbered.
-> <out>/<set>.i16 (16 kHz), <set>.json rows { id, pack, start, n, person, sex, half, room, parts: [{ a, b: first and last sound (s), v: last voice, text, cell, .. }] }
"""
import collections, csv, importlib.util, io, json, os, random, sys, zipfile
HERE = os.path.dirname(os.path.abspath(__file__)); arg = {k: (v or "1") for k, _, v in (a[2:].partition("=") for a in sys.argv[1:] if a.startswith("--"))}; SETS = [a for a in sys.argv[1:] if not a.startswith("--")]
sys.argv = [sys.argv[0], "--data=" + arg["data"], "--out=" + arg["out"]]; spec = importlib.util.spec_from_file_location("short_words", os.path.join(HERE, "..", "short-words", "make.py")); G = importlib.util.module_from_spec(spec); spec.loader.exec_module(G)
import numpy as np, soundfile as sf
F, T, SR, D, OUT = G.F, G.T, G.SR, arg["data"], arg["out"]; G.GAP = float(arg.get("gap", 2.9))      # after a sentence: the page has as long to notice its end
draw = lambda *k: F.draw("whole-sentence", *k); crc = lambda *k: F.crc("whole-sentence", *k); EACH, MOST = 6, 100      # sentences a reader, readers of a sex and a half
fits = lambda n: n and 10 <= n["syl"] <= 14 and not n["unknown"]


def table():
    """[{ who, sex, half, deep: one of the resonance study's development people, clips: [[first sample, samples, text], ..] }] of the readers whose clips all fit their table (first-visit/make.py, texts)"""
    csv.field_size_limit(10 ** 9); W = D + "/work/data"; C = {r["speaker"][5:]: r for r in json.load(open(W + "/pack2/cv22.json"))}; S = {o["speaker"][5:]: o for o in json.load(open(W + "/pack2/cv22.stats.json"))}; more = json.load(open(W + "/pack2/more.json")); trained = {r["speaker"][5:] for r in more if r["src"] == "cv22"}
    n0 = len(json.load(open(D + "/train.json"))); J = json.load(open(D + "/work/resonet/split.json")); dev = {more[i - n0]["speaker"].split(":", 1)[1]: (g, "look" if j % 2 else "score") for g in ("deep", "men", "women", "high") for j, i in enumerate(J["cal"][g])}; live = {more[i - n0]["speaker"].split(":", 1)[1] for g in J["live"].values() for i in g if i - n0 >= 0}
    dur = dict(l.rstrip("\n").split("\t") for l in open(W + "/meta/cv22-en-dur.tsv", encoding="utf8")); by = collections.defaultdict(list); P = []
    with open(W + "/meta/cv22-en-train.tsv", encoding="utf8") as f:
        r = csv.reader(f, delimiter="\t", quoting=csv.QUOTE_NONE); h = next(r); who, path, text = (h.index(c) for c in ("client_id", "path", "sentence"))
        for i, x in enumerate(r):
            if i // 40000 in (4, 5, 6) and x[who] in C: by[x[who]].append((x[path], int(dur.get(x[path], 0)) / 1000, i, x[text]))
    for s, L in by.items():
        c, o = C[s], S.get(s)
        if not o or not o.get("f0") or o["voiced"] < 20 or o["hf"] < -34 or o["margin"] < 20 or (o["odd"] or 0) >= .2 or (o["clip_sd"] or 0) > 3.5 or c["age"] == "teens" or s in live: continue      # as the training readers were chosen
        g = dev.get(s, (None, None)); sex = "F" if g[0] in ("women", "high") else "M" if g[0] else c["sex"]
        if sex not in ("F", "M"): continue
        random.Random(s).shuffle(L); t = 0; w = []
        for q in L:
            if t >= 75 * 1.15: break
            w.append(q); t += q[1]
        w.sort(key=lambda q: q[2]); clips = c["clips"][:-1]
        if len(w) > len(clips) and all(-.05 < w[i][1] - m / SR < 2.5 for i, (a, m) in enumerate(clips)): P.append(dict(who=s, sex=sex, half=g[1] or ("look" if s in trained else "score"), deep=bool(g[0]), clips=[[a, m, w[i][3]] for i, (a, m) in enumerate(clips)]))
    return P
def readers():
    """the chosen ones with their sentences"""
    N = json.load(open(arg["numbers"], encoding="utf8")); P = json.load(open(OUT + "/table.json", encoding="utf8")); R, n = [], collections.Counter()
    for q in sorted(P, key=lambda q: crc(q["who"])):
        L = [c for c in q["clips"] if fits(N.get(c[2])) and 1.4 * SR <= c[1] <= 9 * SR and c[2].count(",") < 2]; k = q["sex"], q["half"], q["deep"]
        if len(L) < 2 or n[k] >= (MOST if not q["deep"] else 99): continue
        n[k] += 1; R.append(dict(q, person=f"{'d' if q['deep'] else 'c'}{'w' if q['sex'] == 'F' else 'm'}{q['half'][0]}{n[k]:02d}", clips=[L[i] for i in draw(q["who"], "clips").permutation(len(L))[:EACH]]))
    return R
X = lambda: np.memmap(D + "/work/data/pack2/cv22.i16", np.int16)
def spoken(R):
    """each reader's sentences as items: with the last voice, where it is, and the longest rest of their own"""
    x = X()
    for q in R:
        L = []
        for a, m, text in q["clips"]:
            y = np.array(x[a:a + m], float) / 32768; y -= y.mean(); B = G.bursts(y, .35, 32)
            if not B: continue
            u = G.item(y, B[0][0], B[-1][1], word=text)
            if u["f"] is not None: L.append(more(u))
        yield q, L
def more(u):
    """voice: Praat, either method, every 10 ms of u's sound; rest: (middle, length, share of the voice before it) of the longest rest with .25 to .8 of the voice before it"""
    y = u["y"]; v = np.nan_to_num(T.praat(y, 600)[1]) > 0; n = len(y) // 160; v = np.r_[v, np.zeros(n + 1)][:n + 1] > 0; c = np.cumsum(v) / max(1, v.sum()); e = 10 * np.log10(np.convolve(y ** 2, np.ones(320) / 320, "same")[::160][:n + 1] + 1e-12); low = (e < np.percentile(e, 95) - 25) & ~v[:len(e)]; best = None; i = 0
    while i < len(low):
        if not low[i]: i += 1; continue
        j = i
        while j < len(low) and low[j]: j += 1
        if j - i >= 8 and .25 <= c[i] <= .8 and (best is None or j - i > best[1] * 100): best = ((i + j) * .005, (j - i) * .01, float(c[i]))
        i = j
    return dict(u, voice=c, e=e, own=best)
def part(s, u, cell, text, **k): s.turn([u], [], cell=cell); t = s.turns[-1]; i = t["items"][0]; t.update(v=i["v"], text=text, **k); del t["items"], t["rests"]
def put(o, q, s, room): o.put(f"{o.name}-{q['person']}-{room}", G.placed(s.clean(), room, draw(o.name, q["person"], "room")), person=q["person"], sex=q["sex"], half=q["half"], room=room, parts=s.turns)
def wide(u, gap, breath=None):
    """the same sentence with its own rest made longer, a breath in it or none"""
    at, had, share = u["own"]; m = int(at * SR); k = max(0, int((gap - had) * SR)); z = np.zeros(k)
    y = np.r_[u["y"][:m], z, u["y"][m:]]
    if breath is not None: n = min(len(breath), k); p = m + (k - n) // 2; y[p:p + n] += breath[:n]
    return dict(u, y=y, b=u["b"] + k / SR, v=u["v"] + k / SR)
def broken(u, at):
    """broken off at `at` s"""
    m = int(at * SR); y = u["y"][:m].copy(); y[-160:] *= np.linspace(1, 0, 160); y = np.r_[y, np.zeros(1600)]; k = np.flatnonzero(np.diff(np.r_[0, u["voice"][:int(at * 100)]]) > 0); return dict(u, y=y, b=at, v=min(at, (k[-1] + 1) * .01))

def s_reads(o):
    for q, L in spoken(readers()):
        s = G.Turns()
        for u in L: part(s, u, "whole", u["word"], own=u["own"])
        put(o, q, s, "still")
def s_room(o):
    for q, L in spoken(readers()):
        s = G.Turns()
        for u in L: part(s, u, "whole", u["word"])
        put(o, q, s, ("desk", "loud", "quiet")[crc("room", q["person"]) % 3])
def s_half(o):
    """half: broken off at the softest moment between .5 and .6 of its voice. comma: at the longest rest of its own, where that has .3 to .7 of the voice before it"""
    for q, L in spoken(readers()):
        s = G.Turns()
        for u in L:
            i, j = (int(np.searchsorted(u["voice"], w)) for w in (.5, .6)); k = i + int(np.argmin(u["e"][i:max(i + 1, j)])); part(s, broken(u, k * .01), "half", u["word"], share=round(float(u["voice"][k]), 3))
            if u["own"] and .3 <= u["own"][2] <= .7 and u["own"][1] >= .12: part(s, broken(u, u["own"][0]), "comma", u["word"], share=round(u["own"][2], 3))
        put(o, q, s, "still")
def s_breath(o):
    """their own longest rest (.08 s or more) made .7-1.1 and 1.1-1.8 s long, half of them with a breath in it (ESC-50, folds 1-4)"""
    get = G.noises()
    for q, L in spoken(readers()):
        s = G.Turns(); g = draw("breath", q["person"])
        for u in L:
            if not u["own"]: continue
            for cell, lo, hi in (("rest1", .7, 1.1), ("rest2", 1.1, 1.8)): gap = g.uniform(lo, hi); br = bool(g.integers(2)); part(s, wide(u, gap, get("breathing", g)[:int(.8 * gap * SR)] if br else None), cell, u["word"], rest=round(gap, 2), breath=br, share=round(u["own"][2], 3))
        if s.turns: put(o, q, s, "still")
def s_pairs(o):
    """two short sentences in a row as one with a comma: .15-.45 s between them; and with 1.1-1.8 s. creak: the share of the last .3 s a phonetician marked"""
    json.dump([], open(OUT + "/pairs-texts.json", "w")); P = [q for q in G.people() if q["src"] == "h"]; words = set()
    for q in P:
        g = draw("pairs", q["person"]); L = [q["phrases"][i] for i in g.permutation(len(q["phrases"]))]; ends = sorted(L, key=lambda u: -(u.get("creak", 0) >= .33)); used, s = set(), G.Turns()
        for v in ends:
            u = next((u for u in L if u is not v and id(u) not in used and id(v) not in used and 9 <= len(u["word"].split()) + len(v["word"].split()) <= 12), None)
            if u is None or len(s.turns) >= 20: continue
            used |= {id(u), id(v)}; text = f"{u['word']}, {v['word']}."; words.add(text)
            for cell, lo, hi in (("whole", .15, .45), ("rest2", 1.1, 1.8)): w = g.uniform(lo, hi); s.turn([u, v], [w], cell=cell); t = s.turns[-1]; t.update(v=t["items"][1]["v"], first=t["items"][0]["v"], text=text, creak=v.get("creak", 0), rest=round(w, 2)); del t["items"], t["rests"]
        put(o, q, s, "still")
    json.dump(sorted(words), open(OUT + "/pairs-texts.json", "w"))

def recordings():
    """(kind, half, dice) -> a cough or a laugh of ESC-50 (folds 1-4), at most 2 s, its loudness to the voice; every second recording is the look half's"""
    z = zipfile.ZipFile(D + "/esc/esc50.zip"); m = next(n for n in z.namelist() if n.endswith("esc50.csv")); L = collections.defaultdict(list)
    for r in csv.DictReader(io.StringIO(z.read(m).decode())):
        if r["fold"] != "5": L[r["category"]].append(r["filename"])
    def get(kind, half, g):
        mine = sorted(L[kind])[half == "score"::2]
        while True:
            x, sr = sf.read(io.BytesIO(z.read(m.rsplit("meta/", 1)[0] + "audio/" + mine[g.integers(len(mine))]))); y = F.to16(x, sr); B = G.bursts(y, .3, 25)
            if not B: continue
            a, b = B[0][0], min(B[0][1], B[0][0] + 2); w = y[int(max(0, a - .02) * SR):int(b * SR)]
            if len(w) >= 3200: return w / T.active(w) * G.VOICE * G.db(g.uniform(-8, 4 if kind == "coughing" else 2))
    return get
def s_cough(o):
    """somebody clears the throat, or laughs; 1.2 to 3.2 s later a whole sentence. a: where the sentence begins; noise: from, to"""
    get = recordings(); gone = {r["person"] for r in json.load(open(arg["without"]))} if "without" in arg else set(); n = collections.Counter(); R = []
    for q in readers():
        k = q["sex"], q["half"]
        if q["person"] not in gone and n[k] < 60: n[k] += 1; R.append(q)
    for q, L in spoken(R):
        s = G.Turns(); g = draw("cough", q["person"])
        for u, kind in zip(L, ("coughing", "laughing")):
            y = get(kind, q["half"], g); r = g.uniform(1.2, 3.2); s.turn([dict(y=np.r_[np.zeros(160), y, np.zeros(160)], a=.01, b=.01 + len(y) / SR, f=None, v=None, word=kind), u], [r], cell=kind); t = s.turns[-1]; x, w = t["items"]; t.update(a=w["a"], v=w["v"], noise=[x["a"], x["b"]], rest=round(r, 2), text=u["word"]); del t["items"], t["rests"]
        if s.turns: put(o, q, s, ("still", "desk")[crc("cough room", q["person"]) % 2])

def cep(y):
    """every 20 ms: 12 cosines of the logarithm of 26 mel bands, mean and spread taken off"""
    n = 512; h = 320; w = np.lib.stride_tricks.sliding_window_view(np.r_[y, np.zeros(n)], n)[::h] * np.hanning(n); p = np.abs(np.fft.rfft(w)) ** 2; mel = lambda f: 2595 * np.log10(1 + f / 700); f = np.fft.rfftfreq(n, 1 / SR); c = np.linspace(mel(100), mel(7000), 28); b = np.maximum(0, 1 - np.abs(mel(f)[None] - c[1:-1, None]) / (c[1] - c[0])); e = np.log(p @ b.T + 1e-9); k = np.cos(np.pi / 26 * np.outer(np.arange(1, 13), np.arange(26) + .5)); z = e @ k.T; return (z - z.mean(0)) / z.std(0)
def path(A, B):
    """which moment of B belongs to each moment of A: from one to the next B stands still, or goes on by one or by two"""
    c = np.sqrt(np.maximum(0, (A ** 2).sum(1)[:, None] + (B ** 2).sum(1)[None] - 2 * A @ B.T)); n, m = c.shape; d = np.full(m, np.inf); d[:25] = c[0, :25]; back = np.zeros((n, m), np.int8)
    for i in range(1, n):
        u, v, w = d + .6, np.r_[np.inf, d[:-1]], np.r_[np.inf, np.inf, d[:-2] + .6]; k = np.where(v <= u, 1, 0); b = np.minimum(u, v); k[w < b] = 2; back[i] = k; d = np.minimum(b, w) + c[i]
    j = m - 25 + int(np.argmin(d[-25:])); to = np.zeros(n)
    for i in range(n - 1, -1, -1): to[i] = j; j -= int(back[i, j])
    return to
def s_again(o):
    """a piece of 2 to 4.5 s between two rests of the usual reading, and the same words in the loud, the high and the low one: found by laying the two readings over each other; only where both ends fall into a rest there too"""
    for q in F.ears_people():
        s = G.Turns(); g = draw("again", q["person"])
        for i in range(1, 9):
            W = {}
            for st in ("regular", "loud", "highpitch", "lowpitch") if i <= 4 else ("regular", "highpitch", "lowpitch"):
                try: x, sr = F.read(f"{D}/ears/wav/{q['p']}/rainbow_{i:02d}_{st}.wav")
                except Exception: continue
                W[st] = F.to16(x[:, 0], sr)
            y = W["regular"]; B = G.bursts(y, .12, 32); C = [(B[a][0], B[b][1]) for a in range(len(B)) for b in range(a, len(B)) if 2 <= B[b][1] - B[a][0] <= 4.5]; A = cep(y); k = G.VOICE / T.active(y); L = {}
            for st, z in W.items():
                if st == "regular": continue
                to = path(A, cep(z)) * .02; at = lambda t: to[min(len(to) - 1, int(t / .02))]; E = G.bursts(z, .08, 32)
                for a, b in C:
                    p, r = min((e[0] for e in E), key=lambda v: abs(v - at(a))), min((e[1] for e in E), key=lambda v: abs(v - at(b)))
                    if abs(p - at(a)) <= .2 and abs(r - at(b)) <= .2 and r - p >= 1: L.setdefault((a, b), []).append((st, p, r))
            if not L: continue
            n = max(map(len, L.values())); best = [c for c in C if len(L.get(c, [])) == n]; a, b = best[int(g.integers(len(best)))]; u = G.item(y, a, b, word=f"{i}")
            if u["f"] is None: continue
            part(s, u, "regular", f"{q['person']}-{i}")
            for st, p, r in L[a, b]:
                z = W[st]; w = G.item(z, p, r, word=f"{i}")
                if w["f"] is not None: w["y"] = w["y"] * min(4, T.active(z) * k / G.VOICE); part(s, w, st, f"{q['person']}-{i}")
        put(o, q, s, "still")
def s_machine(o):
    """the sentences read into files by the two voices of Windows, twelve a stream"""
    L = [l.rstrip("\r\n").split("\t") for l in open(arg["spoken"] + "/list.tsv", encoding="utf8") if l.strip()]
    for who, sex in (("woman", "F"), ("man", "M")):
        for k in range(0, len(L), 12):
            s = G.Turns()
            for id, text in L[k:k + 12]:
                x, sr = sf.read(f"{arg['spoken']}/wav/{who}/{id}.wav"); assert sr == SR; B = G.bursts(x, .5, 35); part(s, G.item(x, B[0][0], B[-1][1], word=id), "machine", id)
            put(o, dict(person=f"{who}{k // 12:03d}", sex=sex, half="none"), s, "still")

os.makedirs(OUT, exist_ok=True)
for name in SETS:
    if name == "texts":
        P = table(); json.dump(P, open(OUT + "/table.json", "w", encoding="utf8")); L = sorted({c[2] for q in P for c in q["clips"] if not any(d.isdigit() for d in c[2])}); json.dump(L, open(OUT + "/texts.json", "w", encoding="utf8"), ensure_ascii=False); print(len(P), "readers", len(L), "texts", collections.Counter((q["sex"], q["half"], q["deep"]) for q in P)); continue
    if name == "people": R = readers(); print(len(R), sorted(collections.Counter((q["sex"], q["half"], q["deep"]) for q in R).items()), "sentences", sorted(collections.Counter(q["sex"] + " " + q["half"] for q in R for _ in q["clips"]).items())); json.dump(sorted({c[2] for q in R for c in q["clips"]}), open(OUT + "/read-texts.json", "w", encoding="utf8"), ensure_ascii=False); continue
    o = F.Out(name); globals()["s_" + name](o); o.done(); print("   ", dict(collections.Counter(t["cell"] for r in o.rows for t in r["parts"])), flush=True)
