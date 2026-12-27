"""common.py -- arguments, file format and small helpers of the resonance bench.

A set = <bench>/<set>.json (rows), <set>.i16 (int16, 16 kHz, rows one after the other), and one entry per 20 ms step in
<set>.voice.u8 (1 = the undamaged recording has a voice within the last 0.2 s: which moments are SCORED), <set>.f0.f16 (its pitch, 0 = none),
<set>.app.u8 / <set>.app0.u8 (what the app lets the line USE: gate.mjs; live and background sets only).
Step t covers the sound up to sample (t + 1) * 320.
"""
import json, os, sys
import numpy as np

SR, HOP = 16000, 320
WEIGHTS = (0.15, 0.25, 0.30, 0.30)
GROUPS = dict(everyday=("clean", "room", "thin"), voice=("tilt", "breathy", "creak"), damage=("webcam", "rnnoise", "webrtc", "codec"), light=("light12", "light6", "light0"))
CONDS = sum(GROUPS.values(), ()) + ("light-6",)
GROUP_OF = {c: g for g, cs in GROUPS.items() for c in cs}
SEEN = ("codec",)      # damage kinds of the live set that a network of this study may have been trained on


def args(**defaults):
    a = dict(defaults)
    for q in sys.argv[1:]:
        k, _, v = q[2:].partition("=")
        a[k.replace("-", "_")] = v if v else "1"
    return a


def idle():
    """idle priority: the PC is in use while this runs"""
    if os.name == "nt":
        import ctypes
        k = ctypes.windll.kernel32
        k.GetCurrentProcess.restype = ctypes.c_void_p
        k.SetPriorityClass(ctypes.c_void_p(k.GetCurrentProcess()), 0x40)


class Set:
    """a finished set on disk"""

    def __init__(self, bench, name):
        self.name, self.rows = name, json.load(open(f"{bench}/{name}.json"))
        self.n = np.array([r["n"] for r in self.rows])
        self.T = self.n // HOP
        self.g0 = np.r_[0, np.cumsum(self.T)]
        self.base = f"{bench}/{name}"
        self.audio = np.memmap(self.base + ".i16", np.int16, "r")
        self.voice = np.fromfile(self.base + ".voice.u8", np.uint8)
        self.f0 = np.fromfile(self.base + ".f0.f16", np.float16).astype(np.float32)

    def gate(self, kind):
        """kind: clean | app (the clean one where the detector was not run, as the plan has it for the smaller sets) | app0 | open (everything counts)"""
        if kind == "open":
            return np.ones_like(self.voice)
        return self.voice if kind == "clean" or (kind == "app" and not self.has_gate("app")) else np.fromfile(f"{self.base}.{kind}.u8", np.uint8)

    def has_gate(self, kind):
        return os.path.exists(f"{self.base}.{kind}.u8")

    def x(self, i):
        return self.audio[self.rows[i]["start"]:self.rows[i]["start"] + self.rows[i]["n"]]

    def pad(self, flat, idx, fill=0.0):
        """flat (..., steps) -> (len(idx), ..., Tmax)"""
        T = int(self.T[idx].max())
        out = np.full((len(idx),) + flat.shape[:-1] + (T,), fill, np.float64)
        for k, i in enumerate(idx):
            out[k, ..., :self.T[i]] = flat[..., self.g0[i]:self.g0[i] + self.T[i]]
        return out


def truth(row, T):
    """the known change in percent at every step"""
    y = np.zeros(T)
    for t, p in row["steps"] or [[0, 0]]:
        y[int(round(t / 0.02)):] = p
    return y


def since_change(row, T, first=1.0):
    """seconds since the last change; the start of the stream counts as a change `first` seconds late"""
    t = (np.arange(T) + 1) * 0.02
    y = t - 0.0 + 0.0 * first
    for a, _ in (row["steps"] or [])[1:]:
        y = np.where(t > a, t - a, y)
    return y


def auc(f, m):
    f, m = np.asarray(f)[:, None], np.asarray(m)[None]
    return float(np.mean((f > m) + 0.5 * (f == m)))


def rank_corr(a, b):
    rk = lambda z: np.argsort(np.argsort(np.asarray(z))).astype(float)
    return float(np.corrcoef(rk(a), rk(b))[0, 1])
