"""scenes.py -- the sounds of the exam (README.md): public speech with known pitch, joined to scenes of about a minute.

  python -I -W ignore scenes.py --sets=<dev.json> --teachers=<vvd.json> --mics=<folder of cheapmic.py> --out=<scenes folder> [--only=creak-men,held] [--train=<train.json>,<train.i16.npy>]

--sets      the development rows of the pitch study (scripts/pitch/net/sets.py): streams of 48 kHz float32 with the pitch per 10 ms
            (0 = no voice, NaN = undecided) and the kind of voice (0 ordinary, 1 slow, 2 slow and irregular, 3 irregular, 4 doubled)
--teachers  voice teachers who speak the same sentences deep and dark, then light and bright; their pitch is measured here (Praat's two methods agree)
--train     the pack of readers whom the networks were trained on (16 kHz, int16, one row a reader); only two whom labels.py leaves out of every training list are read, for the scene "turns"
--mics      the general cheap microphone of the training plans, never the simulator that was fitted to the user's own recordings

Out: <id>.wav (16 bit, mono; 48 kHz, scenes "at44-*" 44.1 kHz) and <id>.json = { id, rate, seconds, sex, goal, parts, truth, kind, other } with one value per 10 ms,
index i = i * .01 s of the sound: truth = Hz of the user's voice (0 none, -1 undecided), other = Hz of a voice or hum that is not the user's. A part is
{ name, a, b (s), voice: deep | light | creak | held | null, sound: what is heard where nobody speaks, sex, person, tag }.
Everything is drawn with fixed seeds, so two exams hear the same sounds. The recordings are for evaluation only (some must not be passed on): keep the folder local.
"""
import json, os, sys, zlib
import numpy as np
from scipy.signal import butter, resample_poly, sosfilt

FS = 48000
A = dict(a[2:].split("=", 1) for a in sys.argv[1:] if a.startswith("--"))
OUT = A["out"]; os.makedirs(OUT, exist_ok=True); ONLY = set(filter(None, A.get("only", "").split(",")))
ROWS = {r["id"]: r for r in json.load(open(A["sets"], encoding="utf8")) if r["part"] == "dev"}      # the closed half is never opened
rng_of = lambda *k: np.random.default_rng(zlib.crc32("|".join(map(str, k)).encode()))


