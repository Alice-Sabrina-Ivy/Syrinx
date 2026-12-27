"""high2_test.py -- pitch over 400 Hz, second look: the sounds and the tables of measurements/pitch-high-2-prereg-2026-12-23.md. Tests only, nothing here is trained on or shipped.

  python -I high2_test.py sets --speech=<rows of 48 kHz speech> --esc=<esc50.zip> --vocalset=<folder> --people=<json: { zip, rec, spk, sex, group } of the voice database: "vowels" = a pitch over 400 Hz in the larynx signal, "hoarse and ill" = none> --zips=<folder they lie in> --out=<dir>
         -> <dir>/noise.json, voices.json, s/ and, for the voice database, truth/ (the larynx signal's pitch beside Praat's two of the microphone, as high_test.py truth has it)
  python -I high2_test.py score --list=<rows.json,..> --pages=<dir of scripts/pitch-net/high-page.mjs> --truth=<dir of high_test.py truth> --rules=K,H,R [--places=<json>] [--kinds] [--plan]
What a number in noise is counted against: the page as it is, K. A state of the page counts when it shows a number and K shows none, or one more than a semitone away.
"""
import collections, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from common import args, polite
from high_test import CALLING, FS, grid, level, near, runs

pc = lambda x, y: 100 * x / max(y, 1e-9)
st = lambda x, y: 12 * np.log2(np.maximum(x, 1e-9) / np.maximum(y, 1e-9))
SEED = 20261226
KINDS = {"laughing": "other people's laughter", "crying_baby": "a baby (reported)"}
MADE = "whistles"  # reported: they have that pitch
VOWELS = {"vowels": ("a_h", "i_h", "u_h", "a_lhl", "i_lhl", "u_lhl"), "hoarse and ill": ("a_n", "a_l", "a_h", "a_lhl", "i_lhl")}
TARGET = (165, 255)  # the feminine band


def alarm(g, n):
    """two tones in turn, a sweep, or one tone that is switched: 400-950 Hz, with a few partials, as cheap buzzers have them"""
    t = np.arange(n) / FS; a = g.uniform(400, 950); kind = g.integers(3); T = g.uniform(.25, 1.2); up = (t % T) / T
    f = np.where(up < .5, a, min(a * g.uniform(1.12, 1.5), 1000)) if kind == 0 else a * 2 ** (.5 * np.abs(2 * up - 1)) if kind == 1 else np.full(n, a); ph = 2 * np.pi * np.cumsum(f) / FS
    y = sum(10 ** (-g.uniform(3, 15) * (h - 1) / 20) * np.sin(h * ph) for h in range(1, 6)); return y * np.where(up < g.uniform(.4, .8), 1, 0) if kind == 2 else y


