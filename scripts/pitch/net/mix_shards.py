"""mix_shards.py -- training folders out of gen.py's shards, by hard links: no sound is stored twice, no shard is changed. Amendment 12 of the plan, section 4.
  python -I mix_shards.py --weigh=<dir> --out=<dir> [--full=-9 --none=-15 --hold=.3]      the families of even.py come with doubled voice at full weight and its audibility (`aud`): here the pitch weight gets its ramp, 1 from --full dB on, 0 from --none dB down.
                                                                                --hold (amendment 16): it stays 1 down to -22 dB for as many seconds after the second pulses were last clear (-6 dB and more, same voiced piece): the folds still close there, and what was heard just before tells it
  python -I mix_shards.py --parts=<dir>:<n>,<dir>:<n>,.. --out=<dir>            n shards of each folder, evenly over all it has, under new names
  python -I mix_shards.py --first=<mix> --out=<dir> [--keep=-12 --drop=-4]      amendment 13: made doubled voice counts less where the first partial of its slow rate is as strong as in voice with one pulse a cycle (real strongly doubled voice does not have that): the pitch
                                                                                weight times 1 up to --keep dB against the second partial, falling to 0 at --drop dB. Recorded voice, triple cycles and the shards of the final run keep their weights"""
import glob, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from common import args


def held(aud, on, hold, clear=-6.0, floor=-22.0):
    """(B, T): doubled moments at floor dB and more, at most `hold` s after a clear one of the same doubled piece"""
    ok = np.zeros(aud.shape, bool); left = np.zeros(len(aud), int)
    for t in range(aud.shape[1]): left = np.where(on[:, t] & (aud[:, t] >= clear), round(hold * 100), np.where(on[:, t] & (aud[:, t] >= floor), left - 1, 0)); ok[:, t] = left > 0
    return ok


def weigh(d, out, full, none, hold=0.0):
    P = sorted(glob.glob(d + "/*.lab.npz")); os.makedirs(out, exist_ok=True)
    for p in P:
        q = f"{out}/{os.path.basename(p)}"; w = q[:-8] + ".wav.npy"
        if os.path.exists(q): continue
        z = dict(np.load(p)); w8 = np.clip((z["aud"].astype(float) - none) / (full - none), 0, 1); two = z["kind"] == 2; single = np.array([m.get("type") != "triple" for m in json.loads(str(z["meta"]))])[:, None]
        if hold: w8 = np.maximum(w8, held(z["aud"].astype(float), two & single, hold))
        z["wp"] = np.where(two, z["wp"] * w8, z["wp"]).astype(np.float16)
        if not os.path.exists(w): os.link(p[:-8] + ".wav.npy", w)
        np.savez(q[:-4] + ".tmp.npz", **z); os.replace(q[:-4] + ".tmp.npz", q)
    print(f"{out}: {len(P)} shards, doubled voice weighs 1 from {full:g} dB on and 0 from {none:g} dB down" + (f", and 1 for {hold:g} s after clear doubling" if hold else ""))


def mix(parts, out):
    os.makedirs(out, exist_ok=True); n = 0; assert not os.listdir(out), f"{out} is not empty"
    for q in parts.split(","):
        d, k = q.rsplit(":", 1); P = sorted(glob.glob(d + "/*.lab.npz")); k = int(k); assert len(P) >= k, f"{d} has {len(P)} shards, not {k}"; print(f"  {n:5d} on: {k} of {len(P)} from {d}")
        for i in np.round(np.linspace(0, len(P) - 1, k)).astype(int):
            for e in (".wav.npy", ".lab.npz"): os.link(P[i][:-8] + e, f"{out}/{n:05d}{e}")
            n += 1
    print(f"{out}: {n} shards, {n * 32} clips, {n * 32 * 8 / 3600:.1f} hours")


def partials(w, slow, win=1600):
    """w (B, N) sound, slow (B, 801) Hz every 10 ms, 0 = none, both on the card -> level of the first partial of `slow` against the second, dB (B, 801): each partial is turned to 0 Hz along the rate and smoothed over 100 ms (Hann)"""
    import torch, torch.nn.functional as F
    N, T = w.shape[1], slow.shape[1]; at = lambda v, **k: F.interpolate(v[:, None].float(), size=N + 1, **k)[:, 0, :N]; on = at(slow > 0, mode="linear", align_corners=True); f = torch.where(on >= .999, at(slow, mode="linear", align_corners=True), at(slow, mode="nearest"))
    ph = 2 * np.pi * torch.cumsum(f.double(), 1) / 16000; h = torch.fft.fft(torch.hann_window(win, device=w.device), N + win); P = []
    for k in (1, 2): z = torch.polar(w.float(), torch.remainder(-k * ph, 2 * np.pi).float()); P.append((torch.fft.ifft(torch.fft.fft(z, N + win) * h)[:, win // 2:win // 2 + N].abs() ** 2)[:, ::160] + 1e-12)
    q = 10 * torch.log10(P[0] / P[1]); return F.pad(q, (0, T - q.shape[1]), mode="replicate") if q.shape[1] < T else q[:, :T]


def first(d, out, keep, drop):
    import torch; from scipy.ndimage import uniform_filter1d; from common import gpu, polite; polite(below=True); torch.set_num_threads(2); torch.cuda.set_per_process_memory_fraction(3 / gpu()[1]); os.makedirs(out, exist_ok=True); before = after = n = 0
    for p in sorted(glob.glob(d + "/*.lab.npz")):
        b = os.path.basename(p)[:-8]; q = f"{out}/{b}.lab.npz"; w = f"{out}/{b}.wav.npy"
        if not os.path.exists(w): os.link(p[:-8] + ".wav.npy", w)
        if os.path.exists(q): continue
        z = dict(np.load(p)); made = np.array([m.get("type") in ("twin", "notes") for m in json.loads(str(z["meta"]))])[:, None] & (z["kind"] == 2) & (z["wp"] > 0)
        if not made.any(): os.link(p, q); continue
        c = np.where(z["cycle"] > 5, z["cycle"], 0); a = partials(torch.from_numpy(np.load(p[:-8] + ".wav.npy").astype(np.float32) / 32768).cuda(), torch.from_numpy(np.where(z["kind"] == 2, c / 2, c)).cuda()).cpu().numpy(); r = np.clip((drop - uniform_filter1d(np.clip(a, -40, 20), 9, axis=1)) / (drop - keep), 0, 1)
        before += z["wp"][made].astype(float).sum(); z["wp"] = np.where(made, z["wp"] * r, z["wp"]).astype(np.float16); after += z["wp"][made].astype(float).sum(); n += 1; np.savez(q[:-4] + ".tmp.npz", **z); os.replace(q[:-4] + ".tmp.npz", q)
    print(f"{out}: {n} shards changed, {100 * after / max(before, 1):.1f} % of the weight of made doubled voice is left")


if __name__ == "__main__":
    a = args()
    if "first" in a: first(a["first"], a["out"], float(a.get("keep", -12)), float(a.get("drop", -4))); sys.exit()
    weigh(a["weigh"], a["out"], float(a.get("full", -9)), float(a.get("none", -15)), float(a.get("hold", 0))) if "weigh" in a else mix(a["parts"], a["out"])
