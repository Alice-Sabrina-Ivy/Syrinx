"""make.py -- short things said ONE at a time, the next one when the page shows it (measurements/training-one-at-a-time-plan-2026-12-28.md). Tests only.

  python -I make.py --data=<study folder> --out=<dir> [--few] <set> ..      sets: run, soft, before, after, again; played --starts=<file>: 24 of the runs with the rests that one rule led to (run.mjs --starts=<file>)

People, pieces, rooms and halves are those of ../short-words/make.py. Between two things lie REST s of the room alone: how soon somebody goes on depends on when the page answers, so the
scorer (run.mjs) takes out of the middle of it what is too much. -> <out>/<set>.i16 (16 kHz) and <set>.json rows { id, pack, start, n, person, sex, half, room, parts: the things
[{ a, b: first and last sound (s), kind, word, syl: syllables (null: no text), said: s of voice for Praat, creak?, items: its pieces with { a, b, f, v }, rests between them, noise?: [from, to] }] }
"""
import collections, csv, importlib.util, io, json, os, re, sys, zipfile
HERE = os.path.dirname(os.path.abspath(__file__)); ASKED = sys.argv[1:]; sys.argv = ["make.py"] + [a for a in ASKED if a.startswith("--")]
spec = importlib.util.spec_from_file_location("short_words", os.path.join(HERE, "..", "short-words", "make.py")); S = importlib.util.module_from_spec(spec); spec.loader.exec_module(S)
import numpy as np, soundfile as sf
SR, F, T, MANY, REST = S.SR, S.F, S.T, 8, 3.2; S.GAP = REST; draw = lambda *k: S.draw("one", *k)
GROUPS = {"n": r"(?:ei|øy|au|ai|oi|[aeiouyæøå])", "h": r"[aeiouy]+"}      # a syllable is a vowel or two of these beside each other


def syllables(src, text):
    """of a word that is written (Norwegian, English); a letter or a digit: one; None where there is no text"""
    if src == "r": return None
    if re.match(r"C[AD]\d", text): return 1
    return sum(max(1, len(re.findall(GROUPS[src], re.sub(r"(?<=[^aeiouyl])e$", "", w) if src == "h" and len(w) > 3 else w))) for w in text.lower().split())
def thing(u, kind, src, syl=0): return dict(u, kind=kind, said=round(u.get("said", 0), 2), syl=syllables(src, u["word"]) if syl == 0 else syl)
def two(a, b, rest, src, kind):
    """two pieces of a person as one thing, "Tea, please": rest: silence between them"""
    u = S.joined([a, b], [rest], f"{a['word']}, {b['word']}"); n = [syllables(src, v["word"]) for v in (a, b)]; return dict(u, kind=kind, said=round(a["said"] + b["said"], 2), syl=None if None in n else sum(n), rest=round(float(rest), 2))
def pools(q):
    """what fits: no voice, or far longer than such a text can be (the Norwegians' texts are matched by length, some wrongly): left out"""
    ok = lambda L, longest: [u for u in L if u["f"] is not None and u["b"] - u["a"] <= longest]; return ok(q["words"], 1.6), ok(q["bits"], .8), ok(q["phrases"], 3.2)
def own(q):
    """one word three times as they said it, with the rests they made"""
    for x, B, w in q["own"]: u = S.item(x, B[0][0], B[-1][1], word=w); yield dict(thing(u, "own rests", "n", 3 * syllables("n", w)), rest=round(max(B[i + 1][0] - B[i][1] for i in (0, 1)), 2))
def eight(q, g):
    """up to three words, two letters or digits, one with the rests they made, two of two pieces with a comma's rest, the others phrases; in any order"""
    W, B, P = pools(q); s = q["src"]; L = [thing(u, "word", s) for u in S.pick(W, 3, g)] + [thing(u, "letter", s) for u in S.pick(B, 2, g)] + list(own(q))[:1]
    if len(W + B + P) >= 3: L += [two(*S.pick(W + B, 1, g) or S.pick(P, 1, g), *S.pick(P or W + B, 1, g), g.uniform(.12, .5), s, "comma") for _ in (0, 1)]
    L += [thing(u, "phrase", s) for u in S.pick(P, MANY - len(L), g)]; return [L[i] for i in g.permutation(len(L))]


