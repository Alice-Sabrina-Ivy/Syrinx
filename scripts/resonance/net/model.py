"""model.py -- the resonance network: 16 kHz sound in, every 20 ms a value and how sure it is (measurements/resonance-net-prereg-2026-12-21.md).

  net = load(path)              a checkpoint of train.py, averaged weights, ready to read
  o = infer(net, x)             x (B, N) float32 -> (B, 3, T) float32, T = N // 320; step t has heard x up to sample (t + 1) * 320, nothing later
      o[:, 0] v    formant position in ln, .15 F1 + .25 F2 + .30 F3 + .30 F4; 0 = the training readers' mean
      o[:, 1] la   ln of the information this step adds, 1 / ln^2: an average over steps with weights w = exp(la) has the variance 1 / sum(w) ...
      o[:, 2] lb   ... plus the weighted mean of exp(lb), the part that does not shrink with time (a microphone that colours the voice)

Causal convolutions only (scripts/resonance/desktop/net.py's layers), so that the app's kernel can run it (scripts/net-kernel).
"""
import os, sys
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "desktop"))
import torch
import torch.nn as nn
import torch.nn.functional as F
from net import Block, C2, Front, LN

STEP, DT = 320, .02
WEIGHTS = (.15, .25, .30, .30)               # F1-F4 in the one measured quantity
HALF_LIVES = (.3, .7, 1.5, 3.)               # s, the averages the loss is built on
V_SCALE, LA_0, LB_0 = .2, 1., -7.            # what the raw outputs are scaled and shifted by, so that a new network starts at a sensible place
LA_RANGE, LB_RANGE = (-12., 12.), (-11., -2.)
V_RANGE = (-.6, .6)                          # twice what any voice needs: a reading cannot run away where the sound says nothing


class FloorFront(Front):
    """the one input experiment: the level channel becomes each band's height over its own running noise floor"""
    RISE, KEEP, TAPS = .005, .82, 80          # the floor climbs .005 neper per 10 ms; the bands are averaged causally over about 50 ms first
    def forward(s, x):
        P = torch.stft(F.pad(x, (s.win.numel() - 160, 0)), s.win.numel(), 160, s.win.numel(), s.win, center=False, return_complex=True).abs() ** 2
        L = torch.log(s.fb @ P + 1e-6); B, K, T = L.shape; k = (1 - s.KEEP) * s.KEEP ** torch.arange(s.TAPS - 1, -1, -1, device=x.device, dtype=L.dtype)
        S = F.conv1d(F.pad(L, (s.TAPS - 1, 0), mode="replicate").reshape(B * K, 1, -1), (k / k.sum())[None, None]).view(B, K, T); t = torch.arange(T, device=x.device) * s.RISE
        return torch.stack([(L - L.mean(1, keepdim=True)) * .4, (L - torch.cummin(S - t, 2).values - t).clamp(0, 10) * .15], 1)


class Net(nn.Module):
    def __init__(s, d=320, ch=(32, 48, 64), dil=(1, 2, 4, 8, 1, 2), front="level", out=3):
        super().__init__(); s.cfg = dict(d=d, ch=list(ch), dil=list(dil), front=front, out=out); s.front = {"level": Front, "floor": FloorFront}[front]()
        s.stem = nn.Sequential(C2(2, ch[0], 2, 1), C2(ch[0], ch[1], 2, 2), C2(ch[1], ch[2], 2, 1)); s.lin = nn.Conv1d(ch[2] * 14, d, 1)
        s.tcn = nn.Sequential(*[Block(d, k) for k in dil]); s.norm = LN(d); s.out = nn.Conv1d(d, out, 1); nn.init.zeros_(s.out.weight); nn.init.zeros_(s.out.bias)

    def forward(s, x):
        """raw outputs (B, 3, T); units() turns them into v, la, lb. The input and the last layer stay in 32 bits, whatever autocast does to the rest"""
        with torch.autocast(x.device.type, enabled=False): f = s.front(x.float())
        h = s.tcn(s.lin(s.stem(f).flatten(1, 2)))
        with torch.autocast(x.device.type, enabled=False): return s.out(s.norm(h.float()))


class Limit(torch.autograd.Function):
    """clamp() that lets the gradient through where it leads back into the range; a plain clamp() keeps an output that has left it out there for good"""
    @staticmethod
    def forward(c, x, lo, hi): c.save_for_backward(x); c.ends = lo, hi; return x.clamp(lo, hi)
    @staticmethod
    def backward(c, g): (x,), (lo, hi) = c.saved_tensors, c.ends; return g * ~(((x < lo) & (g > 0)) | ((x > hi) & (g < 0))), None, None


def units(o):
    o = o.float(); return Limit.apply(o[:, 0] * V_SCALE, *V_RANGE), Limit.apply(o[:, 1] + LA_0, *LA_RANGE), Limit.apply(o[:, 2] + LB_0, *LB_RANGE)


