"""The streams of part G that the study's development list does not have: twelve readers whose creak a phonetician marked, and sounds the voice gate used to hide.

    python extra.py <ALLSSTAR json: [{ id, file (48 kHz mono f32), sex, speaker }], the marks beside each as <name>.creak.npy, every 10 ms, 1 = creak> <esc50.zip> <out folder>
        -> <out>/extra.json

Evaluation only. ESC-50: folds 1 to 4 (the fifth stays closed), and of each class the clips after the eight the study took from the same shuffle."""
import csv, io, json, os, sys, wave, zipfile, numpy as np
from scipy.signal import resample_poly
marked, esc, OUT = json.load(open(sys.argv[1])), zipfile.ZipFile(sys.argv[2]), os.path.abspath(sys.argv[3]).replace('\\', '/'); os.makedirs(OUT, exist_ok=True)
SOUNDS = {'snoring': 'snoring', 'wind': 'wind', 'vacuum_cleaner': 'vacuum cleaner', 'airplane': 'airplane', 'door_wood_creaks': 'creaking doors'}
rows = []
for r in marked:
    marks = r['file'][:-4] + '.creak.npy'; truth = f"{OUT}/{r['id']}.truth.npy"; np.save(truth, np.full(len(np.load(marks)), np.nan, 'f4'))  # nobody knows its pitch
    rows.append(dict(id=r['id'], file=r['file'], truth=truth, marks=marks, set='marked', cell='creak', sex=r['sex'], speaker=r['speaker']))
table = next(n for n in esc.namelist() if n.endswith('meta/esc50.csv')); clips = {}
for r in csv.DictReader(io.StringIO(esc.read(table).decode())):
    if r['fold'] != '5' and r['category'] in SOUNDS: clips.setdefault(r['category'], []).append(table.replace('meta/esc50.csv', 'audio/') + r['filename'])
def clip(name):
    w = wave.open(io.BytesIO(esc.read(name))); return resample_poly(np.frombuffer(w.readframes(w.getnframes()), '<i2').astype('f4') / 32768, 160, 147)
for c, cell in SOUNDS.items():
    x = np.concatenate([clip(n) for n in np.random.default_rng(0).permutation(clips[c])[8:20]]); f = f'{OUT}/more-{c}'
    x.astype('<f4').tofile(f + '.f32'); np.save(f + '.truth.npy', np.zeros(len(x) // 480 + 1, 'f4'))
    rows.append(dict(id='more-' + c, file=f + '.f32', truth=f + '.truth.npy', set='silence', cell=cell, sex='-', speaker=c))
json.dump(rows, open(OUT + '/extra.json', 'w')); print(len(rows), 'streams')
