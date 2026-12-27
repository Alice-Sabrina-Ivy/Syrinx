"""physical.py -- a permanent test on voices whose size and pitch are known exactly, because a physical model of the vocal tract made them: does a line read the tract, or the pitch?
(measurements/resonance-net-prereg-2026-12-21.md, round 4)

  python -I physical.py make  --out=<dir> --part=dev --tube=<vocal-analyzer checkout> --bodies=<bodies.exe> --dict=<cmudict.txt.gz> [--tlm=<dir made by physical_tlm.py>] [--jobs=3]
  python -I physical.py clips --bench=<bench dir> --out=<dir> [--n=10 --part=dev --set=steady --grp=dev --kind=L]        real readers for physical_tlm.py, taken from a set of the bench
  python -I physical.py readers --out=<dir> --speech=<dir> --more=<dir> --tracks=<dir>          real readers kept out of training (../net/readers.py), their pitch moved with Praat
  python -I physical.py score --out=<dir> --raw=<dir> --nets=N3,T2 --ckpts=<dir> [--consts=<bench raw dir>] [--json=<file>]

Three makers, all MIT, none copied here:
  tube     benchmarks/tube of github.com/sophieships/vocal-analyzer at c8814f1: a lossy tube with an LF glottal pulse; running vowels; truth = the poles of the tube
  chimera  github.com/jamesondh/chimera-vocal-synth at b2e681c3, through chimera/ in this folder: a talking vocal tract of tongue, jaw, lips and folds; read text; truth = its own resonances
  tlm      the diffTLM simulator (code cce8464, weights huggingface.co/emc348/difftlm cdcf5e59), through physical_tlm.py: tract shapes taken from a real reader, spoken again; truth = the length asked for

Every body speaks the same words at 80, 100, 140, 190, 230 and 270 Hz with the same tract (nothing may move) and, at 100 and at 230 Hz, 5 and 10 % larger and smaller (that much must be seen), breathy and not.
BODIES: `train` may be used for training sound and is never tested on; `dev` is used as often as needed; `more` (12 + 12 tubes, 12 + 12 CHIMERA bodies, not breathy, only 100 and 230 Hz and 10 % steps, other texts) belongs to `dev` and makes its medians steadier;
`confirm` (12 + 12 of each) is closed until a network is frozen (--open-confirmation=<commit>). The 600 training bodies keep away from `dev` and from the first plan's 6 + 6 of `confirm`; they fill the space too densely to keep away from more, so CHIMERA is no judge of a network trained on it.
readers-dev is the fourth judge: 32 women and 32 men, each at 100, 140, 190 and 230 Hz (overlap-add at the pulses, formants kept) and, at the own pitch, 12 % larger and smaller (read slower or faster, pitch brought back): real voices, and a pitch step no
network was trained on, but only as exact as that method is.
The set is written in the bench's own format (common.py) as <out>/physical-<part>.*, so run.py and line.py read it.
"""
import json, math, os, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from common import *

W4 = np.array(WEIGHTS)
PITCHES, STEPS, AT = (80, 100, 140, 190, 230, 270), (-10, -5, 5, 10), (100, 230)
HIGH = (230, 300, 350, 420)                                            # --part=dev-high, more-high: the same bodies as high as people get when they speak
BREATH = dict(plain=(.15, .5), breathy=(.5, .35))                      # chimera: breathiness, tension
TEXTS = dict(dev=("The north wind and the sun were arguing about which of them was stronger, when a traveler came along wrapped in a warm cloak. They agreed that the one who first made the traveler take his cloak off should be considered stronger than the other. Then the north wind blew as hard as he could.",
                  "People look, but no one ever finds it. When a man looks for something beyond his reach, his friends say he is looking for the pot of gold at the end of the rainbow. Throughout the centuries people have explained the rainbow in various ways. Some have accepted it as a miracle without physical explanation."),
             more=("Alice was beginning to get very tired of sitting by her sister on the bank, and of having nothing to do. Once or twice she had peeped into the book her sister was reading, but it had no pictures or conversations in it, and what is the use of a book, thought Alice, without pictures or conversations.",
                   "It was the best of times, it was the worst of times, it was the age of wisdom, it was the age of foolishness, it was the season of light, it was the season of darkness, it was the spring of hope, it was the winter of despair, we had everything before us, we had nothing before us."),
             confirm=("You wish to know all about my grandfather. Well, he is nearly ninety three years old, yet he still thinks as swiftly as ever. He dresses himself in an old black frock coat, usually several buttons missing. A long beard clings to his chin, giving those who observe him a pronounced feeling of the utmost respect.",
                      "Once there was a young rat named Arthur, who could never make up his mind. Whenever his friends asked him if he would like to go out with them, he would only answer, I do not know. He would not say yes or no either. He would always shirk at making a choice."))
