"""train.py -- trains a net.py readout on the packed speech of pack.py. GPU only; the data sits on the card.
  (--resume=<ckpt> carries on where a run stopped)
  python -I train.py --root=<dir> --name=T1 [--steps=12000 --bs=48 --sec=8 --d=256 --dil=1,2,4,8 --mem=gru --init=<ckpt>]
Without --mem: segments with one constant change; loss on certainty-weighted averages of several lengths.
With --mem=gru: long streams whose formants change at random moments; loss on the value at every moment.
"""
import json, math, sys, time, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, torch, torch.nn.functional as F
from net import *
arg = {k: v for k, v in (a[2:].split("=", 1) for a in sys.argv[1:])}; g = lambda k, d: type(d)(arg.get(k, d))
root, name, steps, bs, sec, dev = arg["root"], arg["name"], g("steps", 12000), g("bs", 48), g("sec", 8.0), "cuda"; torch.manual_seed(g("seed", 0)); torch.backends.cudnn.benchmark = True
aug2 = g("aug", 1) == 2; mem = arg.get("mem"); spk = json.load(open(root + "/train.json")); X = torch.from_numpy(np.load(root + "/train.i16.npy", mmap_mode="r")[[s["row"] for s in spk]]).to(dev)
n_ok = torch.tensor([s["n"] for s in spk], device=dev); R = torch.tensor([0.07 if s["sex"] == "F" else -0.07 for s in spk], device=dev); S = len(spk); N = int(sec * SR) // 320 * 320
m = Net(g("d", 256), tuple(map(int, arg.get("ch", "32,48,64").split(","))), tuple(map(int, arg.get("dil", "1,2,4,8").split(","))), mem, g("layers", 1)).to(dev)
if "init" in arg: print(m.load_state_dict(torch.load(arg["init"], map_location=dev)["ema"], strict=False))
it0, full = 0, None
if "resume" in arg:   # carry on from a checkpoint: weights, readers' places, step; the optimiser too when the checkpoint has it
    z = torch.load(arg["resume"], map_location=dev); m.load_state_dict(z.get("net", z["ema"])); R = z["R"].to(dev); it0 = z["it"]; full = z.get("opt"); print("resume at", it0, "optimiser", full is not None, flush=True)
ema = {k: v.detach().clone() for k, v in (z["ema"] if it0 else m.state_dict()).items()}; lr = g("lr", 1.2e-3)
opt = torch.optim.AdamW(m.parameters(), lr=lr, weight_decay=0.01, betas=(0.9, 0.98)); sched = torch.optim.lr_scheduler.LambdaLR(opt, lambda i: (1 if full else min(1, (i + 1) / 500)) * (0.5 + 0.5 * math.cos(math.pi * min(1, (i + it0) / steps))) + 0.01)
if full: opt.load_state_dict(full)
TAP = 24; NI = int(1.32 * N) + 4 * TAP; HL = (0.3, 0.7, 1.5, 3.0); print("params", sum(p.numel() for p in m.parameters()), "readers", S, "GB", round(torch.cuda.memory_allocated() / 1e9, 1), flush=True)