def load(path, dev="cuda"):
    c = torch.load(path, map_location=dev, weights_only=False); m = Net(**c["cfg"]).to(dev); m.load_state_dict(c["ema"]); return m.eval()


@torch.no_grad()
def infer(net, x):
    x = x[:, :x.shape[1] // STEP * STEP]; dev = next(net.parameters()).device
    with torch.autocast(dev.type, torch.bfloat16, enabled=dev.type == "cuda"): o = net(x.to(dev))
    return torch.stack(units(o), 1)


def decay(z, h):
    """causal sum of z (B, T) with weights that halve every h seconds"""
    T = z.shape[1]; n = int(min(T, 12 * h / DT)); k = .5 ** (torch.arange(n, device=z.device) * DT / h); return torch.fft.irfft(torch.fft.rfft(z, 2 * T) * torch.fft.rfft(k, 2 * T), 2 * T)[:, :T]


def average(v, la, lb, h):
    """what the app shows: the weighted average of v and its variance (B, T)"""
    w = torch.exp(la); K = decay(w, h).clamp(min=1e-6); return decay(w * v, h) / K, 1 / K + (decay(w * torch.exp(lb), h) / K).clamp(min=1e-6)


def pair_loss(o, label, p, first=75):
    """rows 0 .. p - 1 of the raw outputs o and rows p .. 2 p - 1 are the same passage of the same voice in two versions, label (2 p,): what was done to each. The difference of the two long readings has to be the difference
    of the labels: the reader's own place drops out, so this teaches the size of a change, and that pitch is none, without it. Pairs that are hard to hear count less"""
    v, la, lb = units(o[:2 * p]); w = torch.exp(la); d = (label[:p] - label[p:2 * p])[:, None]; total = 0.
    for h in (1.5, 3.):
        K = decay(w, h).clamp(min=1e-6); x = (decay(w * v, h) / K)[:, first:]; V = (1 / K + decay(w * torch.exp(lb), h) / K)[:, first:].detach(); g = .05 ** 2 / (V[:p] + V[p:] + .05 ** 2); e = x[:p] - x[p:] - d
        total = total + (F.huber_loss(e * 10, torch.zeros_like(e), delta=2., reduction="none") * g).sum() / g.sum() / 2
    return total


def loss(o, y, here, lam, first=15, prior=None):
    """o: raw outputs; y (B, T): the right value at every moment (through a stretch without the user: the last one); here (B, T): 1 where the user speaks.
    Two terms on the averages over HALF_LIVES, from step `first` (0.3 s) on: a robust error, counted as far as the user speaks in the average, and the likelihood of that error under
    its stated variance, counted everywhere: sound that says nothing about the user must get little weight.
    prior: spread (ln) of the right values over the training sound. The best guess of a sound half drowned in noise lies closer to the middle than the sound says; without `prior` the network has to
    build that caution into v, and then reads every change too small. With it the loss is cautious itself, and v and its variance stay what the sound alone says: the average the app shows.
    The robust error then takes the caution as given (else a too large variance and a too large v hide each other), and a tenth of both terms is counted on the plain reading: that keeps v in place
    where the sound says nothing, and leaves no way out into "I know nothing", which a first training of round 2 took at step 3,500 and could not leave.
    -> total, robust, likelihood, {h: (error of the guess, its variance, error of the plain average, its variance)}"""
    v, la, lb = units(o); w = torch.exp(la); one = torch.ones_like(y); robust = like = 0.; out = {}
    hub = lambda e, m: (F.huber_loss(e * 10, torch.zeros_like(e), delta=2., reduction="none") * m).sum() / m.sum().clamp(min=1) / len(HALF_LIVES)
    def far(e, V): z = e.abs() / V.sqrt(); return (.5 * torch.log(V) + torch.where(z < 2.5, .5 * z * z, 2.5 * z - 3.125)).mean() / len(HALF_LIVES)
    for h in HALF_LIVES:
        K = decay(w, h).clamp(min=1e-6); mean = lambda z: (decay(w * z, h) / K)[:, first:]; e = mean(v - y); V = (1 / K)[:, first:] + mean(torch.exp(lb)).clamp(min=1e-6); m = (3 * decay(here, h) / decay(one, h)).clamp(0, 1)[:, first:]
        if prior:
            q = 1 / (1 + V / prior ** 2); Y = mean(y); r = q.detach(); robust = robust + hub(r * e - (1 - r) * Y, m) + .1 * hub(e, m); g = q * e - (1 - q) * Y; like = like + far(g, q * V) + .1 * far(mean(v.detach() - y), V); out[h] = g.detach(), (q * V).detach(), e.detach(), V.detach()
        else: robust = robust + hub(e, m); like = like + far(e, V); out[h] = (e.detach(), V.detach()) * 2
    return robust + lam * like, robust, like, out
