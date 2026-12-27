"""held_sets.py -- the sounds of measurements/held-notes-prereg-2026-12-25.md: long held notes and hums, and what a line that stands on might stand on instead. Tests only.

  python -I tone_sets.py --pool=<cv22.json,sm.json> --pack=<pack2> --not=<the spent, by name> --each=12 --seconds=50 --seed=20261225 --out=<dir> strangers      -> <dir>/readers.json
  python -I held_sets.py --readers=<dir>/readers.json --out=<dir> [--shard=0/4] [--seed=..] long | session | begins | others | after (this one with --samples and --noise)
  python -I held_sets.py --noise=<folder of noise.json> --unheard=<names> --pack=<pack2> --samples=<gm.dls> --out=<dir> [--shard=0/4] alone
beside them, with the same seed: tone_sets.py voices, rooms, meets (talk, soft, light, deep, creaky, single words, notes, over tones and machines and in still rooms; notes on a tone's own pitch)

long      five phrases of talk, then four notes of 5-20 s with pauses of .5-5 s, by 24 people: sung; hummed (nothing over 300-600 Hz); a lip trill (the same, opened and shut 18-32 times a second); through a
          straw (nothing over 250-500 Hz, a little hiss); held fry of 45-80 Hz. ALL MADE from twelve natural cycles of the reader (tone_sets.note): this disk has no real hums and no real lip trills. Sung and hummed also through the webcam
session   talk, two hums, talk, two sung notes, talk; `parts` = which is which (1 talk, 2 hum, 3 note)
begins    talk; in every second pause a steady tone of 75-400 Hz (a tone, a fan, an organ pipe) that begins .3-1 s before the phrase ends, or within .05 s of its end, and stays for 4-10 s,
          0-24 dB under the voice, within .7 semitones of the phrase's last pitch or at least 4 away from it
after     five phrases of talk, and then, 0-24 dB under the voice, 25 s of a machine that starts up, a fan, an instrument that plays long notes (six for each reader), music, a recorded noise; a phrase
others    somebody else: across the room, behind a door, a television next door; alone, and 14-26 dB under the user in the user's pauses (as in vad-level-prereg-2026-12-24.md)
alone     nobody says a word: still rooms, knocks, fans, machines that start up (engines; what is switched on and off), instruments that play long notes (sampled.py), music, recorded noises, the pauses of real microphones
Every stream is written with its sound at -26 dBFS; held-feed.mjs makes it softer. Every draw comes from the seed, the cell and the name.
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt
import even_sets as E, even_sets2 as E2, mic_sets as M, pause_sets as P, sampled as D, sets as T, tone_sets as X
from common import SR, args, polite

VOICE = .05
rng, db, rms, between = X.rng, P.db, P.rms, P.between
low = lambda y, hz: sosfilt(butter(2, hz, "low", fs=SR, output="sos"), y)
level = lambda y, to=0.: y / rms(y) * VOICE * db(to)


def both(o, id, z, c, g, cell, mics=("clean", "webcam"), **row):
    for mic in mics: y = M.heard(z, "webcam", g)[0] if mic == "webcam" else z; o.put(f"{id}-{mic}", y / T.active(y) * VOICE, c, cell=cell, mic=mic, **row)


def lips(y, g):
    t = np.arange(len(y)) / SR; kn = np.arange(0, t[-1] + 1, .2); f = g.uniform(18, 32) * 2 ** np.interp(t, kn, g.normal(0, .06, len(kn))); w = np.clip(.5 + .6 * np.sin(2 * np.pi * np.cumsum(f) / SR), 0, 1) ** g.uniform(.7, 1.6); deep = g.uniform(.6, .95)
    z = low(y, g.uniform(400, 900)) * (1 - deep + deep * w); h = X.band(g, len(y), 500, 4000) * (.3 + w); return z / rms(z) + h / rms(h) * db(-g.uniform(14, 26))


def straw(y, g): z = low(y, g.uniform(250, 500)); h = X.band(g, len(y), 800, 5000); return z / rms(z) + h / rms(h) * db(-g.uniform(18, 32))


KINDS = dict(sung=lambda y, g: y, hummed=lambda y, g: low(y, g.uniform(300, 600)), lips=lips, straw=straw, fry=lambda y, g: y)
CELL = dict(sung="long notes, sung", hummed="long notes, hummed", lips="long notes, a lip trill", straw="long notes, through a straw", fry="long notes, held fry")


def held(V, C, g, f0, kind, long=(5, 20)):
    """one long note as somebody holds it: its loudness wanders by 1.5 dB and falls by 3-12 in its last .5-2 s"""
    y, d = X.note(V, C, g, f0, kind == "fry", long=long); y = level(KINDS[kind](y, g), -g.uniform(0, 6)); t = np.arange(len(y)) / SR; w = db(np.interp(t, np.arange(0, 30, 1.5), g.normal(0, 1.5, 20))); k = int(g.uniform(.5, 2) * SR); w[-k:] *= db(np.linspace(0, -g.uniform(3, 12), k)); return y * w, d


def pitch(g, sx, kind="sung"): return between(g, *((45, 80) if kind == "fry" else (80, 240) if sx == "M" else (150, 390)))


def shares(a, o):
    for i, r in enumerate(E.readers(a)):
        if i % o.of == o.n: yield r, r["speaker"], r["sex"]; print(r["speaker"], r["sex"], flush=True)


def talk(r, g, many):
    x, c = X.reading(r); W = P.pieces(x, c, .6, 3.5, .22); return [W[k] for k in g.permutation(len(W))[:many]]


def long(a, o):
    for r, s, sx in shares(a, o):
        V = E2.Voice(r); C = V.places(12)
        if not len(C): print("no notes for", s); continue
        for kind in KINDS:
            g = rng("held", kind, s); f0 = pitch(g, sx, kind); W = talk(r, g, 5); y1, d1 = P.spread(W, g, (.3, .5, .8), 3.); y, d = P.spread([held(V, C, g, f0 * 2 ** (g.uniform(-2, 2) / 12), kind) for _ in range(4)], g, (.5, .8, 1.5, 3, 5), 1.)
            p = np.r_[np.full(len(d1), 1.), np.full(len(d), 4.)]; y, d = np.r_[y1, y], np.r_[d1, d]; f = f"{o.root}/s/long-{kind}-{s}.parts.npy"; np.save(f, p); both(o, f"long-{kind}-{s}", y + X.air(len(y), g, -26 - g.uniform(28, 42)), d, g, CELL[kind], mics=("clean", "webcam") if kind in ("sung", "hummed") else ("clean",), sex=sx, speaker=s, parts=f)


def session(a, o):
    for r, s, sx in shares(a, o):
        g = rng("day", s); V = E2.Voice(r); C = V.places(12); W = talk(r, g, 7)
        if not len(C) or len(W) < 7: print("nothing for", s); continue
        L = [(1, w) for w in W[:3]] + [(2, held(V, C, g, pitch(g, sx), "hummed")) for _ in range(2)] + [(1, w) for w in W[3:5]] + [(3, held(V, C, g, pitch(g, sx), "sung")) for _ in range(2)] + [(1, w) for w in W[5:7]]; y, d, p = [np.zeros(3 * SR)], [np.zeros(300)], [np.zeros(300)]
        for k, (z, t) in L: n = int(100 * float(g.choice((.5, 1.5, 3, 5)))); y += [z, np.zeros(n * 160)]; d += [t, np.zeros(n)]; p += [np.full(len(t), k), np.zeros(n)]
        y, d, p = map(np.concatenate, (y, d, p)); f = f"{o.root}/s/session-{s}.parts.npy"; np.save(f, p); both(o, f"session-{s}", y + X.air(len(y), g, -26 - g.uniform(28, 42)), d, g, "session", sex=sx, speaker=s, parts=f)


def steady(kind, m, g, f0): return X.tone(m, g, f0)[0] if kind == "tone" else P.fan(m, g, f0) if kind == "fan" else X.engine(kind, g, m)[0]


def startup(k, m, g):
    """a machine: an engine that runs from the first moment on or after some seconds, or something that is switched on and off"""
    kind = ("revs", "tone", "saw", "fan", "drone", "switched revs", "creak", "beep")[k % 8]; y = np.zeros(m)
    if kind in ("revs", "saw", "drone", "creak"): h = X.engine(kind, g, m)[0]; n = int(g.uniform(1, 5) * SR) if g.random() < .5 else 0; y[n:] = h[:m - n]; return y, kind
    what = kind.split()[-1]; f0 = between(g, 75, 200 if what == "beep" else 400); z = np.sin(4 * np.pi * np.arange(m) / SR * f0) if what == "beep" else steady(what, m, g, f0); at = g.uniform(.5, 4)
    while at < m / SR - 2: i, n = int(at * SR), int(g.uniform(1.5, 9) * SR); q = z[i:i + n]; w = np.minimum(1, np.minimum(np.arange(len(q)), np.arange(len(q))[::-1]) / (g.uniform(.03, .5) * SR)); y[i:i + len(q)] += q * w; at += n / SR + g.uniform(1, 5)
    return y + X.air(m, g, -g.uniform(18, 40)), kind


def slow(m, g): t = np.arange(m) / SR; return P.fan(m, g, between(g, 75, 400)) * np.clip(t / g.uniform(.1, 5), 0, 1) + X.air(m, g, g.uniform(-24, 6))


AFTER = ["machines that start up"] * 4 + ["fans"] + ["instruments that play long notes"] * 6 + ["music"] * 2 + ["recorded noises"]


def after(a, o):
    S = D.read(a["samples"]); m = 25 * SR; J = json.load(open(a["noise"] + "/noise.json", encoding="utf8")); late = {k: [q for q in J if q["kind"] == k and q["n"] > t0 * SR + m + SR] for k, t0 in (("music", 100), ("noise", 44))}
    for i, (r, s, sx) in enumerate(shares(a, o)):
        for v, nm in enumerate(AFTER):
            g = rng("after", v, s); W = talk(r, g, 6)
            if len(W) < 6: print("too few phrases for", s); break
            y1, d1 = P.spread(W[:5], g, (.3, .5, .8), 3.)
            if nm == "machines that start up": h, what = startup(8 * i + v + o.n * 3, m, g)
            elif nm == "fans": h, what = slow(m, g), "fan"
            elif nm == "instruments that play long notes": h, what = D.tune(S, m, g, between(g, 100, 300))
            else: q = late["music" if nm == "music" else "noise"]; q = q[g.integers(len(q))]; h, what = X.sound(a, q, 100 if nm == "music" else 44, 25) + 1e-6 * g.normal(size=m), X.name(q)
            under = g.uniform(0, 24); z, t = W[5]; y = np.r_[y1, level(h, -under), z, np.zeros(SR)]; d = np.r_[d1, np.zeros(m // 160), t, np.zeros(100)]; y = y + X.air(len(y), g, -26 - max(under, 10) - g.uniform(18, 30)); cam = (i + v) % 2; y = M.heard(y, "webcam", g)[0] if cam else y
            o.put(f"after-{v}-{s}", y / T.active(y) * VOICE, d, cell="after talk: " + nm, what=what, under=round(under), mic="webcam" if cam else "clean", sex="-", speaker=s)


def begins(a, o):
    for i, (r, s, sx) in enumerate(shares(a, o)):
        x, c = X.reading(r); W0 = P.pieces(x, c, .6, 3.5, .22)
        for v, (near, during, take) in enumerate((n, d, k) for n in (True, False) for d in (True, False) for k in range(2)):
            g = rng("begins", near, during, take, s); W = [W0[k] for k in g.permutation(len(W0))[:8]]
            if len(W) < 8: print("too few phrases for", s); break
            y, d, tones, at = [np.zeros(3 * SR)], [np.zeros(300)], [], 3 * SR
            for k, (z, t) in enumerate(W):
                gap = int(100 * float(g.choice((1.5, 3) if k % 2 else (4, 6, 8, 11)))); end = at + len(z) - 960; e = t[np.nan_to_num(t) > 0][-1] if np.any(np.nan_to_num(t) > 0) else 150.
                if k % 2 == 0: tones.append((end - int(g.uniform(.3, 1) * SR) if during else end + int(g.uniform(-.05, .05) * SR), int(g.uniform(4, 10) * SR), e))
                y += [z, np.zeros(gap * 160)]; d += [t, np.zeros(gap)]; at += len(z) + gap * 160
            y, d = np.concatenate(y), np.concatenate(d); kind = str(g.choice(["tone", "fan", "organ"])); under = g.uniform(0, 24); pitches = []
            for b, n, e in tones:
                f = e * 2 ** (g.uniform(-.7, .7) / 12) if near else between(g, 75, 400)
                while not near and abs(12 * np.log2(f / e)) < 4: f = between(g, 75, 400)
                f = float(np.clip(f, 60, 500)); n = min(n, len(y) - b); t = np.arange(n) / SR; h = steady(kind, n, g, f) if kind != "organ" else level(sum(np.sin(2 * np.pi * q * f * t + g.uniform(0, 6)) / q for q in range(1, 9)), 26.); w = np.clip(t / g.uniform(.03, .4), 0, 1) * np.clip((t[-1] - t) / .1, 0, 1); y[b:b + n] += h / rms(h) * w * VOICE * db(-under); pitches.append(round(f))
            y = y + X.air(len(y), g, -26 - under - g.uniform(10, 25)); y = M.heard(y, "webcam", g)[0] if take else y
            o.put(f"begins-{'near' if near else 'far'}-{'during' if during else 'end'}-{take}-{s}", y / T.active(y) * VOICE, d, cell=f"a tone that begins {'while somebody speaks' if during else 'as a phrase ends'}, {'near the voice' if near else 'far from it'}", under=round(under), what=kind, tones=pitches, mic="webcam" if take else "clean", sex=sx, speaker=s)


def far(x, g, door):
    """a voice from elsewhere: more room than voice, behind a door without its upper half"""
    t = np.arange(int(1.2 * SR)) / SR; h = g.normal(size=len(t)) * 10 ** (-3 * t / g.uniform(.3, .8)) * (t > .003); h *= db(g.uniform(4, 14)) / np.sqrt((h ** 2).sum()); h[0] = 1; y = fftconvolve(x, h)[:len(x)]; y = sosfilt(butter(3, g.uniform(500, 900), "low", fs=SR, output="sos"), y) if door else sosfilt(butter(1, 5000, "low", fs=SR, output="sos"), y); return y / T.active(y) * VOICE


def television(x, z, g): n = min(len(x), len(z)); t = np.arange(n) / SR; turn = np.interp(t, np.cumsum(np.r_[0, g.uniform(2, 7, 40)]), np.arange(41)) % 2 < 1; return far(sosfilt(butter(2, (180, 7000), "band", fs=SR, output="sos"), np.where(turn, x[:n], z[:n])), g, True)


def others(a, o):
    R = E.readers(a)
    for r, s, sx in shares(a, o):
        q = R[(R.index(r) + len(R) // 2 + 1) % len(R)]; x, z = E.reader(r, 0, 60), E.reader(q, 5, 60); who = dict(sex=sx, speaker=s, mic="clean")
        for nm in ("across the room", "behind a door", "television"):
            g = rng("other", nm, s); y = television(x, z, g) if nm == "television" else far(x, g, nm != "across the room"); m = min(len(y), 30 * SR); o.put(f"alone-{nm.split()[0]}-{s}", y[:m] + X.air(m, g, -26 - g.uniform(20, 34)), np.zeros(m // 160 + 1), cell="nobody: " + nm, **who)
            y = television(z, x, g) if nm == "television" else far(z, g, nm != "across the room"); x1, c = X.reading(r); L, C, W = [np.zeros(SR)], [np.zeros(100)], [np.zeros(100, bool)]; at = 0
            for _ in range(4): n, gap = int(g.uniform(4, 9)), int(g.uniform(6, 14)); L += [x1[at * SR:(at + n) * SR], np.zeros(gap * SR)]; k = len(L[-2]) // 160; C += [c[at * 100:at * 100 + k], np.zeros(gap * 100)]; W += [np.zeros(k, bool), np.ones(gap * 100, bool)]; L[-2] = L[-2][:k * 160]; at += n
            u, d, w = map(np.concatenate, (L, C, W)); m = min(len(u), len(y)); f = f"{o.root}/s/pauses-{nm.split()[0]}-{s}.other.npy"; o.put(f"pauses-{nm.split()[0]}-{s}", u[:m] + y[:m] * db(-g.uniform(14, 26)) + X.air(m, g, -26 - g.uniform(40, 50)), d[:m // 160], cell="in the user's pauses: " + nm, **who); np.save(f, w[:m // 160]); o.rows[-1]["other"] = f


def quiet(a, r, g):
    """20 s of a real microphone's room: the pauses of one reader's recordings, joined; None if there is too little, or a noise gate"""
    x = np.fromfile(f"{a['pack']}/{r['file']}", "<i2", count=70 * SR, offset=2 * r["start"]) / 32768.; n = 160; e = 10 * np.log10((x[:len(x) // n * n].reshape(-1, n) ** 2).mean(1) + 1e-12); c = T.praat(x)[1]; c = np.r_[c, np.zeros(len(e))][:len(e)]; soft = np.percentile(e, 5)
    if soft < -85: return None
    ok = (e < soft + 12) & (c == 0); d = np.diff(np.r_[0, ok.astype(int), 0]); L = [x[i * n:j * n].copy() for i, j in zip(np.flatnonzero(d == 1), np.flatnonzero(d == -1)) if j - i >= 20]
    if sum(map(len, L)) < 3 * SR: return None
    y = np.zeros(20 * SR); at = 0; w = np.linspace(0, 1, 320)
    while at < len(y) - 640: z = L[g.integers(len(L))].copy(); z[:320] *= w; z[-320:] *= w[::-1]; z = z[:len(y) - at]; y[at:at + len(z)] += z; at += len(z) - 320
    return y


MADE = dict(room=48, fan=48, machine=96, instrument=48)


def alone(a, o):
    m = 30 * SR; S = D.read(a["samples"]); put = lambda id, y, g, c, **q: o.put(id, level(y) + X.air(len(y), g, -26 - 40), np.zeros(len(y) // 160 + 1), cell="nobody: " + c, sex="-", speaker=id, mic="clean", **q); mine = lambda k: k % o.of == o.n
    for nm, many in MADE.items():
        for k in range(int(a.get(nm, many))):
            if not mine(k): continue
            g = rng(nm, k)
            if nm == "room": h = P.air(m, g, -26) if k % 2 else X.bangs(X.tone(m, g, between(g, 75, 400))[0] + X.air(m, g, g.uniform(-12, 3)), g); put(f"room-{k}", M.heard(h, "webcam", g)[0] if k // 2 % 2 else h, g, "still rooms")
            elif nm == "fan": t = np.arange(m) / SR; h = P.fan(m, g, between(g, 75, 400)); h = h * np.clip(t / g.uniform(.5, 6) - .3, 0, 1) if k % 2 else h; put(f"fan-{k}", h + X.air(m, g, g.uniform(-24, 6)), g, "fans", slow=k % 2)
            elif nm == "machine": h, kind = startup(k, m, g); put(f"machine-{k}", h, g, "machines that start up", what=kind)
            else: y, kind = D.tune(S, m, g, between(g, 100, 300)); put(f"instrument-{k}", y + X.air(m, g, -g.uniform(20, 45)), g, "instruments that play long notes", what=kind)
    J = {X.name(q): q for q in json.load(open(a["noise"] + "/noise.json", encoding="utf8"))}; new = [n for n in json.load(open(a["unheard"])) if n in J]; short = [n for n in new if J[n]["kind"] == "noise" and J[n]["n"] > .5 * SR]; short = [short[k] for k in rng("short").permutation(len(short))]
    for k in range(0, len(short), 8):
        if not mine(k // 8): continue
        g = rng("row", k); y = [np.zeros(SR)]
        for n in short[k:k + 8]: x = X.sound(a, J[n], 0, 10); y += [level(x + 1e-9 * g.normal(size=len(x)), -g.uniform(0, 12)), np.zeros(int(g.uniform(.3, 1.5) * SR))]
        put(f"short-{k // 8}", np.concatenate(y), g, "recorded noises", noise=short[k:k + 8])
    parts = [("music", n, 5) for n in new if J[n]["kind"] == "music" and J[n]["n"] > 27 * SR] + [("music", n, 100) for n, q in J.items() if q["kind"] == "music" and n not in new and q["n"] > 122 * SR][:int(a.get("most", 40))] + [("recorded noises", n, 44) for n, q in J.items() if q["kind"] == "noise" and q["n"] > 66 * SR][:int(a.get("most", 40))]
    for k, (c, n, t0) in enumerate(parts):
        if mine(k): g = rng(c, n); put(f"late-{n}", X.sound(a, J[n], t0, 20) + 1e-6 * g.normal(size=20 * SR), g, c, noise=n, second=t0)
    L = json.load(open(a["pack"] + "/more.json"))  # the networks were trained on these people, the voice detector was not
    for k, j in enumerate(rng("their rooms").permutation(len(L))[:int(a.get("mics", 48))]):
        if mine(k) and (y := quiet(a, L[j], rng("quiet", L[j]["speaker"]))) is not None: put(f"mic-{k}", y, rng("mic", k), "real microphones' pauses")


if __name__ == "__main__":
    a = args(); polite(); X.SEED = int(a.get("seed", 20261225)); what = next(k for k in sys.argv[1:] if not k.startswith("--")); n, of = map(int, a.get("shard", "0/1").split("/")); o = T.Out(a["out"], f"{what}-{n}"); o.n, o.of = n, of; globals()[what](a, o); o.done()
