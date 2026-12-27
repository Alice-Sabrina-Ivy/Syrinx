"""export.py -- a trained network for the browser's kernel, with everything a port has to match.
  python -I export.py --ckpt=<pt> --audio=<list.json or a.wav,b.wav,c.wav> --out=<dir>/<name>
Writes
  <name>.bin    the averaged weights, 32-bit floats, little-endian, in state_dict order (the order the kernel reads)
  <name>.json   shape (channels, rows, side inputs, stem, width, dilations, heads, other outputs), every tensor's name and size in that order, sha256, number of weights
  <name>.features.npz   every constant of the features (features.tables())
  <name>.vec.npz        up to three public recordings of 10 s: x16 (n, 160000), X (n, 400, 180, 44), ex (n, 400, 60), scores (n, 400, 906) and, when decode.py is there, its posts
A port passes when its features are within 1e-3, its scores within .03 and its posts the same within 1 cent.

Stream below is the features once more, one step of 400 samples at a time with nothing but numpy and short memories, as a live version has to do it. The export stops if it differs from features.py."""
import hashlib, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, torch
from common import *
from features import CH, EX, FINE, K, WIN, features, tables
from net import HEADS, read

SECONDS, SAME = 10, 1e-3


class Stream:
    def __init__(s):
        s.t = tables(); s.x = np.zeros(400 + 62); s.b = np.zeros(1024 + 62); s.a = np.zeros(200 + 30); s.e = np.zeros(640); s.q = np.zeros((4, 20 + 200)); s.log = np.full((4, 40), np.log(1e-12)); s.peak = None; s.last = -120.0

    def corr(s, p, k):
        r = np.fft.irfft(p, WIN[k][1])[:280]; r = r / (r[0] + 1e-12) * s.t["r" + k][:280]
        if k == "S": r[129:] = 0
        return np.clip(((r[s.t["at"]] * s.t["aw"]).sum(-1).max(-1) + .4) / 1.6, 0, 1)

    def step(s, x):
        """400 samples at 16 kHz -> (180, 44), (60,), the 80 ms spectrum (513,)"""
        t = s.t; mean = lambda v, k: np.array([v[max(0, i - k // 2):i + k // 2 + 1].mean() for i in range(len(v))]); fir = lambda v, h: np.convolve(v, h, "valid"); db = lambda v: 10 * np.log10(v + 1e-12); cut = lambda v: np.clip(v, 0, 1)
        s.x = np.r_[s.x[400:], x]; low = fir(s.x[-446:], t["lp"]); high = s.x[-423:-23] - low; s.b = np.r_[s.b[200:], low[1::2]]      # b: 8 kHz, 1,024 samples and 62 before them
        s.a = np.r_[s.a[200:], np.abs(fir(s.b[-262:], t["bp"]))]; s.e = np.r_[s.e[200:], fir(s.a, t["env"])]; P = {}
        for k, (n, m) in WIN.items(): v = (s.e if k == "E" else s.b)[-n:]; P[k] = np.abs(np.fft.rfft((v - v.mean()) * t["w" + k], m)) ** 2
        A = {k: np.sqrt(P[k]) for k in "LS"}; w = A["L"] / (mean(A["L"], 155) + 1e-9) ** .7 * t["bL"]; R = [s.corr(P["M"] * t["cM"], "M"), s.corr(w ** 2 * t["cL"], "L"), s.corr(P["S"] * t["cM"], "S"), s.corr(P["E"] * t["cM"], "E")]; C = []
        for k in "LS": L = np.log(t["g" + k] @ A[k] + 1e-3 * A[k].max() + 1e-6); C += list(np.r_[cut((L - mean(L, 37)) / 6 + .5), .5][t["h"]])
        for r in R: C += list(np.r_[r, .25][t["o"]])
        i = np.arange(K) / (K - 1); X = np.stack(C + [i, i ** 2], 1); ms = 2 / (1024 * (t["wS"] ** 2).sum()); lev = db(P["S"].sum() * ms); s.peak = lev if s.peak is None else max(s.peak - 3 * .025, lev); band = db(t["e"] @ P["S"] * ms)
        G = np.r_[cut((band - s.peak) / 60 + 1), cut((lev - s.peak) / 60 + 1), cut(lev / 100 + 1), cut((lev - s.last) / 40 + .5), cut(s.peak / 100 + 1), R[0].max(), R[2].max(), R[3].max(), (x == 0).mean(), cut((db((high ** 2).mean()) - db((low ** 2).mean())) / 60 + 1), 0, 0, 0]; s.last = lev; F = []
        for b in range(4):
            s.q[b] = np.r_[s.q[b][200:], fir(s.b[-262:], t["fine"][b]) ** 2]; v = np.array([(s.q[b][20 * j:20 * j + 40] * t["hann5"]).sum() for j in range(10)]); s.log[b] = np.r_[s.log[b][10:], np.log(v + 1e-6 * 10 ** (s.peak / 10) + 1e-12)]; F.append(cut((s.log[b][-10:] - s.log[b].mean()) / 6 + .5))
        return X, np.r_[G, np.concatenate(F)], P["M"]


def sounds(a):
    from scipy.signal import resample_poly
    if a.endswith(".json"): xs = [resample_poly(np.fromfile(r["file"], "<f4", count=48000 * SECONDS), 1, 3) for r in json.load(open(a))[:3]]
    else:
        from scipy.io import wavfile; xs = []
        for p in a.split(",")[:3]: sr, x = wavfile.read(p); xs.append(resample_poly(x.astype(np.float64) / 32768, SR, sr))
    return np.stack([np.pad(x[:SR * SECONDS], (0, max(0, SR * SECONDS - len(x)))) for x in xs]).astype(np.float32)


def main():
    a = args(); torch.set_num_threads(2); o = a["out"]; os.makedirs(os.path.dirname(os.path.abspath(o)), exist_ok=True); m, z = read(a["ckpt"], "cpu"); W = m.state_dict(); raw = np.concatenate([v.numpy().astype("<f4").ravel() for v in W.values()]); raw.tofile(o + ".bin"); c = z["cfg"]
    json.dump(dict(shape=dict(channels=CH, rows=K, side=EX, stem=c["ch"], stem_steps=3, d=c["d"], dil=c["dil"], heads=len(HEADS), other=len(HEADS) + 1), heads_ms=HEADS, step=int(z["it"]), weights=len(raw), sha256=hashlib.sha256(raw.tobytes()).hexdigest(), tensors=[[k, list(v.shape)] for k, v in W.items()]), open(o + ".json", "w"), indent=1); np.savez_compressed(o + ".features.npz", **tables())
    x = sounds(a["audio"])
    with torch.no_grad(): X, e, pm = features(torch.from_numpy(x)); y = m(X, e)
    X, e = X.permute(0, 3, 2, 1).numpy(), e.transpose(1, 2).numpy(); y = y.transpose(1, 2).numpy(); worst = [0, 0, 0]
    for i in range(len(x)):       # one step at a time, as live
        s = Stream()
        for k in range(int(a.get("steps", X.shape[1]))): u, v, p = s.step(x[i, 400 * k:400 * (k + 1)].astype(np.float64)); worst = [max(worst[0], np.abs(u - X[i, k]).max()), max(worst[1], np.abs(v - e[i, k]).max()), max(worst[2], np.abs(p / max(p.sum(), 1e-12) - pm[i, k].numpy()).max())]
    print(f"features one step at a time against the batch, largest difference: map {worst[0]:.2e}, side inputs {worst[1]:.2e}, spectrum {worst[2]:.2e}"); out = dict(x16=x, X=X, ex=e, scores=y)
    try:
        import decode as D; S = [np.concatenate([q[:, :900].reshape(-1, 5, 180), q[:, 900:905, None], np.repeat(q[:, 905:, None], 5, 1)], 2).astype(np.float32) for q in y]; out["posts"] = np.stack([D.decode(S[i], pm[i].numpy(), D.Config()) for i in range(len(x))])
    except Exception as q: print("no posts:", repr(q)[:200])
    np.savez_compressed(o + ".vec.npz", **out); print(f"{o}.bin: {len(raw):,} weights of step {z['it']}")
    if max(worst[:2]) > SAME: sys.exit("the step-by-step features differ")


if __name__ == "__main__": main()
