"""train.py -- trains the resonance network, one or several networks on the same sound (measurements/resonance-net-prereg-2026-12-21.md). One GPU; made to share the PC.

  python -I train.py --speech=<dir> --more=<dir> --tracks=<dir> --sim=<dir>,<dir> --out=<dir> --nets=N1:level,N1f:floor
         [--steps=12000 --bs=48 --lr=1.2e-3 --d=320 --ch=32,48,64 --dil=1,2,4,8,1,2 --lam=.05 --prior=0 --damaged=.45 --switch=.3 --without=.2 --light=1 --seed=0 --pool=1536 --pairs=4 --per=2 --helpers=2 --gpu=7 --lock=<dir> --resume]

--per: steps whose sound is made together (the card's time goes into starting many small jobs, not into the jobs); --speech, --more, --tracks: readers.py; --sim: the folders of creak.py, suppress.py and cheapmic.py (not in this repository); --nets: name:input, input = level or floor (model.py), and what one network alone gets: N2:level:prior=.14:lam=.15:damaged=.65 (of prior: model.loss(); lam; d, ch, dil, seed; and of its sound: damaged, switch, without = share of rows with damage, a switch,
a stretch without the user; light = 2: light and breathy voices twice as often). Networks whose sound differs share the rendered voices, not the rest.
<out>/<name>.pt is written every 500 steps and at the end; the same command with --resume goes on from there with exactly the steps that were still to come. A file <out>/STOP, or STOP beside the --lock folder, makes the
training save and end within a few steps. It also saves and ends when the PC stays short of memory, when a number is no longer finite, and, after half of the training, when the
stated error is off by more than a factor of two or sound without the user is not trusted clearly less than speech.
Round 4 (section 19 and 20 of the plan): --balanced (size moves that balance the reader's pitch, pitchstep.py's pitch step), --bigger=1.5 (the formants' own moves), --same=.5 (share of pairs whose second version is the same passage),
--exact=<exact.py's folder>, --init=<pt> (goes on from those weights; the readers' places start again at the measured ones and follow at full speed at once), --ruler=<physical.py's folder> (every LOOK steps: voices whose pitch no training
step has made); and for one network: guard=1 (Places.guard), twins=8 (pairs of rows for model.pair_loss() in every step), pair=1 (its weight), exact=.15 (share of rows).
Round 5 (section 22): --high=.25 (share of versions that end at 230-470 Hz), --dull=.15 (share of rows through a microphone that loses F3 and F4 in a background); for one network pieces=0 (one place per reader, not one per 10 s).
Without --same the twins are two DIFFERENT passages of a reader: an unchanged voice has to read the same whatever it says. --still=.25: share of pairs whose versions have the same size (only their single formants differ), and only these are twins:
in other pairs the pitch BEFORE the pitch step goes with the size, and the network learns to read what is left of it (section 22). The last line of a finished training is DONE; <out>/<name>.done is then there too.
"""
import json, math, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, torch
import pc, sound
from feed import Feed
from model import STEP, WEIGHTS, Net, average, loss, pair_loss, units
from readers import Readers

PLAN = "2026-12-21c"; LONG, SAY, SAVE, LOOK = 160000, 500, 500, 2000         # samples of a version in the pool; steps between log lines, checkpoints, looks at readers never trained on
PIECES = 32                                                                  # a reader's place may differ a little from one 10 s stretch to the next
w4 = np.array(WEIGHTS)


