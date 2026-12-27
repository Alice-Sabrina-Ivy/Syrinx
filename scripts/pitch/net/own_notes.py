"""own_notes.py -- held ordinary notes out of a reader's own voice (amendment 16): the counter-example to doubled voice that gen.py's held notes (one still vocal tract, pulses that are all alike) are not.
  python -I own_notes.py --root=<S> --pack=<pack2> --labels=<lab3> --loader=<loader.py> --out=<dir> [--minutes=240 --seed=1610 --first=0]
A short steady piece of LibriSpeech (CC BY 4.0; only readers who are trained on) is drawn out to .8-4 s and moved to a melody by pitch-synchronous overlap-add (Praat): every cycle stays a cycle the reader made, with what changes from one
to the next. A third of the notes leap by an octave every .3-1.5 s. Pieces whose neighbouring cycles are not alike are left out: that would be doubled voice under the name of ordinary.
Nothing here comes from the makers of the test cells (even_sets*.py) or from their tables. Written like speech with a laryngograph (list.json, 48 kHz float32, .cycle/.irr/.kind.npy per 10 ms), so that gen.py --only=real --real=<list> takes it as it is."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, parselmouth
from parselmouth.praat import call
from scipy.signal import resample_poly
from common import SR, args, load, polite

LOW = dict(M=(85, 185), F=(160, 350))               # where a note may lie (Hz)
lu = lambda r, a, b: float(np.exp(r.uniform(np.log(a), np.log(b))))


def alike(x, f):
    """how alike neighbouring cycles are: correlation at a lag of one cycle, the best within 3 %"""
    L = [int(round(SR / f * q)) for q in np.linspace(.97, 1.03, 7)]; m = len(x) - max(L); return max(float((x[:m] * x[l:l + m]).sum() / np.sqrt((x[:m] ** 2).sum() * (x[l:l + m] ** 2).sum() + 1e-12)) for l in L)


def pieces(f, v, lo=12, hi=45):
    """stretches of 120 to 450 ms with a known pitch that moves by less than 2 semitones"""
    o, i, ok = [], 0, (f > 0) & (v > 0)
    while i < len(f) - lo:
        if not ok[i:i + lo].all(): i += 1 + int(np.flatnonzero(~ok[i:i + lo])[-1]); continue
        j = i + lo
        while j < min(len(f), i + hi) and ok[j] and f[i:j + 1].max() < 2 ** (2 / 12) * f[i:j + 1].min(): j += 1
        if f[i:j].max() < 2 ** (2 / 12) * f[i:j].min(): o.append((i, j)); i = j
        else: i += 3
    return o


EDGE = .03                                          # s of the recording kept around a piece, so that no cycle in it is cut


def note(x, f0, r, sex):
    """x: the piece with EDGE on both sides -> sound, Hz per 10 ms"""
    lo, hi = LOW[sex]; f = float(np.clip(lu(r, max(lo, .72 * f0), max(min(hi, 1.38 * f0), max(lo, .72 * f0) * 1.01)), lo, hi)); D = r.uniform(.8, 4); t = np.arange(int(D * 100) + 1) * .01; leaps = r.random() < 1 / 3; up = np.zeros(len(t)); p = 0.
    if leaps:
        k = int(r.integers(2))
        while p < D: q = p + lu(r, .3, 1.5); up[(t >= p) & (t < q)] = k; k = 1 - k; p = q
    m = f * 2 ** (up + (np.interp(t, np.linspace(0, D, 5), r.normal(0, r.uniform(.05, .6), 5)) + (r.uniform(.1, .6) * np.sin(2 * np.pi * r.uniform(4.5, 6.5) * t + r.uniform(0, 6)) if r.random() < .25 else 0)) / 12); L = len(x) / SR - 2 * EDGE; Z = L + 2 * EDGE + D / 2          # with silence behind: Praat gives back at most three times the length
    M = call(parselmouth.Sound(np.r_[x.astype(float), np.zeros(int(D / 2 * SR))], SR), "To Manipulation", .01, .6 * f0, 1.7 * f0); P = call("Create PitchTier", "p", 0, Z); jit = lu(r, .001, .015); q = 0.
    while q < D: h = float(np.interp(q, t, m)) if not leaps else float(m[min(int(q * 100 + .5), len(m) - 1)]); call(P, "Add point", EDGE + min(q / D, 1) * L, h * np.exp(r.normal(0, jit))); q += 1 / h
    d = call("Create DurationTier", "d", 0, Z); [call(d, "Add point", u, v) for u, v in ((EDGE - 1e-4, 1), (EDGE, D / L), (EDGE + L, D / L), (EDGE + L + 1e-4, 1))]; call([P, M], "Replace pitch tier"); call([d, M], "Replace duration tier"); y = call(M, "Get resynthesis (overlap-add)").values[0][int(EDGE * SR):]; n = int(D * SR) // 160 * 160; y = y[:n]; assert len(y) == n
    a, b = (int(r.uniform(.015, .08) * SR) for _ in range(2)); y[:a] *= np.linspace(0, 1, a); y[-b:] *= np.linspace(1, 0, b); return y / np.sqrt((y ** 2).mean() + 1e-12), m[:n // 160]


def main():
    a = args(); polite(below=True); g = lambda k, d: float(a.get(k, d)); os.makedirs(a["out"], exist_ok=True); sp = load(a["loader"], "loader"); W = sp.Speech(a["root"] + "/pack" if os.path.isdir(a["root"] + "/pack") else a["root"], a["pack"], dev="cpu"); R = json.load(open(a["labels"] + "/readers.json")); F, V = (np.load(f"{a['labels']}/{k}.npy", mmap_mode="r") for k in ("f0", "v"))
    J = {s: [i for i, q in enumerate(R) if q["src"] == "ls" and not q["out"] and q["sex"] == s] for s in "FM"}; rows, n_all, left = [], 0, 0; print({s: len(v) for s, v in J.items()}, "readers", flush=True)
    for n in range(int(g("first", 0)), int(g("first", 0) + g("minutes", 240) * 60 / 40)):
        r = np.random.default_rng([int(g("seed", 1610)), n]); sex = "FM"[n % 2]; X, C, at = [], [], 0
        while at < 40:
            i = int(r.choice(J[sex])); q = R[i]; f, v = (np.nan_to_num(np.asarray(z[q["at"]:q["at"] + q["frames"]])) for z in (F, V)); u = int(r.integers(0, max(1, len(f) - 3000))); Q = pieces(f[u:u + 3000], v[u:u + 3000]); d, s0, _ = W.src[q["k"]]
            for k in r.permutation(len(Q))[:3]:
                i0, i1 = (int(z) + u for z in Q[k]); f0 = float(np.median(f[i0:i1])); e = int(EDGE * SR)
                if i0 < 3: continue
                x = np.asarray(d[s0 + i0 * 160 - e:s0 + i1 * 160 + e], float) / 32767
                if not LOW[sex][0] * .75 < f0 < LOW[sex][1] * 1.35 or len(x) < 3 * SR / f0 or np.sqrt((x ** 2).mean()) < .004 or alike(x, f0) < .8: left += 1; continue
                y, c = note(x, f0, r, sex); gap = int(r.uniform(.15, .9) * 100); X += [y * 10 ** (r.normal(0, 3) / 20), np.zeros(gap * 160)]; C += [c, np.zeros(gap)]; at += len(c) / 100 + gap / 100; n_all += 1
        y = np.concatenate(X) * .05; y = y + r.normal(size=len(y)) * .05 * 10 ** (-r.uniform(40, 65) / 20); c = np.concatenate(C).astype(np.float32); p = f"{a['out']}/own-{n:04d}"; np.maximum(-1, np.minimum(1, resample_poly(y, 3, 1))).astype(np.float32).tofile(p + ".f32")
        np.save(p + ".cycle.npy", c); [np.save(f"{p}.{k}.npy", np.zeros(len(c), np.float32)) for k in ("irr", "kind")]
        rows.append(dict(id=f"own-{n:04d}", split="train", sex=sex, speaker="own-" + sex, corpus="LibriSpeech", licence="CC BY 4.0", train_ok=True, file=p + ".f32", cycle=p + ".cycle.npy", seconds=len(c) / 100))
    json.dump(rows, open(a["out"] + "/list.json", "w")); print(len(rows), "files,", n_all, "notes,", left, "pieces left out", flush=True)


if __name__ == "__main__": main()
