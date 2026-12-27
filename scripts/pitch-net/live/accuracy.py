"""The network's and the earlier detector's values against the truth, by set and sex.   python accuracy.py <list.json> <record.mjs's folder>"""
import json, os, sys, numpy as np
from collections import defaultdict
rows, LOG = json.load(open(sys.argv[1])), sys.argv[2]
R = defaultdict(lambda: np.zeros(8)); n = defaultdict(int)
for r in rows:
    p = f"{LOG}/{r['id']}.f64"
    if not os.path.exists(p): continue
    a = np.fromfile(p).reshape(-1, 16); T = np.load(r['truth']); a = a[a[:, 6] == 1]
    if len(a) == 0: continue
    k = (r['set'] + ((' ' + str(r['cell'])) if r['set'] == 'real' else ''), r['sex'] or '-'); n[k] += 1
    v = lambda t: T[np.clip(np.round(t / .01).astype(int), 0, len(T) - 1)]
    for who, t, h in (('net', np.r_[a[:, 8], a[a[:, 7] >= 2, 11]], np.r_[a[:, 9], a[a[:, 7] >= 2, 12]]), ('ac', a[:, 1] - .04, a[:, 2])):
        tr = v(t); m = tr > 0; h = h[m]; tr = tr[m]; st = np.where(h > 0, 12 * np.log2(np.maximum(h, 1e-9) / tr), np.nan)
        z = R[(who,) + k]; z += [m.sum(), (np.abs(st) <= .5).sum(), (np.abs(st + 12) <= 3).sum(), (st < -15).sum(), (np.abs(st - 12) <= 3).sum(), (h == 0).sum(), (np.abs(st) <= 3).sum(), 0]
print('voiced values: within 0.5 st | an octave low | lower still | an octave high | no pitch | more than 3 st off'.rjust(120))
for k in sorted(n):
    print(f'{k[0]:22s} {k[1]} n {n[k]:3d}', *[f"  {w}: {int(z[0]):6d} {100*z[1]/z[0]:5.1f} {100*z[2]/z[0]:5.2f} {100*z[3]/z[0]:5.2f} {100*z[4]/z[0]:5.2f} {100*z[5]/z[0]:5.1f} {100*(z[0]-z[5]-z[6])/z[0]:5.1f}" for w in ('net', 'ac') for z in [R[(w,) + k]] if z[0]])