class Places:
    """each training reader's own place: a free number that starts at the measured one and is held weakly to it. Never set by sex or pitch.
    It has to follow the network's own reading within a few dozen appearances: the measured places lie closer together than the voices do (women - men 9-12 % instead of 15), and as long as the
    labels say so, the network learns to read every difference too small"""
    RATE, KNOWN, PULL = .3, .05, .005           # share of the difference taken per appearance, at a reading whose stated error is far below KNOWN; pull back to the measured place
    def __init__(s, R, dev, guard=False, exact=(), pieces=True):
        """exact: right values of voices whose tract is known (exact.py). They stand behind the readers, never move, and share one constant s.C: what the network makes of that engine's sound as a whole"""
        s.used = torch.tensor(R.share > 0, device=dev); m = R.mean @ w4; s.M = torch.tensor(m - m[R.share > 0].mean(), dtype=torch.float32, device=dev); s.guarded = guard; s.n = len(R); s.fit = []; s.C = torch.zeros((), device=dev); s.seen = 0
        if hasattr(R, "f0") and hasattr(R, "sex"):
            f = torch.log(torch.tensor(np.asarray(R.f0), device=dev).double()); w = torch.tensor([x == "F" for x in R.sex], device=dev)
            for g in (w, ~w): k = torch.nonzero(g & s.used)[:, 0]; L = f[k] - f[k].mean(); s.fit.append((torch.stack([torch.ones_like(L), s.M[k].double(), L], 1), k, L))
        if len(exact): s.M = torch.cat([s.M, torch.tensor(exact, dtype=torch.float32, device=dev)]); s.used = torch.cat([s.used, torch.zeros(len(exact), dtype=torch.bool, device=dev)])
        s.R = s.M.clone(); s.Rc = torch.zeros(len(s.R), PIECES, device=dev); s.pieces = pieces      # without pieces: one place per reader, whatever stretch is heard

    def at(s, i, c): return s.R[i] + s.Rc[i, c] + s.C * (i >= s.n)

    def leaning(s):
        """[(a, b)] for women, men: constant = .. + a x measured place + b x ln pitch, b in percent per 100 -> 230 Hz. b is the network's own pitch error taken over into its labels: 0 at the start, +8 / +13 at the end of N3"""
        q = [torch.linalg.lstsq(A, s.R[k].double()[:, None]).solution[:, 0] for A, k, _ in s.fit]; return [(float(v[1]), float(100 * math.log(2.3) * v[2])) for v in q]

    def guard(s):
        """a constant may grow with the measured place, but not with the reader's pitch beside it: that part is taken off, within each sex"""
        for A, k, L in s.fit: b = torch.linalg.lstsq(A, s.R[k].double()[:, None]).solution[2, 0]; s.R[k] -= (b * L).float()

    def learn(s, i, c, e, V, ok, share):
        """e, V: error and variance of the 3 s average at the end of each row; ok: rows of one version, user there all the time; share: 0 while the network still knows nothing, then 1"""
        x = ok & (i >= s.n)
        if s.n < len(s.R): k = float(x.sum()); s.seen += k > 0; s.C += (e * x).sum() / max(k, 1) * max(.02, 1 / (s.seen + 1)) * (k > 0); ok = ok & ~x
        n = len(s.R); g = s.KNOWN ** 2 / (V + s.KNOWN ** 2) * ok; rate = s.RATE * share; d = e + s.Rc[i, c]; add = lambda m, k, v: torch.zeros(m, device=e.device).index_add_(0, k, v); j = i * PIECES + c
        if s.pieces: s.Rc += rate * (add(n * PIECES, j, g * (.5 * d - s.Rc[i, c])) / add(n * PIECES, j, ok.float()).clamp(min=1)).view(n, PIECES)
        s.R += rate * add(n, i, g * d) / add(n, i, ok.float()).clamp(min=1) + s.PULL * (s.M - s.R) * (add(n, i, torch.ones_like(e)) > 0); s.R -= s.R[s.used].mean() * s.used
        if s.guarded: s.guard()


class Tally:
    """what the log line needs, summed on the card"""
    def __init__(s, dev): s.dev = dev; s.clear()        # error and stated: of the loss's own guess; slopes: of the plain average the app shows
    def clear(s): z = lambda *n: torch.zeros(*n, dtype=torch.double, device=s.dev); s.v = z(7); s.n = 0; s.A = z(3, 3); s.a = z(3); s.B = z(6, 6); s.b = z(6); s.la = []

    def add(s, o, robust, like, out, reading, label, moves, ln_pitch, ok, here, gap, step):
        e, V = out[.7][:2]; s.v += torch.stack([robust.detach(), like.detach(), e.pow(2).mean(), V.mean(), out[3.][0][:, -1].pow(2).mean(), out[3.][1][:, -1].mean(), ok.float().sum()]).double(); s.n += 1
        one = torch.ones_like(label); w = ok.double()[:, None]; X = torch.stack([one, label, ln_pitch - 5.], 1).double(); s.A += (X * w).T @ X; s.a += (X * w).T @ reading.double(); X = torch.cat([one[:, None], moves], 1).double(); s.B += (X * w).T @ X; s.b += (X * w).T @ reading.double()
        if step % 10 == 0: la = units(o.detach())[1]; s.la.append(torch.stack([la[gap].median() if gap.any() else la.new_tensor(float("nan")), la[(here > 0) & ~gap].median()]))

    def take(s):
        v = (s.v / max(1, s.n)).tolist(); fit = lambda A, a: torch.linalg.solve(A + 1e-9 * torch.eye(len(a), device=s.dev, dtype=torch.double), a).tolist(); la = torch.stack(s.la); x, y = fit(s.A, s.a), fit(s.B, s.b); k = lambda q: float(torch.nanmedian(q))
        o = dict(robust=v[0], likelihood=v[1], error=100 * v[2] ** .5, stated=100 * v[3] ** .5, error3=100 * v[4] ** .5, stated3=100 * v[5] ** .5, slope=x[1], pitch=100 * x[2] * math.log(2.3), all=y[1], formants=y[2:], absent=k(la[:, 0]), speech=k(la[:, 1])); s.clear(); return o


