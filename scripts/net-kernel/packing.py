"""packing.py -- what pack.py and pack_pitch.py share: weights as the kernel's bytes, and the weight file around them.
The file: "SYXNET01", header length, data length (uint32), header (JSON, padded with spaces), data in the kernel's order, little-endian."""
import hashlib, json, struct
import numpy as np

XMAX, SUM_MAX = 8191, 2147483647   # kernel.h: the largest input after rounding, what a 32-bit sum holds


class Packer:
    """W: name -> array. Every tensor has to be taken once; data is written in the order of the calls"""
    def __init__(s, W):
        s.W = {k: np.asarray(v, np.float64) for k, v in W.items()}; s.out = []; s.used = set(); bad = [k for k, v in s.W.items() if not np.isfinite(v).all()]
        if bad: raise SystemExit(f"weights that are not numbers: {bad}")

    def take(s, k): s.used.add(k); return s.W[k]
    def f32(s, x): s.out.append(np.ascontiguousarray(x, "<f4").tobytes())
    def i32(s, x): s.out.append(np.ascontiguousarray(x, "<i4").tobytes())

    def dense(s, name, gain=1.0, shift=0.0, order=None):
        """int8 with one scale per output: the largest weight at 127, unless a sum of all inputs could then overflow. gain, shift: of a norm in front; order: of the inputs in the file"""
        w = s.take(name + ".weight")[:, :, 0]; b = s.take(name + ".bias") + (w @ shift if np.ndim(shift) else 0); w = w * gain; w = w if order is None else w[:, order]
        k = np.maximum(np.maximum(np.abs(w).max(1), 1e-20) / 127, np.abs(w).sum(1) / (SUM_MAX / XMAX * 0.98)).astype("<f4")
        q = np.rint(w / k[:, None]).clip(-127, 127).astype("i1"); s.f32(k); q = q.tobytes(); s.out.append(q + b"\0" * (-len(q) % 4)); s.f32(b)

    def file(s, path, head):
        """writes it and prints the size and sha256 for the app's model entry"""
        left = sorted(set(s.W) - s.used)
        if left: raise SystemExit(f"not packed: {left}")
        data = b"".join(s.out); h = json.dumps(head).encode(); h += b" " * (-(16 + len(h)) % 64); f = b"SYXNET01" + struct.pack("<II", len(h), len(data)) + h + data
        open(path, "wb").write(f); print(json.dumps(head["shape"]), "| weights", sum(v.size for v in s.W.values())); print("bytes:", len(f), "sha256:", hashlib.sha256(f).hexdigest())