def sets(a):
    import csv, io, zipfile, glob, parselmouth, soundfile as sf
    import high_test as H1, mic_sets as M
    from closures import nsp
    from scipy.signal import resample_poly
    from sets import GROUPS
    H1.SEED = SEED; rng, loud, db = H1.rng, H1.loud, H1.db; out = a["out"]; [os.makedirs(f"{out}/{k}", exist_ok=True) for k in ("s", "truth")]; rows = []
    def put(id, group, sex, spk, x, **more):
        x = np.asarray(x, float) + rng("room", id).normal(size=len(x)) * db(-78); x = x * min(1, .98 / np.abs(x).max()); f = f"{out}/s/{id}.f32"; x.astype("<f4").tofile(f); rows.append(dict(id=id, group=group, sex=sex, spk=spk, file=f, fmt="f32", sr=FS, start=0, n=len(x), **more))
    # noises not read over 400 Hz before: the last eight of each kind of folds 1-4 (the bench has the first eight, the first study of this the next sixteen)
    P = H1.phrases(json.load(open(a["speech"]))); z = zipfile.ZipFile(a["esc"]); m = next(n for n in z.namelist() if n.endswith("esc50.csv")); D = {}; G = {**GROUPS, **{c: "people without a voice" for c in H1.PEOPLE.split()}, **KINDS}
    for r in csv.DictReader(io.StringIO(z.read(m).decode())):
        if r["fold"] != "5" and r["category"] in G: D.setdefault(r["category"], []).append(r["filename"])
    clip = lambda n: (lambda y, sr: resample_poly(y if y.ndim == 1 else y[:, 0], 160, 147))(*sf.read(io.BytesIO(z.read(m.rsplit("meta/", 1)[0] + "audio/" + n))))
    cells = {(c, G[c]): [clip(n) for n in np.random.default_rng(0).permutation(f)[8 if c in KINDS else 24:32]] for c, f in D.items()}
    for c, g, f in (("whistle", MADE, H1.whistle), ("beeps", "alarms and bells", H1.beeps), ("alarm", "alarms and bells", alarm)): cells[c, g] = [f(rng(c, i), 5 * FS) for i in range(16)]
    turn = 0; order = rng("phrases").permutation(len(P)); gap = int(.15 * FS)
    for (c, group), L in cells.items():
        for cell in ("after a phrase", "nobody speaks"):
            X, T, n = [np.zeros(FS // 2)], [], FS // 2
            for i, y in enumerate(L):
                p = P[order[turn % len(P)]] if cell == "after a phrase" else np.zeros(int(3.2 * FS)); turn += cell == "after a phrase"; y = H1.soft_ends(y / (np.abs(y).max() + 1e-9)); y = np.clip(y * db(-26 - 6 * (i % 3) - loud(y)) if loud(y) > -60 else y * .05, -.9, .9)
                T.append(dict(start=(n + len(p) + gap) / FS, end=(n + len(p) + gap + len(y)) / FS)); X += [p, np.zeros(gap), y, np.zeros(FS // 5)]; n += len(p) + gap + len(y) + FS // 5
            put(f"{cell.split()[0]}-{c}", "noise", "-", c, np.concatenate(X), kind=group, cell=cell, clips=T)
    # singers: the vowels whose recordings have not been through any rule here; as recorded and as a webcam hears them
    for f in sorted(glob.glob(a["vocalset"] + "/*__straight__*.wav")):
        w = os.path.basename(f)[:-4].split("__"); v = w[-1][-1]
        if w[0] in ("male3", "male11") or v not in "aiu": continue
        x, sr = sf.read(f); x = x if x.ndim == 1 else x[:, 0]; x = np.concatenate([np.zeros(int(.6 * FS)), resample_poly(x - x.mean(), 160, 147)[:20 * FS]]); id = f"{w[0]}-{w[1]}-{v}"; sex = "F" if w[0][0] == "f" else "M"
        put("sing-" + id, "singers", sex, w[0], x); put("cam-" + id, "singers, webcam", sex, w[0], resample_poly(M.heard(resample_poly(x, 1, 3), "webcam", rng("webcam", id))[0], 3, 1), like="sing-" + id)
    # the voice database: a phrase, then the high vowels and the slides, .45 s apart
    for r in json.load(open(a["people"])):
        z = zipfile.ZipFile(f"{a['zips']}/{r['zip']}"); N = {os.path.basename(k).split("-", 1)[1]: k for k in z.namelist() if os.path.basename(k).split("-")[0] == r["rec"]}; X, T, F0, n = [np.zeros(int(.6 * FS))], [], [], int(.6 * FS); g = None
        for v in ("phrase", *VOWELS[r["group"]]):
            if v + ".nsp" not in N or v + "-egg.egg" not in N: continue
            (x, sr), (e, _) = (nsp(z.read(N[k])) for k in (v + ".nsp", v + "-egg.egg")); x, e = (resample_poly(np.asarray(q, float)[:4 * sr] / 32768, FS // 1000, sr // 1000) for q in (x, e)); g = db(-26 - loud(x)) if g is None else g; x = H1.soft_ends(x - x.mean()) * g
            p = parselmouth.Sound(resample_poly(e - e.mean(), 1, 3), 16000).to_pitch_ac(time_step=.01, pitch_floor=70., pitch_ceiling=1100., silence_threshold=.05); T.append(dict(name="usual" if v == "phrase" else "vowels", what=v, start=n / FS, end=(n + len(x)) / FS)); F0.append((n / FS + p.xs(), p.selected_array["frequency"])); X += [x, np.zeros(int(.45 * FS))]; n += len(x) + int(.45 * FS)
        x = np.concatenate(X); id = f"svd-{r['spk']}"; put(id, r["group"], r["sex"], id, x, turns=T); x = resample_poly(x, 1, 3).astype(np.float32); F = len(x) // 160 + 1; at = np.arange(F) * .01; C = [H1.praat(x, m, at) for m in ("ac", "cc")]; t, f = (np.concatenate(q) for q in zip(*F0))
        j = np.clip(np.searchsorted(t, at), 1, len(t) - 1); j = np.where(np.abs(t[j - 1] - at) <= np.abs(t[j] - at), j - 1, j); C += [np.where(np.abs(t[j] - at) <= .0081, f[j], 0), H1.levels(x, F)]; np.save(f"{out}/truth/{id}.npy", np.stack(C, 1).astype("<f4"))
    [json.dump([r for r in rows if ("clips" in r) == w], open(f"{out}/{n}.json", "w"), indent=0) for n, w in (("noise", True), ("voices", False))]; T = collections.Counter()
    for r in rows: T[r["group"], r.get("cell", r["sex"])] += r["n"] / FS / 60
    print(len(P), "phrases;", len(rows), "streams;", {k: round(v, 1) for k, v in T.items()}, "min")


def page(d, rule, id):
    a = np.fromfile(f"{d}/{rule}/{id}.f64"); o = []; i = 0
    for w in (4, 3, 4): n = int(a[i]); o.append(a[i + 1:i + 1 + n * w].reshape(-1, w)); i += 1 + n * w
    return o


def figures(t, hz):
    """sessionStats.js of the voiced values: the middle, the 5th and the 95th percentile, share of them whose level is in the band"""
    k = hz > 0
    if k.sum() < 40: return None
    v = hz[k]; L = level(t, np.where(k, hz, 0), t[k]); return np.array([np.median(v), np.percentile(v, 5), np.percentile(v, 95), 100 * ((L >= TARGET[0]) & (L <= TARGET[1])).mean()])


ROOM, LOUD = ("household", "engines", "weather and water", "hiss, s-sounds, breath", "people without a voice"), ("animals", "alarms and bells", KINDS["laughing"])


def plan(rules, N, V, E, F, ordinary):
    """the limits of the plan, word for word, and its choice"""
    ok = {u: True for u in rules[1:]}; off = lambda e: 100 * np.mean(np.where(e[:, 0] > 0, np.abs(st(e[:, 0], e[:, 1])), 99.) > 1); mean = lambda J, w, d: np.mean([pc(n[w], n[d]) for n in J]); print("\nTHE PLAN'S LIMITS")
    def line(name, u, x, top): ok[u] &= bool(x <= top); print(f"{name:70s} {u:6s} {x:6.2f}  at most {top:5.2f}  {'held' if x <= top else 'BROKEN'}")
    for u in rules[1:]:
        for cell in ("after a phrase", "nobody speaks"):
            J = [n for k, n in N.items() if k[0] == cell and k[1] in ROOM and k[2]]; line(f"1 the room, {cell}: number", u, mean(J, ("more", u), "states"), 1); line(f"1 the room, {cell}: wide graph", u, mean(J, ("line", u), "s"), 1)
            for g in LOUD: J = [n for k, n in N.items() if k[:2] == (cell, g) and k[2]]; top = max(10, mean(J, "K", "states") / 4); line(f"2 {g}, {cell}: number", u, mean(J, ("more", u), "states"), top); line(f"2 {g}, {cell}: wide graph", u, mean(J, ("line", u), "s"), top)
        for cell, sex in sorted({k[:2] for k in E}):
            e, k = (np.concatenate(E[cell, sex, w]) for w in (u, "K"))
            if len(e) >= 100: line(f"3 {cell} {sex}: number missing or off, {len(e) / 5:.0f} s", u, off(e), off(k) / 2)
        for sex in "FM": q = ordinary[sex, u]; line(f"4 voices that never go there {sex}: wrong new number", u, pc(q["wrong"], q["n"]), .5)
        for i, w in ((2, "highest"), (0, "middle")): e, k = (np.median(np.concatenate([np.abs(st(np.array(v)[:, 0, i], np.array(v)[:, 1, i])) for q, v in F.items() if q[2] == r])) for r in (u, "K")); line(f"5 saved {w} pitch, middle error, st", u, e, k)
    h, r = rules[1:3]; gives = [k[:2] for k, q in V.items() if k[2] == h and k[0] in ("singers", "singers, webcam", "vowels") and q["over"] >= 5 and pc(q["none"], q["over"]) >= 3 and pc(V[k[0], k[1], r]["none"], q["over"]) <= pc(q["none"], q["over"]) / 2]
    dear = [mean([n for k, n in N.items() if k[0] == c and k[1] in ROOM + LOUD and k[2]], ("more", r), "states") - mean([n for k, n in N.items() if k[0] == c and k[1] in ROOM + LOUD and k[2]], ("more", h), "states") for c in ("after a phrase", "nobody speaks")]
    print("R gives something back in", gives or "no cell", "; its noise over H's, points", [round(float(x), 2) for x in dear]); print("CHOICE:", (r if gives and max(dear) <= .5 else h) if ok[h] and ok[r] else h if ok[h] else r if ok[r] else "K")


def score(a):
    rules = a["rules"].split(","); rows = [r for f in a["list"].split(",") for r in json.load(open(f))]; N = collections.defaultdict(collections.Counter); V = collections.defaultdict(collections.Counter); E = collections.defaultdict(list); F = collections.defaultdict(list); places = []
    for r in rows:
        if not os.path.exists(f"{a['pages']}/{rules[-1]}/{r['id']}.f64"): print("not there:", r["id"]); continue
        P = {u: page(a["pages"], u, r["id"]) for u in rules}; K = P["K"][0]
        if "clips" in r:
            for q in r["clips"]:
                cell = r["cell"] if "cell" in r else "after a phrase"; inside = lambda t: (t >= q["start"]) & (t < q["end"]); k = inside(K[:, 0]); s = K[k]
                for key in ((cell, r["kind"], r["spk"]), (cell, r["kind"], "")):
                    n = N[key]; n["states"] += len(s); n["s"] += q["end"] - q["start"]; n["K"] += (s[:, 1] > 0).sum(); n["K live"] += ((s[:, 1] > 0) & (s[:, 2] > 0)).sum()
                    for u in rules:
                        S, L, fr = P[u]; c = S[k]; more = (c[:, 1] > 0) & ((s[:, 1] == 0) | (np.abs(st(c[:, 1], s[:, 1])) > 1)); n["more", u] += more.sum(); n["live", u] += (more & (c[:, 2] > 0)).sum(); n["line", u] += (inside(L[:, 0]) & (L[:, 1] > 400)).sum() * .0125; n["any", u] += (inside(L[:, 0]) & (L[:, 1] > 0)).sum() * .0125; n["saved", u] += (inside(fr[:, 0]) & (fr[:, 1] > 0) & (fr[:, 2] > 400)).sum() * .025
                        if u == rules[-1] and key[2] and more.sum() >= 3: places.append(dict(id=r["id"], a=q["start"], b=q["end"], what="number", n=int(more.sum()), hz=float(np.median(c[more, 1]))))
            continue
        R = np.load(f"{a['truth']}/{r['id']}.npy"); n = len(R); T = np.arange(n) * .01; c = R[:, 2]; ok = (near(c, R[:, 0]) | near(c, R[:, 1])) & (R[:, 3] > np.percentile(R[:, 3], 97) - 30) & (T > .5); c = np.where(ok, c, 0)
        if r["group"] in ("hoarse and ill", "hoarse and ill voices"):
            want = level(T, c, T, least=30)
            for u in rules:
                S, L, fr = P[u]; j = np.clip(np.round(S[:, 0] / .01).astype(int), 0, n - 1); q = V["ordinary", r["sex"], u]; o = (S[:, 1] > 0) & ((K[:, 1] == 0) | (np.abs(st(S[:, 1], K[:, 1])) > 1)); h = L[L[:, 1] > 400]
                i = np.clip(np.round(h[:, 0] / .01).astype(int), 0, n - 1); near1 = np.zeros(len(h), bool)
                for d in (-1, 0, 1):
                    for m in range(3): near1 |= near(h[:, 1], R[np.clip(i + d, 0, n - 1), m])
                q["n"] += len(S); q["more"] += o.sum(); q["wrong"] += (o & ~near(S[:, 1], want[j])).sum(); q["over"] += len(h) * .0125; q["stray"] += (~near1).sum() * .0125; q["s"] += r["n"] / FS; q["people"] += 1
                if u == rules[-1] and len(h): places.append(dict(id=r["id"], what="ordinary", a=float(h[0, 0]), b=float(h[-1, 0]), hz=float(np.median(h[:, 1])), stray=float((~near1).mean())))
            continue
        name = lambda *w: np.any([(T >= q["start"]) & (T < q["end"]) for q in r["turns"] if q["name"] in w] or [np.zeros(n, bool)], 0)
        cells = {"singers": lambda: [("singers", np.ones(n, bool))], "practice": lambda: [("calling", name(*CALLING)), ("practice", np.ones(n, bool))]}.get(r["group"], lambda: [(r["group"], name(r["group"]) if "turns" in r else np.ones(n, bool))])()
        want = level(T, c, T, least=30); truth = figures(T, c)
        for u in rules:
            S, L, fr = P[u]; g = grid(L[:, 0], L[:, 1], n) if len(L) > 1 else np.zeros(n)
            j = np.clip(np.round(S[:, 0] / .01).astype(int), 0, n - 1)
            for cell, m in cells:
                q = V[cell, r["sex"], u]; o = m & (c > 400); q["voice"] += (m & ok).sum() * .01; q["over"] += o.sum() * .01; q["none"] += (o & (g == 0)).sum() * .01; H = [h for h in runs(m & (c > 330) & (g == 0), 2) if h[1] - h[0] >= 3]; q["breaks"] += len(H); d = o & (g > 0); q["drawn"] += d.sum() * .01; q["right"] += (d & near(g, c)).sum() * .01
                k = m[j] & ok[j] & (want[j] > 350); E[cell, r["sex"], u].append(np.stack([S[k, 1], want[j][k]], 1))
                if u == rules[-1]: places += [dict(id=r["id"], cell=cell, a=h[0] * .01, b=h[1] * .01, what="hole") for h in H]
            if truth is not None and (c > 400).sum() >= 100: z = figures(fr[:, 0], np.where(fr[:, 1] > 0, fr[:, 2], 0)); F[r["group"], r["sex"], u].append(np.stack([z, truth]))
    print("a number over noise that K does not show, % of the states | live | the line over 400 Hz, % of the time | saved values over 400 Hz, s a minute;  rules", rules)
    fmt = lambda n: f"{n['s']/60:5.1f} min, K shows a number {pc(n['K'], n['states']):5.1f} (live {pc(n['K live'], n['states']):5.1f})" + "".join(" | " + " / ".join(z(u) for u in rules[1:]) for z in (lambda u: f"{pc(n['more', u], n['states']):5.2f}", lambda u: f"{pc(n['live', u], n['states']):5.2f}", lambda u: f"{pc(n['line', u], n['s']):5.2f}", lambda u: f"{60 * n['saved', u] / n['s']:5.2f}"))
    for k, n in sorted(N.items()):
        if not k[2] or "kinds" in a: print(f"{k[0]}, {k[1]}{': ' + k[2] if k[2] else ''}"[:52].ljust(52), fmt(n))
    for cell in sorted({k[0] for k in N}):
        J = [n for k, n in N.items() if k[0] == cell and k[2] and k[1] not in ("whistles",)]; print(f"{cell}: mean of {len(J)} kinds".ljust(52), *(f"{w}: " + " / ".join(f"{np.mean([pc(n[w, u], n[d]) for n in J]):.2f}" for u in rules[1:]) + "  " for w, d in (("more", "states"), ("live", "states"), ("line", "s"))))
    ordinary = {}
    for sex in "FM":
        Q = [V.pop(("ordinary", sex, u), None) for u in rules]; ordinary.update({(sex, u): q for u, q in zip(rules, Q)})
        if Q[0]: print(f"\nvoices without a pitch over 400 Hz, {sex}: {Q[0]['people']} people, {Q[0]['s'] / 60:.1f} min; a number K does not show, % of the states " + " / ".join(f"{pc(q['more'], q['n']):.2f}" for q in Q) + "; of it over 1 st off " + " / ".join(f"{pc(q['wrong'], q['n']):.2f}" for q in Q) + "; line over 400 Hz, s " + " / ".join(f"{q['over']:.2f}" for q in Q) + "; no tracker agrees, s " + " / ".join(f"{q['stray']:.2f}" for q in Q))
    print("\nvoice over 400 Hz: no line, % | breaks a minute | right within 1 st, %")
    for cell, sex in sorted({k[:2] for k in V}):
        Q = [V[cell, sex, u] for u in rules]; print(f"{cell[:30]:30s} {sex} {Q[0]['voice']/60:5.1f} min, over {Q[0]['over']:6.1f} s", *(" | " + " / ".join(f"{z(q):5.1f}" for q in Q) for z in (lambda q: pc(q["none"], q["over"]), lambda q: 60 * q["breaks"] / max(q["voice"], 1e-9), lambda q: pc(q["right"], q["drawn"]))))
    print("\nthe number where the voice's own level is over 350 Hz: middle error, st | none or over 1 st off, % of the states")
    for cell, sex in sorted({k[:2] for k in E}):
        Q = [np.concatenate(E[cell, sex, u]) for u in rules]
        if len(Q[0]) < 25: continue
        z = lambda e: np.where(e[:, 0] > 0, np.abs(st(e[:, 0], e[:, 1])), 99.); print(f"{cell[:30]:30s} {sex} {len(Q[0]) / 5:6.0f} s", " | ", " / ".join(f"{np.median(z(e)):5.2f}" for e in Q), " | ", " / ".join(f"{100 * (z(e) > 1).mean():5.1f}" for e in Q))
    print("\nsaved figures of recordings with 1 s and more over 400 Hz against the other trackers': middle error of the middle pitch, st | of the lowest, st | of the highest (95 %), st | of the time in 165-255 Hz, points | the same with its sign")
    for g, sex in sorted({k[:2] for k in F}):
        Q = [np.array(F[g, sex, u]) for u in rules]; e = lambda q, i: np.median(q[:, 0, 3] - q[:, 1, 3]) if i == 4 else np.median(np.abs(q[:, 0, i] - q[:, 1, i])) if i == 3 else np.median(np.abs(st(q[:, 0, i], q[:, 1, i]))); print(f"{g[:30]:30s} {sex} n {len(Q[0]):3d}", *(" | " + " / ".join(f"{e(q, i):5.2f}" for q in Q) for i in range(5)))
    if "plan" in a: plan(rules, N, V, E, F, ordinary)
    if "places" in a: json.dump(places, open(a["places"], "w"), indent=0)


if __name__ == "__main__": polite(1); globals()[sys.argv[1]](args(sys.argv[2:]))