def line(q):
    return (f"robust {q['robust']:.3f} likelihood {q['likelihood']:.2f} | .7 s average: error {q['error']:.1f} % stated {q['stated']:.1f}, 3 s: {q['error3']:.1f} / {q['stated3']:.1f} | slope {q['slope']:.2f}, together {q['all']:.2f}, F1-F4 "
            + " ".join(f"{v:.2f}" for v in q["formants"]) + f" | pitch 100 -> 230 Hz {q['pitch']:+.1f} % | ln information: absent {q['absent']:.1f}, speech {q['speech']:.1f} | women - men {q['women_men']:.1f} %")


class Study:
    """one network with its optimiser, averaged weights, readers' places and numbers for the log"""
    def __init__(s, name, front, a, R, dev, own=(), exact=()):
        a = {**a, **dict(q.split("=") for q in own)}
        g = lambda k, d: tuple(map(int, a.get(k, d).split(","))); torch.manual_seed(int(a.get("seed", 0))); s.name = name; s.net = Net(int(a.get("d", 320)), g("ch", "32,48,64"), g("dil", "1,2,4,8,1,2"), front).to(dev)
        s.opt = torch.optim.AdamW(s.net.parameters(), lr=1e-3, weight_decay=.01, betas=(.9, .98), fused=dev == "cuda"); s.ema = {k: v.detach().clone() for k, v in s.net.state_dict().items()}; s.places = Places(R, dev, bool(int(a.get("guard", 0))), exact, bool(int(a.get("pieces", 1)))); s.tally = Tally(dev); s.it = 0; s.log = []; s.a = a; s.pairs = []; s.lam = float(a.get("lam", .05)); s.prior = float(a.get("prior", 0))
        s.sound = tuple(float(a.get(k, d)) for k, d in (("damaged", sound.DAMAGED), ("switch", .3), ("without", .2), ("light", 1.), ("twins", 0), ("exact", 0.))); s.twins = int(a.get("twins", 0)); s.pair = float(a.get("pair", 1)); s.now = "init" in a      # now: no slow start
        if s.now: z = torch.load(a["init"], map_location=dev, weights_only=False); s.net.load_state_dict(z["ema"]); s.ema = {k: v.detach().clone() for k, v in s.net.state_dict().items()}

    def save(s, path):
        torch.save(dict(cfg=s.net.cfg, ema=s.ema, net=s.net.state_dict(), opt=s.opt.state_dict(), R=s.places.R, Rc=s.places.Rc, C=(s.places.C, s.places.seen), it=s.it, arg=s.a, weights=list(WEIGHTS), plan=PLAN, log=s.log), path + ".tmp"); os.replace(path + ".tmp", path)

    def resume(s, path, dev):
        z = torch.load(path, map_location=dev, weights_only=False); assert z["cfg"] == s.net.cfg, f"{path} is another network: {z['cfg']}"; s.net.load_state_dict(z["net"]); s.opt.load_state_dict(z["opt"]); s.ema = z["ema"]; s.places.R, s.places.Rc, s.it, s.log = z["R"], z["Rc"], z["it"], z["log"]; s.places.C, s.places.seen = z.get("C", (s.places.C, 0))

    def train(s, x, batch, lr, ramp):
        """batch: i reader, label, piece, moves, ln_pitch (each (B, 2): first and second version), second, here, gap (B, T)"""
        i, lab, c, second, here, gap = (batch[k] for k in ("i", "label", "piece", "second", "here", "gap")); right = lab + torch.stack([s.places.at(i, c[:, k]) for k in (0, 1)], 1); y = torch.where(second, right[:, 1:], right[:, :1])
        for q in s.opt.param_groups: q["lr"] = lr
        with torch.autocast(x.device.type, torch.bfloat16): o = s.net(x)
        total, robust, like, out = loss(o, y, here, s.lam * (1. if s.now else ramp), prior=s.prior)
        if s.twins: q = pair_loss(o, lab[:, 0], s.twins); total = total + s.pair * q; s.pairs.append(q.detach())
        s.opt.zero_grad(set_to_none=True); total.backward(); norm = torch.nn.utils.clip_grad_norm_(s.net.parameters(), 1.)
        s.opt.step(); s.it += 1; keep = min(.999, s.it / (s.it + 99))
        with torch.no_grad():
            torch._foreach_lerp_([v for v in s.ema.values() if v.is_floating_point()], [v for v in s.net.state_dict().values() if v.is_floating_point()], 1 - keep)
            e, V = (q[:, -1] for q in out[3.][2:]); ok = ~second[:, -1] & ~gap.any(1); s.tally.add(o, robust, like, out, e + lab[:, 0], lab[:, 0], batch["moves"][:, 0], batch["ln_pitch"][:, 0], ok & (i < s.places.n), here, gap, s.it); s.places.learn(i, c[:, 0], e, V, ok, 1. if s.now else min(1, max(0, (s.it - 1000) / 2000)))
        return total.detach(), norm