class Things(S.Turns):
    def say(s, u, g, **more):
        """a thing, up to 3 dB softer or louder than the last; REST s after it"""
        keep = {k: u[k] for k in ("kind", "word", "syl", "said", "creak", "rest") if k in u}; s.turn([dict(u, y=S.near(u["y"], g, 3.))], [], **keep, **more); return s
def put(o, q, s, room, tag=""): S.put(o, q, s, room, tag)
def ordered(P): return sorted(P, key=lambda q: (q["half"] != "look", q["person"]))      # the look half first: it is needed first

def one_run(q, room):
    g = draw("run", q["person"], room); L = eight(q, g)
    if len(L) < 5: return None
    s = Things(); [s.say(u, g) for u in L]; return s
def s_run(o, P):
    for q in ordered(P):
        for room in S.ROOMS:
            s = one_run(q, room)
            if s: put(o, q, s, room)
def s_played(o, P):
    """the same things in the same room, each beginning when it did for the scorer; twelve runs of each half"""
    at = json.load(open(S.arg["starts"])); n = collections.Counter(); who = {q["person"]: q for q in P}
    for id in sorted(at, key=lambda i: S.crc("played", i)):
        _, person, room = id.split("-"); q = who[person]; k = (q["half"], q["sex"]); n[k] += 1
        if n[k] > 6: continue
        s = one_run(q, room)
        for i, (t, a) in enumerate(zip(s.turns, at[id])):
            m = int(round((a - t["a"]) * SR)); p, y = s.extra[i]; s.extra[i] = (p + m, y)
            for x in [t, *t["items"]]: x.update({c: round(x[c] + m / SR, 3) for c in "abfv" if x.get(c) is not None})
        s.t = int((s.turns[-1]["b"] + REST) * SR); put(o, q, s, room)
def s_soft(o, P):
    """AVID's sentences that were to be said softly, whole ones: longer than what the page will show, but the softest real voices there are here"""
    def some(o, q, L, room):
        g = draw("soft", q["person"], room); s = Things(); [s.say(dict(u, kind="soft", syl=None), g) for u in S.pick([u for u in L if u["f"] is not None], 6, g)]; put(o, q, s, room)
    S.three = some; S.s_soft(o, P)

def noises():
    """as ../short-words/make.py, but half of the recordings of a kind for the look people and half for the others"""
    z = zipfile.ZipFile(S.D + "/esc/esc50.zip"); m = next(n for n in z.namelist() if n.endswith("esc50.csv")); L = collections.defaultdict(list)
    for r in csv.DictReader(io.StringIO(z.read(m).decode())):
        if r["fold"] != "5" and r["category"] in S.KINDS: L[r["category"]].append(r["filename"])
    def get(kind, half, g, longest):
        mine = sorted(L[kind])[half == "score"::2]
        while True:
            x, sr = sf.read(io.BytesIO(z.read(m.rsplit("meta/", 1)[0] + "audio/" + mine[g.integers(len(mine))]))); y = F.to16(x, sr); B = S.bursts(y, .4, 25)
            if not B: continue
            a, b = B[0][0], min(B[0][1] if kind == "coughing" else len(y) / SR, B[0][0] + longest); w = y[int(max(0, a - .02) * SR):int(b * SR)]
            if len(w) < 800: continue
            k = 240; w[:k] *= np.linspace(0, 1, k); w[-k:] *= np.linspace(1, 0, k); return w / T.active(w) * S.VOICE * S.db(g.uniform(*S.KINDS[kind]))
    return get
def some(q, g, n):
    W, B, P = pools(q); s = q["src"]; L = [thing(u, "word", s) for u in W] + [thing(u, "letter", s) for u in B[:3]] + [thing(u, "phrase", s) for u in P[:6]]; return S.pick(L, n, g)
