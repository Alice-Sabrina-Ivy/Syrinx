"""guards.py -- the guards of measurements/pitch-net-prereg-2026-12-21.md with amendment 1: what a new detector may not lose against this branch's worker, women and men each.
Every guard is a share (sums per speaker) or a median (lists per speaker), so that the same drawing of speakers gives the interval of the difference. bench.py calls report().

A blocking guard fails when its value is past twice its limit, or past its limit with a 90 % interval that leaves out "no change" (so with a limit of 0 every value past 0 fails).
The others are printed with the same reading and block nothing. Per voice: on clean, soft, light and 50-75 Hz speech nobody may lose more than 5 points of right or gain more than 5 of wrong."""
import os
import numpy as np
import score as SC

HOLD = 60          # frames of 10 ms: the longest run-on that is measured
near = SC.near
VOICE = "voice by voice, "
VOICES = ("ordinary", "soft voice", "light voice", "50-75 Hz")          # no single voice may be ruined there


def add(o, m, sex, who, num, den=None):
    d = o.setdefault((m, sex), {})
    if m.startswith(VOICE): d[who] = d.get(who, np.zeros(3)) + num
    elif den is None: d.setdefault(who, []).extend(np.atleast_1d(num).tolist())
    else: q = d.setdefault(who, np.zeros(2)); q += (num, den)


def runs(m): return np.flatnonzero(np.diff(np.r_[0, np.asarray(m, int), 0])).reshape(-1, 2)
def region(k):
    from scipy.ndimage import binary_dilation
    r = binary_dilation(k, iterations=SC.REGION); return lambda q: r[np.clip(np.round(q * 100).astype(int), 0, len(r) - 1)] & (q * 100 <= len(r))