class Unseen:
    """a look at readers kept out of training: how much of a known change the network reads, clean and through room, microphone and damage. Only to see that a training is healthy; nothing is chosen by it"""
    MOVES = [(0.,) * 5] + [(d, 0, 0, 0, 0) for d in (-.12, .12)] + [(0,) + tuple(d * (j == k) for j in range(4)) for k, m in enumerate((.15, .08, .08, .08)) for d in (-m, m)]      # together, F1 .. F4

    def __init__(s, R, SP, CM, dev, per=8, N=128000):
        g = np.random.default_rng(5); ids = [i for v in R.split["cal"].values() for i in v if R.frames[i] * 160 > 1.3 * N + 8000]; k = g.permutation(len(ids)); s.ids = [ids[j] for j in k[:6 * per]]; s.sex = np.array([R.sex[i] for i in s.ids]); s.dev = dev; n = int(1.25 * N) // 160 * 160; X = []
        for i in s.ids:
            a = int(g.integers(0, R.frames[i] - n // 160 - 2)); x = torch.from_numpy(R.sound(i, a * 160, n).astype(np.float32)).to(dev)[None]; x = x / sound.rms(x) * .05; t = torch.from_numpy(R.track(i, a, n // 160 + 1).astype(np.float32)).to(dev)[None]; m = torch.tensor(s.MOVES, device=dev)
            y = sound.exchange(x.expand(len(m), -1), t[:, :4].clamp(min=90).expand(len(m), -1, -1), t[:, 4:].clamp(min=30).expand(len(m), -1, -1), sound.ask_for(m[:, 1:], torch.full((len(m),), float(R.f0[i]), device=dev))); y = sound.resample(torch.nn.functional.pad(y, (0, 64)), torch.exp(m[:, 0]), N); X.append((y / sound.rms(y) * .05 * 8192).short().cpu())
        s.clean = torch.stack(X); torch.manual_seed(5); H = []
        for k, x in enumerate(s.clean):      # every version of a reader through the same room, microphone and damage
            x = x.to(dev).float() / 8192; st = torch.cuda.get_rng_state(); q = []
            for j in range(len(x)): torch.cuda.set_rng_state(st); q.append(sound.microphone(sound.room(x[j:j + 1])))
            x = torch.cat(q); passes, _ = sound.draw_damage(CM, 1, np.random.default_rng([5, k])); x = torch.cat([sound.damage(SP, v[None].clone(), passes) for v in x]); H.append((torch.nan_to_num(x / sound.rms(x) * .05) * 8192).clamp(-32767, 32767).short().cpu())
        s.heard = torch.stack(H)

    @torch.no_grad()
    def look(s, study):
        live = {k: v.clone() for k, v in study.net.state_dict().items()}; study.net.load_state_dict(study.ema); o = {}; m = np.array(s.MOVES); full = m[:, 0] + m[:, 1:] @ w4
        for name, X in (("clean", s.clean), ("heard", s.heard)):
            v, S = [], []
            for x in X:
                with torch.autocast("cuda", torch.bfloat16): q = study.net(x.to(s.dev).float() / 8192)
                a, b = average(*units(q), 3.); v.append(a[:, -1].cpu().numpy()); S.append(b[:, -1].cpu().numpy())
            v, S = np.array(v), np.array(S); r = {}
            if name == "clean": base = v
            for sx in "FM": k = s.sex == sx; r[sx] = [float(np.median((v[k, j + 1] - v[k, j]) / (m[j + 1] - m[j]).max())) for j in range(1, len(m), 2)]
            e = v - base[:, :1] - full; o[name] = dict(response=r, error=float(100 * np.sqrt((e ** 2).mean())), stated=float(100 * np.sqrt(S.mean())))
        study.net.load_state_dict(live); return o


class Ruler:
    """voices whose pitch no step of the training has made, a few seconds every LOOK steps: what the training's own numbers cannot show. The physical voices of the development set at 100 and 230 Hz (../net-bench/physical.py) and real
    readers kept out of training whose pitch was moved by overlap-add at the pulses (physical.py readers)"""
    def __init__(s, folder):
        sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "net-bench")); import common, physical; sys.path.pop(0); s.table = physical.table; s.sets = []         # first in line: a simulators' folder may have a common.py too
        for name in ("physical-dev", "readers-dev"):
            if not os.path.exists(f"{folder}/{name}.json"): continue
            q = common.Set(folder, name); k = [i for i, e in enumerate(r["extra"] for r in q.rows) if e["breath"] == "plain" and not e["vowel"] and abs(e["p"]) in (0, 10, 12) and (e["f0"] in (100, 230) or name == "readers-dev")]
            s.sets.append((name, [q.rows[i] for i in k], [np.array(q.x(i)) for i in k], [q.voice[q.g0[i]:q.g0[i] + q.T[i]] > 0 for i in k]))

    @torch.no_grad()
    def look(s, study, dev="cuda"):
        """{maker sex: [leak per 100 -> 230 Hz in percent, share of a size step]}, medians, the network's raw unit"""
        live = {k: v.clone() for k, v in study.net.state_dict().items()}; study.net.load_state_dict(study.ema); o = {}
        for name, rows, X, voice in s.sets:
            y = np.empty(len(X)); order = sorted(range(len(X)), key=lambda i: -len(X[i]))
            for a in range(0, len(order), 8):
                b = order[a:a + 8]; z = np.zeros((len(b), len(X[b[0]])), np.float32)
                for k, i in enumerate(b): z[k, :len(X[i])] = X[i] / 32767.
                with torch.autocast(dev, torch.bfloat16): q = study.net(torch.from_numpy(z).to(dev))
                v, la, _ = (t.cpu().numpy() for t in units(q))
                for k, i in enumerate(b): T = len(voice[i]); w = np.exp(la[k, :T].astype(float)) * voice[i] * (np.arange(T) >= 50); y[i] = 100 * (w * v[k, :T]).sum() / w.sum()
            for k, q in s.table(rows, y).items(): o[k] = [round(q["leak"], 2), round(q["share"], 3)]
        study.net.load_state_dict(live); return o


