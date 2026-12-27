"""readout.py -- the shown resonance line, exactly as it runs live (plan of 2026-12-21, sections 4, 15 and 17).

The network answers every 20 ms: v (value, ln; divided by the network's own response to exact changes of clean held-out voices, one number per network, `gain`), la = ln w (information of this step, 1 / ln^2), lb = ln b (lasting variance, ln^2).
For every half-life h, on the clock, also while the gate is closed (g = 0):
    d = .5 ^ (.02 / h);  A = A d + g w v;  K = K d + g w;  B = B d + g w b
    x  = A / K                         the slow average
    x' = the same at h / 5             the fast average, with its K', B'
    a  = (|x' - x| / sqrt(d1 / K' + d2 B' / K') - GIVE) / (ALL - GIVE), kept within 0 and 1: how far the two disagree, in the errors of that difference on unchanged held-out voices (d1, d2)
    shown value = x + a (x' - x); K and B / K move over to the fast ones in the same way: on an unchanged voice the slow average stands, during a change the fast one takes over
    V  = c1 / K + c2 B / K             evidence part of the variance
    s  = sqrt(V + c3 (x' - shown)^2)   the stated error (the band that is drawn)
(`average`, one plain average with x' at h / 3, is the present test line's.)
Shown by sqrt(V) alone: hidden above HIDE, shown again at SHOW. Hidden = the last shown value is held and dimmed.
min_voice_s = 1: nothing is shown before 1 s of gated sound.

`average` / `decide` work on whole streams (numpy, (B, T)); `Readout` is the step-by-step version the app copies. Both are compared in selftest.py.
Values are in ln; HIDE and SHOW too (0.05 = 5 %).
"""
import math
import numpy as np
from scipy.signal import lfilter

STEP = 0.02
HALF_LIVES = (0.3, 0.45, 0.6, 0.8, 1.0, 1.2)      # the plain average
SLOW = (0.75, 1.0, 1.5, 2.0, 2.5, 3.0)            # the slow one of the two; the fast one has a fifth of it
FAST, GIVE, ALL = 5, 1.0, 3.0
HIDE, SHOW = 0.05, 0.043
LA, LB = (-12.0, 12.0), (-30.0, -2.0)


def decay(h):
    return 0.5 ** (STEP / h)


def leaky(z, h):
    """running sum with weights halving every h seconds; z (..., T)"""
    return lfilter([1.0], [1.0, -decay(h)], z, axis=-1)


def average(v, la, lb, gate, h):
    """v, la, lb, gate (B, T) -> x, x_fast (ln; nan before the first gated step), 1 / K, B / K"""
    w = np.exp(np.clip(np.asarray(la, float), *LA)) * gate
    wv, wb = w * v, w * np.exp(np.clip(np.asarray(lb, float), *LB))
    K = leaky(w, h)
    Kf = leaky(w, h / 3)
    none = np.cumsum(w > 0, -1) == 0
    K, Kf = np.where(none, np.nan, np.maximum(K, 1e-30)), np.where(none, np.nan, np.maximum(Kf, 1e-30))
    return leaky(wv, h) / K, leaky(wv, h / 3) / Kf, 1 / K, leaky(wb, h) / K


def two_speeds(v, la, lb, gate, h, d=(1.0, 1.0)):
    """like average(): the slow average, giving way to the fast one while the two disagree"""
    x, _, iK, bK = average(v, la, lb, gate, h); y, _, iF, bF = average(v, la, lb, gate, h / FAST)
    a = np.clip((np.abs(y - x) / np.sqrt(d[0] * iF + d[1] * bF + 1e-9) - GIVE) / (ALL - GIVE), 0, 1)
    return x + a * (y - x), y, iK + a * (iF - iK), bK + a * (bF - bK)


def errors(x, xf, iK, bK, c):
    """c = (c1, c2, c3) -> sqrt(V), stated error s"""
    V = c[0] * iK + c[1] * bK
    return np.sqrt(V), np.sqrt(V + c[2] * (xf - x) ** 2)


