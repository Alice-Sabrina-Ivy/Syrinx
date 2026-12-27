"""baselines.py -- two published pitch trackers in the network's own output format, so that they go through the same decoder (decode.py).

  python -I baselines.py --sets=<dir of sets.py> --base=<dir> --do=x16                               16 kHz copies of all streams, <base>/x16/<id>.f32
  python -I baselines.py --sets=... --base=... --do=swiftf0 --model=<model.onnx>                     SwiftF0 0.3 (MIT)
  python -I baselines.py --sets=... --base=... --do=rmvpe --model=<rmv.py>                           RMVPE (Apache-2.0); the file gives a class RM(device), RM(x, raw=True) -> 360 values per 10 ms
  python -I baselines.py --sets=... --base=... --do=tune:<swiftf0 | rmvpe | small>                   chooses the decoder's constants as the plan allows, writes <base>/<name>/posts and choice.json

Scores per pitch are read at the 180 pitches and at the five moments of the network, straight lines between. The voice score is zero at the tracker's own recommended threshold
(SwiftF0: confidence .5; RMVPE: salience .03). Both trackers look at sound from after the moment, more than a live line may.
"""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from concurrent.futures import ThreadPoolExecutor
from scipy.signal import resample_poly
from common import SR, args, load, polite
from decode import BINS, HEADS, LOWEST, PER_OCTAVE, STEP

FLOOR = -25.0          # score of a pitch that the tracker does not know
AXIS = np.log2(LOWEST) + np.arange(BINS) / PER_OCTAVE
logit = lambda p: np.log(p / (1 - p))


def sound(r, base):
    """a stream's 16 kHz float32 copy"""
    f = f"{base}/x16/{r['id']}.f32"
    if os.path.exists(f): return np.fromfile(f, "<f4")
    x = np.fromfile(r["file"], "<f4", count=int(r["seconds"] * 48000)); y = resample_poly(x.astype(np.float32), 1, 3).astype("<f4"); os.makedirs(f"{base}/x16", exist_ok=True); y.tofile(f + ".part"); os.replace(f + ".part", f); return y


def as_network(score, bins, voice, hop, n):
    """score (frames, bins) at the pitches 2^bins Hz, voice (frames,), one frame per hop s -> (n, 5, 182)"""
    T = STEP * (np.arange(n) + 1); o = np.zeros((n, 5, BINS + 2), np.float32); j = np.clip(np.searchsorted(bins, AXIS), 1, len(bins) - 1); u = (AXIS - bins[j - 1]) / (bins[j] - bins[j - 1]); out = (AXIS < bins[0] - 1 / 72) | (AXIS > bins[-1] + 1 / 72); u = np.clip(u, 0, 1); S = score[:, j - 1] * (1 - u) + score[:, j] * u; S[:, out] = FLOOR
    for h, a in enumerate(HEADS): q = np.clip((T - a) / hop, 0, len(S) - 1); i = np.minimum(q.astype(int), len(S) - 2); w = (q - i)[:, None]; o[:, h, :BINS] = S[i] * (1 - w) + S[i + 1] * w; o[:, h, BINS] = voice[i] * (1 - w[:, 0]) + voice[i + 1] * w[:, 0]
    return o.astype(np.float16)


def swiftf0(model):
    import onnx, onnxruntime as ort
    m = onnx.load(model); m.graph.output.extend([onnx.helper.make_empty_tensor_value_info(k) for k in ("v429", "v437")]); q = ort.SessionOptions(); q.intra_op_num_threads = 2; s = ort.InferenceSession(m.SerializeToString(), q); hz = next(onnx.numpy_helper.to_array(i) for i in m.graph.initializer if i.name == "v438").ravel().astype(float)
    def run(x, n):
        z = x / (np.abs(x).max() + 1e-9) * .5; a, v = s.run(["v429", "v437"], dict(audio=z[None], fmin=np.asarray(46.875, np.float32), fmax=np.asarray(2000, np.float32))); a, v = a[0], v.ravel(); a = a if a.shape[-1] == len(hz) else a.T; a = a - a.max(1, keepdims=True); q = x[:len(x) // 256 * 256].reshape(-1, 256)[:len(v)]
        v[:len(q)][np.abs(q).max(1) < 1e-3] = -12                                                       # its own rule for digital silence, where it answers with random pitches
        return as_network(np.maximum(a, FLOOR), np.log2(hz), v, .016, n)                                # a frame is voiced from confidence .5 on
    return run


def rmvpe(model):
    import torch; sys.path.append(os.path.dirname(os.path.abspath(model))); m = load(model).RM("cuda" if torch.cuda.is_available() else "cpu"); c = np.log2(10) + (20 * np.arange(360) + 1997.3794084376191) / 1200; d = next(m.m.parameters()).device
    def run(x, n):
        L, P = 60 * SR, SR; o = []                                                    # pieces of a minute with a second on both sides
        for a in range(0, len(x), L): b0 = max(0, a - P); h = m(torch.tensor(x[None, b0:a + L + P], device=d), raw=True)[0].float().cpu().numpy(); k = (a - b0) // 160; o.append(h[k:k + (L // 160 if a + L < len(x) else len(h))])
        h = np.concatenate(o); s = np.log(np.maximum(h, 1e-6)); v = np.clip(h[:, (c > np.log2(30)) & (c < np.log2(900))].max(1), 1e-6, 1 - 1e-6); return as_network(np.maximum(s - s.max(1, keepdims=True), FLOOR), c, logit(v) - logit(.03), .01, n)
    return run


if __name__ == "__main__":
    a = args(); polite(2); J = json.load(open(a["sets"] + "/dev.json")); do = a["do"]; t = time.time()
    if do == "x16":
        with ThreadPoolExecutor(2) as ex: n = sum(ex.map(lambda r: len(sound(r, a["base"])), J))
        print("x16", len(J), "streams", round(n / SR / 60), "min", round(time.time() - t), "s")
    elif do.startswith("tune:"):
        import bench as BE, guards as G
        k = do[5:]; B = BE.Bench(a["sets"], a["base"]); d = f"{a['base']}/{k}"; get = BE.folder_scores(d); w = G.collect(B.streams, BE.worker(2)); c = BE.tune(B.streams, get, B.truths, lambda q: G.broken(B.streams, q, w)); P = BE.decode_all(B.streams, get, [c])[0]; os.makedirs(d + "/posts", exist_ok=True)
        [np.save(f"{d}/posts/{i}.npy", v) for i, v in P.items() if v is not None]; json.dump(dict(decoder=c.name), open(d + "/choice.json", "w")); print(k, "decoder", c.name, round(time.time() - t), "s")
    else:
        f = dict(swiftf0=swiftf0, rmvpe=rmvpe)[do](a["model"]); d = f"{a['base']}/{do}/post"; os.makedirs(d, exist_ok=True); m = 0
        for r in J:
            if os.path.exists(f"{d}/{r['id']}.npy"): continue
            x = sound(r, a["base"]); np.save(f"{d}/{r['id']}.npy", f(x, len(x) // 400)); m += len(x)
        print(do, round(m / SR / 60), "min of sound in", round(time.time() - t), "s")