def ruler_line(o):
    m = list(dict.fromkeys(k[:-2] for k in o)); f = lambda k, j, t: " / ".join(t.format(o[f"{k} {x}"][j]) for x in "FM"); return "   pitch 100 -> 230 Hz, same tract: " + ", ".join(f"{k} {f(k, 0, '{:+.1f}')}" for k in m) + " | share of a 10 % size step: " + ", ".join(f"{k} {f(k, 1, '{:.2f}')}" for k in m)


def hints(s, pool, women):
    """what a network could learn from pitch: how the right values in the pool go with the pitch the voice had before the pitch step and with its final pitch, for all, women, men (r, percent per 100 -> 230 Hz); how the readers' constants
    lean on pitch; the constant of the exactly known voices; the pair term"""
    i = pool["i"][:, None].expand(-1, 2); y = (pool["label"] + s.places.at(i, pool["piece"])).double().flatten(); f = women[i.flatten()]; o = {}
    for n, k in (("before", "before"), ("final", "ln_pitch")):
        x = pool[k].double().flatten(); o[n] = []
        for m in (torch.ones_like(f), f, ~f): u, w = x[m] - x[m].mean(), y[m] - y[m].mean(); o[n].append((float((u * w).sum() / (u.norm() * w.norm() + 1e-12)), float(100 * math.log(2.3) * (u * w).sum() / (u * u).sum().clamp(min=1e-9))))
    return dict(hint=o, leaning=s.places.leaning(), engine=float(100 * s.places.C), pair=float(torch.stack(s.pairs).mean()) if s.pairs else None)


