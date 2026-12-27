"""check_parts.py -- the parts of the trainer against slow and obvious versions of themselves. No data, no simulators, processor only, a few seconds.   python -I check_parts.py"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, torch
import torch.nn.functional as F
import sound
import net as old
from formants import MOVER, SR, ask_for, best, exchange, smooth
from model import LB_0, STEP, Net, average, decay, infer, loss, pair_loss, units
from train import Places

bad = 0


def check(name, ok, detail=""):
    global bad; bad += not ok; print(f"{'PASS' if ok else 'FAIL'}  {name}{f'  ({detail})' if detail else ''}", flush=True)


def close(a, b, eps): return float((a - b).abs().max()) < eps, f"largest difference {float((a - b).abs().max()):.1e}"


if __name__ == "__main__":
    torch.manual_seed(0); torch.set_num_threads(2); rng = np.random.default_rng(0); t = torch.arange(SR * 4) / SR; x = (torch.randn(3, SR * 4) * .02 + .05 * torch.sin(2 * math.pi * 150 * t) * (torch.sin(2 * math.pi * .7 * t) > 0)) * torch.tensor([[1.], [.1], [.01]])

    # the input with the running noise floor, frame by frame as the app will have to make it
    m = Net(32, (8, 8, 8), (1, 2), front="floor"); f = m.front(x); fb, win = m.front.fb, m.front.win; p = F.pad(x, (352, 0)); want = torch.zeros_like(f)
    for b in range(3):
        S = floor = None
        for k in range(f.shape[3]):
            P = torch.fft.rfft(p[b, 160 * k:160 * k + 512] * win).abs() ** 2; L = torch.log(fb @ P + 1e-6); S = L if S is None else S + .18 * (L - S); floor = S if floor is None else torch.minimum(S, floor + .005); want[b, 0, :, k] = (L - L.mean()) * .4; want[b, 1, :, k] = (L - floor).clamp(0, 10) * .15
    check("input 'floor' against its definition, frame by frame", *close(f, want, 2e-3)); check("input 'level' is net.py's", type(Net(32, (8, 8, 8), (1,)).front) is old.Front)

    # causality: what comes later changes nothing before
    for front in ("level", "floor"):
        m = Net(32, (8, 8, 8), (1, 2, 4), front=front); [torch.nn.init.normal_(q, std=.05) for q in m.out.parameters()]; y = x.clone(); cut = 100 * STEP; y[:, cut:] = torch.randn_like(y[:, cut:]); a, b = infer(m, x), infer(m, y); check(f"input '{front}': steps 0-99 do not hear sample 32,000 or anything after it; T = N // 320", bool((a[:, :, :100] == b[:, :, :100]).all()) and bool((a[:, :, 100:] != b[:, :, 100:]).any()) and a.shape == (3, 3, x.shape[1] // STEP))

    # averages and loss
    z = torch.rand(2, 300); k = .5 ** (.02 / .7); q = torch.zeros(2); w = []
    for i in range(300): q = q * k + z[:, i]; w.append(q)
    check("decay() against the running sum", *close(decay(z, .7), torch.stack(w, 1), 1e-3)); o = torch.randn(2, 3, 300) * .5; y = torch.randn(2, 1).expand(-1, 300) * .1; one = torch.ones(2, 300); total, robust, like, out = loss(o, y, one, .05); v, la, lb = units(o); a, V = average(v, la, lb, .7); check("the loss is built on the average the app shows", *close(out[.7][0], (a - y)[:, 15:], 1e-5)); check("and on its variance", *close(out[.7][1], V[:, 15:], 1e-5))
    x0 = torch.zeros(2, SR * 2); m = Net(32, (8, 8, 8), (1, 2)); o = m(x0); total = loss(o, torch.zeros(2, 100), torch.zeros(2, 100), .05)[0]; total.backward(); check("silence: loss and gradients are finite", bool(torch.isfinite(total)) and all(bool(torch.isfinite(q.grad).all()) for q in m.parameters() if q.grad is not None))
    v = torch.zeros(1, 3, 400); y = torch.zeros(1, 400); L = [float(loss(torch.cat([v[:, :1] + .5, v[:, 1:2] + 3, v[:, 2:] + d], 1), y, one[:1, :1].expand(1, 400), 1.)[2]) for d in (-3., 0., 2.4, 5.)]; check("a steady error of 10 %: the likelihood is best when the lasting variance says 10 %", int(np.argmin(L)) == 2, "likelihood at 0.7, 3, 10 and 37 % stated: " + " ".join(f"{q:.2f}" for q in L)); assert abs(math.exp(LB_0 + 2.4) - .01) < .001

    y = (torch.randn(4000, 1) * .14).expand(-1, 60); v = y + torch.randn(4000, 1) * .07; size = torch.arange(.6, 1.3, .05); at = lambda p: float(size[int(np.argmin([float(loss(torch.stack([c * v / .2, torch.full_like(v, 9.), torch.full_like(v, 7 + math.log(.07 ** 2))], 1), y, torch.ones_like(y), .05, prior=p)[0]) for c in size]))])
    check("right values spread by 14 %, heard with an error of 7 %: the loss wants the reading at 0.8 of its size, with the prior at its full size", abs(at(None) - .8) < .06 and abs(at(.14) - 1) < .06, f"{at(None):.2f}, {at(.14):.2f}")
    z = torch.zeros(3, requires_grad=True); lost = torch.stack([y * 0, torch.full_like(y, -30.), y * 0 + 3], 1) + z[None, :, None]; loss(lost, y + .1, torch.ones_like(y), .05, prior=.14)[0].backward()
    check("a network that says 'I know nothing' is pulled back: its reading towards the right values, its information up", float(z.grad[0]) < -1e-3 and float(z.grad[1]) < -1e-4, f"{float(z.grad[0]):.4f} {float(z.grad[1]):.5f}")

    # the request curve and the mover on a sound with known resonances
    want = torch.tensor(MOVER["want"]); e = want[:, None].expand(-1, 4); r = torch.stack([ask_for(e, torch.full((9,), f)) for f in (80., 120., 180., 240.)]); check("ask_for() gives the measured curve at its points and grows with the wish", bool((r - torch.tensor(MOVER["ask"]).transpose(1, 2)).abs().max() < 1e-6) and bool((r[:, 1:] > r[:, :-1]).all()))
    n = SR * 2; at = torch.arange(100, n, 133); s = torch.zeros(1, n); s[0, at] = 1.; G = torch.tensor([[500., 1500, 2500, 3500]]); W = torch.tensor([[70., 90, 120, 180]]); z1 = torch.exp(-2j * math.pi * torch.arange(n + 1) / (2 * n)); from formants import resonator
    voice = lambda c: torch.fft.irfft(torch.fft.rfft(s, 2 * n) * torch.prod(resonator(z1, G.T * c.T, W.T * c.T), 1, keepdim=True)[:, 0].prod(0), 2 * n)[:, :n]; one4 = torch.ones(1, 4); a = voice(one4); d = torch.tensor([[.2, -.1, .08, -.1]]); T = n // 160 + 1; y = exchange(a, G[:, :, None].expand(-1, -1, T), W[:, :, None].expand(-1, -1, T), d, narrow=1.); b = voice(torch.exp(d)); A, B = (torch.stft(q, 1024, 256, window=torch.hann_window(1024), return_complex=True).abs().pow(2).mean(2)[0, 10:320] for q in (y, b)); check("exchange() with the true resonances gives the exact sound", float((10 * torch.log10(A / B)).abs().max()) < 1.5, f"largest difference of the long-term spectrum {float((10 * torch.log10(A / B)).abs().max()):.2f} dB, 150-5000 Hz")
    Fe, We, ok, c = best(a); check("track() finds four known resonances within 5 % (a steady 120 Hz voice: it leans to the partials)", bool((torch.log(smooth(Fe, ok)[0, :, 50:150].median(1).values / G[0]).abs() < .05).all()), " ".join(f"{v:.0f}" for v in Fe[0, :, 50:150].median(1).values))

    # decisions
    f0 = rng.uniform(70, 280, 40000); p = sound.draw_versions(f0, rng); e = p["e"]; check("labels: s + .15 e1 + .25 e2 + .30 e3 + .30 e4, + .006 where pitch and tempo were remade", np.allclose(p["label"], p["s"] + e @ (.15, .25, .3, .3) + .006 * p["own"])); check("limits: F1 30 / 20 % under / over 150 Hz, F2 16, F3 and F4 14; final pitch 55-420 Hz where remade", (np.abs(e[f0 > 150, 0]) <= .2).all() and (np.abs(e) <= (.3, .16, .14, .14)).all() and p["f2"][p["own"]].min() >= 54.9 and p["f2"][p["own"]].max() <= 420.1)
    share = [float((p["source"] == k).mean()) for k in range(5)]; check("sources at their shares", np.allclose(share[1:], [q for _, q in sound.SOURCES], atol=.01), " ".join(f"{q:.3f}" for q in share)); own = p["own"]; check("the move and the final tempo, and the move and the final pitch, are not related where remade", max(abs(np.corrcoef(p["s"][own], (p["s"] + p["c"])[own])[0, 1]), abs(np.corrcoef(p["s"][own], np.log(p["f2"][own] / 1))[0, 1])) < .12, f"r {np.corrcoef(p['s'][own], (p['s'] + p['c'])[own])[0, 1]:+.3f} {np.corrcoef(p['s'][own], np.log(p['f2'][own]))[0, 1]:+.3f}")

    # the readers' places
    class R: share = np.array([.5, .5, 0.]); mean = np.array([[6., 7, 8, 8.2], [6.2, 7.1, 8.1, 8.3], [6, 7, 8, 8]]); __len__ = lambda s: 3
    q = Places(R(), "cpu"); r0 = q.R.clone(); i = torch.tensor([0, 1, 0, 1]); c = torch.zeros(4, dtype=torch.long); true = torch.tensor([.10, -.10])
    for _ in range(400): q.learn(i, c, true[i] - q.at(i, c), torch.full((4,), .01 ** 2), torch.tensor([True, True, True, False]), 1.)
    check("a reader's place goes to where its sounds read, whatever it started at", bool(((q.R[:2] + q.Rc[:2, 0]) - true).abs().max() < .03), f"start {r0[:2].tolist()} -> {(q.R[:2] + q.Rc[:2, 0]).tolist()}"); check("their mean stays 0, a reader kept out is not touched", abs(float(q.R[:2].mean())) < 1e-6 and float(q.R[2]) == float(r0[2]))
    q = Places(R(), "cpu"); r0 = q.R.clone(); true = r0[:2] * 1.7
    for k in range(50): q.learn(i[:2], torch.tensor([k % 5] * 2), true - q.R[:2] - q.Rc[:2, k % 5], torch.full((2,), .06 ** 2), torch.tensor([True, True]), 1.)
    check("50 appearances at a stated error of 6 % close at least four fifths of the way to where a reader reads", bool(((q.R[:2] - r0[:2]) / (true - r0[:2]) > .8).all()), " ".join(f"{v:.2f}" for v in (q.R[:2] - r0[:2]) / (true - r0[:2])))

    # round 4: balanced moves, the guard on the readers' constants, exactly known voices, pairs of the same passage
    f0 = np.repeat(np.exp(rng.normal(5.04, .354, 20000)).clip(60, 330), 2); same = np.zeros(40000, bool); same[1::2] = rng.random(20000) < .5; p = sound.draw_versions(f0, rng, light=2., balanced=True, bigger=1.5, same=same); own, k = p["own"], np.flatnonzero(same); end = p["s"] + p["c"]
    check("balanced moves: -.33 to .40, kept rows within .24; label with the new step's own shift", p["s"].min() >= -.33 and p["s"].max() <= .4 and np.abs(p["s"][~own]).max() <= .24 and np.allclose(p["label"], p["s"] + p["e"] @ (.15, .25, .3, .3) + sound.REMADE_NEW * own)); check("the same passage twice: same final tempo, both remade", np.allclose(end[k], end[k - 1]) and own[k].all() and own[k - 1].all())
    check("no version runs out of sound: longest need of input and of the buffer", (np.exp(np.where(own, end, p["s"])) * 160000 + own * 2048 * np.exp(p["s"]) + 64).max() < 1.25 * 160000 + sound.SPARE and np.exp(p["c"][own]).max() * 160000 + 2048 <= 1.75 * 160000 + 2112, f"{np.exp(np.where(own, end, p['s'])).max():.3f}, {np.exp(p['c'][own]).max():.3f} x the length")
    n = 400; lf = rng.normal(5., .3, n)
    class R: share = np.ones(n); sex = ["F" if j % 2 else "M" for j in range(n)]; f0 = np.exp(lf); mean = np.repeat((8 + rng.normal(0, .06, n))[:, None], 4, 1); __len__ = lambda s: n
    out = []
    for guarded in (False, True):
        q = Places(R(), "cpu", guarded, [.1, -.2]); i = torch.arange(n + 2); M = q.M.clone(); c = torch.zeros(n + 2, dtype=torch.long); wrong = torch.cat([torch.tensor(.1 * (lf - 5.), dtype=torch.float32), torch.full((2,), .05)])
        for _ in range(300): q.learn(i, c, M + wrong - q.at(i, c), torch.full((n + 2,), .03 ** 2), torch.ones(n + 2, dtype=torch.bool), 1.)
        out.append(q.leaning()); check(f"exactly known voices never move and share one constant (guard {guarded})", bool((q.R[n:] == M[n:]).all()) and abs(float(q.C) - .05) < .002, f"{float(q.C):.4f}")
    check("a network that reads pitch as size teaches it to the constants, the guard takes it off again", min(b for _, b in out[0]) > 4 and max(abs(b) for _, b in out[1]) < .01, f"{out[0][0][1]:+.1f} %, with the guard {out[1][0][1]:+.3f} % per 100 -> 230 Hz")
    o = torch.zeros(6, 3, 400); o[:, 0] = torch.tensor([.1, .2, 0., -.1, .1, 0.])[:, None] / .2; lab = torch.tensor([.3, .2, .5, .1, .1, .5]); check("pairs: right differences cost nothing, wrong ones do, whatever the places are", float(pair_loss(o, lab, 3)) < 1e-6 and float(pair_loss(o, lab * 0, 3)) > .1)
    print("all passed" if not bad else f"{bad} FAILED"); sys.exit(bool(bad))
