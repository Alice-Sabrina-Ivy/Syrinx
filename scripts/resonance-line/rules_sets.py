"""rules_sets.py -- the voices of measurements/resonance-rules-prereg-2026-12-23.md, in the form of the study's bench (steady.mjs --bench ... --level)

  python -I rules_sets.py voices   --out=<dir> --name=decide --pack=<folder with cv22 / sm .json, .stats.json, .i16 and the training list more.json> [--not=<JSON list of speakers>] --n=48 [--from=48: the next in the lot]
  python -I rules_sets.py loudness ... --courses=<JSON rows of voice-rules/sets.py practice>

People of Common Voice (English, CC0) and Samromur (Icelandic, CC BY 4.0) with 62 s of sound or more, who say whether they are a woman or a man, good enough for the training by
its own marks and not in it: no network has heard them, no rule of the page was ever scored on them. Drawn by lot (seed 1223), women and men apart; their clips one after the other.
voices    <name>-voices: own (62 s), near / far (3 s of their own, then 20 s with the formants exactly 6 / 12 % away; up and down in turn)
loudness  <name>-loudness: acted (nine parts of at most 9 s, as much louder or softer than usual as those of one acted session of a real person), start (10 s, 8 s 14 dB louder, 18 s) for 30 / 30;
          video-10 / -14 / -18 (22 s of the user, 25 s of another person so much softer, 12 s of the user), turns-14 / -18 (user and other every 6 s) for 16 / 16
--try=1: people of the training instead, to try the tools on (practice)
An ordinary voice at -30 dBFS (acted: -34) over a room at -60. rows: parts = [[name, from s, to s, percent or dB], ...]"""
import json, sys
import numpy as np
from concurrent.futures import ProcessPoolExecutor
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from p1_sets import F, arg, change, level, low, stream, write


def people():
    P, D = [], arg["pack"]; known = {r["speaker"] for r in json.load(open(f"{D}/more.json"))} | set(json.load(open(arg["not"])) if "not" in arg else [])
    for c in ("cv22", "sm"):
        rows = {r["speaker"]: r for r in json.load(open(f"{D}/{c}.json"))}
        for o in json.load(open(f"{D}/{c}.stats.json")):
            r = rows[o["speaker"]]; good = o.get("f0") and o["voiced"] >= 20 and o["hf"] >= -34 and o["margin"] >= 20 and (o["odd"] or 0) < .2 and (o["clip_sd"] or 0) <= 3.5 and o.get("age") != "teens"  # the marks by which readers were taken for the training
            if good and (o["speaker"] in known) == ("try" in arg) and r["sex"] in ("F", "M") and r["n"] >= 62 * F: P.append((r["speaker"], r["sex"], f"{D}/{c}.i16", r["start"], r["n"]))
    g = np.random.default_rng(1223); out = []
    for x in "FM": Q = sorted(p for p in P if p[1] == x); print(x, len(Q), "people to draw from"); a = int(arg.get("from", 0)); out.append([Q[i] for i in g.permutation(len(Q))[a:a + int(arg["n"])]])
    return out


def sound(p): return level(np.fromfile(p[2], "<i2", p[4], offset=2 * p[3]).astype(float) / 32767)
def louder(x, db): return x * 10 ** (db / 20)
def looped(x, a, s): i = int(a * F) % len(x); y = np.concatenate([x[i:], x, x]); return y[:int(s * F)]


def voice(job):
    low(); k, i, p = job; x = sound(p); at = lambda a, s: x[int(a * F):int((a + s) * F)]; up = 1 if k % 2 else -1; o = [(f"{i}-own", i, p[1], "own", stream([("own", at(0, 62), 0, 0)], 0, 0))]
    for kind, d, a in (("near", 6 * up, 15), ("far", -12 * up, 35)): o.append((f"{i}-{kind}", i, p[1], kind, stream([("own", at(a, 3), 0, 0), ("other", change(at(a + 3, 20), d), d, 0)], 0, 0)))
    return o


def loud(job):
    low(); k, i, p, q, course = job; x = sound(p); o = []; add = lambda kind, pieces, down=0: o.append((f"{i}-{kind}", i, p[1], kind, (lambda s: (louder(s[0], down), s[1]))(stream(pieces))))
    at, parts = 0., []
    for name, sec, db in course: parts.append((name, louder(level(looped(x, at, sec)), db), db, .5)); at += sec
    add("acted", parts, -4); add("start", [("usual", looped(x, 0, 10), 0, 0), ("loud", louder(looped(x, 10, 8), 14), 14, .3), ("usual", looped(x, 18, 18), 0, .3)], -4)
    if q:
        y = sound(q)
        for db in (-10, -14, -18): add(f"video{db}", [("user", looped(x, 0, 22), 0, 0), ("video", louder(looped(y, 0, 25), db), db, 1), ("user", looped(x, 22, 12), 0, 1)])
        for db in (-14, -18): add(f"turns{db}", [("user", level(looped(x, 6 * j, 6)), 0, .5) if j % 2 == 0 else ("video", louder(level(looped(y, 6 * j, 6)), db), db, .5) for j in range(8)])
    return o


if __name__ == "__main__":
    low(); W, M = people(); name = lambda j, x: f"{x.lower()}{j:02d}"; json.dump({name(j, x): p[0] for x, Q in (("F", W), ("M", M)) for j, p in enumerate(Q)}, open(arg["out"] + f"/{arg['name']}-people.json", "w"))
    with ProcessPoolExecutor(1) as ex:
        if sys.argv[1] == "voices": write(arg["name"] + "-voices", ex.map(voice, [(j, name(j, x), p) for x, Q in (("F", W), ("M", M)) for j, p in enumerate(Q)]))
        else:
            C = [[(t["name"], min(9., t["end"] - t["start"]), float(np.clip(-t["down"], -10, 18))) for t in r["turns"][:9]] for r in json.load(open(arg["courses"]))]; N, V = int(arg.get("sessions", 30)), int(arg.get("videos", 16))
            write(arg["name"] + "-loudness", ex.map(loud, [(j, name(j, x), Q[j], O[len(O) - 1 - j] if j < V else None, C[(2 * j + (x == "M")) % len(C)]) for x, Q, O in (("F", W, M), ("M", M, W)) for j in range(min(N, len(Q)))]))