def hint_line(q):
    return "right value and pitch, all, women, men (r, % per 100 -> 230 Hz): " + "; ".join(f"{k} " + ", ".join(f"{a:+.2f} {b:+.0f}" for a, b in v) for k, v in q["hint"].items()) + " | constants: " + ", ".join(f"{n} {a:.2f} x measured {b:+.1f} % with pitch" for n, (a, b) in zip(("women", "men"), q["leaning"])) + (f" | exact voices' constant {q['engine']:+.1f} %" if q["engine"] else "") + (f" | pairs {q['pair']:.3f}" if q["pair"] is not None else "")


def unseen_line(o, n):
    return f"   {n} readers never trained on, share of a move that is read, together F1 F2 F3 F4 (1 .15 .25 .30 .30): " + "; ".join(f"{k}: " + ", ".join(f"{dict(F='women', M='men')[x]} " + " ".join(f"{v:.2f}" for v in r) for x, r in q["response"].items()) + f", error {q['error']:.1f} % stated {q['stated']:.1f}" for k, q in o.items())


def main():
    a = pc.args(); g = lambda k, d: type(d)(a.get(k, d)); pc.priority("below"); torch.set_num_threads(1); dev = "cuda"; steps, bs, seed, per, out = g("steps", 12000), g("bs", 48), g("seed", 0), g("per", 2), a["out"]; pairs = g("pairs", 4) * per; N = int(g("sec", 8.) * sound.SR) // STEP * STEP; os.makedirs(out, exist_ok=True)
    names = [q.split(":") for q in a["nets"].split(",")]
    if "lock" in a: pc.lock(a["lock"], f"resonance networks {a['nets']}, checkpoints in {os.path.abspath(out)}")
    torch.cuda.set_per_process_memory_fraction(min(1., (g("gpu", 7.) - .6) / (torch.cuda.get_device_properties(0).total_memory / 2 ** 30))); torch.backends.cudnn.benchmark = True; CK, SP, CM = sound.simulators(a["sim"]); R = Readers(a["speech"], a["more"], a["tracks"]); women = torch.tensor([x == "F" for x in R.sex], device=dev); balanced, bigger, same, high, dull, still = "balanced" in a, g("bigger", 1.), g("same", 0.), g("high", 0.), g("dull", 0.), g("still", 0.); EX = None
    if "exact" in a: EX = json.load(open(a["exact"] + "/exact.json")); ex = torch.from_numpy(np.fromfile(a["exact"] + "/exact.i16", "<i2").reshape(len(EX), 2, LONG)).to(dev); lab_ex = torch.tensor([[0., q["truth"][1] - q["truth"][0]] for q in EX], device=dev); f_ex = torch.tensor([q["f0"] for q in EX], device=dev)
    stops = [out + "/STOP"] + ([os.path.dirname(os.path.abspath(a["lock"])) + "/STOP"] if "lock" in a else [])
    zero = float((R.mean @ w4)[R.share > 0].mean()); S = [Study(n, f, a, R, dev, own, [q["truth"][0] - zero for q in EX or ()]) for n, f, *own in names]; path = lambda s: f"{out}/{s.name}.pt"
    if "resume" in a: [s.resume(path(s), dev) for s in S if os.path.exists(path(s))]
    it0 = S[0].it; assert all(s.it == it0 for s in S) and it0 % per == steps % per == 0, "these networks stopped at different steps"; slots = g("pool", 1536) // pairs; P = slots * pairs
    if it0 >= steps: sys.exit("nothing left to do")
    print(f"{a['nets']}: {sum(p.numel() for p in S[0].net.parameters()):,} weights each, {int((R.share > 0).sum())} readers, steps {it0}-{steps}, {json.dumps(S[0].net.cfg)}", flush=True); watch = pc.Watch(ram=6.); recipes = list(dict.fromkeys(s.sound for s in S)); light = max(r[3] for r in recipes); feed = Feed(it0 // per - slots, it0 // per, steps // per, dict(speech=a["speech"], more=a["more"], tracks=a["tracks"], sims=a["sim"], seed=seed, pairs=pairs // per, bs=bs, length=LONG, per=per, light=light, damaged=[r[0] for r in recipes], balanced=balanced, bigger=bigger, same=same, high=high, still=still), g("helpers", 2)); ruler = Ruler(a["ruler"]) if "ruler" in a else None
    unseen = Unseen(R, SP, CM, dev) if R.split and g("look", LOOK) else None; lr = lambda i: g("lr", 1.2e-3) * min(1, (i + 1) / (100 if "init" in a else 500)) * (.01 + .99 * (.5 + .5 * math.cos(math.pi * i / steps))); half = lambda: it + 1 >= max(4000, steps // 2)
    pool = dict(x=torch.empty(P, 2, LONG, dtype=torch.int16, device=dev), i=torch.zeros(P, dtype=torch.long, device=dev), piece=torch.zeros(P, 2, dtype=torch.long, device=dev), source=torch.zeros(P, 2, dtype=torch.long, device=dev), **{k: torch.zeros(P, 2, *n, device=dev) for k, n in dict(label=(), ln_pitch=(), moves=(5,), before=()).items()}, same=torch.zeros(P, device=dev))
    often = [torch.tensor(sound.shares(r[3]) / sound.shares(light), dtype=torch.float32, device=dev) for r in recipes]        # how much more often than it lies in the pool a source is drawn for a recipe

    def fill(step, o):
        """renders the item's new pairs over the oldest ones ("step" here and in draw() = an item of the feed, enough for `per` steps)"""
        torch.manual_seed(seed * 1000003 + 2 * (step + 2 ** 20)); p = o["plan"]; t = torch.from_numpy(o["tracks"].astype(np.float32)).to(dev); c = o["creak"] and (CK, *({k: torch.from_numpy(v).to(dev) for k, v in q.items()} for q in o["creak"]))
        y = sound.render(torch.from_numpy(o["x"]).to(dev).float() / 32767, t[:, :4].clamp(min=90), t[:, 4:].clamp(min=30), p, LONG, c, balanced); j = (step % slots) * pairs; at = slice(j, j + pairs); put = lambda k, v: pool[k].__setitem__(at, torch.as_tensor(v, dtype=pool[k].dtype, device=dev).view(pool[k][at].shape))
        pool["x"][at] = (y * 8192).round().clamp(-32767, 32767).short().view(pairs, 2, LONG); put("i", o["i"][::2].copy()); put("piece", np.minimum(o["piece"], PIECES - 1)); put("label", p["label"]); put("source", p["source"]); put("ln_pitch", np.log(p["f2"])); put("before", np.log(p["f0"]) + p["s"]); put("same", o["same"][1::2] if same or still else sound.unclipped(p).reshape(-1, 2).all(1)); put("moves", np.concatenate([p["s"][:, None], p["e"]], 1))

    def draw(step, o, r):
        """the sound of recipe r for the item's steps"""
        torch.manual_seed(seed * 1000003 + 2 * (step + 2 ** 20) + 1 + 7 * 10 ** 9 * r); n = bs * per; damaged, switch, without, light, twins, exact = recipes[r]; twins = int(twins); w = often[r][pool["source"]].prod(1); k = torch.multinomial(w, n, replacement=True); f = torch.randint(0, 2, (n,), device=dev); v = torch.stack([f, 1 - f], 1); at = torch.randint(0, LONG - N, (n,), device=dev); one = torch.arange(per, device=dev)[:, None] * bs
        if twins:         # in every step rows 0 .. twins - 1 and the next `twins` rows are the two versions of the same passages, without a switch and without a stretch where the user is away
            A = (one + torch.arange(twins, device=dev)).flatten(); k[A] = torch.multinomial(w * pool["same"] + 1e-9, len(A), replacement=True); D = A + twins; k[D] = k[A]; v[D] = v[A].flip(1); at[D] = at[A]; whole = torch.ones(n, device=dev); whole[A] = whole[D] = 0.; switch, without = switch * whole, without * whole
        t = at[:, None] + torch.arange(N, device=dev); q = [torch.gather(pool["x"][k, v[:, j]], 1, t).float() / 8192 for j in (0, 1)]; B = dict(i=pool["i"][k], **{n: pool[n][k[:, None], v] for n in ("label", "piece", "moves", "ln_pitch")})
        if exact:         # rows of exactly known voices: a quarter of the twins, the rest single ones behind them
            e2 = twins // 4; one_ = (one + 2 * twins + torch.arange(max(0, round(exact * bs) - 2 * e2), device=dev)).flatten(); A = (one + twins - e2 + torch.arange(e2, device=dev)).flatten(); rows = torch.cat([A, A + twins, one_]); m = torch.randint(0, len(EX), (len(A) + len(one_),), device=dev); m = torch.cat([m[:len(A)], m]); u = v[rows]
            for j in (0, 1): q[j][rows] = sound.dress(torch.gather(ex[m, u[:, j]], 1, t[rows]).float() / 8192, f_ex[m, u[:, j]], light)
            B["i"][rows] = len(R) + m; B["label"][rows] = torch.gather(lab_ex[m], 1, u); B["piece"][rows] = 0; B["moves"][rows] = 0.; B["ln_pitch"][rows] = torch.log(torch.gather(f_ex[m], 1, u))
        x, second, here, gap = sound.use(SP, *q, [(r, {n: torch.from_numpy(z) for n, z in p.items()}, w) for r, p, w in o["damage"][r]], switch, without, dull); return x, dict(second=second, here=here, gap=gap, **B)

    def end(why, code):
        for s in S: s.save(path(s))
        feed.close(); print(f"STOPPED at step {S[0].it}: {why}; saved", flush=True); sys.exit(code)

    t0 = t1 = time.time(); kinds = {}; bad = torch.zeros((), device=dev); it = it0
    for item, o in feed:
        fill(item, o)
        if item < it0 // per: continue
        if item == it0 // per: torch.cuda.synchronize(); print(f"the pool's {P} pairs took {time.time() - t0:.0f} s", flush=True); t0 = t1 = time.time(); feed.waited = 0.
        made = [draw(item, o, r) for r in range(len(recipes))]
        for k in o["kinds"]: kinds[k] = kinds.get(k, 0) + 1
        for j in range(per):
            it = item * per + j; q = slice(j * bs, (j + 1) * bs); ramp = min(1, max(0, (it - 1000) / 2000))
            for s in S: X, B = made[recipes.index(s.sound)]; total, norm = s.train(X[q], {k: v[q] for k, v in B.items()}, lr(it), ramp); bad += ~torch.isfinite(total + norm)
        if item % 10 == 0:
            feed.crowded.value = watch.crowded
            if bad.item(): feed.close(); sys.exit(f"STOPPED at step {it}: the loss is not finite; the last checkpoint stands")
            if any(map(os.path.exists, stops)): end("a STOP file", 4)
            if watch.free < watch.ram and not watch.wait_for_memory(): end("the PC is short of memory", 3)
            if torch.cuda.mem_get_info()[0] < .7 * 2 ** 30: end("the card is full", 3)
        if (it + 1) % g("say", SAY) == 0:
            torch.cuda.synchronize(); now = time.time(); n = g("say", SAY); print(f"{it + 1}  {n / (now - t1):.2f} steps a second, waiting for data {100 * feed.waited / (now - t1):.0f} %, own card memory {torch.cuda.max_memory_reserved() / 2 ** 30:.1f} GB, least memory free {watch.least:.1f} GB, processors {100 * watch.load:.0f} % busy", flush=True); why = None
            for s in S:
                q = s.tally.take(); q.update(step=it + 1, women_men=float(100 * (s.places.R[:len(R)][women & s.places.used[:len(R)]].mean() - s.places.R[:len(R)][~women & s.places.used[:len(R)]].mean())), **hints(s, pool, women)); s.log.append(q); s.pairs.clear(); print(f"  {s.name}: {line(q)}", flush=True); print(f"      {hint_line(q)}", flush=True)
                if half() and not .5 < q["stated"] / q["error"] < 2: why = f"{s.name}'s stated error is off by more than a factor of two"
                if half() and q["speech"] - q["absent"] < 2: why = f"{s.name} trusts sound without the user almost as much as speech"
            if why: end(why, 5)
            t1 = time.time(); feed.waited = 0.
        if unseen and (it + 1) % g("look", LOOK) == 0:
            for s in S: q = unseen.look(s); s.log.append(dict(step=it + 1, unseen=q)); print(f"  {s.name}{unseen_line(q, len(unseen.ids))}", flush=True)
        if ruler and g("look", LOOK) and ((it + 1) % g("look", LOOK) == 0 or item == it0 // per):
            for s in S: q = ruler.look(s); s.log.append(dict(step=it + 1, ruler=q)); print(f"  {s.name} {it + 1}{ruler_line(q)}", flush=True)
        if (it + 1) % SAVE == 0 or it + 1 == steps: [s.save(path(s)) for s in S]
    print("damage drawn:", ", ".join(f"{k} {v}" for k, v in sorted(kinds.items(), key=lambda q: -q[1])), flush=True); feed.close()
    for s in S: open(f"{out}/{s.name}.done", "w").write(json.dumps(s.log[-1] if s.log else {}))
    print("DONE", flush=True)


if __name__ == "__main__": main()
