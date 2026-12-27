"""train.py -- trains net.py on the shards of gen.py. One GPU.
  python -I train.py --shards=<dir> --check=<dir of shards from readers kept out> --out=<dir> --name=B1
         [--steps=12000 --bs=48 --lr=2e-3 --ch=16,24,32,48 --d=256 --dil=1,2,4,8,16 --loss=crf --seed=0 --gpu=9 --count=<shards> --parts=1 --lock=<dir> --wait --resume --init=<pt> --doubled=1 --places=0 --placed=<f> --octave=0 --keep=<pt>:<f>[:<g>]]
<out>/<name>.pt is written every 1,000 steps and at the end (weights, averaged weights, optimiser, step, random state): the same command with --resume goes on from there and gives
the clips in the same order. A file <out>/STOP makes every trainer save and end within a few steps. <out>/<name>.log.json holds the curves.
--init: fine-tuning. A new run (one without a checkpoint of its own to resume) starts from the averaged weights of another run's checkpoint: weights and averaged weights are both set to them, step 0, new optimiser, new random state.
--doubled=<f>, f > 1 (amendment 12, section 5): the pitch weight w of doubled voice (kind 2) becomes f times the smaller of 1 and 2 w, so that it counts more and is at its full height where the ramp gives a half; 1: as it is.
--places=<share> (amendment 13): that share of the clips of every batch is heard in a place, drawn anew each time and knowing nothing of the label: one echo, or a room, and mostly through a microphone with a low cut (place() below). 0: as before, bit for bit.
--placed=<f>: the factor of --doubled for the clips that are in a place, if it is another one (under 1: simply that share of w): an echo in the middle of a slow cycle looks like a second closure, so there the network is to ask for more.
--octave=<f> (amendment 16): f times an octave loss is added: at every moment with a known pitch, ln(1 + other / true) for the pitch an octave below and the one an octave above, each the five states around it as the decoder sums them. The usual loss is
mostly about the width of the bell; this one is only about the octave, and is 0 where the octave is clear.
--keep=<pt>:<f>[:<g>]: another network (the one in the page) hears the same sound; where it has the right octave the pitch scores are held to its own, f times their Kullback-Leibler divergence, and g times (0) where a voice has no label.
Where it is wrong nothing holds them: more training sound is to mend its errors, not to trade them for new ones.
--lock: a folder that only one training on this PC may own at a time (made at the start, removed at the end; a lock left by a process that has been gone for 15 minutes is taken over; --wait: until the other training has ended).

--parts=2: a batch is worked off in two halves (the same gradient, about half of the card's memory).

Loss at each of the five moments: cross-entropy against a bell on the pitch axis (wider where the voice is rough), voice yes / no, roughness. --loss=crf: the two posted moments are
trained as a sequence instead, through the decoder's transitions. Only gain, start (0-24 ms), polarity, a noise floor and 16-bit rounding are varied here, the rest is in the shards."""
import atexit, glob, json, math, os, sys, threading, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, torch, torch.nn.functional as F
from common import *
from features import BPO, K, features
from net import HEADS, Net, split

HEAD_W = (1.0, 1.0, .5, .5, .5); VOICE_W, ROUGH_W, CREAK_W = .5, .1, 1.5
CRF = dict(a=12.0, C=6.0, w=1.0, piece=64)      # the decoder's transition costs (middle of its settings); sequences are cut into pieces of 0.8 s