def decide(x, ev, gate, min_voice_s=0.0):
    """x, ev = sqrt(V) (B, T) -> shown (bool), held value (nan where nothing has been shown yet)"""
    B, T = x.shape
    ev = np.where(np.isfinite(ev) & np.isfinite(x), ev, np.inf)
    if min_voice_s:
        ev = np.where(np.cumsum(gate, -1) * STEP < min_voice_s - 1e-9, np.inf, ev)
    t = np.arange(T)[None]
    # hysteresis without a loop: the last step that forced a state decides (>HIDE forces off, <=SHOW forces on; off at the start)
    on = np.maximum.accumulate(np.where(ev <= SHOW, t, -1), -1)
    off = np.maximum.accumulate(np.where(ev > HIDE, t, -1), -1)
    shown = on > off
    last = np.maximum.accumulate(np.where(shown, t, -1), -1)
    held = np.where(last >= 0, np.take_along_axis(x, np.maximum(last, 0), -1), np.nan)
    return shown, held


class Readout:
    """one stream, one step at a time (reference for the app's readout.js)"""

    def __init__(self, h, c, min_voice_s=0.0, d=(1.0, 1.0)):
        self.dd = d
        self.d, self.df, self.c, self.need = decay(h), decay(h / FAST), c, min_voice_s
        self.A = self.K = self.B = self.Af = self.Kf = self.Bf = 0.0
        self.voiced, self.shown, self.held = 0.0, False, None

    def step(self, v, la, lb, gate):
        w = math.exp(min(LA[1], max(LA[0], la))) if gate else 0.0
        b = math.exp(min(LB[1], max(LB[0], lb)))
        self.A, self.K, self.B = self.A * self.d + w * v, self.K * self.d + w, self.B * self.d + w * b
        self.Af, self.Kf, self.Bf = self.Af * self.df + w * v, self.Kf * self.df + w, self.Bf * self.df + w * b
        self.voiced += STEP if gate else 0.0
        if self.K <= 0:
            return dict(value=None, error=None, shown=False)
        K, Kf = max(self.K, 1e-30), max(self.Kf, 1e-30)
        x, xf, iK, bK, iF, bF = self.A / K, self.Af / Kf, 1 / K, self.B / K, 1 / Kf, self.Bf / Kf
        a = min(1.0, max(0.0, (abs(xf - x) / math.sqrt(self.dd[0] * iF + self.dd[1] * bF + 1e-9) - GIVE) / (ALL - GIVE)))
        x, V = x + a * (xf - x), self.c[0] * (iK + a * (iF - iK)) + self.c[1] * (bK + a * (bF - bK))
        ev = math.sqrt(V) if self.voiced >= self.need - 1e-9 else math.inf
        self.shown = True if ev <= SHOW else False if ev > HIDE else self.shown
        if self.shown:
            self.held = x
        return dict(value=x if self.shown else self.held, error=math.sqrt(V + self.c[2] * (xf - x) ** 2), shown=self.shown)


def fit_constants(e, iK, bK, move, weight=None):
    """c1, c2, c3 >= 0 by likelihood: e = shown - truth, move = (x' - x)^2; robust as the loss (errors beyond 2.5 stated ones count linearly)"""
    from scipy.optimize import minimize
    e, iK, bK, move = (np.asarray(q, float).ravel() for q in (e, iK, bK, move))
    wt = np.ones_like(e) if weight is None else np.asarray(weight, float).ravel()
    wt = wt / wt.sum()

    def cost(p):
        c = np.exp(p)
        V = c[0] * iK + c[1] * bK + c[2] * move + 1e-9
        z = np.abs(e) / np.sqrt(V)
        return float((wt * (0.5 * np.log(V) + np.where(z < 2.5, 0.5 * z * z, 2.5 * z - 3.125))).sum())
    best = min((minimize(cost, np.log(p0), method="Nelder-Mead", options=dict(maxiter=600, xatol=1e-3, fatol=1e-6)) for p0 in ((1, 1, 0.5), (0.3, 3, 1), (3, 0.3, 0.1))), key=lambda r: r.fun)
    return [float(q) if q > 1e-4 else 0.0 for q in np.exp(best.x)]