CH = 10 * SR; Rc = torch.zeros(S, int(n_ok.max()) // CH + 2, device=dev)   # --aug=2: a reader's place may differ a little from one 10 s stretch to the next


def seg(i, n=NI, p=None):
    p = (torch.rand(len(i), device=dev) * (n_ok[i] - n - 1)).long() if p is None else p; return X[i[:, None], p[:, None] + torch.arange(n, device=dev)].float() / 32767


if it0 and "Rc" in z and z["Rc"].shape == Rc.shape: Rc = z["Rc"].to(dev)
N2 = int(2.2 * N) + 2048


@torch.no_grad()
def batch2():
    i = torch.randint(0, S, (bs,), device=dev)
    if not mem:
        p = (torch.rand(bs, device=dev) * (n_ok[i] - N2 - 1)).long(); lo, hi, r, pure, keep = draw2(bs, dev); x = make2(seg(i, N2, p), lo, hi, r, pure, keep, N); c = (p + N // 2) // CH
        return i, room_noise(spectral(x, torch.zeros(bs, device=dev), dev), dev), label2(lo, hi)[:, None].expand(-1, N // 320), c
    M = int(sec * SR * 0.75) // 320 * 320; M2 = int(2.2 * M) + 2048; vs, As = [], []; lo0 = hi0 = None   # three versions, each long enough for the longest stretch between changes
    for k in range(3):
        lo, hi, r, pure, keep = draw2(bs, dev, 0.14)
        if k:   # the pitch often stays, sometimes moves with the formants (a raised voice), sometimes on its own
            q = torch.rand(bs, device=dev); r = torch.where(q < 0.4, r0, torch.where(q < 0.75, r0 * torch.exp(2.0 * (label2(lo, hi) - label2(lo0, hi0))), r)).clamp(0.72, 2.1); pure = pure & False
        else: lo0, hi0, r0 = lo, hi, r
        vs.append(make2(seg(i, M2), lo, hi, r, pure, keep, M)); As.append(label2(lo, hi))
    t = torch.arange(N, device=dev)[None] / SR; t1 = (U(bs, 3, sec * 0.74, dev))[:, None]; t2 = t1 + U(bs, 3, sec * 0.74, dev)[:, None]; none = torch.rand(bs, 1, device=dev) < 0.2; t1 = torch.where(none, torch.full_like(t1, sec * 0.74), t1); w = lambda q: torch.clamp((t - q) / 0.02 + 0.5, 0, 1)
    z = lambda v, t0: torch.gather(v, 1, ((t - t0) * SR).long().clamp(0, M - 1)); w1, w2 = w(t1), w(t2); t0 = torch.where(none, t1 * 0, t1 * 0); x = z(vs[0], t0) * (1 - w1) + z(vs[1], t1) * w1 * (1 - w2) + z(vs[2], t2) * w2; s = slice(319, None, 320)
    y = torch.where(w2 > 0.5, As[2][:, None], torch.where(w1 > 0.5, As[1][:, None], As[0][:, None]))[:, s]; return i, room_noise(spectral(x, torch.zeros(bs, device=dev), dev), dev), y, None


@torch.no_grad()
def batch():
    i = torch.randint(0, S, (bs,), device=dev)
    if not mem:
        a, u1, u2 = draw_change(bs, dev); x = resample(seg(i), torch.exp(u1), N); return i, room_noise(spectral(x, u2, dev), dev), a[:, None].expand(-1, N // 320)
    vs, As = [], []
    a0, _, _ = draw_change(bs, dev, 0.14)
    for k in range(3):
        a, u1, u2 = draw_change(bs, dev); a = a0 if k == 0 else (a0 + U(bs, -0.18, 0.18, dev)).clamp(-0.2, 0.2); u1 = torch.clamp(u1, a - 0.3, a + 0.3); u2 = a - u1
        vs.append(spectral(resample(seg(i), torch.exp(u1), N), u2, dev, eq=False)); As.append(a)
    # which version is heard when: 0, 1 or 2 changes at random moments; some glide over up to 2 s of crossfade steps
    t = torch.arange(N, device=dev)[None] / SR; t1 = U(bs, 3, sec * 1.6, dev)[:, None]; t2 = t1 + U(bs, 3, sec, dev)[:, None]; w = lambda q: torch.clamp((t - q) / 0.02 + 0.5, 0, 1)
    w1, w2 = w(t1), w(t2); x = vs[0] * (1 - w1) + vs[1] * w1 * (1 - w2) + vs[2] * w2; s = slice(319, None, 320)
    y = torch.where(w2 > 0.5, As[2][:, None], torch.where(w1 > 0.5, As[1][:, None], As[0][:, None]))[:, s]
    return i, room_noise(spectral(x, torch.zeros(bs, device=dev), dev), dev), y


T0 = time.time(); log = []
for it in range(it0, steps):
    if aug2: i, x, a, c = batch2(); y = (R[i] + (0 if c is None else Rc[i, c]))[:, None] + a
    else: (i, x, a), c = batch(), None; y = R[i][:, None] + a
    with torch.autocast("cuda", torch.bfloat16): o = m(x)
    o = o.float(); dt = 0.02; lo = int(1.0 / dt)
    if not mem: P = [pool(o, h) for h in HL]; loss = sum(F.huber_loss(p[:, lo:] * 10, y[:, lo:] * 10, delta=2.0) for p in P) / len(P); ref = P[3][:, -1]
    else: p = o[:, 0]; wt = 1.0; loss = F.huber_loss(p[:, lo:] * 10, y[:, lo:] * 10, delta=2.0); ref = p[:, p.shape[1] // 3:].mean(1) - a[:, p.shape[1] // 3:].mean(1) + a[:, -1]
    opt.zero_grad(set_to_none=True); loss.backward(); torch.nn.utils.clip_grad_norm_(m.parameters(), 1.0); opt.step(); sched.step()
    with torch.no_grad():
        e = (ref - a[:, -1] - R[i]).detach(); 
        if c is not None: Rc[i, c] = Rc[i, c] + 0.15 * (0.5 * e - Rc[i, c])
        cnt = torch.bincount(i, minlength=S).clamp(min=1); R += 0.05 * torch.zeros(S, device=dev).index_add_(0, i, e) / cnt; R -= R.mean(); d = min(0.999, (it + 1) / (it + 100))
        for k, v in m.state_dict().items(): ema[k].lerp_(v, 1 - d) if v.is_floating_point() else ema[k].copy_(v)
        log.append((loss.item(), e.std().item(), torch.stack([y[:, -1] - y.mean(), ref - ref.mean()]).prod(0).mean().item() / y[:, -1].var().item()) if it % 20 == 0 or not log else log[-1])
    if it % 500 == 499:
        q = np.mean(log[-500:], 0); print(f"{it+1} {time.time()-T0:.0f}s loss {q[0]:.4f} err {100*q[1]:.2f}% slope {q[2]:.2f} R F-M {100*(R[[s['sex']=='F' for s in spk]].mean()-R[[s['sex']=='M' for s in spk]].mean()).item():.1f}% sd {100*R.std().item():.1f}%", flush=True)
    if it % 1000 == 999 or it == steps - 1: os.makedirs(root + "/ckpt", exist_ok=True); torch.save(dict(cfg=m.cfg, ema=ema, R=R, Rc=Rc, arg=arg, it=it + 1, net=m.state_dict(), opt=opt.state_dict()), f"{root}/ckpt/{name}.pt.tmp"); os.replace(f"{root}/ckpt/{name}.pt.tmp", f"{root}/ckpt/{name}.pt")
print("DONE", flush=True)