SEED = dict(dev=41, confirm=42, train=43, more=44)
MANY = dict(dev=(5, 6), more=(12, 12), confirm=(12, 12))                # tubes, CHIMERA bodies of each sex


def chimera_bodies(part, n=6):
    """n women and n men: (name, sex, "male|female,size,pharynx,tongue,lips,folds,open phase"). Training bodies keep away from every test body in size and pharynx length"""
    g = np.random.default_rng(SEED[part]); out = []; far = [tuple(map(float, b.split(",")[1:3])) for p in ("dev", "confirm") for _, _, b in chimera_bodies(p)] if part == "train" else []
    for sx in "FM":
        k = 0
        while k < n:
            u = g.random(6); at = (k + u[0]) / n if part != "train" else u[0]                # test bodies spread evenly over the sizes
            q = (.84 + .13 * at, .81 + .14 * u[1], 2.2 * (.96 + .08 * u[2]), 4.4 * (.92 + .16 * u[3]), .56 + .24 * u[4], .08 + .10 * u[5]) if sx == "F" else (.93 + .14 * at, .92 + .16 * u[1], 2.25 * (.96 + .08 * u[2]), 4.6 * (.92 + .16 * u[3]), .85 + .3 * u[4], .07 * u[5])
            if any(abs(q[0] - a) < .008 and abs(q[1] - b) < .03 for a, b in far): continue
            out.append((f"{part[0]}{sx}{k}", sx, ("female," if sx == "F" else "male,") + ",".join(f"{v:.4f}" for v in q))); k += 1
    return out


def tube_bodies(part, n=5):
    """(name, sex, length in cm, pharynx length against mouth length, area factor). Not used for training at all"""
    g = np.random.default_rng(SEED[part] + 100); lo = dict(F=13.4, M=15.9)
    return [(f"{part[0]}{sx}{k}", sx, round(lo[sx] + (k + g.random()) * 2.3 / n, 2), round(float(g.uniform(.80, .95) if sx == "F" else g.uniform(.95, 1.12)), 3), round(float(g.uniform(.7, .95) if sx == "F" else g.uniform(.9, 1.2)), 3)) for sx in "FM" for k in range(n)]


def level(x, lv=.05):
    x = np.asarray(x, float); x = x - x.mean(); x = x * lv / (np.sqrt(np.mean(x ** 2)) + 1e-12); return x + 1.5e-5 * np.random.default_rng(3).normal(size=len(x))


