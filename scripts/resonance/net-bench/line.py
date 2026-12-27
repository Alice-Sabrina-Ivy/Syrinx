"""line.py -- a line as the user would see it on a bench set: raw answers -> readout.py -> shown value, stated error, hidden moments. Percent of formant change.

  L = Line(bench, raw, "N1")      a network of this study (constants from <raw>/N1/const.json, or unit constants before the fit)
  L = Line(bench, raw, "T2")      the test line before this study (measurements/resonance-desktop-2026-12-16.md; its weights are not in the repository): no error size, always shown
  L = Line(bench, raw, "S0")      the shipped line (gate.mjs): its posts, divided by its own response to +/-12 %
  L = Line(bench, raw, "T2+S0")   the test line with half of its slow correction toward the shipped line
  v = L.view("live", h=.6, gate="app")   v.x, v.shown, v.held, v.s (R, T); v.voice = scored moments; v.on = inside the stream
"""
import json, os
from types import SimpleNamespace
import numpy as np
import readout as RO
from common import *

T2_PLACE = (-0.07365, 0.08107)      # T2's typical man and woman
T2_RESPONSE = 0.9064
_sets = {}


def the_set(bench, name):
    if (bench, name) not in _sets:
        s = _sets[(bench, name)] = Set(bench, name); T = int(s.T.max()); R = len(s.rows)
        s.idx = np.arange(R)
        s.on = np.arange(T)[None] < s.T[:, None]
        s.V = s.pad(s.voice, s.idx) > 0
        s.truth = np.stack([truth(r, T) for r in s.rows])
        s.since = np.stack([since_change(r, T, 0.0) for r in s.rows])
        s.time = (np.arange(T) + 1) * 0.02
        s.tenth = np.arange(T) % 5 == 2      # ten values a second, from the middle of each tenth
        g = lambda k: np.array([r[k] for r in s.rows], object)
        s.sex, s.voice_id, s.cond, s.kind, s.grp, s.id = (g(k) for k in ("sex", "voice", "cond", "kind", "grp", "id"))
        s.row = {r["id"]: i for i, r in enumerate(s.rows)}
    return _sets[(bench, name)]


