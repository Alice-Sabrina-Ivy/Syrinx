"""sampled.py -- long notes of recorded instruments, from a set of samples in the DLS format (Windows has one: gm.dls; it is read where it is, nothing of it is kept). For held_sets.py beside it. Tests only."""
import struct
import numpy as np
from common import SR

# the names of the set's samples begin with these; those that go on for as long as somebody plays
KINDS = dict(flute=("FLUTE", "PNFLT", "RECDR"), clarinet=("CLARI", "CLRNT", "CLAR"), oboe=("OBOE", "EHORN", "BASSN"), violin=("VIOLN", "VIOLA"), cello=("CELL", "CONB"), strings=("STRNG", "SSTR"), trumpet=("TRMPT",), trombone=("TRMBN", "TUBA"), horn=("FHORN", "BRASS"), saxophone=("A_SAX", "T_SAX", "S_SAX", "B_SAX"), accordion=("ACCFR", "BANDO"), harmonica=("HARMO",), organ=("C_ORG", "EORG", "R_ORG", "60ORG", "DORG"), bagpipe=("BAGPP",), shakuhachi=("SHAKU", "OCARI", "BOTTL"))
PLAYED = ("flute", "clarinet", "oboe", "violin", "cello", "strings", "trumpet", "trombone", "horn", "saxophone", "shakuhachi")  # by breath or bow: a vibrato in two of three, and never quite steady


def read(path):
    """-> {kind: [(pitch of the sample as a note number, rate, samples, loop start, loop length)]}"""
    B = open(path, "rb").read(); out = {}

    def chunks(i, e):
        while i + 8 <= e: k, n = B[i:i + 4], struct.unpack("<I", B[i + 4:i + 8])[0]; a = i + 8; yield (B[a:a + 4], a + 4, a + n) if k == b"LIST" else (k, a, a + n); i = a + n + (n & 1)
    for k, a, e in chunks(12, len(B)):
        if k != b"wvpl": continue
        for _, a1, e1 in chunks(a, e):
            q = {}
            for k2, a2, e2 in chunks(a1, e1):
                if k2 == b"fmt ": q["rate"] = struct.unpack("<HHI", B[a2:a2 + 8])[2]
                elif k2 == b"wsmp": s, unity, fine, _, _, loops = struct.unpack("<IHhiII", B[a2:a2 + 20]); q["note"] = unity - fine / 100; q["loop"] = struct.unpack("<IIII", B[a2 + s:a2 + s + 16])[2:] if loops else None
                elif k2 == b"data": q["x"] = np.frombuffer(B[a2:e2 - (e2 - a2) % 2], "<i2") / 32768.
                elif k2 == b"INFO": q["name"] = next((B[a3:e3].split(b"\0")[0].decode("latin1") for k3, a3, e3 in chunks(a2, e2) if k3 == b"INAM"), "")
            kind = next((k for k, L in KINDS.items() if q.get("name", "").startswith(L)), None)
            if kind and q.get("loop") and q["loop"][1] > 8: out.setdefault(kind, []).append((q["note"], q["rate"], q["x"], *q["loop"]))
    return out


def note(S, kind, f, n, g):
    """n samples of one note of f Hz"""
    note = 69 + 12 * np.log2(f / 440); u, rate, x, a, m = min(S[kind], key=lambda q: abs(q[0] - note)); t = np.arange(n) / SR; cents = np.zeros(n)
    if kind in PLAYED:
        k = np.arange(0, t[-1] + 1, .08); cents = np.interp(t, k, np.convolve(g.normal(0, 1, len(k) + 4), np.ones(5) / 5 ** .5, "valid") * g.uniform(1, 5))
        if g.random() < 2 / 3: cents = cents + g.uniform(5, 30) * np.sin(2 * np.pi * g.uniform(4.5, 6.2) * t + g.uniform(0, 6)) * np.clip(t / .6, 0, 1)
    at = np.cumsum(2 ** ((note - u + cents / 100) / 12)) * rate / SR; at = np.where(at < a + m, at, a + (at - a) % m); i = at.astype(int); j = np.where(i + 1 >= a + m, a, i + 1); j = np.minimum(j, len(x) - 1); i = np.minimum(i, len(x) - 1); return x[i] + (at - np.floor(at)) * (x[j] - x[i])


def tune(S, m, g, f0):
    """one long note after another, 2-10 s each -> sound, instrument"""
    kind = str(g.choice(sorted(S))); y = np.zeros(m); at = int(g.uniform(0, 1) * SR); scale = np.array([0, 2, 4, 5, 7, 9, 11, 12])
    while at < m - SR:
        n = min(m - at, int(g.uniform(2, 10) * SR)); t = np.arange(n) / SR; z = note(S, kind, f0 * 2 ** ((g.choice(scale) - 5) / 12), n, g); z = z / (np.sqrt((z ** 2).mean()) + 1e-9)
        w = np.clip(t / g.uniform(.01, .2), 0, 1) * np.clip((t[-1] - t) / g.uniform(.05, .4), 0, 1) * 10 ** (np.interp(t, np.arange(0, 12, 1.), g.normal(0, 1.5, 12)) / 20); y[at:at + n] += z * w; at += n + int(g.choice((0, .1, .5, 2.)) * SR)
    return y / (np.sqrt((y ** 2).mean()) + 1e-9), kind