# ---- the tube ------------------------------------------------------------------------------------------------------------------------
def tube_voice(job):
    path, body, quality, f0, p, vowel = job
    if path not in sys.path: sys.path.append(path)
    import benchmarks.tube.render as RD
    from benchmarks.tube.corpus import QUALITIES, SENTENCES, VOWEL_S, _sentence_semitones, _sentence_shape
    from benchmarks.tube.shapes import SHAPES, tract
    from benchmarks.tube.source import SourceSpec
    from benchmarks.tube.tract import Tract, resonances
    RD.resonances = lambda *a, **k: ()                     # the truth is worked out below, once per vowel; the sound is the same
    _, _, L, pharynx, area = body; L = L * math.exp(-p / 100); Q = QUALITIES[quality]

    def shape(s):
        t = tract(s, L, glottal_area_cm2=Q.glottal_area_cm2); n = len(t.lengths_cm); w = np.where(np.arange(n) < n // 2, pharynx, 1.); w = w * L / w.sum(); return Tract(tuple(w), tuple(area * a for a in t.areas_cm2), t.losses, t.radiates, t.glottal_area_cm2)
    def say(at, pitch, seconds, seed): return RD.render(at, pitch, SourceSpec(rd=Q.rd, jitter_percent=.5, shimmer_percent=2., aspiration_db=Q.aspiration_db, seed=seed), seconds, sample_rate_hz=SR).samples
    F = {v: [math.log(z.frequency_hz) for z in resonances(shape(SHAPES[v]), max_frequency_hz=8000., grid_step_hz=5.)[:4]] for v in ([vowel] if vowel else SHAPES)}
    if vowel:
        t = shape(SHAPES[vowel]); x = say(lambda _: t, lambda u: f0 * 2 ** (.3 * math.sin(4.4 * u) / 12), 3., 7); return level(x).astype(np.float32), 100 * float(np.array(F[vowel]) @ W4)
    parts = []
    for s, S in enumerate(SENTENCES):
        T = {}
        def at(t, S=S):
            k = round(t / RD.HOP_S)
            if k not in T: T[k] = shape(_sentence_shape(S, k * RD.HOP_S))
            return T[k]
        parts += [say(at, lambda t, S=S: f0 * 2 ** (_sentence_semitones(S, t) / 12), len(S) * VOWEL_S, 1000 + s), np.zeros(int(.12 * SR))]
    x = np.concatenate(parts); return level(np.r_[x, x]).astype(np.float32), 100 * float(np.mean([F[v] for S in SENTENCES for v, _ in S], 0) @ W4)


# ---- the set -------------------------------------------------------------------------------------------------------------------------
def plan(part): return [(f, p) for f in (HIGH if "high" in part else AT) for p in (0, -10, 10)] if part == "more" or "high" in part else [(f, 0) for f in PITCHES] + [(f, p) for f in AT for p in STEPS]


def tube_kept(job):
    """tube_voice, kept in a file so that a stopped `make` goes on where it was"""
    f, *j = job
    if os.path.exists(f):
        try: z = np.load(f); return z["x"], float(z["truth"])
        except Exception: pass
    x, t = tube_voice(tuple(j)); np.savez(f, x=x, truth=t); return x, t


def whole(f):
    """a finished voice of the renderer; what a power cut left behind is removed, because the renderer passes over files that exist"""
    ok = os.path.exists(f) and os.path.getsize(f) > 4 * 48000 and bool(np.any(np.fromfile(f, "<f4", 48000, offset=os.path.getsize(f) - 4 * 48000)))
    if not ok and os.path.exists(f): os.remove(f)
    return ok


def make(A):
    part, out = A["part"], A["out"]; of = part.split("-")[0]; os.makedirs(out + "/parts", exist_ok=True); assert part in ("dev", "more", "dev-high", "more-high") or part == "confirm" and "open_confirmation" in A, "closed until a network is frozen: --open-confirmation=<commit>"
    import praat; from scipy.signal import resample_poly
    TB, B = tube_bodies(of, MANY[of][0]), chimera_bodies(of, MANY[of][1]); few = part != "dev" and part != "confirm"; lines, C, rows = [], [], []
    J = [(b, q, f, p, None) for b in TB for q in ("modal", "breathy")[:1 if few else 2] for f, p in plan(part)] + [(b, "modal", f, 0, v) for b in TB for f in AT for v in ("i", "e", "a", "o", "u") if not few]
    for k, (name, sx, b) in enumerate(B):
        for q, (br, te) in list(BREATH.items())[:1 if few else 2]:
            for f, p in plan(part):
                v = b.split(","); v[1] = f"{float(v[1]) * math.exp(-p / 100):.5f}"; file = f"{out}/parts/c-{name}-{q}-{f}{p:+d}.f32"; whole(file) or lines.append("\t".join([file, ",".join(v), str(f), str(br), str(te), "1", TEXTS[of][k % 2]])); C.append((name, sx, ",".join(v), q, f, p, file))
    n = int(A.get("jobs", 3)); ctx = dict(creationflags=0x4000) if os.name == "nt" else {}; P = []
    for k in range(min(n, len(lines))): open(f"{out}/parts/jobs{k}.txt", "w", encoding="utf8").write("\n".join(lines[k::n]) + "\n"); P.append(subprocess.Popen([A["bodies"], f"{out}/parts/jobs{k}.txt", A["dict"]], **ctx))
    assert all(p.wait() == 0 for p in P), "a renderer stopped with an error"
    open(f"{out}/parts/bodies.txt", "w").write("\n".join(dict.fromkeys(c[2] for c in C)) + "\n"); F = {}
    for l in subprocess.run([A["bodies"], "--formants", f"{out}/parts/bodies.txt"], capture_output=True, text=True, encoding="utf8", check=True, **ctx).stdout.splitlines(): b, v, f = l.split("\t"); F.setdefault(b, []).append([float(z) for z in f.split()[:4]])
    truth = {b: 100 * float(np.log([f for f in v if len(f) == 4]).mean(0) @ W4) for b, v in F.items()}

    def items():
        with ProcessPoolExecutor(n, initializer=praat.start) as ex:
            for (b, q, f, p, v), (x, tr) in zip(J, ex.map(tube_kept, [(f"{out}/parts/t-{j[0][0]}-{j[1]}-{j[2]}{j[3]:+d}-{j[4]}.npz", A["tube"], *j) for j in J], chunksize=2)): yield x, dict(maker="tube", body=b[0], sex=b[1], breath=dict(modal="plain").get(q, q), f0=f, p=p, truth=tr, vowel=v)
        for name, sx, b, q, f, p, file in C: yield level(resample_poly(np.fromfile(file, "<f4").astype(float), 1, 3)), dict(maker="chimera", body=name, sex=sx, breath=q, f0=f, p=p, truth=truth[b], vowel=None)
        if "tlm" in A:
            for r in json.load(open(A["tlm"] + "/voices.json")): x = np.fromfile(r["file"], "<f4"); yield level(np.r_[x, x]), dict(maker="tlm", body=r["body"], sex=r["sex"], breath="plain", f0=r["f0"], p=r["p"], truth=float(r["p"]), vowel=None)
    name = f"physical-{part}"; at = g = 0; S = [open(f"{out}/{name}.{k}", "wb") for k in ("i16", "voice.u8", "f0.f16")]
    for x, r in items():
        m = len(x) // HOP * HOP; x = np.clip(x[:m], -1, 1); np.round(x * 32767).astype("<i2").tofile(S[0]); v, f = praat.track(x); v.tofile(S[1]); f.astype(np.float16).tofile(S[2]); i = f"{r['maker']}-{r['body']}-{r['breath']}-{r['f0']}{r['p']:+d}" + (f"-{r['vowel']}" if r["vowel"] else "")
        rows.append(dict(id=i, set=name, voice=f"{r['maker']}-{r['body']}", speaker=f"{r['maker']}-{r['body']}", sex=r["sex"], grp=r["maker"], cond=r["breath"], group=None, kind=r["vowel"] or "speech", seen=0, start=at, n=m, gstart=g, steps=[[0, 0]], ref=None, ref_from_s=1.0, extra=r)); at += m; g += m // HOP
    for f in S: f.close()
    json.dump(rows, open(f"{out}/{name}.json", "w")); print(name, len(rows), "streams,", round(at / SR / 3600, 2), "h;", {k: len({r['voice'] for r in rows if r['grp'] == k}) for k in ("tube", "chimera", "tlm")}, "bodies")


def clips(A):
    """24 s each of n women and n men of a set of the bench (development: readers of LibriSpeech dev-clean, in no training), for physical_tlm.py"""
    st = f"{A['bench']}/{A.get('set', 'steady')}"; R = json.load(open(st + ".json")); X = np.memmap(st + ".i16", np.int16, "r"); os.makedirs(A["out"], exist_ok=True); o = []
    for sx in "FM":
        first = {}
        for r in R:
            if r["sex"] == sx and r["n"] >= 30 * SR and r["grp"] == A.get("grp", "dev") and r["kind"] == A.get("kind", "L"): first.setdefault(r["voice"], r)
        for k, r in enumerate(list(first.values())[:int(A.get("n", 10))]): f = f"{A['out']}/clip-{sx}{k}.f32"; (np.asarray(X[r["start"] + 5 * SR:r["start"] + 29 * SR], np.float32) / 32767).tofile(f); o.append(dict(body=f"{A['part'][0]}{sx}{k}", sex=sx, file=f))
    json.dump(o, open(A["out"] + "/clips.json", "w")); print(len(o), "clips")


def moved(job): import praat; x, d, f = job; return praat.change(x, 1., None, f)


def readers(A):
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "net")); from readers import Readers; import praat; from scipy.interpolate import interp1d
    R = Readers(A["speech"], A["more"], A["tracks"]); n = 14 * SR; J, E = [], []
    for g in ("deep", "men", "women", "high"):
        for i in [i for i in R.split["cal"][g] if R.frames[i] * 160 > 20 * SR][:16]:
            a = min(R.frames[i] * 160 - 17 * SR, 20 * SR); x = np.asarray(R.sound(i, a, 17 * SR), float) / 32767; f = float(R.f0[i]); at = interp1d(np.arange(len(x)), x, "cubic")
            for q, d in [(v, 0) for v in (100, 140, 190, 230)] + [(f, 0), (f, -12), (f, 12)]: J.append((at(np.arange(n) * math.exp(d / 100)) if d else x[:n], d, q)); E.append(dict(maker="readers", body=str(i), sex=R.sex[i], breath="plain", f0=round(q, 1), p=d, truth=float(d), vowel=None))
    rows, at, g = [], 0, 0; S = [open(f"{A['out']}/readers-dev.{k}", "wb") for k in ("i16", "voice.u8", "f0.f16")]
    with ProcessPoolExecutor(int(A.get("jobs", 2)), initializer=praat.start) as ex:
        for e, y in zip(E, ex.map(moved, J, chunksize=7)):
            y = np.clip(level(y), -1, 1)[:n]; np.round(y * 32767).astype("<i2").tofile(S[0]); v, f = praat.track(y); v.tofile(S[1]); f.astype(np.float16).tofile(S[2]); rows.append(dict(id=f"{e['body']}-{e['f0']}{e['p']:+d}", set="readers-dev", voice=e["body"], speaker=e["body"], sex=e["sex"], grp="readers", cond="plain", group=None, kind="speech", seen=0, start=at, n=n, gstart=g, steps=[[0, 0]], ref=None, ref_from_s=1.0, extra=e)); at += n; g += n // HOP
    for f in S: f.close()
    json.dump(rows, open(f"{A['out']}/readers-dev.json", "w")); print("readers-dev", len(rows), "streams of", len({e["body"] for e in E}), "readers")


