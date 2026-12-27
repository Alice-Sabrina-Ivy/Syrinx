"""check_shortcut.py -- can a network see that formants were moved, or by how much, without the formants? It must not: the training would then teach it the traces of the mover.

  python -I check_shortcut.py --speech=<dir> --more=<dir> --tracks=<dir> --sim=<dir>,<dir> [--items=3072 --steps=1500 --part=recipe,hiss,edit,real,control] [--net=<checkpoint>,... --part=network --n=24]

Every part but the last trains a small network on sounds of one set of readers to name the moves, and asks it about readers it has never heard; first on the clean sound, where nothing hides a trace, then
on the same sound after use(), as the training has it (room, microphone, damage).
recipe   speech rebuilt from known formants, which were first moved the other way by the exact amount, then through the whole of render() (own moves, all together, pitch and tempo): every item ends with its
         reader's own formants, only the traces of the moves differ. Right answer: nothing to be found, r = 0
hiss     recipe with the background noise already in the recording, as real recordings have it: the moves press their shape on that noise as well
edit     recipe with the single-formant mover alone, half of the items untouched: AUC of "moved", 0.5 = cannot be told
real     real recordings: moved, tracked again, moved back, against untouched (the second move undoes part of the first one's trace: a weak test)
control  recipe without the counter-move: the formants do move. Shows that this network and this amount of sound find a real change
network  a trained network: its answer to the mover's moves against its answer to exact ones of the same size on the same speech. 1 = it reads the formants and nothing else; under 1 = it leans on traces
"""
import math, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, torch
import torch.nn.functional as F_
import pc, sound
from check_moves import stretch_of
from formants import SR, ask_for, exchange, smooth, track
from model import Net, infer, load
from readers import Readers
from twins import Twin

N, FLOOR, NAMES = 5 * SR, 3e-4, ("label", "together", "F1", "F2", "F3", "F4")