def s_before(o, P):
    """a word stands there and nobody has said it yet: a noise (at most 2 s), and .4-1.5 s after it the word"""
    get = noises()
    for q in ordered(P):
        g = draw("before", q["person"]); L = some(q, g, 1 + len(S.KINDS))
        if len(L) < 4: continue
        s = Things(); L = [L[i % len(L)] for i in range(1 + len(S.KINDS))]; s.say(L[0], g)
        for u, kind in zip(L[1:], g.permutation(list(S.KINDS))): y = get(str(kind), q["half"], g, 2); at = s.t / SR; s.noise(at, y); s.rest(len(y) / SR + g.uniform(.4, 1.5)); s.say(u, g, cell=str(kind), noise=[round(at, 3), round(at + len(y) / SR, 3)])
        put(o, q, s, "still")
def s_after(o, P):
    """a word, and .1-1.5 s after its last sound a noise (at most 3 s; a cough 2)"""
    get = noises()
    for q in ordered(P):
        g = draw("after", q["person"]); L = some(q, g, len(S.KINDS))
        if len(L) < 4: continue
        s = Things()
        for i, kind in enumerate(g.permutation(list(S.KINDS))): s.say(L[i % len(L)], g, cell=str(kind)); t = s.turns[-1]; at = t["b"] + g.uniform(.1, 1.5); y = get(str(kind), q["half"], g, 2 if kind == "coughing" else 3); s.noise(at, y); t["noise"] = [round(at, 3), round(at + len(y) / SR, 3)]; s.t = max(s.t, int((t["noise"][1] + REST) * SR))
        put(o, q, s, "still")
def s_again(o, P):
    """twice: the same thing again .2-1.5 s later; corrects: its first .2-.45 s, .15-.8 s of rest, and then all of it; hesitates: two pieces .5-1.1 s apart"""
    for q in ordered(P):
        W, B, H = pools(q); A = W + B; g = draw("again", q["person"]); s = Things(); src = q["src"]
        if len(A + H) < 4: continue
        for c in g.permutation(["twice", "twice", "corrects", "corrects", "hesitates", "hesitates"]):
            u, v = S.pick(A or H, 1, g)[0], S.pick(H or A, 1, g)[0]
            if c == "twice": w = [u, v][g.integers(2)]; s.say(two(w, w, g.uniform(.2, 1.5), src, "twice"), g, cell="twice")
            elif c == "hesitates": s.say(two(u, v, g.uniform(.5, 1.1), src, "hesitates"), g, cell="hesitates")
            else:
                n = min(g.uniform(.2, .45), .6 * (v["b"] - v["a"])); y = v["y"][:int((v["a"] + n) * SR)].copy(); y[-160:] *= np.linspace(1, 0, 160); part = dict(v, y=y, b=v["a"] + n, v=min(v["v"], v["a"] + n), f=min(v["f"], v["a"] + n)); s.say(two(part, v, g.uniform(.15, .8), src, "corrects"), g, cell="corrects")
        put(o, q, s, S.ROOMS[S.crc("again", q["person"]) % 4])


if __name__ == "__main__":
    P = S.people(); n = collections.Counter(); [n.update({(q["half"], q["src"], q["sex"]): 1}) for q in P]; print("people", {"/".join(k): v for k, v in sorted(n.items())})
    for name in [a for a in ASKED if not a.startswith("--")]:
        o = F.Out(name); globals()["s_" + name](o, P); o.done(); c = collections.defaultdict(set); m = collections.Counter()
        for r in o.rows:
            for t in r["parts"]: k = (r["half"], r["sex"], t.get("cell", t["kind"])); c[k].add(r["person"]); m[k] += 1
        for k in sorted(m): print("   ", *k, m[k], "of", len(c[k]), "people")
        L = [t for r in o.rows for t in r["parts"]]; print("    seconds", np.round(np.percentile([t["b"] - t["a"] for t in L], [5, 50, 95]), 2), "syllables", dict(sorted(collections.Counter(str(t["syl"]) for t in L).items())), flush=True)
