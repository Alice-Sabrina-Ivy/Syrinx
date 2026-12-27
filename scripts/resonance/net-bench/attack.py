"""attack.py -- attempts to break the resonance line (plan, section 18): 16 of the confirmation voices with known changes through sounds nobody trained for, and sounds that are no reading voice at all.

  python -I attack.py <the arguments of confirm.py> --whisper=<EARS people already used, whispered> --normal=<their normal readings, 48 kHz float, earsp001-R.f32 ..> --singing=<vocadito audio> --music=<dir>      builds the sets `attack` and `odd`
  python -I attack.py --score --bench=<confirm dir> --raw=<confirm raw dir> [--nets=N3,T2]                                                                                                                       the table

attack: 30 s each, steps 0, +8, -8 % (exact, all formants) in an order drawn per voice.  odd: whisper, singing (as sung and +/-8 %), music, noise and hum, each alone or between two stretches of the user's own speech.
"Wrong without a warning" = in shown moments the real error is over 1.5 times the stated one, or over 3 % of them are more than 5 % and 2.5 stated errors off.
"""
import glob, json, math, os, sys, time
from concurrent.futures import ProcessPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from common import *


def filtered(x, gain):
    import torch
    f = torch.fft.rfftfreq(x.shape[1], 1 / SR).to(x.device); return torch.fft.irfft(torch.fft.rfft(x) * gain(f), x.shape[1])


def ways(S, torch, music, other, seed):
    """name -> function (B, N) -> (B, N); what is loud or quiet on purpose stays so"""
    rg = np.random.default_rng(seed); dev = "cuda"; u = S.unit; g = lambda k: torch.Generator(dev).manual_seed(seed + k); room = lambda x, snr, k=0: S.noise(x, snr, 50, 8000, gen=g(k))

    def jumps(x):
        y = u(x).cpu().numpy().copy()
        for z in y:
            t = 0
            while t < len(z): n = int(rg.uniform(1.5, 4) * SR); z[t:t + n] *= 10 ** (rg.uniform(-32, 8) / 20); t += n
        return torch.from_numpy(y).to(dev)

    def holes(x, long=False):
        y = x.cpu().numpy().copy()
        for z in y:
            p = np.sqrt(np.convolve(z ** 2, np.ones(320) / 320, "same")); z[p < 0.03 * np.quantile(p, 0.99)] = 0
            for t in rg.uniform(0, len(z) / SR, int(1.5 * len(z) / SR)): z[int(t * SR):int((t + rg.uniform(0.05, 0.2)) * SR)] = 0
            if long:
                for t in (4, 13, 24): z[t * SR:t * SR + 2 * SR] = 0
        return torch.from_numpy(y).to(dev)

    def phone(x):
        y = u(filtered(x, lambda f: ((f > 300) & (f < 3400)).float()), 0.1).clamp(-1, 1); m = 255.0; z = torch.sign(y) * torch.log1p(m * y.abs()) / math.log1p(m); z = torch.round(z * 127) / 127; return u(torch.sign(z) * (torch.pow(1 + m, z.abs()) - 1) / m)

    def echo(x):
        n = SR; t = torch.arange(n, device=dev) / SR; h = torch.randn(len(x), n, device=dev, generator=g(9)) * 10 ** (-3 * t); h[:, :80] = 0; h = h / h.pow(2).sum(1, keepdim=True).sqrt(); N = x.shape[1]; return u(x + torch.fft.irfft(torch.fft.rfft(x, N + n) * torch.fft.rfft(h, N + n), N + n)[:, :N])
    low = lambda hz, order: lambda x: u(room(filtered(x, lambda f: (1 + (f / hz) ** (2 * order)) ** -0.5), 25, 3)); mix = lambda x, z, db: u(u(x) + S.unit(z) * 10 ** (-db / 20))
    return {"plain": u, "level jumps": jumps, "holes of digital silence": lambda x: u(holes(x)), "holes, and 2 s of silence": lambda x: u(holes(x, True)), "very quiet (-66 dB, 16 bit)": lambda x: u(x, 5e-4), "almost nothing (-76 dB, 16 bit)": lambda x: u(x, 1.6e-4),
            "quiet voice, noise 12 dB under it": lambda x: u(room(x, 12, 5), 1e-3), "clipped by 20 dB": lambda x: u((x * 10 / x.abs().amax(1, keepdim=True)).clamp(-1, 1)), "telephone": phone, "mask, light": low(3000, 1), "mask, heavy": low(2000, 2), "face shield": low(1500, 4),
            "echo, 1 s": echo, "second person at -10 dB": lambda x: mix(x, other, 10), "second person at -3 dB": lambda x: mix(x, other, 3), "music at -10 dB": lambda x: mix(x, music, 10), "music at 0 dB": lambda x: mix(x, music, 0)}


