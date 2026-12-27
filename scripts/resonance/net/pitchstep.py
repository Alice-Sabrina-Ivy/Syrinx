"""pitchstep.py -- the pitch and tempo step of the training sound without a trace of the old pitch (measurements/resonance-net-prereg-2026-12-21.md, round 4).

sound.remake() takes the envelope of a sound by linear prediction (order 16-22). With few partials that envelope follows the partials themselves: a bump at the old pitch, a dip beside it. It is put back over the new pitch, so every remade row still
showed the pitch the voice had BEFORE, which goes with the reader and with the size move, and the networks learned to read it as size. Here the envelope is smoothed over exactly one period of the old pitch, the way CheapTrick does it (Morise 2015;
written from the paper, no code taken over), on the card. Everything else is as in remake().

  y = remake(x, r, c, N)          as sound.remake
  python -I pitchstep.py --physical=<physical.py's folder> --ckpts=<dir> --nets=N3,T2 [--consts=<bench raw dir>] [--steps=old,new]
        the test: physical voices of one tract at 100-230 Hz, (1) as they are, (2) all remade to 150 Hz: only the old pitch differs, (3) each remade up and down by .45 in ln: only the final pitch differs. Leak in percent per 100 -> 230 Hz
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, torch
import torch.nn.functional as F_
import sound
from sound import Pieces, SR, resample, stretch


def pitch(X, lo=45., hi=460.):
    """pitch in Hz of every short-time spectrum (B, K, T) of Pieces, by autocorrelation; holes filled with the row's median, then smoothed. (B, T)"""
    B, K, T = X.shape; dev = X.device; n = 2 * (K - 1); f = torch.arange(K, device=dev) * SR / n
    w = torch.hann_window(n, device=dev); rw = torch.fft.irfft(torch.fft.rfft(w, 2 * n).abs() ** 2)[:n // 2 + 1]
    P = X.abs() ** 2 * (1 / (1 + (f / 1500.) ** 4))[None, :, None]; r = torch.fft.irfft(P, n, dim=1)[:, :n // 2 + 1]
    r = r / r[:, :1].clamp(min=1e-12) / (rw / rw[0]).clamp(min=.05)[None, :, None]                                          # the window's own autocorrelation taken out; good to lags of about 20 ms
    a, b = int(SR / hi), int(SR / lo); q = r[:, a - 1:b + 2]; lag = torch.arange(a, b + 1, device=dev)
    peak = (q[:, 1:-1] >= q[:, :-2]) & (q[:, 1:-1] >= q[:, 2:]); s = torch.where(peak, q[:, 1:-1] - .035 * torch.log2(lag / a)[None, :, None], torch.full_like(q[:, 1:-1], -1.))
    v, i = s.max(1); g = torch.gather(q, 1, torch.stack([i, i + 1, i + 2], 1)); d = ((g[:, 0] - g[:, 2]) / (2 * (g[:, 0] - 2 * g[:, 1] + g[:, 2])).clamp(max=-1e-6)).clamp(-.5, .5)
    loud = X.abs().pow(2).sum(1); ok = (v > .45) & (loud > loud.median(1, keepdim=True).values * .02); lf = torch.log(SR / (lag[i] + d))
    mid = torch.stack([(lf[k][ok[k]].median() if ok[k].any() else lf.new_tensor(math.log(150.))) for k in range(B)])[:, None]; keep = ok & ((lf - mid).abs() < .75); lf = torch.where(keep, lf, mid.expand_as(lf)); W = keep.float() + 1e-3
    med = F_.pad(lf[:, None], (2, 2), mode="replicate")[:, 0].unfold(1, 5, 1).median(2).values; k = torch.hann_window(9, device=dev)[1:-1][None, None]
    return torch.exp(F_.conv1d((med * W)[:, None], k, padding=3)[:, 0] / F_.conv1d(W[:, None], k, padding=3)[:, 0])


def smooth_envelope(x, f0, T, n=1024, hop=256):
    """ln amplitude envelope (B, K, T) without the partials of the pitch f0 (B, T): a Hann window of three periods, power averaged over 2/3 f0, then the ripple of one period taken out of the cepstrum.
    Below f0, where a voice has nothing, the spectrum is mirrored"""
    B, N = x.shape; dev = x.device; K = n // 2 + 1; df = SR / n; f = torch.arange(K, device=dev) * df; t = (torch.arange(n, device=dev) - n // 2) / SR; h = 1.5 / f0[:, :, None]
    fr = F_.pad(x, (n // 2, n // 2)).unfold(1, n, hop)[:, :T]; w = torch.where(t.abs() < h, .5 + .5 * torch.cos(math.pi * t / h), torch.zeros_like(fr)); w = w / w.pow(2).sum(2, keepdim=True).sqrt()
    y = fr * w; y = y - w * (y.sum(2, keepdim=True) / w.sum(2, keepdim=True)); P = torch.fft.rfft(y, n).abs() ** 2
    m = ((f0[:, :, None] - f) / df).clamp(min=0); i = m.long().clamp(max=K - 2); a = m - i; P = P + (torch.gather(P, 2, i) * (1 - a) + torch.gather(P, 2, i + 1) * a) * (f < f0[:, :, None])
    full = torch.cat([P[:, :, 1:].flip(2), P, P[:, :, :-1].flip(2)[:, :, :K - 1]], 2); C = F_.pad(torch.cumsum(full.double(), 2), (1, 0)); z = K - 1 + torch.arange(K, device=dev)

    def at(p): p = p.clamp(0, full.shape[2] - .001); i = p.long(); a = p - i; return torch.gather(C, 2, i) * (1 - a) + torch.gather(C, 2, (i + 1).clamp(max=C.shape[2] - 1)) * a
    half = f0[:, :, None] / 3 / df; S = ((at(z + .5 + half) - at(z + .5 - half)) / (2 * half)).float().clamp(min=1e-10); c = torch.fft.irfft(.5 * torch.log(S), n)
    q = torch.arange(n, device=dev); u = f0[:, :, None] * torch.minimum(q, n - q) / SR; return torch.fft.rfft(c * torch.sinc(u) * (1.18 - .18 * torch.cos(2 * math.pi * u)), n).real.transpose(1, 2).clamp(min=-11)


def remake(x, r, c, N):
    """sound.remake() with this envelope: pitch times r, tempo times c, formants kept. x (B, >= N max(c) + 2048) -> (B, N)"""
    dev = x.device; P = Pieces(dev); n, hop = P.n, P.hop; X = P.to(x); E = smooth_envelope(x, pitch(X), X.shape[2]); B, K, T0 = X.shape; L = int(2.4 * N) // hop * hop
    src = P.back(stretch(P.to(P.back(X * torch.exp(-E), x.shape[1])), c / r, L // hop + 1, n, hop), L); src = resample(src, r, N); Y = P.to(src); T = Y.shape[2]
    fc = (7400 * r).clamp(max=7400.)[:, None]; t = torch.arange(N, device=dev)[None] / SR; up = P.to(2 * src * torch.cos(2 * math.pi * .6 * fc * t)); m = (torch.sigmoid((P.f[None] - fc) / 40.) * (r < .85)[:, None])[:, :, None]; Y = Y * (1 - m) + up * m
    t = (torch.arange(T, device=dev)[None] * c[:, None]).clamp(max=T0 - 1.001); i = t.long(); a = (t - i)[:, None]; i = i[:, None].expand(-1, K, -1); return P.back(Y * torch.exp(torch.gather(E, 2, i) * (1 - a) + torch.gather(E, 2, i + 1) * a), N)


def test():
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "net-bench"))
    import json, tempfile, common, run as RUN, line as LN
    A = common.args(nets="N3,T2", steps="old,new"); common.idle(); torch.set_num_threads(2); S_ = common.Set(A["physical"], "physical-dev"); c = math.log(2.3); E = [r["extra"] for r in S_.rows]
    V = [i for i, e in enumerate(E) if e["p"] == 0 and not e["vowel"] and 100 <= e["f0"] <= 230 and e["breath"] == "plain"]; X = [np.asarray(S_.x(i), np.float32) / 32767 for i in V]; nz = lambda y: y * .05 / (np.sqrt(np.mean(np.square(y, dtype=float))) + 1e-9)

    def made(f, x, r): z = torch.from_numpy(np.concatenate([x, x[:len(x) // 2 + 4096]])).cuda()[None]; return nz(f(z, torch.tensor([r]).float().cuda(), torch.ones(1).cuda(), len(x))[0].cpu().numpy())
    print("percent per 100 -> 230 Hz, women / men, medians over bodies: true pitch change | only the old pitch differs (all remade to 150 Hz) | only the final pitch differs")
    for name in A["steps"].split(","):
        f = dict(old=sound.remake, new=remake)[name]
        with torch.no_grad(): W = X + [made(f, x, 150 / E[i]["f0"]) for i, x in zip(V, X)] + [made(f, x, math.exp(q)) for q in (.45, -.45) for x in X]
        with tempfile.TemporaryDirectory(dir=A["physical"]) as d:
            g = [len(x) // common.HOP * common.HOP for x in W]; at = np.r_[0, np.cumsum(g)]; np.concatenate([np.round(np.clip(x[:n], -1, 1) * 32767).astype("<i2") for x, n in zip(W, g)]).tofile(d + "/t.i16"); n4 = len(V)
            np.concatenate([S_.voice[S_.g0[i]:S_.g0[i] + S_.T[i]] for _ in range(4) for i in V]).tofile(d + "/t.voice.u8"); np.zeros(at[-1] // common.HOP, np.float16).tofile(d + "/t.f0.f16")
            json.dump([dict(S_.rows[V[k % n4]], id=str(k), set="t", start=int(at[k]), n=g[k], gstart=int(at[k] // common.HOP)) for k in range(len(W))], open(d + "/t.json", "w")); LN._sets.pop((d, "t"), None); s = LN.the_set(d, "t")
            for net in A["nets"].split(","):
                RUN.save(d, net, "t", RUN.run_set(RUN.load(f"{A['ckpts']}/{net}.pt"), s, seconds=160)); q = f"{A.get('consts', '')}/{net}/const.json"; y = LN.Line(d, d, net, const=json.load(open(q)) if os.path.exists(q) else None).level("t", 1.).reshape(4, n4); o = f"{name:4s}{net:4s}"
                for mk in ("chimera", "tlm", "tube"):
                    R = {x: [] for x in "FM"}
                    for b in dict.fromkeys(E[i]["body"] for i in V if E[i]["maker"] == mk):
                        k = [j for j, i in enumerate(V) if E[i]["maker"] == mk and E[i]["body"] == b]; lf = np.log([E[V[j]]["f0"] for j in k]); R[E[V[k[0]]]["sex"]].append((np.polyfit(lf, y[0, k], 1)[0] * c, np.polyfit(lf, y[1, k], 1)[0] * c, np.mean(y[2, k] - y[3, k]) / .9 * c))
                    if R["F"]: q = {x: np.median(np.array(v), 0) for x, v in R.items()}; o += f" | {mk} " + ", ".join(f"{q['F'][j]:+.1f} / {q['M'][j]:+.1f}" for j in range(3))
                print(o, flush=True); s._mm = None
            LN._sets.pop((d, "t"), None); del s; import gc; gc.collect()


if __name__ == "__main__": test()
