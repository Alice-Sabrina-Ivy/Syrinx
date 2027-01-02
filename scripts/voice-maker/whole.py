"""whole.py - does the app make the sound that the measuring's code makes? The whole way: recording, inputs, network, joined and finished.
  python -I whole.py --net=<net-*.pt> --code=<the measuring's folder: net.py, inputs.py, render.py, measure.py> --file=<32-bit file.onnx> --work=<folder> [--set=<folder with set.json, set/>] [--voices=6 or a,b@7400] [--steps=0/0,6/10,-3/-16] [--limit=-100]

whole.mjs makes the sounds with src/voice-preview/engine/maker.js. Here the same orders go through the measuring's inputs.py, net.py and render.py, with the same pulses, the same noise and the same sound of
the grain engine. Whether the measuring's folder finds those pulses and makes that sound by itself is asked first: they have to be the same number for number, or it measures with another engine than this app's. Voices: names, or how many of the training's measuring voices, from the lowest to the highest,
and two of them once more with nothing over 7400 and 9500 Hz, as a 16 kHz microphone or a codec gives them (name@Hz). dB: the difference under the sound, inside the voice.

inputs.py is calculated in 64 bit, as the app's code is. In its own 32 bit the places of the pulses are rounded, and the later in a recording and the higher the voice, the more: a high voice of 6 s lay
only 50 dB from the app's sound, and 126 dB from it in 64 bit. The network itself stays in 32 bit on both sides.
Ends with 1 if a sound lies over the limit."""
import json, math, os, subprocess, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from export import facts_of


def main():
    a = dict((q[2:].split("=", 1) + [""])[:2] for q in sys.argv[1:]); sys.dont_write_bytecode = True; sys.path.insert(0, a["code"]); import torch, inputs as I, measure as M, render; from net import mix
    torch.set_num_threads(int(os.environ.get("OMP_NUM_THREADS", 1))); work = a["work"]; M.R = a.get("set") or M.R; steps = a.get("steps", "0/0,6/10,-3/-16"); want = a.get("voices", "6"); T = sorted(json.load(open(M.R + "/set.json")), key=lambda r: r["hz"]); tell, fall = facts_of(a["file"])
    names = [T[round(k * (len(T) - 1) / max(1, int(want) - 1))]["name"] for k in range(int(want))] if want.isdigit() else want.split(",")
    if want.isdigit(): names += [f"{names[min(1, len(names) - 1)]}@7400", f"{names[-2 if len(names) > 1 else 0]}@9500"]
    os.makedirs(work + "/set", exist_ok=True); rows = []
    for n in names:
        r = next(r for r in T if r["name"] == n.split("@")[0]); x = np.fromfile(f"{M.R}/set/{r['name']}.f32", "<f4"); x = render.fftconvolve(x, render.sinc(float(n.split("@")[1]), 256, 48000), "same") if "@" in n else x; np.asarray(x, "<f4").tofile(f"{work}/set/{n}.f32"); rows.append(dict(name=n, hz=r["hz"], pts=r["pts"]))
    json.dump(rows, open(work + "/set.json", "w"))
    subprocess.run(["node", HERE + "/whole.mjs", f"--file={a['file']}", f"--set={work}", f"--voices={','.join(names)}", f"--steps={steps}", f"--out={work}"], check=True, stdin=subprocess.DEVNULL)
    said = json.load(open(work + "/rows.json")); render.engine([dict(x=f"{work}/set/{r['name']}.f32", pts=r["pts"], steps=[[float(v) for v in s.split("/")] for s in steps.split(",")], out=f"{work}/engine-{r['name']}") for r in rows]); own = {r["name"]: json.load(open(f"{work}/engine-{r['name']}.marks.json")) for r in rows}
    other = sorted({r["name"] for r in said if own[r["name"]]["marks"] != r["marks"] or own[r["name"]]["moved"][f"{r['st']:g}"] != r["moved"] or open(f"{work}/engine-{r['name']}__{r['st']:g}_{r['pct']:g}.f32", "rb").read() != open(f"{work}/{r['name']}__{r['st']:g}_{r['pct']:g}.g.f32", "rb").read()})
    if other: sys.exit(f"--code measures with another grain engine than this app's: other pulses or another sound in {len(other)} of {len(rows)} voices ({', '.join(other)}). Its render.py says where it takes the engine from (REPO)")
    print(f"the measuring's own pulses and grain sounds: the same as the app's, number for number, {len(rows)} voices, {len(said)} sounds", flush=True)
    net = render.Maker(a["net"]).net; f32 = lambda f: np.fromfile(f"{work}/{f}.f32", "<f4"); half = lambda L: [np.asarray(l, float) / 2 for l in L]; size = lambda v: 10 * math.log10(float((v ** 2).sum()) + 1e-30); const, randn = I.const, torch.randn
    def triple(S): p = np.concatenate([np.asarray(l, float) for l in S]); k = np.concatenate([np.full(len(l), i) for i, l in enumerate(S)]); return torch.from_numpy(p)[None], torch.ones(1, len(p), dtype=torch.bool), torch.from_numpy(k)[None]
    def sound(x24, marks, new, st, pct, noise):
        x, _, gain = I.recording(np.asarray(render.shown(x24), np.float32), marks); I._c.clear(); I.const = lambda n, d, make: const(n, d, lambda: make().double()); torch.randn = lambda *_, **__: torch.from_numpy(noise.astype(float))[None]
        try: i = I.make_inputs(x.double(), triple(marks), triple(new), 1 + pct / 100, (st, pct) if tell else 0, fall=fall)
        finally: torch.randn = randn; I.const = const; I._c.clear()
        with torch.no_grad(): Y = mix(net.core(i["cond"].float(), i["maps"].float()).double(), i["PA"], i["QA"], i["A"]); w = torch.hann_window(512, dtype=torch.float64); fr = torch.fft.irfft(torch.nn.functional.pad(Y, (0, 0, 0, 1)).transpose(1, 2), 512) * w; w = w ** 2
        return ((fr[:, :-1, 256:] + fr[:, 1:, :256]) / (w[256:] + w[:256])).flatten(1)[0, :len(x24)].numpy() / gain
    worst = -999
    for r in said:
        top = "whole" if r["end"] >= 12000 else f"up to {r['end']:.0f} Hz"
        x = np.fromfile(f"{work}/set/{r['name']}.f32", "<f4"); k = f"{r['name']}__{r['st']:g}_{r['pct']:g}"; ours, g = f32(k).astype(float), f32(k + ".g"); y = sound(render.to24(x), half(r["marks"]), half(r["moved"]), r["st"], r["pct"], f32(r["name"] + ".noise")); z, gains = render.join(x, g, y, r["marks"], 0, r["pct"])[:2]
        inside = np.zeros(len(x), bool); [inside.__setitem__(slice(math.ceil(L[0]), math.floor(L[-1]) + 1), True) for L in r["marks"]]; d = size((ours - z)[inside]) - size(z[inside]); worst = max(worst, d, size(ours - z) - size(z)); print(f"{k:16s} {r['hz']:5.0f} Hz {len(x) / 48000:4.1f} s {top}   inside the voice {d:7.1f} dB, the whole {size(ours - z) - size(z):7.1f} dB, levels within {max(abs(p - q) for p, q in zip(gains, r['gains']) if q is not None):.1e} dB")
    print(f"worst {worst:.1f} dB"); sys.exit("over the limit" if worst > float(a.get("limit", -100)) else 0)


if __name__ == "__main__": main()
