"""Part A of the plan: what the voice gate hides of the network's line, and what still shows without a voice.

    python voice_gate.py <list.json>[,<another>] <record.mjs's folder>        last line: the candidates that hold every limit

Last column of the first table: the earlier detector behind its gate, as it was drawn before."""
import json, sys, os, numpy as np
from collections import defaultdict
rows, LOG = [r for p in sys.argv[1].split(',') for r in json.load(open(p))], sys.argv[2]
CAND = ['G1', 'G0', 'G3', 'G2-5', 'G2-10', 'G4-0.8', 'G4-0.9', 'G4-0.95']
def load(r):
    p = f"{LOG}/{r['id']}.f64"
    if not os.path.exists(p): return None
    a = np.fromfile(p).reshape(-1, 16); T = np.load(r['truth'])
    net = a[:, 6] == 1
    # two values a message
    t = np.stack([a[:, 8], a[:, 11]], 1); hz = np.stack([a[:, 9], a[:, 12]], 1); cf = np.stack([a[:, 10], a[:, 13]], 1)
    ok = net[:, None] & (np.stack([a[:, 7] >= 1, a[:, 7] >= 2], 1))
    vad = np.repeat(a[:, 4:5], 2, 1); reg = np.repeat(a[:, 14:15], 2, 1); end = np.repeat(a[:, 0:1], 2, 1)
    # seconds since the detector last said voice (its own hangover of 2 s is in that)
    last = np.full(len(a), -np.inf); cur = -np.inf
    for i in range(len(a)):
        if a[i, 4] != 0: cur = a[i, 0]
        last[i] = a[i, 0] - cur
    since = np.repeat(last[:, None], 2, 1)
    i = np.clip(np.round(t / .01).astype(int), 0, len(T) - 1); truth = T[i]
    before = T[np.clip(np.round((a[:, 1] - .04) / .01).astype(int), 0, len(T) - 1)] == 0  # the earlier detector's values without a voice
    return dict(ok=ok, hz=hz, cf=cf, vad=vad, reg=reg, since=since, truth=truth, ac=[(net & before & (a[:, 2] > 0) & (a[:, 4] != 0)).sum(), (net & before).sum()])
def hidden(d, c):
    no = d['vad'] == 0
    if c == 'G1': return np.zeros_like(no)
    if c == 'G0': return no
    if c == 'G3': return no & (d['reg'] != 0)
    k, v = c.split('-'); v = float(v)
    if k == 'G2': return no & (d['since'] > v - 2)
    return no & (d['cf'] < v)
noise, voice = defaultdict(lambda: defaultdict(lambda: [0, 0])), defaultdict(lambda: defaultdict(lambda: [0, 0]))
nn = defaultdict(int); earlier = defaultdict(lambda: np.zeros(2))
for r in rows:
    d = load(r)
    if d is None: continue
    cell = None
    if r['set'] == 'silence': cell = r['cell']
    if r['set'] == 'others' and r['cell'] in ('whisper', 'music alone'): cell = r['cell']
    key = {'real': 'real ' + r['cell'], 'sung_fry': 'sung fry', 'simulated': 'simulated creak', 'low': 'low', 'light': 'light', 'soft': 'soft', 'held': 'held', 'singing': 'singing', 'ordinary': 'ordinary', 'switches': 'switches', 'in_noise': 'in noise', 'second': 'second', 'alternate': 'alternate'}.get(r['set'])
    ok, tr, on = d['ok'], d['truth'], d['hz'] > 0
    if cell or key: earlier[cell or '~pauses ' + key] += d['ac']
    for c in CAND:
        h = hidden(d, c)
        if cell:
            m = ok & (tr == 0); noise[cell][c][0] += (m & on & ~h).sum(); noise[cell][c][1] += m.sum()
        elif key:
            m = ok & (tr > 0) & on; voice[(key, r['sex'])][c][0] += (m & h).sum(); voice[(key, r['sex'])][c][1] += m.sum()
            m = ok & (tr == 0); noise['~pauses ' + key][c][0] += (m & on & ~h).sum(); noise['~pauses ' + key][c][1] += m.sum()
    nn[cell or (key, r['sex'])] += 1
print('FALSE LINE, % of the values without a voice'.ljust(46), *[c.rjust(8) for c in CAND], ' earlier'); mean = defaultdict(list)
for k in sorted(noise):
    print(f"  {k} ({nn.get(k, '')})".ljust(34), str(noise[k]['G1'][1]).rjust(11), *[f"{100 * a / max(1, b):8.2f}" for a, b in (noise[k][c] for c in CAND)], f"{100 * earlier[k][0] / max(1, earlier[k][1]):8.2f}")
    if k[0] != '~':
        mean['earlier'].append(100 * earlier[k][0] / max(1, earlier[k][1]))
        for c in CAND: mean[c].append(100 * noise[k][c][0] / max(1, noise[k][c][1]))
print('  mean of the cells'.ljust(46), *[f"{np.mean(mean[c]):8.2f}" for c in CAND + ['earlier']])
cells = [k for k in sorted(noise) if k[0] != '~']; print('  G1 more than 10 points above the earlier detector:', [k for k, g, e in zip(cells, mean['G1'], mean['earlier']) if g - e > 10] or 'none')
print('HIDDEN VOICE, % of the pitches at voiced moments')
ok = {c: True for c in CAND}
for k in sorted(voice):
    v = [100 * voice[k][c][0] / max(1, voice[k][c][1]) for c in CAND]
    lim = {'ordinary': .5, 'real creak': 1, 'sung fry': 1, 'simulated creak': 1, 'low': 1, 'light': 1, 'soft': 1, 'held': 1, 'singing': 1}.get(k[0])
    print(f"  {k[0]} {k[1]} ({nn[k]})".ljust(34), str(voice[k]['G1'][1]).rjust(11), *[f"{x:8.2f}" for x in v], '' if lim is None else f'<= {lim}')
    if lim is not None:
        for c, x in zip(CAND, v):
            if x > lim: ok[c] = False
print('passes:', [c for c in CAND if ok[c]])