# ---- scores --------------------------------------------------------------------------------------------------------------------------
def table(rows, y):
    """rows: the set's rows; y: one long reading per row in percent -> {(maker, sex): numbers over the bodies}"""
    E = [r["extra"] for r in rows]; o = {}; c = math.log(2.3); med = lambda v: float(np.median(v)) if len(v) else math.nan; slope = lambda x, v: float(np.polyfit(x, v, 1)[0]) if len(x) > 1 else math.nan
    at = {(e["maker"], e["body"], e["breath"], e["f0"], e["p"], e["vowel"]): i for i, e in enumerate(E)}
    for mk in dict.fromkeys(e["maker"] for e in E):
        for sx in "FM":
            B = list(dict.fromkeys(e["body"] for e in E if e["maker"] == mk and e["sex"] == sx)); Q = [q for q in ("plain", "breathy") if any(e["maker"] == mk and e["breath"] == q for e in E)]; L, W, SH, UP, DN, ER = [], [], [], [], [], []
            for b in B:
                l, s, u, d = [], [], [], []
                for q in Q:
                    k = [i for i, e in enumerate(E) if (e["maker"], e["body"], e["breath"], e["p"], e["vowel"]) == (mk, b, q, 0, None)]; m = [i for i in k if 100 <= E[i]["f0"] <= 230]; l.append(c * slope([math.log(E[i]["f0"]) for i in m], y[m])); W.append(float(y[max(k, key=lambda i: E[i]["f0"] if E[i]["f0"] <= 230 else 0)] - y[min(k, key=lambda i: E[i]["f0"])]))
                    for f in {e["f0"] for e in E if e["maker"] == mk and e["body"] == b and e["p"]}:
                        z = at[(mk, b, q, f, 0, None)]; k = [i for i, e in enumerate(E) if (e["maker"], e["body"], e["breath"], e["f0"], e["vowel"]) == (mk, b, q, f, None)]; s.append(slope([E[i]["truth"] for i in k], y[k]))
                        for i in k:
                            if E[i]["p"]: t = E[i]["truth"] - E[z]["truth"]; ER.append(abs(y[i] - y[z] - t)); (u if t > 0 else d).append((y[i] - y[z]) / t)
                L.append(np.mean(l)); SH.append(np.mean(s)); UP.append(np.mean(u)); DN.append(np.mean(d))
            g = np.random.default_rng(0); ci = lambda v: [round(float(q), 2) for q in np.quantile([np.median(np.asarray(v)[g.integers(0, len(v), len(v))]) for _ in range(500)], [.05, .95])]
            o[f"{mk} {sx}"] = r = dict(n=len(B), bodies=B, leaks=[float(v) for v in L], shares=[float(v) for v in SH], ups=[float(v) for v in UP], downs=[float(v) for v in DN], leak=med(L), leak_ci=ci(L), leak_worst=float(max(L, key=abs)), low80_to_230=med(W), share=med(SH), share_ci=ci(SH), share_lowest=float(min(SH)), up=med(UP), down=med(DN), step_error=med(ER))
            if mk not in ("tlm", "readers"): k = [i for i, e in enumerate(E) if e["maker"] == mk and e["sex"] == sx and e["p"] == 0 and not e["vowel"] and e["f0"] == 190]; r["across"] = slope([E[i]["truth"] for i in k], y[k])
            for v in ("i", "e", "a", "o", "u"):
                d = [y[at[(mk, b, "plain", 230, 0, v)]] - y[at[(mk, b, "plain", 100, 0, v)]] for b in B if (mk, b, "plain", 230, 0, v) in at]
                if d: r[f"held {v}"] = med(d)
    return o


