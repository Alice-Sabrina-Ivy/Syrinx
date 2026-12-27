"""pack_pitch_test.py -- pack_pitch.py on a small network with random weights, in the form export.py writes: every weight comes back out of the packed file (whole numbers of
8 bits: within half a step), and an export that is damaged or of another shape is refused.  python -I pack_pitch_test.py test <study: scripts/pitch/net> [node]"""
import contextlib, copy, hashlib, io, json, os, subprocess, sys, tempfile
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import pitch_ref as R            # puts the study on the path
import torch
from features import CH, EX, K, tables
from net import HEADS, Net
from pack_pitch import main

torch.manual_seed(1); shape = dict(d=48, ch=(8, 16, 8, 24), dil=(1, 3)); net = Net(**shape); T = tables(); bad = 0
with torch.no_grad(): [v.add_(.3 * torch.randn_like(v)) for k, v in net.named_parameters() if k.endswith((".g", ".b", "norm.g"))]
W = {k: v.numpy().copy() for k, v in net.state_dict().items()}


def check(name, ok, more=""): global bad; bad += not ok; print("PASS" if ok else "FAIL", "", name, f" ({more})" if more else "")


def pack(folder, W=W, change=None, tabs=T, meta=None, raw=None):
    """writes an export and packs it -> None, or what the packer says"""
    b = np.concatenate([v.ravel() for v in W.values()]).astype("<f4").tobytes(); j = dict(shape=dict(channels=CH, rows=K, side=EX, stem=list(shape["ch"]), stem_steps=3, d=shape["d"], dil=list(shape["dil"]), heads=len(HEADS), other=len(HEADS) + 1), heads_ms=HEADS, step=7, weights=len(b) // 4, sha256=hashlib.sha256(b).hexdigest(), tensors=[[k, list(v.shape)] for k, v in W.items()])
    if change: change(j)
    m = dict(name="t", decoder=dict(jump=12, limit=6, voice=1, offset=0, pull=.5), regularBelow=.1); m.update(meta or {}); e = folder + "/t"; open(e + ".bin", "wb").write(b if raw is None else raw(b)); json.dump(j, open(e + ".json", "w")); json.dump(m, open(folder + "/net.json", "w")); np.savez(e + ".features.npz", **tabs)
    try:
        with contextlib.redirect_stdout(io.StringIO()): main(dict(export=e, net=folder + "/net.json", out=folder + "/t.out"))
    except (SystemExit, KeyError) as q: return repr(q)


with tempfile.TemporaryDirectory() as f:
    r = pack(f); check("a sound export is packed", r is None, r or ""); m = R.network(f + "/t.out"); torch.manual_seed(2); x = torch.rand(1, CH, K, 60); e = torch.rand(1, EX, 60)
    with torch.no_grad(): a, b = net.eval()(x, e), m(x, e)
    got = {k: v.numpy() for k, v in m.state_dict().items()}; same = all(np.allclose(got[k], W[k], atol=1e-7) for k in W if k.startswith(("s", "k")) or ".dw." in k); check("convolutions as they were", same)
    q = W["lin.weight"][:, :, 0]; step = np.abs(q).max(1, keepdims=True) / 127; check("first dense layer within half a step, in its own order", (np.abs(got["lin.weight"][:, :, 0] - q) <= .501 * step).all())
    check("the packed network's output", (a - b).abs().max().item() < .1 * a.abs().max().item(), f"largest difference {(a - b).abs().max():.3f}, outputs up to {a.abs().max():.2f}")
    if len(sys.argv) > 3: q = subprocess.run([sys.argv[3], "--input-type=module", "-e", f"import {{ readPitchNet }} from {json.dumps('file:///' + os.path.join(HERE, '../../src/pitch-net/pitch-net.js').replace(os.sep, '/').replace(' ', '%20'))}; import {{ readFileSync }} from 'node:fs'; console.log(readPitchNet(readFileSync(process.argv[1])).head.shape.d)", f + "/t.out"], capture_output=True, text=True); check("the app reads it", q.stdout.strip() == "48", (q.stdout + q.stderr).strip()[:200])

    def nan(k): w = copy.deepcopy(W); w[k].flat[3] = np.nan; return w
    def tab(k, v): return {**T, k: v}
    def no(name, words, **o): r = pack(f, **o); check("refused: " + name, r is not None and words in r, r or "packed")
    no("a weight that is no number", "not numbers", W=nan("tcn.1.a.weight")); no("infinity", "not numbers", W={**W, "k2.bias": W["k2.bias"] + np.inf}); no("a file cut short", "bytes of weights", raw=lambda b: b[:-4]); no("one bit changed", "sha256", raw=lambda b: b[:-1] + bytes([b[-1] ^ 1]))
    no("43 channels", "shape", change=lambda j: j["shape"].update(channels=43)); no("other moments", "moments", change=lambda j: j.update(heads_ms=[90, 77.5, 65, 52.5, 30])); no("width 40", "widths", change=lambda j: j["shape"].update(d=40)); no("another width than its tensors", "lin.weight", change=lambda j: j["shape"].update(d=64))
    no("a tensor nobody asked for", "not packed", W={**W, "extra.weight": np.zeros((2, 2), "f4")}); no("a tensor missing", "missing", W={k: v for k, v in W.items() if k != "k2.weight"}); no("a table with other values", "table of octaves", tabs=tab("o", T["o"] + 1)); no("a window of another length", "table wL", tabs=tab("wL", T["wL"][:-1])); no("a table that is no number", "not numbers", tabs=tab("lp", T["lp"] * np.nan))
    no("no limit for regular", "regularBelow", meta=dict(regularBelow=0)); no("no decoder settings", "jump", meta=dict(decoder={}))
print(f"\n{bad} failed"); sys.exit(bad > 0)