class Line:
    def __init__(s, bench, raw, name, const=None):
        s.bench, s.raw, s.name, s.posts = bench, raw, name, name.endswith("S0")
        s.plain = name in ("T2", "S0", "T2+S0")      # no error size: always shown
        f = f"{raw}/{name}/const.json"
        s.c = const or (json.load(open(f)) if os.path.exists(f) else {})
        s.cache, s.places = {}, {}
        if name == "S0": s.unit = s.c.get("unit") or 1.0

    def constants(s):
        return (0.0, 0.0, 0.0) if s.plain else (s.c.get("c1", 1.0), s.c.get("c2", 1.0), s.c.get("c3", 0.5))

    def has(s, st):
        return os.path.exists(f"{s.bench}/{st}.json") and all(os.path.exists(f"{s.raw}/{n}/{st}." + ("jsonl" if n == "S0" else "npy")) for n in s.name.split("+"))

    def raws(s, st):
        S = the_set(s.bench, st)
        if st not in s.cache:
            o = np.load(f"{s.raw}/{s.name.split('+')[0]}/{st}.npy")
            assert o.shape[1] == S.g0[-1], f"{s.name}/{st}: raw answers do not belong to this set"
            s.cache[st] = [S.pad(o[0], S.idx) * (1.0 if s.plain else s.c.get("gain", 1.0)), S.pad(o[1], S.idx, -12.0), S.pad(o[2], S.idx, -11.0)]
        return s.cache[st]

    def shipped(s, st):
        """the shipped line's posts at every step (nan = no reading yet, or not run), its own scale"""
        S = the_set(s.bench, st); u = np.full(S.V.shape, np.nan)
        for q in map(json.loads, open(f"{s.raw}/S0/{st}.jsonl")):
            t = np.array(q["t"]); y = np.array([np.nan if a is None else a for a in q["u"]], float)
            k = np.searchsorted(t, S.time + 1e-6, "right") - 1
            u[q["i"]] = np.where(k >= 0, y[np.maximum(k, 0)], np.nan)
        return np.where(S.on, u, np.nan)

    def ran(s, st):
        """rows on which this line was run at all: the shipped line knows only half of the live and background voices"""
        return np.isfinite(s.shipped(st)).any(1) if s.posts else np.ones(len(the_set(s.bench, st).rows), bool)

    def view(s, st, h=0.6, gate="clean", min_voice=None):
        S = the_set(s.bench, st)
        if s.name == "S0":
            x = s.shipped(st) / s.unit; shown = np.isfinite(x); ev = np.where(shown, 0, np.inf); sd = np.zeros_like(x); held = x
            return SimpleNamespace(set=S, x=x, ev=ev, s=sd, shown=shown, held=held)
        v, la, lb = s.raws(st); g = (S.pad(S.gate(gate), S.idx) > 0) & S.on
        x, xf, iK, bK = RO.average(v, la, lb, g, h) if s.plain else RO.two_speeds(v, la, lb, g, h, (s.c.get("d1", 1.0), s.c.get("d2", 1.0)))
        ev, sd = RO.errors(x, xf, iK, bK, s.constants())
        if s.name == "T2+S0":
            sh = s.shipped(st); a, b = T2_PLACE; net = (x * T2_RESPONSE - a) / (b - a); x = x + anchor(sh, net, g) * (b - a) / T2_RESPONSE
        mv = s.c.get("min_voice_s", 0) if min_voice is None else min_voice
        shown, held = RO.decide(x, ev, g, 0 if s.plain else mv)
        out = SimpleNamespace(set=S, x=100 * x, ev=100 * ev, s=100 * sd, shown=shown & S.on, held=100 * held, parts=(iK, bK, xf - x), gate=g)
        return out

    def level(s, st, a=0.0, b=None, gate=True):
        """information-weighted mean of every row between a and b seconds (one long reading); the shipped line: the median of its posts after 8 s"""
        S = the_set(s.bench, st)
        if s.name == "S0":
            x = np.where(S.time[None] > max(a, 8.0), s.shipped(st) / s.unit, np.nan)
            with np.errstate(all="ignore"): return np.array([np.nanmedian(r) if np.isfinite(r).any() else np.nan for r in x])
        v, la, _ = s.raws(st); w = np.exp(np.clip(la, *RO.LA)) * S.on * (S.time > a + 1e-9) * (S.time <= (b or 1e9) + 1e-9)
        if gate: w = w * S.V
        k = w.sum(1); y = np.where(k > 0, 100 * (w * v).sum(1) / np.maximum(k, 1e-30), np.nan)
        if s.name == "T2+S0":
            sh = s.shipped(st)
            p, q = T2_PLACE
            g = S.V & S.on
            net = (100 * 0 + v * T2_RESPONSE - p) / (q - p)
            y = y + 100 * anchor(sh, net, g)[np.arange(len(y)), S.T - 1] * (q - p) / T2_RESPONSE
        return y

    def place(s, ref, from_s):
        """the clean place a row is compared with"""
        st, i = ref.split("/", 1)
        if (st, from_s) not in s.places:
            s.places[(st, from_s)] = dict(zip(the_set(s.bench, st).row, s.level(st, from_s))) if s.has(st) else {}
        return s.places[(st, from_s)].get(i, np.nan)

    def clean(s, st):
        return np.array([s.place(r["ref"], r["ref_from_s"]) if r["ref"] else 0.0 for r in the_set(s.bench, st).rows])


def anchor(shipped, net, g, half=20.0, prior=3.0, share=0.5):
    """createAnchor of the test page: half of a slow average of (shipped - network), 20 s of speech, pulled to 0 by 3 s"""
    ok = np.isfinite(shipped) & np.isfinite(net) & g; d = 0.5 ** (0.02 / half); a = b = np.zeros(len(net)); out = np.zeros(net.shape)
    y = np.where(ok, np.nan_to_num(shipped) - np.nan_to_num(net), 0) * 0.02
    for t in range(net.shape[1]):
        k = ok[:, t]; a = np.where(k, a * d + y[:, t], a); b = np.where(k, b * d + 0.02, b); out[:, t] = share * a / (b + prior)
    return out
