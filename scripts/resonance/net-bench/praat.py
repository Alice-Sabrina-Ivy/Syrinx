"""praat.py -- the Praat steps of make.py, run in worker processes (they hold Python's lock)."""
import numpy as np


def start():
    import common
    common.idle()


def track(x):
    """pitch at every 20 ms step (0 = none) and voice = a pitch within the last 0.2 s"""
    import parselmouth
    p = parselmouth.Sound(np.asarray(x, float), 16000).to_pitch_ac(0.01, 60, pitch_ceiling=450)
    f, T = p.selected_array["frequency"], len(x) // 320
    t = (np.arange(T) + 1) * 0.02
    on = np.interp(t, p.xs(), (f > 0).astype(float)) > 0.5
    k = np.clip(np.round((t - p.xs()[0]) / 0.01).astype(int), 0, len(f) - 1)
    last = np.maximum.accumulate(np.where(on, np.arange(T), -99))
    return (np.arange(T) - last <= 10).astype(np.uint8), np.where(on, f[k], 0).astype(np.float16)


def change(x, formant=1.0, semitones=None, hz=None, duration=1.0):
    """Praat's Change gender: formants times `formant`, median pitch moved, duration times `duration`; everything else kept"""
    import parselmouth
    from parselmouth.praat import call
    s = parselmouth.Sound(np.asarray(x, float), 16000)
    m = 0.0
    if hz:
        m = float(hz)
    elif semitones:
        m = call(s.to_pitch_ac(0.01, 60, pitch_ceiling=500), "Get quantile", 0, 0, 0.5, "Hertz") * 2 ** (semitones / 12)
    y = call(s, "Change gender", 60, 500, formant, m, 1, duration).values[0]
    return (y[:len(x)] if duration == 1.0 else y).astype(np.float32)


def median_pitch(x):
    import parselmouth
    f = parselmouth.Sound(np.asarray(x, float), 16000).to_pitch_ac(0.01, 60, pitch_ceiling=450).selected_array["frequency"]
    return float(np.median(f[f > 0])) if (f > 0).any() else 0.0


def pitch10(x):
    """pitch every 10 ms, frame k centred on k * 10 ms (for rebuilding speech)"""
    import parselmouth
    p = parselmouth.Sound(np.asarray(x, float), 16000).to_pitch_ac(0.01, 60, pitch_ceiling=450)
    return np.nan_to_num([p.get_value_at_time(k * 0.01) or 0 for k in range(len(x) // 160 + 1)])


def call_one(job):
    f, a, k = job
    return globals()[f](*a, **k)


def _formants(y, ceiling, middle=False):
    """median F1-F4 (Burg, 25 ms) over the voiced frames, or over the middle half of a held vowel"""
    import parselmouth
    s = parselmouth.Sound(np.asarray(y, float), 16000); f = s.to_formant_burg(0.01, 5, ceiling, 0.025, 50); p = s.to_pitch_ac(0.01, 60, pitch_ceiling=700); t = np.array(f.ts())
    k = (t > 0.25 * s.duration) & (t < 0.75 * s.duration) if middle else np.array([(p.get_value_at_time(q) or 0) > 0 for q in t])
    return t[k], np.array([[f.get_value_at_time(n, q) for n in (1, 2, 3, 4)] for q in t[k]])


def _raised(y, semitones):
    """the same sound with its pitch moved and its formants kept (overlap-add at the pulses)"""
    import parselmouth
    from parselmouth.praat import call
    s = parselmouth.Sound(np.asarray(y, float), 16000); m = call(s, "To Manipulation", 0.01, 60, 700); t = call(m, "Extract pitch tier")
    call(t, "Multiply frequencies", 0, s.duration, 2 ** (semitones / 12)); call([t, m], "Replace pitch tier"); return call(m, "Get resynthesis (overlap-add)").values[0]


def vowel_changes(X, ceiling, share):
    """X {(vowel, l | n | h): sound} -> {vowel: measured change of the weighted formants from low to high pitch in percent, with (measured) and without (raw) taking off what the pitch alone does to the
    measurement}; share = how much of a true change the program reports, per formant"""
    import parselmouth
    from common import WEIGHTS
    o, c, W = {}, np.array(share), np.array(WEIGHTS)
    med = lambda y: np.nanmedian(np.log(_formants(y, ceiling, True)[1]), 0)
    for v in sorted({q for q, _ in X}):
        def f0(y): f = parselmouth.Sound(np.asarray(y, float), 16000).to_pitch_ac(0.01, 60, pitch_ceiling=700).selected_array["frequency"]; return float(np.median(f[f > 0])) if (f > 0).sum() > 10 else np.nan
        lo, hi = X[(v, "l")], X[(v, "h")]; st = 12 * np.log2(f0(hi) / f0(lo))
        if not np.isfinite(st): continue
        raw = 100 * (med(hi) - med(lo)) / c; art = 100 * (med(_raised(lo, st)) - med(_raised(lo, 0.0))) / c
        o[v] = dict(measured=float((raw - art) @ W), raw=float(raw @ W))
    return o


def pitch_artefact(x, semitones, ceiling):
    """{style: apparent change of F1-F4 in percent when only the pitch is moved}"""
    t0, a = _formants(_raised(x, 0.0), ceiling); o = {}
    for k, st in semitones.items():
        t1, b = _formants(_raised(x, st), ceiling); i = np.clip(np.searchsorted(t1, t0 - 1e-4), 0, len(t1) - 1); ok = np.abs(t1[i] - t0) < 1e-3
        o[k] = (100 * np.nanmedian(np.log(b[i[ok]] / a[ok]), 0)).tolist()
    return o