class Shards:
    """labels in memory, sound on disk"""
    def __init__(s, d, count=0):
        P = sorted(glob.glob(d + "/*.lab.npz")); P = P[:count] if count else P; q = [np.load(p[:-8] + ".wav.npy", mmap_mode="r") for p in P]; s.wav = [(v.filename, v.offset) for v in q]; s.per, s.len = q[0].shape; assert all(v.shape == q[0].shape for v in q); del q; L = [np.load(p) for p in P]; s.lab = {k: np.concatenate([z[k] for z in L]) for k in ("cycle", "wp", "wv", "irr", "kind")}; s.meta = [m for z in L for m in json.loads(str(z["meta"]))]; s.n = len(s.meta)

    def order(s, step, bs, seed):
        """clip numbers of a step: every clip once per round, a new order each round"""
        i = np.arange(step * bs, (step + 1) * bs); return np.array([s._perm(int(q), seed)[r] for q, r in zip(i // s.n, i % s.n)])

    def _perm(s, epoch, seed):
        if getattr(s, "_e", None) != (epoch, seed): s._e, s._p = (epoch, seed), np.random.default_rng([seed, epoch]).permutation(s.n)
        return s._p

    def read(s, i, pin=True):
        x = np.empty((len(i), s.len), np.int16)       # read, not mapped: mapped files would fill the memory
        for j, k in enumerate(i): p, a = s.wav[k // s.per]; x[j] = np.fromfile(p, np.int16, s.len, offset=a + int(k % s.per) * s.len * 2)
        o = [torch.from_numpy(x)] + [torch.from_numpy(s.lab[k][i].astype(np.float32)) for k in ("cycle", "wp", "wv", "irr", "kind")]; return [q.pin_memory() if pin else q for q in o]


def feed(S, it0, steps, bs, seed, workers=3, ahead=8):
    """batches in order, read by a few threads ahead of time"""
    out = {}; cv = threading.Condition(); nxt = [it0]; taken = [it0]; err = []; S.order(it0, bs, seed); plan = threading.Lock()
    def work():
        while True:
            with cv:
                cv.wait_for(lambda: nxt[0] < taken[0] + ahead or nxt[0] >= steps); k = nxt[0]; nxt[0] += 1
            if k >= steps: return
            try:
                with plan: i = S.order(k, bs, seed)
                b = S.read(i)
            except Exception as e: err.append(e); b = None
            with cv: out[k] = b; cv.notify_all()
    for _ in range(workers): threading.Thread(target=work, daemon=True).start()
    for k in range(it0, steps):
        with cv: cv.wait_for(lambda: k in out); b = out.pop(k); taken[0] = k + 1; cv.notify_all()
        if b is None: raise err[0]
        yield b


def place(x, g, share):
    """a share of the clips as a microphone at a desk gets them: 45 % one echo (1-14 ms late, 6-18 dB weaker), 45 % a room (the desk .5-4 ms late, 4-14 dB weaker; three more reflections until 15 ms, 8-24 dB weaker; a tail of .15-.6 s, 3-18 dB
    under the direct sound), 10 % neither; 60 % of them a low cut of second order at 80-250 Hz. The direct sound comes first and keeps its moment, so the labels stay"""
    B, N = x.shape; dev = x.device; n, L = 140000, 9600; assert N + L <= n; u = lambda a, b, k=1: torch.rand(B, k, device=dev, generator=g) * (b - a) + a; lu = lambda a, b: torch.exp(u(math.log(a), math.log(b))); t = torch.arange(L, device=dev) / SR; on, what, cut = u(0, 1) < share, u(0, 1), u(0, 1) < .6; echo, room = (what < .45).float(), (what > .55).float()
    h = torch.zeros(B, L, device=dev); h[:, 0] = 1; put = lambda s, db, m: h.scatter_add_(1, (s * SR).long(), m * 10 ** (-db / 20)); put(u(.001, .014), u(6, 18), echo); put(u(.0005, .004), u(4, 14), room); put(u(.002, .015, 3), u(8, 24, 3), room.expand(B, 3))
    z = torch.randn(B, L, device=dev, generator=g) * 10 ** (-3 * t / lu(.15, .6)) * (t > .004); h = h + room * 10 ** (-u(3, 18) / 20) * z / z.norm(dim=1, keepdim=True); s = 1j * torch.fft.rfftfreq(n, 1 / SR, device=dev) / lu(80, 250); cutoff = torch.where(cut, s ** 2 / (s ** 2 + math.sqrt(2) * s + 1), torch.ones_like(s))
    return torch.where(on, torch.fft.irfft(torch.fft.rfft(x, n) * torch.fft.rfft(h, n) * cutoff, n)[:, :N], x), on[:, 0]


def online(w, g, train=True, places=0.):
    """int16 clips -> sound as a microphone may give it, how many samples were cut off at the start, and with places which clips are in one"""
    B, N = w.shape; dev = w.device; u = lambda a, b: torch.rand(B, 1, device=dev, generator=g) * (b - a) + a; x = w.float() / 32768
    if not train: d = torch.zeros(B, 1, dtype=torch.long, device=dev); lev = torch.full((B, 1), -30., device=dev)
    else: d = torch.randint(0, 385, (B, 1), device=dev, generator=g); lev = u(-50, -10)
    n = N - 400; x = torch.gather(x, 1, d + torch.arange(n, device=dev)); x, on = place(x, g, places) if places else (x, None); q = x[:, :n // 320 * 320].reshape(B, -1, 320).pow(2).mean(2); loud = torch.quantile(q, .95, dim=1, keepdim=True).sqrt().clamp(min=1e-5); x = (x * (10 ** (lev / 20) / loud)).clamp(-1, 1)
    if train:
        x = x * torch.where(u(0, 1) < .5, -1., 1.); f = u(0, 1) < .5; x = x + f * torch.randn(B, n, device=dev, generator=g) * 10 ** (u(-105, -75) / 20); r = u(0, 1) < .3; x = torch.where(r, torch.round(x * 32768) / 32768, x)
    return (x, d[:, 0], on) if places else (x, d[:, 0])


def targets(lab, d, T):
    """labels at the five moments of every step: pitch in bins (B, 5, T), weights, voice, roughness, creak. Between two known values on the logarithmic line, else the nearer one"""
    f, wp, wv, irr, kd = lab; dev = f.device; h = torch.tensor(HEADS, device=dev); t = ((torch.arange(T, device=dev) + 1) * 25.0 - h[:, None])[None] + (d / 16.0)[:, None, None]; q = (t / 10).clamp(0, f.shape[1] - 1.001); i = q.floor().long(); u = q - i; B = len(f); at = lambda z, j: torch.gather(z, 1, j.reshape(B, -1)).reshape(j.shape); j = i + (u > .5)
    a, b, wa, wb = at(f, i), at(f, i + 1), at(wp, i), at(wp, i + 1); both = (wa > 0) & (wb > 0); l = lambda v: BPO * torch.log2(v.clamp(min=1) / 30); c = torch.where(both, (1 - u) * l(a) + u * l(b), l(at(f, j))); w = torch.where(both, torch.minimum(wa, wb), at(wp, j)); on = t >= 0
    return c.clamp(0, K - 1), w * on, (at(f, j) > 0).float(), at(wv, j) * on, at(irr, j), at(kd, j)


def bell(c, irr):
    s = (1 + 6 * irr).clamp(max=4)[:, :, None]; i = torch.arange(K, device=c.device)[None, None, :, None]; return -.5 * ((i - c[:, :, None]) / s) ** 2       # log, 0 at the label


def crf(p, v, L, V, wp, wv):
    """minus the log share of all paths that agree with the labels, summed over the known moments. p (B, 2, 180, T) scores, v (B, 2, T): the two posted moments of each step in the order of time"""
    B, _, _, T = p.shape; P = p.float().softmax(2); k = torch.ones(1, 1, 5, device=p.device); P = F.conv1d(P.permute(0, 3, 1, 2).reshape(-1, 1, K), k, padding=2).reshape(B, 2 * T, K); s = torch.sigmoid(v.float()).permute(0, 2, 1).reshape(B, 2 * T); em = torch.cat([s[..., None] * P + 1e-4, (1 - s + 1e-4)[..., None]], 2)
    flat = lambda z: z.permute(0, 2, 1).reshape(B, 2 * T); l, V, wp, wv = L.permute(0, 3, 1, 2).reshape(B, 2 * T, K), flat(V), flat(wp), flat(wv); known = (wv >= .5) | (wp > 0); ok = torch.ones_like(em); voiced = (V > 0)[..., None]
    ok[..., :K] = torch.where(voiced, torch.where((wp > 0)[..., None], l.clamp(min=-12).exp(), torch.ones_like(l)), torch.full_like(l, 1e-6)); ok[..., K:] = torch.where(voiced, 1e-6, 1.); ok = torch.where(known[..., None], ok, torch.ones_like(ok))
    n = CRF["piece"]; G = 2 * T // n * n; cut = lambda z: z[:, :G].reshape(-1, n, K + 1); em, nu = cut(em), cut(em * ok); i = torch.arange(K, device=p.device, dtype=torch.float32); A = torch.zeros(K + 1, K + 1, device=p.device); A[:K, :K] = (CRF["a"] * ((i[:, None] - i[None]).abs() - 2).clamp(min=0) / BPO).clamp(max=CRF["C"]); A[K, :K] = A[:K, K] = CRF["w"]; A = torch.exp(-A)
    e = torch.cat([em, nu]).unbind(1); a = e[0]; M = []               # both sums in one go; as few calls as possible: on a busy PC the calls, not the card, are the slow part
    for t in range(n):
        if t: a = (a @ A) * e[t]
        m = a.sum(1, keepdim=True); M.append(m); a = a / m
    z = torch.cat(M, 1).log().sum(1); return z[:len(em)].sum() - z[len(em):].sum()


def weights(tg, doubled=1.0):          # doubled: a number, or one for every clip (B,)
    """how much every moment counts: pitch, voice (B, 5, T), roughness (B, T); and their sums over the whole batch (later heads, all heads, voice, roughness, moments known to the sequence loss)"""
    c, wp, V, wv, irr, kd = tg; hw = torch.tensor(HEAD_W, device=c.device)[None, :, None]; creak = (kd >= 2) & (kd <= 4); f = doubled[:, None, None] if torch.is_tensor(doubled) else doubled; w, u, k = (torch.where(kd == 2, torch.where(f > 1, f * (2 * wp).clamp(max=1), f * wp), wp) if torch.is_tensor(f) else torch.where(kd == 2, f * (2 * wp).clamp(max=1), wp) if f > 1 else wp) * torch.where(creak, CREAK_W, 1.) * hw, wv * hw, (wp[:, 0] > 0).float(); n = CRF["piece"]; G = 2 * c.shape[2] // n * n // 2; known = ((wv[:, :2] >= .5) | (wp[:, :2] > 0))[:, :, :G]
    return w, u, k, [q.sum().clamp(min=1) for q in (w[:, 2:], w, u, k, known.float())]


def octave(p, c, w):
    """sum over the moments of w x (ln(1 + P(c - 1 octave) / P(c)) + ln(1 + P(c + 1 octave) / P(c))); P: five states around, as in decode.py; p (B, 5, 180, T) scores, c and w (B, 5, T)"""
    B, h, _, T = p.shape; P = F.avg_pool1d(p.float().softmax(2).permute(0, 1, 3, 2).reshape(-1, 1, K), 5, 1, 2).reshape(B, h, T, K) * 5 + 1e-4; i = c.round().long(); at = lambda j: torch.gather(P, 3, j.clamp(0, K - 1)[..., None])[..., 0].log(); a = at(i)
    return (w * (F.softplus(at(i - BPO) - a) * (i >= BPO) + F.softplus(at(i + BPO) - a) * (i < K - BPO))).sum()


def held_to(p, q, tg, w, f, g):
    """sum over the moments of KL(q || p), times f and the usual weight where q has the true octave, times g where the voice has no label; p, q (B, 5, 180, T) scores of the network and of the one it is held to"""
    c, wp, V, _, _, _ = tg; L = q.float().log_softmax(2); hw = torch.tensor(HEAD_W, device=c.device)[None, :, None]; right = (L.argmax(2) - c).abs() < BPO / 6; return ((L.exp() * (L - p.float().log_softmax(2))).sum(2) * (f * w * (right & (wp > 0)) + g * hw * ((V > 0) & (wp <= 0)))).sum()


def losses(o, tg, kind, W=None, octaves=0., keep=None):
    """W: weights() of these clips with the sums of the whole batch they belong to, so that a batch worked off in parts gives the gradient of the whole"""
    c, wp, V, wv, irr, kd = tg; w, u, k, (Dl, Dp, Dv, Dr, Dk) = W or weights(tg); p, v, r = split(o); L = bell(c, irr); ce = -(L.softmax(2) * p.float().log_softmax(2)).sum(2)
    if kind == "crf": lp = (ce[:, 2:] * w[:, 2:]).sum() / Dl * .43 + crf(p[:, :2], v[:, :2], L[:, :2], V[:, :2], wp[:, :2], wv[:, :2]) / Dk       # .43: the later heads' share of the usual weights
    else: lp = (ce * w).sum() / Dp
    if octaves: lp = lp + octaves * octave(p, c, w) / Dp
    if keep: lp = lp + held_to(p, split(keep[0])[0], tg, w, *keep[1:]) / Dp
    lv = (F.binary_cross_entropy_with_logits(v.float(), V, reduction="none") * u).sum() / Dv; lr = ((r.float() - irr[:, 0].clamp(max=1)) ** 2 * k).sum() / Dr; return lp + VOICE_W * lv + ROUGH_W * lr, lp, lv, lr


GROUPS = dict(recorded=(0,), pulses=(1,), doubled=(2,), fry=(3, 4), held=(5,))


@torch.no_grad()
def count(o, tg, S, sex=None):
    """adds to S[group]: frames, right (6 %; fry 20 %), half, double, over 1.35 x, voice missed, and silence, false voice; first moment, no decoder"""
    c, wp, V, wv, irr, kd = (q[:, 0] for q in tg); p, v, _ = split(o); P = F.avg_pool1d(p[:, 0].float().softmax(1).permute(0, 2, 1).reshape(-1, 1, K), 5, 1, 2).reshape(len(c), -1, K); e = (P.argmax(2) - c) / BPO * math.log(2); on = v[:, 0] > 0; k = wp > 0; l2 = math.log(2)
    for g, ks in GROUPS.items():
        m = k & torch.stack([kd == q for q in ks]).any(0); tol = .2 if g == "fry" else .06; right = e.abs() < tol; half, dbl = (e + l2).abs() < .08, (e - l2).abs() < .08
        for x, sel in ((g, m),) + tuple((g + " " + s, m & q[:, None]) for s, q in (sex or {}).items()): z = S.setdefault(x, torch.zeros(6, device=c.device)); z += torch.stack([sel.sum(), (sel & right).sum(), (sel & half & ~right).sum(), (sel & dbl & ~right).sum(), (sel & (e > .3) & ~dbl & ~right).sum(), (sel & ~on).sum()])
    q = (V == 0) & (wv >= .5); z = S.setdefault("silence", torch.zeros(6, device=c.device)); z += torch.stack([q.sum(), (q & on).sum()] + [q.sum() * 0] * 4)


def table(S):
    o = []
    for k, z in S.items():
        z = z.tolist(); n = max(1, z[0])
        if k == "silence": o.append(f"silence n {int(z[0])}: voice shown {100 * z[1] / n:.1f} %")
        elif z[0] >= 50: o.append(f"{k} n {int(z[0])}: right {100 * z[1] / n:.1f} half {100 * z[2] / n:.1f} double {100 * z[3] / n:.1f} over {100 * z[4] / n:.1f} voice missed {100 * z[5] / n:.1f}")
    return o


@torch.no_grad()
def check(m, C, bs=32, limit=10 ** 9):
    S = {}
    for a in range(0, min(C.n, limit), bs):
        i = np.arange(a, min(C.n, a + bs)); w, *lab = (q.cuda() for q in C.read(i, False)); x, d = online(w, None, False); X, e, _ = features(x)
        with torch.autocast("cuda", torch.bfloat16): o = m(X, e)
        sx = np.array([C.meta[k].get("sex", "") for k in i]); count(o, targets(lab, d, X.shape[-1]), S, {s: torch.tensor(sx == s, device="cuda") for s in ("F", "M")})
    return table(S)


def lock(d, note, wait=False, gone=900):
    """makes the folder or ends the program (wait: tries again every 5 s); a lock whose process has not been running for 15 minutes is taken over"""
    f = d + "/owner.txt"; since = None; said = ""
    while True:
        try: os.mkdir(d); break
        except FileExistsError: pass
        t = open(f).read() if os.path.exists(f) else ""; p = [q for q in t.split() if q.startswith("pid=")]; since = None if not p or alive(int(p[0][4:])) else since or time.time()
        if since and time.time() - since > gone: print("taking over the lock of a training that is gone:", t, flush=True); break
        if not wait: sys.exit(f"the card is taken: {t or d}")
        if t != said: print("waiting for the card:", t or d, flush=True); said = t
        time.sleep(5)
    open(f, "w").write(f"{note} pid={os.getpid()} started={time.strftime('%Y-%m-%dT%H:%M:%S')}\n"); atexit.register(lambda: (os.remove(f), os.rmdir(d)))


class Watch(threading.Thread):
    """the card's load, sampled every 2 s"""
    def __init__(s): super().__init__(daemon=True); s.v = []; s.start()
    def run(s):
        while True: u = gpu(); s.v.append(u) if u else None; time.sleep(2)
    def take(s): v, s.v = s.v or [[0, 0, 0]], []; return max(q[0] for q in v), sum(q[2] for q in v) / len(v)


def main():
    a = args(); g = lambda k, d: type(d)(a.get(k, d)); polite(below=True); torch.set_num_threads(2); steps, bs, seed, name, out = g("steps", 12000), g("bs", 48), g("seed", 0), a["name"], a["out"]; os.makedirs(out, exist_ok=True); path = f"{out}/{name}.pt"
    if "lock" in a: lock(a["lock"], f"pitch network {name}, log {os.path.abspath(out)}/{name}.log.json", "wait" in a)
    total = gpu()[1]; limit = g("gpu", 9.0); torch.cuda.set_per_process_memory_fraction(limit / total); torch.backends.cudnn.benchmark = True; torch.manual_seed(seed)
    S = Shards(a["shards"], g("count", 0)); C = Shards(a["check"]) if "check" in a else None; ints = lambda v: tuple(map(int, v.split(","))); m = Net(g("d", 256), ints(a.get("ch", "16,24,32,48")), ints(a.get("dil", "1,2,4,8,16"))).cuda(); kind, parts, doubled, places = a.get("loss", "moment"), g("parts", 1), g("doubled", 1.0), g("places", 0.0); octaves = g("octave", 0.0); placed = g("placed", doubled); G = torch.Generator("cuda").manual_seed(seed + 1)
    dec = [p for p in m.parameters() if p.dim() > 1]; rest = [p for p in m.parameters() if p.dim() <= 1]; lr = g("lr", 2e-3); opt = torch.optim.AdamW([dict(params=dec, weight_decay=.01), dict(params=rest, weight_decay=0.)], lr=lr, betas=(.9, .98), fused=True); it0 = 0; log = []; ema = {k: v.detach().clone() for k, v in m.state_dict().items()}
    if "resume" in a and os.path.exists(path):
        z = torch.load(path, map_location="cpu", weights_only=True); it0 = z["it"]; m.load_state_dict(z["net"]); opt.load_state_dict(z["opt"]); ema = {k: v.cuda() for k, v in z["ema"].items()}; G.set_state(z["rng"]); log = z["log"]
        if z["clips"] != S.n: print(f"note: {S.n} clips now, {z['clips']} before: the order of the clips differs", flush=True)
        print("resume at", it0, flush=True)
    elif "init" in a:
        z = torch.load(a["init"], map_location="cpu", weights_only=True); assert z["cfg"] == m.cfg, (z["cfg"], m.cfg); m.load_state_dict(z["ema"]); ema = {k: v.detach().clone() for k, v in m.state_dict().items()}; print("starts from the averaged weights of", a["init"], "at its step", z["it"], flush=True); del z
    old = None
    if "keep" in a: q, _, f = a["keep"].rpartition(".pt"); old = (Net(**m.cfg).cuda().eval(), *map(float, (f[1:] + ":0").split(":")[:2])); old[0].load_state_dict(torch.load(q + ".pt", map_location="cpu", weights_only=True)["ema"]); old[0].requires_grad_(False)
    rate = lambda i: lr * min(1, (i + 1) / 500) * (.01 + .99 * (.5 + .5 * math.cos(math.pi * max(0, i - 500) / max(1, steps - 500)))); print(f"{name}: {sum(p.numel() for p in m.parameters()):,} weights, {S.n} clips = {S.n * 8 / 3600:.1f} h, steps {it0}-{steps}, loss {kind}{f" + {octaves:g} x octave" if octaves else ""}{f" + held to {a['keep']}" if old else ""}{f", doubled voice x {doubled:g}" if doubled > 1 else ""}{f", {100 * places:g} % of the clips in a place" + (f" (there x {placed:g})" if placed != doubled else "") if places else ""}, {json.dumps(m.cfg)}", flush=True)

    def save(it):
        torch.save(dict(cfg=m.cfg, net=m.state_dict(), ema=ema, opt=opt.state_dict(), it=it, rng=G.get_state(), log=log, clips=S.n, args=a), path + ".tmp"); os.replace(path + ".tmp", path); json.dump(log, open(f"{out}/{name}.log.json", "w"))

    guard, watch = Guard(cpu=2, every=30), Watch(); src = feed(S, it0, steps, bs, seed); acc = torch.zeros(4, device="cuda"); cnt = {}; wait = 0.0; t0 = t1 = time.time(); every = g("every", 100); it = it0
    for it in range(it0, steps):
        q = time.time(); w, *lab = (z.cuda(non_blocking=True) for z in next(src)); wait += time.time() - q; x, d, *on = online(w, G, places=places); tg = targets(lab, d, x.shape[1] // HOP); wt = weights(tg, doubled if not on or placed == doubled else torch.where(on[0], placed, doubled))
        for p in opt.param_groups: p["lr"] = rate(it)
        opt.zero_grad(set_to_none=True); L = 0
        for q in torch.arange(bs, device="cuda").chunk(parts):
            X, e, _ = features(x[q])
            with torch.autocast("cuda", torch.bfloat16):
                o = m(X, e)
                with torch.no_grad(): r = old and old[0](X, e)
            t = tuple(z[q] for z in tg); l = losses(o, t, kind, tuple(z[q] for z in wt[:3]) + (wt[3],), octaves, old and (r, *old[1:])); l[0].backward(); L = L + torch.stack([z.detach() for z in l])
            if it % 10 == 0: count(o.detach(), t, cnt)
            del X, e, o, l, r
        norm = torch.nn.utils.clip_grad_norm_(m.parameters(), 1.0)
        if torch.isfinite(norm): opt.step()
        else: print("step", it, "skipped: gradient", float(norm), flush=True)
        with torch.no_grad(): k = min(.999, (it + 1) / (it + 100)); torch._foreach_lerp_(list(ema.values()), list(m.state_dict().values()), 1 - k); acc += L
        if (it + 1) % every == 0:
            ns = min(every, it + 1 - it0); v = (acc / ns).tolist(); n = time.time(); used, busy = watch.take(); log.append([it + 1] + [round(z, 4) for z in v]); print(f"{it + 1} loss {v[0]:.3f} (pitch {v[1]:.3f} voice {v[2]:.3f} rough {v[3]:.4f}) | {(it + 1 - it0) / (n - t0):.2f} steps/s now {ns / (n - t1):.2f}, waiting for data {100 * wait / (n - t1):.0f} %, card busy {busy:.0f} %, {used:.1f} GB in all, own peak {torch.cuda.max_memory_reserved() / 2 ** 30:.1f}, lr {rate(it):.1e}", flush=True)
            if (it + 1) % (5 * every) == 0: print("   " + "\n   ".join(table(cnt)), flush=True); cnt = {}
            acc.zero_(); wait = 0.0; t1 = time.time()
            if used > total - .7: print("the card is full: saving and stopping", flush=True); save(it + 1); sys.exit(3)
        guard.wait()
        if (it + 1) % g("save", 1000) == 0 or it + 1 == steps:
            save(it + 1)
            if C: b = {k: v.clone() for k, v in m.state_dict().items()}; m.load_state_dict(ema); m.eval(); print("  readers kept out, averaged weights:\n   " + "\n   ".join(check(m, C)), flush=True); m.load_state_dict(b); m.train()
        if it % 20 == 0 and os.path.exists(out + "/STOP"): save(it + 1); print("STOP found, saved at", it + 1, flush=True); sys.exit(4)
    print("DONE", round(time.time() - t0), "s", flush=True)


if __name__ == "__main__": main()