def loud(x):
    """level of the voice: over the 30 ms moments within 25 dB of the loud ones"""
    p = np.square(x[:len(x) // 1440 * 1440]).reshape(-1, 1440).mean(1); return np.sqrt(p[p > np.percentile(p, 95) * 10 ** -2.5].mean() + 1e-20)
def at(x, db): return x / loud(x) * 10 ** (db / 20)
VOICE = -26.


def noise(n, rng, db):
    """a quiet room: 5 dB an octave down to 1.5 kHz, then flat"""
    f = np.fft.rfftfreq(n, 1 / FS); y = np.fft.irfft(np.fft.rfft(rng.normal(size=n)) * 10 ** (-5 * np.log2(np.clip(f, 60, 1500) / 1500) / 20), n); return y * 10 ** (db / 20) / np.sqrt(np.mean(y ** 2))


class Clip:
    def __init__(s, x, truth, kind=None, other=None):
        n = min(len(x) // 480, len(truth)); s.x = np.asarray(x[:n * 480], float); s.truth = np.asarray(truth[:n], float); s.kind = np.zeros(n, int) if kind is None else np.asarray(kind[:n], int); s.other = np.zeros(n) if other is None else np.asarray(other[:n], float)
    def cut(s, a, dur): i, j = int(a * 100), int((a + dur) * 100); return Clip(s.x[i * 480:j * 480], s.truth[i:j], s.kind[i:j], s.other[i:j])
    def through(s, f): return Clip(f(s.x), s.truth, s.kind, s.other)


def row(id):
    r = ROWS[id]; n = int(r["seconds"] * 100); k = np.load(r["kind"]) if r["kind"] else None; o = np.load(r["other"]) if r.get("other") else None
    return Clip(np.fromfile(r["file"], "<f4", count=n * 480), np.load(r["truth"])[:n], k if k is None or len(k) >= n else np.pad(k, (0, n - len(k))), o)


def pick(id, dur, creak=False):
    """`dur` seconds that begin and end in a pause: those with the most creak, or the first"""
    c = row(id); n = int(dur * 100); q = c.truth == 0; best = None
    for i in range(0, len(q) - n + 1):
        if not (q[i:i + 5].all() and q[i + n - 5:i + n].all()): continue
        v = int((c.kind[i:i + n] > 0).sum()) if creak else 1
        if best is None or v > best[0]: best = (v, i)
        if not creak: break
    i = best[1] if best else 0; return c.cut(i / 100, dur)


def praat(x):
    """pitch where Praat's two methods lie within 5 %, 0 where both are silent, NaN else"""
    import parselmouth
    s = parselmouth.Sound(resample_poly(x, 1, 3), 16000); q = np.arange(len(x) // 480) * .01
    P, C = (np.nan_to_num([p.get_value_at_time(t) for t in q]) for p in (f(.01, 40, 15, True, .03, .45, .02, .35, .14, 500) for f in (s.to_pitch_ac, s.to_pitch_cc)))
    ok = (P > 0) & (C > 0) & (np.abs(np.log(np.maximum(P, 1) / np.maximum(C, 1))) < .05); return np.where(ok, P, np.where((P > 0) | (C > 0), np.nan, 0))


TEACH = {}
def teacher(id, dur, a=0.):
    if id not in TEACH:
        r = next(r for r in json.load(open(A["teachers"], encoding="utf8")) if r["id"] == id); x = np.fromfile(r["file"], "<f4").astype(float); TEACH[id] = Clip(x, praat(x))
    return TEACH[id].cut(a, dur)


def sung(hz, seed):
    """a vowel of a real reader at a given pitch per 5 ms (WORLD), with a natural wobble of about 10 cents; truth = that pitch"""
    import pyworld as pw
    r = "ord-1272-0" if np.median(hz) < 150 else "ord-1993-0"; x = resample_poly(row(r).x, 1, 3); f0, t = pw.harvest(x, 16000, f0_floor=60, f0_ceil=400); i = int(np.argmax(np.convolve(f0 > 0, np.ones(24), "valid"))) + 12
    sp, ap = pw.cheaptrick(x, f0, t, 16000)[i], pw.d4c(x, f0, t, 16000)[i]; g = rng_of("sung", seed); w = np.convolve(g.normal(size=len(hz) + 40), np.hanning(41) / np.sqrt(np.sum(np.hanning(41) ** 2)), "valid")[:len(hz)]
    hz = np.asarray(hz) * 2 ** (.1 * w / 12); y = resample_poly(pw.synthesize(hz, np.repeat(sp[None], len(hz), 0), np.repeat(ap[None], len(hz), 0), 16000), 3, 1); n = len(hz) // 2
    y = y[:n * 480]; e = np.minimum(1, np.minimum(np.arange(len(y)), np.arange(len(y))[::-1]) / 2400); c = Clip(y * e, hz[::2][:n]); c.truth[:4] = c.truth[-4:] = np.nan; return c


def speaker(x):
    """as a microphone hears a computer's loudspeaker: 180-7000 Hz and one echo"""
    y = sosfilt(butter(2, [180, 7000], "bandpass", fs=FS, output="sos"), x); d = int(.011 * FS); y[d:] += .5 * y[:-d].copy(); return y


def cheap(x, seed):
    import torch
    sys.path.insert(0, A["mics"]); from cheapmic import draw_train; import suppress
    P, _ = draw_train(1, 1., seed, ["cheapmic"], snr=(3., 12.)); y = suppress.damage_batch(torch.tensor(x[None], dtype=torch.float32), FS, params=P, seed=seed)[0].numpy(); return np.nan_to_num(y).astype(float)[:len(x)]


def turning(q, x, deep, light, how, dur=29., every=5.):
    """a reader's running voice with its own cycles laid at new moments through its own filter (fall_sets.py): deep and doubled, light, deep ... Every second closure of the deep voice is weaker, duller and late, drawn for each voiced stretch as real doubled
    voice has it (even_sets2.py, S5 and S6); the truth counts every closure. q: the reader's row; how: per change "flow" (inside a voiced stretch) or "pause" (at the first sound after one) -> Clip, [first moment of a part]"""
    import tempfile; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "pitch", "net")); import even_sets as E, even_sets2 as E2, fall_sets as F2
    f = os.path.join(tempfile.mkdtemp(), "reader.f32"); resample_poly(np.asarray(np.load(A["train"].split(",")[1], mmap_mode="r")[q, :int((dur + 1) * 16000)], float) / 32768, 3, 1).astype("<f4").tofile(f); S = F2.Running(dict(file=f, sex=x), 0, dur); os.remove(f)
    g = rng_of("turns", q); y = S.voiceless(); cuts, runs, sides, low = [0.], [], [], True
    for i, q in enumerate(S.all):
        want = how[len(cuts) - 1] if len(cuts) <= len(how) and q[-1] > cuts[-1] + every else None; cut = None
        if want == "pause" and i and q[0] - S.all[i - 1][-1] > .12 and q[0] > cuts[-1] + every: cut = q[0]
        if want == "flow" and q[-1] - q[0] > .36: cut = max(q[0] + .16, min(cuts[-1] + every, q[-1] - .18))
        m = S.melody(q); size, shelf, late = E2.like_real(x, g); jit = float(g.uniform(.003, .01)); at_, run, n, old = q[0], [], 0, None
        while at_ < q[-1]:
            if cut is not None and at_ >= cut: cuts.append(at_); low, n, cut = not low, 0, None
            hz = float(np.clip((deep if low else light) * m(at_), *((78, 130) if low else (165, 260)))); c, lead = S.cycle(q, at_); loud = np.exp(g.normal(0, .04)); move = 0.
            if low: move = max(0., late if n % 2 else -late) / hz
            if low and n % 2: F2.add(y, size * loud * E2.second(old, c, shelf), at_ + move - lead - E2.PAD / 16000)
            else: F2.add(y, c * loud, at_ + move - lead)
            run.append(at_ + move); sides.append((at_, low)); old = c; n += 1; at_ += np.exp(g.normal(0, jit)) / hz
        runs.append(run)
    c, _ = F2.truth(S, runs); at_, side = (np.array(v) for v in zip(*sides)); kind = np.where(side[np.clip(np.searchsorted(at_, np.arange(len(c)) * .01, "right") - 1, 0, len(at_) - 1)] & (np.nan_to_num(c) > 0), 4, 0)
    return Clip(resample_poly(E.spoken(y, S.A), 3, 1), c, kind), cuts


class Scene:
    def __init__(s, id, sex, goal, rate=FS): s.id, s.sex, s.goal, s.rate = id, sex, goal, rate; s.x, s.t, s.k, s.o, s.parts = [], [], [], [], []; s.quiet(2)
    def add(s, name, c, db=VOICE, gap=.4, **part):
        a = sum(map(len, s.t)) / 100; x = c.x if db is None else at(c.x, db); f = np.minimum(1, np.minimum(np.arange(len(x)), np.arange(len(x))[::-1]) / 240); s.x.append(x * f); s.t.append(c.truth); s.k.append(c.kind); s.o.append(c.other)
        s.parts.append(dict(name=name, a=round(a, 2), b=round(a + len(c.truth) / 100, 2), **{**dict(voice=None, sound=None, sex=s.sex, person=None, tag=None), **part}))
        if gap: s.quiet(gap)
    def quiet(s, dur, name="room"): n = int(dur * 100); s.add(name, Clip(np.zeros(n * 480), np.zeros(n)), None, 0, sound="room")
    def turns(s, person, clip, cuts):
        """one sound with several parts, deep and light in turn"""
        s.add(person, clip); a, b = s.parts[-2 if s.parts[-1]["name"] == "room" else -1]["a"], round(len(clip.truth) / 100, 2); k = next(i for i in range(len(s.parts) - 1, -1, -1) if s.parts[i]["name"] == person); base = s.parts[k]
        s.parts[k:k + 1] = [{**base, "name": f"{person} {'light' if i % 2 else 'deep, doubled'} {i // 2 + 1}", "a": round(a + u, 2), "b": round(a + v, 2), "voice": "light" if i % 2 else "creak", "person": person, "tag": "turn"} for i, (u, v) in enumerate(zip(cuts, [*cuts[1:], b]))]
    def alone(s, name, c, db, dur, sound): s.add(name, c.cut(0, dur), db, 0, sound=sound)
    def end(s, tail=1.5):
        s.quiet(tail); x = np.concatenate(s.x); x = np.clip(x + noise(len(x), rng_of(s.id), -62), -.98, .98); t = np.concatenate(s.t); import soundfile as sf
        y = x if s.rate == FS else resample_poly(x, 147, 160); sf.write(f"{OUT}/{s.id}.wav", y, s.rate, subtype="PCM_16"); q = lambda v: [-1 if np.isnan(z) else round(float(z), 1) for z in v]
        json.dump(dict(id=s.id, rate=s.rate, seconds=round(len(t) / 100, 2), sex=s.sex, goal=s.goal, parts=s.parts, truth=q(t), kind=[int(v) for v in np.concatenate(s.k)], other=q(np.concatenate(s.o))), open(f"{OUT}/{s.id}.json", "w"))
        v = t > 0; k = np.concatenate(s.k); print(f"{s.id:14s} {len(t) / 100:5.1f} s  voice {v.sum() / 100:5.1f} s  creak {(v & (k > 0)).sum() / 100:4.1f} s  undecided {np.isnan(t).sum() / 100:4.1f} s", flush=True)


def want(id): return not ONLY or id in ONLY
SEXES = (("men", "M", "masculine", "deep"), ("women", "F", "feminine", "light"))
REAL = dict(M=("avid-spk32", "avid-spk19", "avid-spk41", "avid-spk04"), F=("avid-spk13", "avid-spk25", "avid-spk40", "avid-spk47"))
SIM = dict(M=(("sim-creak652-men", "doubled"), ("sim2-1272-doubled", "doubled"), ("sim2-2428-fry", "fry"), ("sim2-3170-fry", "fry")), F=(("sim2-84-doubled", "doubled"), ("sim2-1988-doubled", "doubled"), ("sim2-2412-fry", "fry"), ("sim2-3853-fry", "fry")))
PLAIN = dict(M=("ord-6295-0", "ord-652-0", "ord-3000-0", "ord-3752-0"), F=("ord-3536-0", "ord-2035-0", "ord-3081-0", "ord-3853-0"))
TWO = dict(M=(("low-loep010L", "high-earsp010-H"), ("low-loep022L", "high-earsp022-H")), F=(("low-earsp032-L", "high-earsp032-H"), ("low-earsp033-L", "high-earsp033-H")))
VIDEO = dict(M="ord-1993-0", F="ord-1272-0")        # the voice in the video: the other sex, a real reader

for name, x, goal, own in SEXES:
    if want(f"creak-{name}"):
        s = Scene(f"creak-{name}", x, goal)
        for p in REAL[x]: s.add(p, pick(f"{p}-creak", 13.5, True), voice="creak", person=p, tag="real")
        s.end()
    if want(f"fry-{name}"):
        s = Scene(f"fry-{name}", x, goal)
        for p, tag in SIM[x]: s.add(p, pick(p, 13.5), voice="creak", person=p, tag=tag)
        s.end()
    if want(f"speech-{name}"):
        s = Scene(f"speech-{name}", x, goal)
        for p in PLAIN[x]: s.add(p, pick(p, 13.5), voice=own, person=p, tag="plain")
        s.end()
    if want(f"switch-{name}"):
        s = Scene(f"switch-{name}", x, goal)
        for lo, hi in TWO[x]:
            for r in range(2):
                for id, v in ((lo, "deep"), (hi, "light")): c = pick(id, 15); s.add(id, c.cut(7.5 * r, 7), gap=.3, voice=v, person=lo, tag="switch")
        s.end()
    if want(f"video-{name}"):
        s = Scene(f"video-{name}", x, goal); v = row(VIDEO[x]); v = Clip(at(speaker(v.x), 0), v.truth); me = row(PLAIN[x][0]); s.add("alone", me.cut(0, 9), voice=own, person="me", tag="clean")
        for i, db in enumerate((-10, -14, -18)):
            w = v.cut(9.5 * i, 9.5); w.x *= 10 ** ((VOICE + db) / 20); only = Clip(w.x, np.zeros(len(w.truth)), None, w.truth).cut(0, 8); s.add(f"video {db} dB", only, None, 0, sound="video", tag=str(db))
            m = me.cut(9 + 7 * i, 7); w = v.cut((9.5 * i + 13) % 23, 7); s.add(f"voice over video {db} dB", Clip(at(m.x, VOICE) + w.x * 10 ** ((VOICE + db) / 20), m.truth, None, w.truth), None, .2, voice=own, person="me", tag=f"over {db}")
        s.end()
    if want(f"webcam-{name}"):
        s = Scene(f"webcam-{name}", x, goal); L = [(PLAIN[x][1], own, "plain"), (PLAIN[x][2], own, "plain"), (SIM[x][0][0], "creak", "doubled"), (REAL[x][0] + "-creak", "creak", "real")]
        for i, (p, v, tag) in enumerate(L): s.add(p, pick(p, 13.5, tag == "real").through(lambda y: cheap(at(y, VOICE), 31 + i)), voice=v, person=p, tag="webcam " + tag)
        s.end()
    if want(f"at44-{name}"):
        s = Scene(f"at44-{name}", x, goal, 44100); lo, hi = TWO[x][0]
        s.add(PLAIN[x][3], pick(PLAIN[x][3], 12), voice=own, person=PLAIN[x][3], tag="plain"); s.add(REAL[x][1], pick(REAL[x][1] + "-creak", 12, True), voice="creak", person=REAL[x][1], tag="real"); s.add(SIM[x][1][0], pick(SIM[x][1][0], 12), voice="creak", person=SIM[x][1][0], tag="doubled")
        for id, v in ((lo, "deep"), (hi, "light"), (lo, "deep")): s.add(id, pick(id, 7), gap=.3, voice=v, person=lo, tag="switch")
        s.end()

if want("teachers"):
    s = Scene("teachers", "T", "feminine")
    for p in ("002", "003"):
        for r in range(2): s.add(p + " deep", teacher(f"vvd{p}-low-low-high", 7, 7. * r), gap=.3, voice="deep", person=p, tag="switch"); s.add(p + " light", teacher(f"vvd{p}-high-high-low" if p == "003" else "vvd002-high-med-low", 7, 7. * r), gap=.3, voice="light", person=p, tag="switch")
    s.end()
if want("soft-light"):
    s = Scene("soft-light", "-", "feminine")
    for id in ("light-84", "light-2902", "light-1993", "light-3752"): s.add(id, pick(id, 13.5), -36, voice="light", sex=ROWS[id]["sex"], person=id, tag="flute")
    s.end()
if want("quiet"):
    s = Scene("quiet", "-", "exploring"); s.add("man", pick(PLAIN["M"][2], 7), gap=0, voice="deep", sex="M", person="q1", tag="then silence"); s.quiet(9, "silence")
    s.add("woman", pick(PLAIN["F"][2], 7), gap=0, voice="light", sex="F", person="q2", tag="then silence"); s.quiet(8, "silence")
    for id, db in (("esc-keyboard_typing", -40), ("esc-door_wood_knock", -34), ("esc-vacuum_cleaner", -38), ("esc-thunderstorm", -38), ("esc-dog", -34), ("col-brown-35", -40)): s.alone(id.split("-", 1)[1], row(id), db, 5, "noise")
    s.end()
if want("hum-music"):
    s = Scene("hum-music", "-", "exploring"); s.alone("hum 50 Hz", row("hum50"), None, 7, "hum"); s.alone("fan 88 Hz", row("fan88"), None, 7, "hum")
    for x, id in (("M", "noise-2078-hum10"), ("F", "noise-2035-hum10")): s.add(id, pick(id, 9), voice="deep" if x == "M" else "light", sex=x, person=id, tag="hum under the voice")
    s.quiet(5, "silence"); s.alone("music 1", row("musiconly-F0"), -36, 7, "music"); s.alone("music 2", row("musiconly-M0"), -36, 7, "music"); s.quiet(1)
    for x, id in (("F", "whisper-84"), ("M", "whisper-174")): s.alone(f"whisper {x}", row(id), None, 6, "whisper")
    s.end()
if want("held"):
    s = Scene("held", "-", "exploring")
    for x, lo, hi in (("M", 85, 170), ("F", 165, 330)): s.add(f"glide {x}", sung(np.r_[np.geomspace(lo, hi, 800), np.geomspace(hi, lo, 800)], 1), voice="held", sex=x, person="glide" + x, tag="glide")
    for x, id in (("M", "held-0"), ("F", "held-84")): s.add(f"held note {x}", pick(id, 9) if x == "M" else row(id).cut(0, 9), voice="held", sex=x, person=id, tag="note")
    for id, w in (("voc-8", "low"), ("voc-12", "high"), ("voc-28", "low"), ("voc-29", "high")): s.add(f"singer, {w}", pick(id, 7), voice="held", person=id, tag="singing")
    s.end()
if want("turns") and "train" in A:
    s = Scene("turns", "-", "feminine")
    left = sorted((int(q["speaker"]), k, q["sex"]) for k, q in enumerate(json.load(open(A["train"].split(",")[0], encoding="utf8"))) if k % 25 == 0)        # labels.py trains on none of these
    for x, deep, light, how in (("F", 105, 215, ("pause", "flow", "flow", "pause")), ("M", 95, 195, ("flow", "pause", "pause", "flow"))):
        clip, cuts = next((c, u) for c, u in (turning(k, x, deep, light, how) for _, k, sex in left if sex == x) if len(u) == 5 and len(c.truth) / 100 - u[-1] > 3)        # the first in whose piece all four changes find a place
        s.sex = x; s.turns(f"turns{x}", clip, cuts)
    s.sex = "-"; s.end()
