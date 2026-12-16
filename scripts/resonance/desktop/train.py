"""train.py -- trains a net.py readout on the packed speech of pack.py. GPU only; the data sits on the card.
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
mem = arg.get("mem"); spk = json.load(open(root + "/train.json")); X = torch.from_numpy(np.load(root + "/train.i16.npy", mmap_mode="r")[[s["row"] for s in spk]]).to(dev)
n_ok = torch.tensor([s["n"] for s in spk], device=dev); R = torch.tensor([0.07 if s["sex"] == "F" else -0.07 for s in spk], device=dev); S = len(spk); N = int(sec * SR) // 320 * 320
m = Net(g("d", 256), tuple(map(int, arg.get("ch", "32,48,64").split(","))), tuple(map(int, arg.get("dil", "1,2,4,8").split(","))), mem, g("layers", 1)).to(dev)
if "init" in arg: print(m.load_state_dict(torch.load(arg["init"], map_location=dev)["ema"], strict=False))
ema = {k: v.detach().clone() for k, v in m.state_dict().items()}; lr = g("lr", 1.2e-3)
opt = torch.optim.AdamW(m.parameters(), lr=lr, weight_decay=0.01, betas=(0.9, 0.98)); sched = torch.optim.lr_scheduler.LambdaLR(opt, lambda i: min(1, (i + 1) / 500) * (0.5 + 0.5 * math.cos(math.pi * min(1, i / steps))) + 0.01)
TAP = 24; NI = int(1.32 * N) + 4 * TAP; HL = (0.3, 0.7, 1.5, 3.0); print("params", sum(p.numel() for p in m.parameters()), "readers", S, "GB", round(torch.cuda.memory_allocated() / 1e9, 1), flush=True)


def seg(i, n=NI):
    p = (torch.rand(len(i), device=dev) * (n_ok[i] - n - 1)).long(); return X[i[:, None], p[:, None] + torch.arange(n, device=dev)].float() / 32767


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
for it in range(steps):
    i, x, a = batch(); y = R[i][:, None] + a
    with torch.autocast("cuda", torch.bfloat16): o = m(x)
    o = o.float(); dt = 0.02; lo = int(1.0 / dt)
    if not mem: P = [pool(o, h) for h in HL]; loss = sum(F.huber_loss(p[:, lo:] * 10, y[:, lo:] * 10, delta=2.0) for p in P) / len(P); ref = P[3][:, -1]
    else: p = o[:, 0]; wt = 1.0; loss = F.huber_loss(p[:, lo:] * 10, y[:, lo:] * 10, delta=2.0); ref = p[:, p.shape[1] // 3:].mean(1) - a[:, p.shape[1] // 3:].mean(1) + a[:, -1]
    opt.zero_grad(set_to_none=True); loss.backward(); torch.nn.utils.clip_grad_norm_(m.parameters(), 1.0); opt.step(); sched.step()
    with torch.no_grad():
        e = (ref - a[:, -1] - R[i]).detach(); cnt = torch.bincount(i, minlength=S).clamp(min=1); R += 0.05 * torch.zeros(S, device=dev).index_add_(0, i, e) / cnt; R -= R.mean(); d = min(0.999, (it + 1) / (it + 100))
        for k, v in m.state_dict().items(): ema[k].lerp_(v, 1 - d) if v.is_floating_point() else ema[k].copy_(v)
        log.append((loss.item(), e.std().item(), torch.stack([y[:, -1] - y.mean(), ref - ref.mean()]).prod(0).mean().item() / y[:, -1].var().item()) if it % 20 == 0 else log[-1])
    if it % 500 == 499:
        q = np.mean(log[-500:], 0); print(f"{it+1} {time.time()-T0:.0f}s loss {q[0]:.4f} err {100*q[1]:.2f}% slope {q[2]:.2f} R F-M {100*(R[[s['sex']=='F' for s in spk]].mean()-R[[s['sex']=='M' for s in spk]].mean()).item():.1f}% sd {100*R.std().item():.1f}%", flush=True)
    if it % 2000 == 1999 or it == steps - 1: os.makedirs(root + "/ckpt", exist_ok=True); torch.save(dict(cfg=m.cfg, ema=ema, R=R, arg=arg, it=it + 1), f"{root}/ckpt/{name}.pt")
print("DONE", flush=True)
