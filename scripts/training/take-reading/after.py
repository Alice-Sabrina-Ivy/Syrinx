"""after.py -- looked at after the check half was known (measurements/training-take-reading-2026-12-27.md, section "after the check"): explains, decides nothing.

  python -I after.py --dir=<heard sets> --part=check --rule=rule.json"""
import itertools, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import json, score as K
SEX, NAME = K.SEX, K.NAME; rule = json.load(open(K.arg["rule"])); c = rule["all3"]; T = c["T"]


print("how much of the scatter between a person's takes is the words (the same words, ears): one take around the person's middle, with the words' own part and without; women / men")
for half in ("choice", "check"):
    o = []
    for x in SEX: P = K.Q.people(half, x); a, b = (np.sqrt(np.mean([np.var([v[0] - w * p["word"][j] for j, v in p["S"]["0"].items()]) for _, p in P])) for w in (0, 1)); o.append(f"{a:.2f} -> {b:.2f}")
    print(f"  {half}: " + " / ".join(o))
for name, w in (("home", K.W), ("sitting", K.N)): print(f"  {name}, other words, both halves: " + " / ".join(f"{np.sqrt(np.mean([np.var(np.r_[p['U']['usual'][:, 0], p['T']['0'][:, 0]]) for _, p in w.people('choice', x) + w.people('check', x)])):.2f}" for x in SEX))


print(f"\na guard by the person's own spread: nothing is said when the three usual takes, or the three tries, lie more than R apart (three against three, T {T}); false / pitch alone up / +10 found / -10 found, women | men")
spread = lambda q: q[..., 0].max(1) - q[..., 0].min(1)
def guarded(gen, R, way, pairs=False): return 100 * np.mean([np.mean(way(np.where((spread(U) > R) | (spread(X) > R), 0, K.said(K.judged(X, U, c, pairs), c, T)))) for _, X, U in gen])
for half in ("choice", "check"):
    for R in (99, 15, 12, 10, 8, 6):
        o = [f"{name} " + " | ".join(" / ".join(f"{guarded(g(x, v), R, way):.0f}" for v, way in (("0", K.EITHER), ("pitch+4", K.EITHER), ("+10", K.UP), ("-10", K.DOWN))) for x in SEX) for name, g in (("home", lambda x, v: K.plain(K.W, half, x, v, 3, 3)), ("sitting", lambda x, v: K.plain(K.N, half, x, v, 3, 3)))]
        o.append("same words, louder " + " | ".join(" / ".join(f"{guarded(K.Q.pairs(half, x, 'loud' + v, 3), R, way, True):.0f}" for v, way in (("", K.EITHER), ("+10", K.UP), ("-10", K.DOWN))) for x in SEX)); print(f"  {half:6s} R {R:3d}: " + " || ".join(o))


print("\ndoes the same piece read alike when the same person says it again (usual against loud)?")
for x in SEX:
    L = []
    for _, p in K.Q.people(None, x): J = [j for j in p["S"]["0"] if j in p["S"]["loud"]]; u, v = (np.array([p["S"][k][j][0] for j in J]) for k in ("0", "loud")); L.append((np.corrcoef(u, v)[0, 1], np.var(v - u, ddof=1), np.var(u, ddof=1), (v - u).mean()))
    L = np.array(L); print(f"  {NAME[x]} n {len(L)}: r inside a person {np.median(L[:, 0]):.2f} (middle); scatter of the difference {np.sqrt(L[:, 1].mean()):.2f}, with other words {np.sqrt(2 * L[:, 2].mean()):.2f}; louder moves a person by {L[:, 3].mean():+.1f} on average, SD {L[:, 3].std(ddof=1):.1f}, at most {max(L[:, 3], key=abs):+.1f}")


print("\nother limits and more sentences, other words, both halves together (used people, nothing chosen from it): unchanged brighter + darker / pitch +4 semitones / +10 found / -10 found / breathy (second maker) darker; women | men")
for nt, nu in ((3, 3), (4, 4), (5, 5)):
    for t in (5, 5.5, 6, 6.5, 7):
        o = []
        for x in SEX:
            f = lambda v, way, w=K.W: 100 * K.share(K.cell([g for h in ("choice", "check") for g in K.plain(w, h, x, v, nt, nu)], c), c, t, way).mean(); n = len([1 for h in ("choice", "check") for _ in K.plain(K.W, h, x, "0", nt, nu)]); o.append(f"n {n}: {f('0', K.UP):.1f} + {f('0', K.DOWN):.1f} / {f('pitch+4', K.EITHER):.1f} / {f('+10', K.UP):.1f} / {f('-10', K.DOWN):.1f} / {f('breathy2', K.DOWN):.1f}")
        print(f"  {nt} against {nu}, T {t}: " + " | ".join(o))


rows = K.load("ears.pitch")
if rows:
    P = K.Same(rows); print("\nis the second ruler itself led astray by pitch? the same recording, only its pitch moved by a computer; middle (10 .. 90 of 100)")
    for v in ("pitch+4", "pitch-4"):
        o = []
        for x in SEX: L = [(q[1], p["S"][v][j][0] - p["S"]["0"][j][0]) for _, p in P.people(None, x) for j, q in p["M"][v].items() if q[1] is not None and j in p["S"]["0"]]; a = np.array(L).T; o.append(f"{NAME[x]} ruler {np.median(a[0]):+.1f} ({np.percentile(a[0], 10):+.1f} .. {np.percentile(a[0], 90):+.1f}), network {np.median(a[1]):+.1f} ({np.percentile(a[1], 10):+.1f} .. {np.percentile(a[1], 90):+.1f}), pieces {len(L)}")
        print(f"  {v}: " + "   ".join(o))
    print(f"  three against the same three pieces, T {T}: called changed " + "; ".join(f"{v} " + " / ".join(f"{100 * K.share(K.cell(P.pairs(None, x, v, 3), c, True), c, T, K.EITHER).mean():.1f}" for x in SEX) for v in ("pitch+4", "pitch-4")))
print("\nwith the rule for three usual sentences, other words too:"); K.real(lambda n: c)
