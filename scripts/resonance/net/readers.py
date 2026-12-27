"""readers.py -- the training readers: their sound (on disk), formant tracks, pitch and how often each is drawn. Made once by prepare.py.

  R = Readers(speech, more, tracks)
speech: folder with train.json and train.i16.npy (scripts/resonance/desktop/pack.py's LibriSpeech pack); more: folder with more.json and its .i16 files (further readers in the same format);
tracks: prepare.py's folder. Reader numbers run through train.json first, then more.json.
"""
import json, os
import numpy as np

HOP = 160


class Readers:
    def __init__(s, speech, more, tracks):
        first = json.load(open(speech + "/train.json")); X = np.load(speech + "/train.i16.npy", mmap_mode="r"); wide = X.shape[1]; flat = X.reshape(-1); files = {}
        s.src = [(flat, q["row"] * wide, q["n"]) for q in first]; s.sex = [q["sex"] for q in first]
        for q in json.load(open(more + "/more.json")) if more else []:
            if q["file"] not in files: files[q["file"]] = np.memmap(f"{more}/{q['file']}", np.int16, "r")
            s.src.append((files[q["file"]], q["start"], q["n"])); s.sex.append(q["sex"])
        s.n = np.array([q[2] for q in s.src])
        if not tracks: return
        T = json.load(open(tracks + "/tracks.json")); assert [q["i"] for q in T] == list(range(len(s.src))), "the tracks belong to other readers"
        s.start = np.array([q["start"] for q in T]); s.frames = np.array([q["n"] for q in T]); s.mean = np.array([q["m"] for q in T], float); s.table = np.memmap(tracks + "/tracks.u16", np.uint16, "r").reshape(-1, 9)
        s.share = np.load(tracks + "/shares.npy"); f = np.load(tracks + "/f0.npy"); s.f0 = np.where(f > 0, f, 140.).astype(np.float32); s.split = json.load(open(tracks + "/split.json")) if os.path.exists(tracks + "/split.json") else {}

    def __len__(s): return len(s.src)

    def sound(s, i, a, n):
        """int16 samples a .. a + n of reader i"""
        x, at, _ = s.src[i]; return x[at + a:at + a + n]

    def track(s, i, a, n):
        """(8, n) uint16: F1-F4 and their bandwidths in Hz from frame a on (100 a second, frame t is centred on sample t * 160)"""
        return s.table[s.start[i] + a:s.start[i] + a + n, :8].T