def tracks(x, near):
    """tracks as prepare.py makes them; near: the reader's analysis ceiling (rows with the same one are done together)"""
    F, W = torch.empty(len(x), 4, x.shape[1] // 160 + 1, device=x.device), torch.empty(len(x), 4, x.shape[1] // 160 + 1, device=x.device)
    for c in set(near): i = torch.tensor([k for k, v in enumerate(near) if v == c], device=x.device); f, w, ok, _ = track(x[i], c); F[i], W[i] = smooth(f, ok, 3), smooth(w, ok, 5)
    return F.clamp(min=90), W.clamp(min=30)


def move(*q): return torch.cat([exchange(*(v[k:k + 16] for v in q)) for k in range(0, len(q[0]), 16)])


def items(part, R, SIM, ids, ceil, count, seed, B=128):
    """-> clean sound (count, N) int16 on the CPU, the same after use(), moved (count,), moves (count, 6)"""
    CK, SP, CM = SIM; rng = np.random.default_rng(seed); X, U, M, Y = [], [], [], []; n = int(1.25 * N) + sound.SPARE; w4 = sound.W4
    for a in range(0, count, B):
        i = rng.choice(ids, B); S = [stretch_of(R, int(k), int(1.2 * n) + 320, int(rng.integers(2 ** 31)), CK) for k in i]; f0 = np.array([np.median(s[4][s[3] > 0]) for s in S]); near = [ceil[k] for k in i]; plan = sound.draw_versions(f0, rng, creak=False, remade=1.); plan["source"][:] = sound.PLAIN; plan["tilt"][:] = 0; torch.manual_seed(seed + a); moved = np.ones(B)
        if part in ("edit", "real"): moved = (np.arange(B) % 2).astype(float); plan["s"] = plan["s"] * 0; plan["e"] = plan["e"] * moved[:, None]
        e = torch.tensor(plan["e"], dtype=torch.float32, device="cuda"); f = torch.tensor(f0, dtype=torch.float32, device="cuda")
        if part == "real":
            x = torch.tensor(np.stack([s[0] for s in S]), device="cuda"); T = lambda k: torch.tensor(np.stack([s[k] for s in S]), device="cuda"); y = move(x, T(1), T(2), ask_for(e, f)); y = torch.where(torch.tensor(moved, device="cuda")[:, None] > 0, move(y, *tracks(y, near), ask_for(-e, f)), x)[:, :N]
        else:
            back = part != "control"; hiss = FLOOR if part == "hiss" else 0.; x = torch.cat([Twin(*s).sound([-back * v], back * q, back * q, int(1.2 * n), hiss) for s, v, q in zip(S, plan["e"], plan["s"])]); x = sound.resample(F_.pad(x, (0, 64)), torch.exp(-back * torch.tensor(plan["s"], dtype=torch.float32, device="cuda")), n); t = tracks(x, near)
            y = torch.cat([sound.render(x[k:k + 16], *(q[k:k + 16] for q in t), {n: v[k:k + 16] for n, v in plan.items()}, N) for k in range(0, B, 16)]) if part != "edit" else torch.where(torch.tensor(moved, device="cuda")[:, None] > 0, move(x, *t, ask_for(e, f)), x)[:, :N]
        if part not in ("real", "hiss"): y = y / sound.rms(y) * .05 + FLOOR * torch.randn_like(y)
        for o, v in ((X, y), (U, sound.use(SP, y, y, sound.draw_damage(CM, B, rng)[0], 0.)[0])): o.append((v / sound.rms(v) * .05 * 8192).clamp(-32767, 32767).short().cpu())
        M.append(moved); Y.append(np.concatenate([(plan["s"] + plan["e"] @ w4)[:, None], plan["s"][:, None], plan["e"]], 1))
    return torch.cat(X), torch.cat(U), np.concatenate(M), np.concatenate(Y)


def ask(part, R, SIM, ceil, train, test, count, steps):
    t = time.time(); *S, M, Y = items(part, R, SIM, train, ceil, count, 1); *s, m, y = items(part, R, SIM, test, ceil, count // 4 // 128 * 128, 2); print(f"{part}: made in {time.time() - t:.0f} s", flush=True)
    for name, X, x in zip(("clean", "used"), S, s): learn(f"{part}, {name}", X, M, Y, x, m, y, steps, part in ("edit", "real"))


def learn(what, X, M, Y, x, m, y, steps, both):
    t0 = time.time(); sd = Y.std(0) + 1e-9; torch.manual_seed(0); net = Net(128, (16, 24, 32), (1, 2, 4), out=7).cuda(); opt = torch.optim.AdamW(net.parameters(), 2e-3, weight_decay=.02, betas=(.9, .98))
    read = lambda v: net(v.cuda().float() / 8192).float()[:, :, 40:].mean(2); T = torch.tensor(np.concatenate([M[:, None], Y / sd], 1), dtype=torch.float32, device="cuda"); X = X.pin_memory()
    for k in range(steps):
        j = torch.randint(0, len(X), (48,)); s = int(torch.randint(0, SR, ())); v = X[j][:, s:s + 4 * SR]
        with torch.autocast("cuda", torch.bfloat16): o = read(v)
        loss = F_.mse_loss(o[:, 1:], T[j][:, 1:]) + (F_.binary_cross_entropy_with_logits(o[:, 0], T[j][:, 0]) if both else 0)
        for q in opt.param_groups: q["lr"] = 2e-3 * min(1, (k + 1) / 100) * (.02 + .98 * (.5 + .5 * math.cos(math.pi * k / steps)))
        opt.zero_grad(set_to_none=True); loss.backward(); torch.nn.utils.clip_grad_norm_(net.parameters(), 1.); opt.step()
    net.eval()
    with torch.no_grad(): p, q = (torch.cat([read(v[k:k + 64]) for k in range(0, len(x), 64)]).cpu().numpy() for v in (x, X))
    k = m > 0; r = [np.corrcoef(p[k, a + 1], y[k, a])[0, 1] if y[k, a].std() > 0 else 0. for a in range(6)]; g = M[:len(q)] > 0; own = np.corrcoef(q[g, 1], Y[:len(q)][g, 0])[0, 1]
    out = f"{what:15s} unseen readers, n {k.sum()} moved items: r of the answer with the move, " + ", ".join(f"{n} {v:+.2f}" for n, v in zip(NAMES, r) if v) + f" (90 % of chance results within +/-{1.64 / math.sqrt(k.sum()):.2f}; label on its own training items {own:+.2f})"
    if both: a, b = p[k, 0], p[~k, 0]; out += f"; AUC of moved against untouched {np.mean(a[:, None] > b[None]):.2f}, by size of the move: " + ", ".join(f"{t} {np.mean(p[k & (np.abs(y[:, 2:]).max(1) >= lo) & (np.abs(y[:, 2:]).max(1) < hi), 0][:, None] > b[None]):.2f}" for t, lo, hi in (("under 5 %", 0, .05), ("5-10 %", .05, .1), ("over 10 %", .1, 1)))
    print(out + f" | {time.time() - t0:.0f} s", flush=True)


@torch.no_grad()
def network(files, R, CK, ids, ceil, count, seed=5):
    """the same rebuilt speech, each formant (and all of them) moved up and down exactly and by the mover (all of them: read faster or slower, pitch and tempo put right beforehand): change of the network's average answer, up against down"""
    nets = {os.path.basename(f): load(f) for f in files}; n = 8 * SR; rng = np.random.default_rng(seed); size = np.array((.16, .12, .12, .12)); names = [f"F{k + 1}" for k in range(4)] + ["all"]; D = np.concatenate([np.diag(size), np.full((1, 4), .1)]); out = {k: [] for k in nets}; sex = []
    for i in rng.choice(ids, count, replace=False):
        S = stretch_of(R, int(i), n + 640, int(rng.integers(2 ** 31)), CK); t = Twin(*S); base = t.sound([np.zeros(4)], n=n, floor=0.); e = torch.tensor(np.concatenate([D[:4], -D[:4]]), dtype=torch.float32, device="cuda"); q = tracks(base, [ceil[i]]); f0 = torch.full((8,), float(t.pitch), device="cuda")
        exact = t.sound(np.concatenate([D, -D]), n=n, floor=0.); a = move(base.expand(8, -1), *(v.expand(8, -1, -1) for v in q), ask_for(e, f0)); both = [sound.resample(F_.pad(t.sound([np.zeros(4)], -h, -h, n, 0.), (0, 64)), torch.full((1,), math.exp(h), device="cuda"), int(n * math.exp(-.1)) - 64) for h in (.1, -.1)]
        noise = FLOOR * torch.randn(1, n, device="cuda"); fin = lambda y: y / sound.rms(y) * .05 + noise[:, :y.shape[1]]; sex.append(R.sex[i])
        for k, net in nets.items():
            v = lambda y: infer(net, fin(y))[:, 0, 50:].mean(1).cpu().numpy(); x, m, b = v(exact), v(a), v(torch.cat(both)); out[k].append(np.stack([x[:5] - x[5:], np.r_[m[:4] - m[4:], b[0] - b[1]]]) / 2)
    for k, o in out.items():
        o = np.array(o); w = np.r_[np.array(sound.W4) * size, .1]; print(f"{k}, rebuilt speech of {count} readers it has not heard, change of the answer / label (1 = as trained for):", flush=True)
        for a, n_ in enumerate(names): x, m = o[:, 0, a] / w[a], o[:, 1, a] / w[a]; g = lambda s: np.array([v == s for v in sex]); q = [x[j].mean() / m[j].mean() for j in rng.integers(0, count, (2000, count))]; print(f"  {n_:4s} exact {x.mean():.2f} (women {x[g('F')].mean():.2f}, men {x[g('M')].mean():.2f}), by the mover {m.mean():.2f} (women {m[g('F')].mean():.2f}, men {m[g('M')].mean():.2f}); exact / mover {x.mean() / m.mean():.2f} [{np.percentile(q, 5):.2f}, {np.percentile(q, 95):.2f}]", flush=True)


if __name__ == "__main__":
    a = pc.args(); pc.priority("below"); torch.set_num_threads(1); torch.cuda.set_per_process_memory_fraction(3 / 24); torch.backends.cudnn.benchmark = True; SIM = sound.simulators(a["sim"]); R = Readers(a["speech"], a["more"], a["tracks"]); import json
    ceil = [q["ceil"] for q in json.load(open(a["tracks"] + "/tracks.json"))]; ids = np.random.default_rng(4).permutation(np.flatnonzero((R.share > 0) & (R.frames > 3000))); cut = len(ids) * 5 // 6
    for part in a.get("part", "recipe,hiss,edit,real,control").split(","):
        if part == "network": network(a["net"].split(","), R, SIM[0], np.array([k for v in R.split["cal"].values() for k in v if R.frames[k] > 3000]), ceil, int(a.get("n", 24)))
        else: ask(part, R, SIM, ceil, ids[:cut], ids[cut:], int(a.get("items", 3072)) // 128 * 128, int(a.get("steps", 1500)))
