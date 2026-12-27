"""readout_fixture.py -- made-up answers of a network through the study's class Readout: tests/resonance-net/fixtures/readout.json

  python -I readout_fixture.py --bench=<net-bench folder> --out=<json>

Constants made up, near real ones. 26 s: nothing counts, a voice, a jump, the gate closed for long, unsure moments, answers beyond their ranges."""
import json, sys
import numpy as np
a = {k: v for k, v in (q[2:].split("=", 1) for q in sys.argv[1:])}; sys.path.insert(0, a["bench"])
import readout as RO
g = np.random.default_rng(5); T = 1300; t = np.arange(T) * RO.STEP
c = dict(gain=0.95, c1=6.0, c2=0.95, c3=1.35, d1=0.0026, d2=0.28, h_balanced=1.5, min_voice_s=0.3, men=-0.08, women=0.1, readout=dict(fast=RO.FAST, give=RO.GIVE, all=RO.ALL, hide=RO.HIDE, show=RO.SHOW)); ranges = [[-0.6, 0.6], [-12, 12], [-11, -2]]
v = np.where(t < 9, -0.05, 0.12) + g.normal(0, 0.05, T); la = 4 + 3 * np.sin(t * 2.1) + g.normal(0, 0.5, T); lb = -7.5 + g.normal(0, 0.6, T); w = (t > 0.5) & ~((t > 12) & (t < 18)) & (g.random(T) > 0.1)
la[900:1000] = -1; la[1010] = 40; v[1020] = 5; lb[1030] = 3; v, la, lb = (np.round(q, 4) for q in (v, la, lb))
r = RO.Readout(c["h_balanced"], (c["c1"], c["c2"], c["c3"]), c["min_voice_s"], (c["d1"], c["d2"])); k = lambda q, i: float(np.clip(q, *ranges[i]))
o = [r.step(k(v[i], 0) * c["gain"], k(la[i], 1), k(lb[i], 2), bool(w[i])) for i in range(T)]; f = lambda x: None if x is None or not np.isfinite(x) else float(f"{x:.12g}")
json.dump(dict(note="scripts/resonance-line/readout_fixture.py: made-up answers through the study's readout.py", calibration=c, ranges=ranges, v=v.tolist(), la=la.tolist(), lb=lb.tolist(), counts=[int(q) for q in w], value=[f(q["value"]) for q in o], error=[f(q["error"]) for q in o], sure=[int(q["shown"]) for q in o]), open(a["out"], "w"), separators=(",", ":"))
s = np.array([q["shown"] for q in o]); print(T, "steps, shown", int(s.sum()), "changes", int(np.abs(np.diff(s.astype(int))).sum()))