def edges(o, s, d):
    """how long the line runs on after the last voiced frame, how late it starts: ms, at pauses of 150 ms and more"""
    v, z = np.nan_to_num(s.c) > 0, s.c == 0; n = len(v)
    for a, b in runs(v):
        if b + 15 < n and not v[b:b + 15].any() and z[b:b + 15].sum() >= 10: g = np.flatnonzero(d[b:b + HOLD] <= 0); add(o, "run-on", s.sex, s.speaker, 10. * (g[0] if len(g) else HOLD))
        if a >= 15 and not v[a - 15:a].any() and z[a - 15:a].sum() >= 10 and b - a >= 5: g = np.flatnonzero(d[a:a + HOLD // 2] > 0); add(o, "late start", s.sex, s.speaker, 10. * (g[0] if len(g) else HOLD // 2))


def changes(o, s, d):
    """after a voice switch: ms until the line is within 1.5 semitones of the new voice (at most 1 s); share of the time 300-1000 ms after it that is still an octave off"""
    n = len(s.c); at = s.row.get("changes") or np.arange(s.row["every"], n * .01 - .5, s.row["every"]); v = np.nan_to_num(s.c) > 0
    for t in at:
        i = int(round(t * 100)); w = np.flatnonzero(v[i:i + 100])
        if not len(w): continue
        i += w[0]; e = min(n, i + 100); k = v[i:e]; ok = k & (d[i:e] > 0) & near(d[i:e], np.nan_to_num(s.c[i:e], nan=1), .087); g = np.flatnonzero(ok); add(o, "time to the new voice", s.sex, s.speaker, 10. * (g[0] if len(g) else 100))
        k2 = np.flatnonzero(k[30:]) + i + 30
        if len(k2): x = np.abs(np.log2(np.maximum(d[k2], 1e-3) / s.c[k2])); add(o, "octave off after 300 ms", s.sex, s.speaker, ((x > .7) & (d[k2] > 0)).sum(), len(k2))


def collect(streams, det):
    """-> {(guard, sex): {speaker: [sum, count] or list}}"""
    H, line = det; o = {}
    for s in streams:
        L = line(s)
        if L is None: continue
        t, p = L; c, x, w = s.c, s.sex, s.speaker; n = len(c); d = SC.drawn(t, p, n, H); v = np.nan_to_num(c) > 0; ok = near(d, np.nan_to_num(c, nan=1), .06) & (d > 0); i = np.clip(np.round(t * 100).astype(int), 0, n - 1)
        def shares(tag, k, tol=.06):
            z = SC.values(d, c, k, tol); add(o, tag + ": right", x, w, z[1], z[0])
            if tag in VOICES: add(o, VOICE + tag, x, w, (z[1], z[3:7].sum(), z[0]))
            return z
        def flow(tag, k):       # what the line has more than the truth's own line of the same spacing, not below 0 (as in the look score): the true line has more pauses than the worker, which runs on through short ones
            q, u = SC.look(t, p, region(k)), own(s, H, k); add(o, tag + ": jumps", x, w, q[0] - u[0], q[4]); add(o, tag + ": holes", x, w, q[2] - u[2], q[4])
        if s.set == "ordinary":
            z = shares("ordinary", v); add(o, "ordinary: wrong", x, w, z[3:7].sum(), z[0]); flow("ordinary", v); u = c == 0; add(o, "pauses: shown", x, w, (d[u] > 0).sum(), u.sum()); edges(o, s, d); k = v & ok; add(o, "error, cents", x, w, 1200 * np.abs(np.log2(d[k] / c[k])))
        if s.set == "ordinary" or s.cell == "high voice":
            k = v & (c >= 200) & (c < 400)
            if k.any(): z = shares("200-400 Hz", k); add(o, "200-400 Hz: octave off", x, w, z[3] + z[4], z[0]); flow("200-400 Hz", k)
        if s.set == "low":
            k = v & (c >= 50) & (c < 75)
            if k.sum() > 50: shares("50-75 Hz", k)
        if s.set == "soft": shares("soft voice", v)
        if s.set == "light": shares("light voice", v)
        if s.set == "mics_real": shares("as recorded", v); q = SC.look(t, p, region(v)); u = own(s, H, v); add(o, "as recorded: look", x, w, [excess(q, u)])
        if s.set == "silence":
            add(o, "no voice: shown", "-", w, (p > 0).sum(), len(p)) if s.cell != "hum alone" else None; add(o, f"no voice, {s.cell}: shown", "-", w, (p > 0).sum(), len(p)) if s.cell not in ("hum alone", "coloured noise") else None; r = line(s, False)[1]
            if s.cell == "hum alone": h = t < 5; add(o, "hum alone, first 5 s, no gate: shown", "-", w, (r[h] > 0).sum(), h.sum()); add(o, "hum alone, later, no gate: shown", "-", w, (r[~h] > 0).sum(), (~h).sum()); add(o, "hum alone, later, as in the app: shown", "-", w, (p[~h] > 0).sum(), (~h).sum())
            else: add(o, "noise, no gate: shown", "-", w, (r > 0).sum(), len(r))
        if s.set == "in_noise" and s.other is not None:
            shares("hum under the voice", v); f = s.other[i]; cc = np.nan_to_num(c[i]); q = p > 0; add(o, "hum under the voice: on its line", x, w, (q & (near(p, f, .02) | near(p, 2 * f, .02) | near(p, f / 2, .02)) & ~near(p, np.maximum(cc, 1), .06)).sum(), len(p))
        if s.set == "others":
            if s.cell == "whisper": add(o, "whisper: shown", x, w, (p > 0).sum(), len(p))
            elif s.other is not None: f = s.other[i]; cc = np.maximum(np.nan_to_num(c[i]), 1); add(o, ("music" if "music" in s.cell else "second talker") + ": followed", x, w, ((p > 0) & (f > 0) & near(p, np.maximum(f, 1), .06) & ~near(p, cc, .06)).sum(), len(p))
            else: add(o, "music alone: shown", "-", w, (p > 0).sum(), len(p))
        if s.set == "held":
            shares("held notes", v, .03); flow("held notes", v)
            if "/steady/" in s.row["name"] and s.cell == "steady":
                q = np.flatnonzero(p > 0); m = int(round(1 / H)); g = [12 * np.log2(p[a:a + m]) for a in range(m, len(p) - 2 * m, m) if (p[a:a + m] > 0).all()]
                if g: add(o, "steady note, spread in 1 s", "-", w, [q.std() for q in g])
        if s.cell == "singing": shares("singing", v, .03)
        # made when the line ended at 400 Hz (decode.py CEILING; 700 since 2026-12-23): against a network decoded with the old limit it now counts right values as a fault
        if s.cell == "above 400 Hz": k = v & (c > 420); add(o, "above 400 Hz: shown", x, w, (d[k] > 0).sum(), k.sum())
        if s.set == "switches": changes(o, s, d)
    return o


def own(s, H, k):
    t, p = SC.sampled(s.filled, H); return SC.look(t, p, region(k))


def excess(q, u): f = lambda z: z[:4] / max(z[4], 1e-9); e = np.maximum(0, f(q) - f(u)); return float(min(500, e @ (1, .5, 1, 1)))


ONLY_PAST = ("light voice: right",)          # fails past its limit and not before, whatever the interval says (amendment 10: 0 without a margin blocked a network for .12 points)
# guard, how it is read (share in %, per minute, mean, median, slowest tenth), sense (+1: may not rise by more than the limit, -1: may not fall by more, 0: must stay under the limit), limit, blocking
LIST = [("ordinary: right", "%", -1, .5, 1), ("ordinary: wrong", "%", 1, .3, 1), ("ordinary: jumps", "/min", 1, 3, 1), ("ordinary: holes", "/min", 1, 3, 1), ("200-400 Hz: octave off", "%", 1, .1, 1), ("50-75 Hz: right", "%", -1, 1, 1), ("soft voice: right", "%", -1, 0, 1), ("light voice: right", "%", -1, .5, 1),
        ("second talker: followed", "%", 1, 1, 1), ("no voice: shown", "%", 1, .5, 1)] + [(f"no voice, {g}: shown", "%", 1, 3, 1) for g in ("animals", "engines", "alarms and bells", "weather and water", "household")] + [
        ("held notes: right", "%", -1, 1, 1), ("held notes: holes", "/min", 1, 3, 1), ("hum alone, first 5 s, no gate: shown", "%", 1, 1, 1), ("hum alone, later, no gate: shown", "%", 1, 1, 1), ("hum under the voice: right", "%", -1, .5, 1), ("hum under the voice: on its line", "%", 1, .5, 1),
        ("as recorded: right", "%", -1, 1, 1), ("as recorded: look", "mean", 1, 0, 1), ("time to the new voice", "median", 1, 25, 1), ("octave off after 300 ms", "%", 1, 1, 1),
        ("200-400 Hz: right", "%", -1, .5, 0), ("200-400 Hz: jumps", "/min", 1, 3, 0), ("noise, no gate: shown", "%", 1, 1, 0), ("music: followed", "%", 1, 1, 0), ("music alone: shown", "%", 1, 1, 0), ("whisper: shown", "%", 1, 1, 0), ("singing: right", "%", -1, .5, 0), ("hum alone, later, as in the app: shown", "%", 0, 5, 0), ("above 400 Hz: shown", "%", 1, .5, 0),
        ("pauses: shown", "%", 1, 1, 0), ("run-on", "median", 1, 25, 0), ("run-on", "tenth", 1, 25, 0), ("late start", "median", 1, 25, 0), ("late start", "tenth", 1, 25, 0), ("error, cents", "median", 1, 2, 0), ("steady note, spread in 1 s", "median", 0, .05, 0)]


def read(d, how, who, W=None):
    """d {speaker: ...} -> the number; W (draws, speakers) -> one per draw"""
    if how in ("%", "/min", "mean"):
        A = np.array([d[q] if how != "mean" else (sum(d[q]), len(d[q])) if q in d else (0, 0) for q in who], float) if how == "mean" else np.array([d.get(q, (0, 0)) for q in who], float); W = np.ones((1, len(who))) if W is None else W; v = (100 if how == "%" else 1) * (W @ A[:, 0]) / np.maximum(W @ A[:, 1], 1e-9); return np.maximum(v, 0) if how == "/min" else v
    L = [np.asarray(d.get(q, [])) for q in who]; f = (lambda v: np.median(v)) if how == "median" else (lambda v: np.percentile(v, 90))
    if W is None: return np.array([f(np.concatenate(L))])
    return np.array([f(np.concatenate([np.repeat(l, int(k)) for l, k in zip(L, w)] or [[0.]])) if sum(len(l) * k for l, k in zip(L, w)) else np.nan for w in W])


def compare(new, base, B=200):
    """-> one dict per guard and sex"""
    o = []; rng = np.random.default_rng(2)
    for m, how, sense, lim, block in LIST:
        for x in ("F", "M", "-"):
            a, b = new.get((m, x)), base.get((m, x))
            if not a or not b: continue
            who = sorted(set(a) & set(b)); n, w = read(a, how, who)[0], read(b, how, who)[0]; W = rng.multinomial(len(who), np.full(len(who), 1 / len(who)), B).astype(float); W = W[:60] if how in ("median", "tenth") else W
            e = read(a, how, who, W) - (read(b, how, who, W) if sense else 0); lo, hi = np.nanpercentile(e, [5, 95]); d = n - w if sense else n; worse = d if sense >= 0 else -d; sure = (lo if sense >= 0 else -hi) > 0
            o.append(dict(m=m, how=how, x=x, new=n, worker=w, d=d, lo=lo, hi=hi, sense=sense, lim=lim, block=bool(block), n=len(who), past=worse > lim + 1e-9, fail=worse > 2 * lim + 1e-9 or (worse > lim + 1e-9 and (sure or m in ONLY_PAST))))
    return o


def ruined(new, base, least=100):
    """[(kind of speech, sex, voice, right lost, wrong gained, frames)] past 5 points; voices with under a second of decided truth are not judged"""
    o = []
    for g in VOICES:
        for x in "FM":
            a, b = new.get((VOICE + g, x), {}), base.get((VOICE + g, x), {})
            for v in sorted(set(a) & set(b)):
                if a[v][2] < least: continue
                p, q = 100 * a[v][:2] / a[v][2], 100 * b[v][:2] / b[v][2]
                if q[0] - p[0] > 5 or p[1] - q[1] > 5: o.append((g, x, v, q[0] - p[0], p[1] - q[1], int(a[v][2])))
    return o


def broken(streams, det, base): new = collect(streams, det); return sum(r["fail"] and r["block"] for r in compare(new, base)) + len(ruined(new, base))


HUM = ("hum alone, first 5 s, no gate: shown", "hum alone, later, no gate: shown")


def no_veto(streams, plain, veto, base):
    """amendment 10: the line without the hum veto is preferred if it shows hum alone, after 5 s and as in the app, in at most 5 % of the time, and apart from the two guards that leave the voice detector out breaks nothing that the line with the veto keeps -> yes or no, the share, what it breaks"""
    a, b = (collect(streams, d) for d in (plain, veto)); f = lambda q: {(r["m"], r["x"]) for r in compare(q, base) if r["fail"] and r["block"] and r["m"] not in HUM} | {v[:3] for v in ruined(q, base)}; n = f(a) - f(b); z = a.get(("hum alone, later, as in the app: shown", "-"), {}); s = 100 * sum(v[0] for v in z.values()) / max(1, sum(v[1] for v in z.values())); return s <= 5 and not n, s, sorted(n)


# ---------------------------------------------------------------- moments without a decided reference
HARD = dict(ordinary="ordinary", low="50-75 Hz and low voices", soft="soft voice", light="light voice", mics_real="as recorded", in_noise="noise and hum", others="second talker, music", switches="voice switches", singing="singing")


def hard(streams, det, worker):
    """-> {(set, sex): [undecided frames, voiced or undecided frames, undecided where the two lines disagree]}, [the longest disagreement of each stream: (id, from, to in s)]"""
    o, L = {}, []
    for s in streams:
        if s.set not in HARD: continue
        a, b = det[1](s), worker[1](s)
        if a is None or b is None: continue
        n = len(s.c); d, e = SC.drawn(*a, n, det[0]), SC.drawn(*b, n, worker[0]); u = np.isnan(s.c); z = u & ((d > 0) != (e > 0) | ((d > 0) & (e > 0) & ~near(d, np.maximum(e, 1), .06))); q = o.setdefault((s.set, s.sex), np.zeros(3)); q += (u.sum(), (u | (np.nan_to_num(s.c) > 0)).sum(), z.sum()); r = runs(z)
        if len(r): i, j = r[np.argmax(r[:, 1] - r[:, 0])]; L.append((s.id, round(i * .01, 2), round(j * .01, 2)))
    return o, L


def report(streams, name, det, worker, out=None):
    new, base = collect(streams, det), collect(streams, worker); R = compare(new, base); V = ruined(new, base); f = [r for r in R if r["fail"] and r["block"]]
    print(f"\nGUARDS, {name} against this branch's worker: {len(f)} of {sum(r['block'] for r in R)} blocking guards FAIL, {len(V)} single voices ruined; {sum(r['fail'] for r in R if not r['block'])} of {sum(not r['block'] for r in R)} others past their limit")
    for r in R:
        s, l = r["sense"], r["lim"]; what = f"at most {l:g}" if s == 0 else f"{'+' if s > 0 else '-'}{l:g} allowed"; wide = "  (set too small to tell)" if r["hi"] - r["lo"] > 2 * l and l else ""; k = ("FAIL " if r["block"] else "over ") if r["fail"] else "~    " if r["past"] else "ok   "
        print(f"  {k}{'B' if r['block'] else ' '} {r['m'] + (' (' + r['how'] + ')' if r['how'] in ('median', 'tenth') else ''):40s} {dict(F='women', M='men').get(r['x'], 'all'):6s} {r['new']:8.2f} worker {r['worker']:8.2f}   difference {r['new'] - r['worker']:+7.2f} [{r['lo']:+.2f}, {r['hi']:+.2f}], {what}, {r['n']} speakers{wide}")
    for g, x, v, a, b, n in V: print(f"  FAIL B voice {v} ({'women' if x == 'F' else 'men'}, {g}): right {-a:+.1f}, wrong {b:+.1f} points ({n} frames)")
    h, L = hard(streams, det, worker); print("  Without a decided reference (share of voiced and undecided time; there the two lines disagree in): " + "; ".join(f"{HARD[k]} {dict(F='women', M='men').get(x, 'all')} {100 * q[0] / max(1, q[1]):.0f} % ({100 * q[2] / max(1, q[0]):.0f} %)" for (k, x), q in sorted(h.items())))
    if out:
        import json
        L.sort(key=lambda q: q[1] - q[2]); json.dump([dict(id=i, a=a, b=b) for i, a, b in L[:60]], open(out + "/hard.json", "w")); print(f"  the 60 longest of those moments: {os.path.basename(out)}/hard.json")
    return R