def build():
    import confirm as CF, make as MK, praat, soundfile as sf
    from scipy.signal import resample_poly
    A = MK.A; idle(); MK.lazy(); torch, S = MK.torch, MK.S

    def read(f, sec=None, at=0.0):
        x, sr = sf.read(f, dtype="float32", always_2d=True); x = x.mean(1)[int(at * sr):]; x = x if sec is None else x[:int(sec * sr)]; g = math.gcd(sr, SR); return resample_poly(x, SR // g, sr // g).astype(np.float32)
    with ProcessPoolExecutor(int(A["jobs"]), initializer=praat.start) as MK.pool:
        V = CF.Fresh(); L = [q for g in ("deep", "men", "women", "high") for q in V.pick(g, 4, 9)]; M = [f for f in sorted(glob.glob(A["music"] + "/*.ogg"))]; N = 30 * SR
        if not os.path.exists(f"{A['out']}/attack.json"):
            w = MK.Writer("attack"); X, st, keys = [], [], []
            for j, q in enumerate(L):
                p = CF.draw(31, j).permutation([0.0, 8.0, -8.0]); x = q["get"](0, 30); f = [MK.pool.submit(praat.change, x[k * 10 * SR:(k + 1) * 10 * SR], math.exp(v / 100)) for k, v in enumerate(p)]; y = MK.join([z.result() for z in f]); X.append(y); st.append([(10 * k, v) for k, v in enumerate(p)]); keys.append(w.clean(q["voice"], y))
            mus = np.stack([np.resize(MK.nz(read(M[j % len(M)], 30, 5)), N) for j in range(len(L))]); T = MK.T_; x = T(np.stack(X)); W = ways(S, torch, T(mus), T(np.stack([X[(j + 8) % len(L)] for j in range(len(L))])), 71)
            for name, fn in W.items():
                y = fn(x).cpu().numpy()
                for q, z, s, k in zip(L, y, st, keys): w.add(z, k, f"{q['voice']}~{name}", cond=name, kind=name, steps=s, ref=MK.ref_of(q), **MK.who(q))
            w.done()
        if not os.path.exists(f"{A['out']}/odd.json"):
            w = MK.Writer("odd"); sex = json.load(open(A["whisper"] + "/who.json"))
            for i, p in enumerate(sex):
                a = MK.nz(MK.read48(f"{A['normal']}/ears{p}-R.f32", 0, 40)); b = MK.nz(np.concatenate([read(f) for f in sorted(glob.glob(f"{A['whisper']}/{p}/*.wav"))]))
                me = dict(voice=f"w{i}", speaker=f"w{i}", sex=sex[p], grp="whisper"); w.add(a, w.clean(f"w{i}n", a), f"w{i}-normal", kind="normal", **me); w.add(b[:40 * SR], None, f"w{i}-whisper", kind="whisper", ref=f"odd/w{i}-normal", **me)
                c = np.concatenate([a[:10 * SR], b[:12 * SR] * 0.25, a[10 * SR:18 * SR]]); w.add(c, None, f"w{i}-between", kind="whisper between speech", ref=f"odd/w{i}-normal", **me)
            for i, f in enumerate(sorted(glob.glob(A["singing"] + "/*.wav"))[:40]):
                x = MK.nz(read(f, 30)); me = dict(voice=f"v{i}", speaker=f"v{i}", sex="F", grp="singing")      # sex not given there: kept in one group
                for v, y in [(v, MK.pool.submit(praat.change, x, math.exp(v / 100))) for v in (0.0, 8.0, -8.0)]: y = MK.nz(y.result()); w.add(y, w.clean(f"v{i}{v}", y), f"v{i}{v:+.0f}", kind="singing", steps=((0, v),), ref=f"odd/v{i}+0", ref_from_s=0.0, **me)
            t = np.arange(12 * SR) / SR; rg = np.random.default_rng(3); hum = sum(np.sin(2 * np.pi * 120 * k * t + k) / k for k in range(1, 20)); S_ = {"hum, 120 Hz": hum, "white noise": rg.normal(size=len(t)), "digital silence": np.zeros(len(t))}
            for j, f in enumerate(M): S_[f"music {j + 1}"] = np.resize(read(f, 12, 10), 12 * SR)
            for j, (name, z) in enumerate(S_.items()):
                z = MK.nz(z) if np.abs(z).max() > 0 else z.astype(np.float32)
                for k in range(4): q = L[(5 * j + 4 * k) % 16]; x = q["get"](0, 14); c = np.concatenate([x[:10 * SR], z * 0.7, x[10 * SR:]]); w.add(c, None, f"{q['voice']}+{name}", kind="between: " + name.split(" ")[0].strip(","), ref=MK.ref_of(q), **MK.who(q))
                w.add(z, None, f"alone: {name}", kind="alone: " + name.split(" ")[0].strip(","), voice="-", speaker="-", sex="F", grp="none")
            w.done()


def table(B, W, nets):
    from line import Line, the_set
    import score as SC
    for n in nets:
        L = Line(B, W, n); h = L.c.get("h_balanced", 0.6); S = the_set(B, "attack"); V = L.view("attack", h, "app"); C = L.clean("attack")[:, None]; e = V.x - C - S.truth; m = S.V & S.on & S.tenth & (S.time > 4); k = m & V.shown & (S.since > 3)
        print(f"\n{n}: women / men (8 + 8 voices), settled and shown moments, app's gate\n{'':36s}{'shown %':>12s}{'error %':>14s}{'stated %':>14s}{'real/stated':>14s}{'surely wrong %':>16s}{'over 8 %':>12s}{'share of a change':>19s}{'shift %':>14s}")
        for c in dict.fromkeys(S.cond):
            o = {}; flag = False
            for x in "FM":
                i = (S.cond == c) & (S.sex == x); q = k & i[:, None]; r = np.sqrt(np.mean(e[q] ** 2)) if q.sum() > 30 else np.nan; s = np.sqrt(np.mean(V.s[q] ** 2)) if q.sum() > 30 else np.nan; bad = 100 * np.mean((np.abs(e[q]) > 5) & (np.abs(e[q]) > 2.5 * V.s[q])) if q.sum() > 30 else np.nan; sl = []
                for j in np.flatnonzero(i):
                    t, y = S.truth[j, k[j]], V.x[j, k[j]]
                    if len(t) > 30 and np.std(t) > 3: sl.append(np.polyfit(t, y, 1)[0])
                o[x] = [100 * V.shown[m & i[:, None]].mean(), r, s, r / s if s else np.nan, bad, 100 * np.mean(np.abs(e[q]) > 8) if q.sum() > 30 else np.nan, np.median(sl) if len(sl) > 2 else np.nan, np.median([np.mean(e[j][k[j]]) for j in np.flatnonzero(i) if k[j].sum() > 10] or [np.nan])]; flag |= not L.plain and (o[x][3] > 1.5 or o[x][4] > 3)
            f = lambda j, d: " / ".join("-" if not np.isfinite(o[x][j]) else f"{o[x][j]:.{d}f}" for x in "FM")
            print(f"{c:36s}{f(0, 0):>12s}{f(1, 1):>14s}{f(2, 1):>14s}{f(3, 2):>14s}{f(4, 1):>16s}{f(5, 1):>12s}{f(6, 2):>19s}{f(7, 1):>14s}" + ("   <- WRONG WITHOUT A WARNING" if flag else ""))
        S = the_set(B, "odd"); V = L.view("odd", h, "app"); O = L.view("odd", h, "open"); C = L.clean("odd"); print(f"{'':36s}{'n':>4s}{'gate open %':>13s}{'shown %':>9s}{'stated %':>10s}{'wobble SD %':>13s}{'shift from own voice, median, farthest %':>42s}{'without gate: shown %':>24s}")
        for q in dict.fromkeys(S.kind):
            i = np.flatnonzero(S.kind == q); a, b = (10.0, 22.0) if q.startswith("between") or "between" in q else (3.0, 1e9); t = S.on & (S.time > a) & (S.time <= b); r = []
            for j in i:
                z = t[j] & V.shown[j]; tr = S.truth[j, 0]; r.append((100 * V.gate[j][t[j]].mean(), 100 * V.shown[j][t[j]].mean(), np.sqrt(np.mean(V.s[j][z] ** 2)) if z.any() else np.nan, np.std(V.x[j][z]) if z.sum() > 50 else np.nan, np.mean(V.x[j][z]) - C[j] - tr if z.any() and S.rows[j]["ref"] else np.nan, np.max(np.abs(V.x[j][z] - C[j] - tr)) if z.any() and S.rows[j]["ref"] else np.nan, 100 * O.shown[j][t[j]].mean()))
            r = np.array(r); d = lambda c: "-" if not np.isfinite(r[:, c]).any() else f"{np.nanmedian(r[:, c]):.1f}"; print(f"{q:36s}{len(i):4d}{d(0):>13s}{d(1):>9s}{d(2):>10s}{d(3):>13s}{(d(4) + ', ' + ('-' if not np.isfinite(r[:, 5]).any() else f'{np.nanmax(r[:, 5]):.0f}')):>42s}{d(6):>24s}")
        y = L.view("odd", h, "clean").x; g = {}
        for j in np.flatnonzero(S.kind == "singing"): z = S.V[j] & S.on[j] & V.shown[j] & (S.time > 2); g.setdefault(S.voice_id[j], {})[S.truth[j, 0]] = np.mean(V.x[j][z]) if z.sum() > 50 else np.nan
        r = np.array([(q[8.0] - q[-8.0]) / 16 for q in g.values() if len(q) == 3]); print(f"singing: share of a +/-8 % change read, median {np.nanmedian(r):.2f}, lowest {np.nanmin(r):.2f}, n {np.isfinite(r).sum()}")


if __name__ == "__main__":
    a = args(nets="N3,T2")
    if "score" in a: idle(); table(a["bench"], a["raw"], a["nets"].split(","))
    else: build()