def score(A):
    import run as RUN, line as LN
    st = A.get("set") or "physical-" + A.get("part", "dev"); nets = A["nets"].split(","); S_ = LN.the_set(A["out"], st); R = {}
    for n in nets:
        f = f"{A['raw']}/{n}/{st}.npy"
        if not os.path.exists(f) or os.path.getmtime(f) < max(os.path.getmtime(f"{A['ckpts']}/{n}.pt"), os.path.getmtime(f"{A['out']}/{st}.json")): RUN.save(A["raw"], n, st, RUN.run_set(RUN.load(f"{A['ckpts']}/{n}.pt"), S_, seconds=160))
        c = f"{A.get('consts', A['raw'])}/{n}/const.json"; L = LN.Line(A["out"], A["raw"], n, const=json.load(open(c)) if os.path.exists(c) else None); R[n] = table(S_.rows, L.level(st, 1.0))
    if "json" in A: json.dump(R, open(A["json"], "w"), indent=1)
    print(f"{'maker, sex, bodies':22s}{'net':5s}| pitch 100 -> 230 Hz, same tract [90 %], worst body | 80 -> 230 | share of a size step [90 %], lowest; up / down | step error | bodies apart | held vowels 230 - 100 Hz: i e a o u")
    for k in R[nets[0]]:
        for n in nets:
            r = R[n][k]; print(f"{k:14s} n {r['n']:<5d}{n:5s}| {r['leak']:+5.1f} [{r['leak_ci'][0]:+.1f} {r['leak_ci'][1]:+.1f}] {r['leak_worst']:+5.1f}{'  ' if abs(r['leak']) <= 2 else ' *'} | {r['low80_to_230']:+5.1f} | {r['share']:.2f} [{r['share_ci'][0]:.2f} {r['share_ci'][1]:.2f}] {r['share_lowest']:.2f}{'  ' if .9 <= r['share'] <= 1.1 else ' *'} {r['up']:.2f} / {r['down']:.2f} | {r['step_error']:.1f} | {r.get('across', math.nan):.2f} | " + " ".join(f"{r[q]:+.0f}" for q in ("held i", "held e", "held a", "held o", "held u") if q in r))


if __name__ == "__main__":
    do = dict(make=make, clips=clips, readers=readers, score=score)[sys.argv.pop(1)]; idle(); do(args(part="dev"))
