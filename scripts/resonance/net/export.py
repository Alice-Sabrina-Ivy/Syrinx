"""export.py -- a trained network as the weight file of the app's kernel (scripts/net-kernel/pack.py's format), and what kernel-check.mjs compares it with.

  python -I export.py --ckpt=<pt> --out=<file.bin> --pack=<scripts/net-kernel/pack.py> [--name=resonance-n1 --const=<json> --ref=<file> --audio=<16 kHz wav>,...]

The kernel's three outputs are v, la and lb as model.units() gives them, not yet limited to the ranges in the header's `outputs`: the app has to clamp them.
--const   the readout's constants, bands and errors (JSON), taken into the header as `calibration`
--ref     runs the float network step by step over the wavs, as the app does (silence before the first frame), and writes its input columns and outputs: "SYXREF01", uint32 header length, JSON
          header {steps: [...], columns, outputs}, then per clip float32 columns (steps, 2, columns) and outputs (steps, outputs)"""
import json, os, struct, subprocess, sys, tempfile, wave
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, torch
import torch.nn.functional as F
import pc
from model import DT, LA_0, LA_RANGE, LB_0, LB_RANGE, V_RANGE, V_SCALE, WEIGHTS, Net

INPUT = dict(sampleRate=16000, hop=160, window=512, bins=112, lowHz=150, highHz=5600, floor=1e-6, shapeGain=.4)
FRONT = dict(level=dict(levelGain=.3, peakFall=.01), floor=dict(second="floor", smooth=.18, floorRise=.005, floorGain=.15, floorMax=10))


def stepwise(m, x):
    """x (N,) -> columns (T, 2, 2 * bins) and v, la, lb (T, 3): two new columns per step, every convolution on its own past, which starts as zeros"""
    f = F.pad(m.front(x[None]), (1, 0))[0]; past = {}; C, O = [], []
    def conv(name, layer, z, keep):       # z (1, c, bins, new frames)
        z = torch.cat([past.get(name, z.new_zeros(*z.shape[:3], keep)), z], 3); past[name] = z[..., -keep:]; return F.gelu(layer.n(layer.c(z)))
    for k in range(f.shape[2] // 2):
        z = f[:, :, 2 * k:2 * k + 2]; C.append(z.permute(2, 0, 1).reshape(2, -1)); h = conv("a", m.stem[0], z[None], 2); h = conv("b", m.stem[1], h, 1); h = m.lin(conv("c", m.stem[2], h, 2).flatten(1, 2))
        for i, b in enumerate(m.tcn): z = torch.cat([past.get(i, h.new_zeros(1, h.shape[1], b.p)), h], 2); past[i] = z[:, :, -b.p:]; h = h + b.b(F.glu(b.a(b.n(b.dw(z))), 1))
        O.append(m.out(m.norm(h))[0, :, 0])
    return torch.stack(C), torch.stack(O) * torch.tensor([V_SCALE, 1, 1]) + torch.tensor([0, LA_0, LB_0])


def main():
    a = pc.args(); c = torch.load(a["ckpt"], map_location="cpu", weights_only=False); g = c["cfg"]; name = a.get("name") or os.path.splitext(os.path.basename(a["ckpt"]))[0]; m = Net(**g); m.load_state_dict(c["ema"]); m.eval(); torch.set_num_threads(1)
    share = str((c.get("arg") or {}).get("exact", "0")); taught = share.replace(".", "").isdigit() and float(share) > 0       # exact.py
    meta = dict(name=name, input=dict(INPUT, **FRONT[g["front"]]), stepS=DT, trainedOn="LibriSpeech (CC BY 4.0), Common Voice 22 English (CC0), Samromur (CC BY 4.0)" + (", computed voices of the CHIMERA engine (MIT)" if taught else ""), quantity=dict(formants=list(WEIGHTS), unit="ln", zero="mean of the training readers"), plan=c.get("plan"), step=c["it"],
                outputs=[dict(name="value", unit="ln formant position", scale=V_SCALE, range=V_RANGE), dict(name="logInformation", scale=1, range=LA_RANGE), dict(name="logLastingVariance", scale=1, range=LB_RANGE)])
    if "const" in a: meta["calibration"] = json.load(open(a["const"]))
    w = {k: v.clone() for k, v in c["ema"].items()}; w["out.bias"] += torch.tensor([0., LA_0, LB_0], dtype=w["out.bias"].dtype)       # the shifts of units() belong to the last layer's bias
    with tempfile.TemporaryDirectory() as d:
        torch.save(dict(cfg={k: g[k] for k in ("d", "ch", "dil")}, ema=w), d + "/net.pt"); json.dump(meta, open(d + "/net.json", "w")); r = subprocess.run([sys.executable, "-I", "-W", "ignore", a["pack"], f"--ckpt={d}/net.pt", f"--net={d}/net.json", f"--out={a['out']}"], capture_output=True, text=True); print((r.stdout + r.stderr).strip())
        if r.returncode: sys.exit("pack.py failed")
    if "ref" in a:
        clips = []
        for f in a["audio"].split(","):
            with wave.open(f) as q: assert (q.getframerate(), q.getnchannels(), q.getsampwidth()) == (16000, 1, 2), f; x = np.frombuffer(q.readframes(q.getnframes()), "<i2").astype(np.float32) / 32768
            with torch.no_grad(): x = torch.from_numpy(x.copy()); clips.append(stepwise(m, x)); whole = m(x[None])[0].T * torch.tensor([V_SCALE, 1, 1]) + torch.tensor([0, LA_0, LB_0]); o = clips[-1][1]; T = min(len(whole), len(o))
            print(f"{os.path.basename(f)}: {len(o)} steps; step by step against the whole sound at once, after 2 s: largest difference", [round(float(v), 6) for v in (o[100:T] - whole[100:T]).abs().amax(0)])
        h = json.dumps(dict(net=name, steps=[len(o) for _, o in clips], columns=clips[0][0].shape[2], outputs=3)).encode(); h += b" " * (-(12 + len(h)) % 4); open(a["ref"], "wb").write(b"SYXREF01" + struct.pack("<I", len(h)) + h + b"".join(v.numpy().astype("<f4").tobytes() for q in clips for v in q))


if __name__ == "__main__": main()
