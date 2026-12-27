"""Part G1: how much of the creak a phonetician marked has anything drawn. Its pitch is not known, so nothing here says whether the line is right.

    python marked_creak.py <extra.py's extra.json> <record.mjs's folder> [<flags.mjs's --drawn folder>]

Mean over the readers, women and men apart. Share of the marked moments with a pitch, and with a pitch or in a bridged gap between two pitches (the network: up to 150 ms, its links; the
earlier detector behind its voice gate: up to 400 ms); holes: pieces of 0.1 s or more without either, per second of marked creak. "drawn before" is what the earlier detector's display really
made of it, with its rules for onsets and jumps."""
import json, sys, numpy as np
from collections import defaultdict
rows, LOG, DRAWN, G = json.load(open(sys.argv[1])), sys.argv[2], (sys.argv[3:] or [None])[0], defaultdict(list)
def bridged(t, on, gap):
    out, at = on.copy(), np.flatnonzero(on)
    for i, k in zip(at[:-1], at[1:]):
        if t[k] - t[i] <= gap + 1e-4: out[i:k] = True
    return out
for r in rows:
    if r['set'] != 'marked': continue
    a = np.fromfile(f"{LOG}/{r['id']}.f64").reshape(-1, 16); a = a[a[:, 6] == 1]; two = a[:, 7] >= 2; marks = np.load(r['marks'])
    t = np.r_[a[:, 8], a[two, 11]]; o = np.argsort(t, kind='stable'); t, net = t[o], np.r_[a[:, 9], a[two, 12]][o] > 0; before = a[:, 1] - .04; ac = (a[:, 2] > 0) & (a[:, 4] != 0)
    lines = [('network', t, net, bridged(t, net, .15)), ('earlier', before, ac, bridged(before, ac, .4))]
    if DRAWN: s = np.array(json.load(open(f"{DRAWN}/{r['id']}.json"))); lines.append(('drawn before', before, s == 1, s > 0))  # per message: 1 a reading, 2 a link
    for who, at, on, drawn in lines:
        m = marks[np.clip(np.round(at / .01).astype(int), 0, len(marks) - 1)] == 1; dt = np.median(np.diff(at)); z = np.flatnonzero(np.diff(np.r_[0, (m & ~drawn).astype(int), 0]))
        G[r['sex'], who].append((100 * on[m].mean(), 100 * drawn[m].mean(), ((z[1::2] - z[::2]) * dt >= .0999).sum() / (m.sum() * dt), m.sum() * dt))
print('marked creak'.ljust(22), 'pitch %  with bridges %  holes a second   readers  seconds')
for (sex, who), v in sorted(G.items()):
    v = np.array(v); print(f"{'women' if sex == 'F' else 'men'}, {who}".ljust(22), f"{v[:, 0].mean():7.1f}  {v[:, 1].mean():14.1f}  {v[:, 2].mean():14.2f}   {len(v):7d}  {v[:, 3].sum():7.1f}")
for sex in ('F', 'M'):
    n, e = (np.array(G[sex, w])[:, 1:3].mean(0) for w in ('network', 'earlier')); print('women' if sex == 'F' else 'men', 'hold' if n[0] >= e[0] and n[1] <= e[1] else 'miss')
