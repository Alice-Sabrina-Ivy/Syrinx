"""cost.py - what a smaller file costs in finished sound: every voice of a measure set at three steps, made with the first file (32 bit) and with the others, and what the training's own measures say about them.
  python -I cost.py --code=<the measuring's folder: measure.py ..> --files=<32.onnx>,<8.onnx>,.. [--set=<folder with set.json, set/>] [--steps=0/0,6/10,-3/-16] [--units=1] [--out=<rows.json>] [--half]

Plan and limits: measurements/voice-maker-file-plan-2026-12-29.md. --half: hold against half of every limit (that is how a form is chosen; the choice is confirmed on other people against the whole limits). Ends with 1 if a file misses a limit.
A cost is always this file against the first one, voice by voice, on the same inputs with the same chance numbers: UTMOS lost, outline further from the order, harmonics to noise away from it."""
import json, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from check import runner
from export import facts_of
LIMITS = dict(utmos=.02, outline=.1, hnr=.1); TOP = 230.


def one(a):
    """a voice at every step -> [{ file: row }]"""
    code, folder, files, r, steps = a; sys.path.insert(0, code); import torch, measure as M, measures, render; from net import VoiceMaker, mix; from utmos_net import score
    torch.set_num_threads(1); M.R = folder; S = VoiceMaker(8); half = lambda L: [np.asarray(l) / 2 for l in L]; x, x24, marks, moved = M.voice(r); out = []
    if one.files != files: one.run = [runner(f) for f in files]; one.files = files; one.said = facts_of(files[0])
    for st, pct in steps:
        new = moved[f"{st:g}"]; g = M.grains(r, st, pct); o = measures.Order(x, x24, marks, new, st, pct, r["hz"], g); d, gain = render.inputs_for(x24, half(marks), half(new), st, pct, *one.said); rows, first = [], None
        for run in one.run:
            with torch.no_grad(): y = S.sound(mix(torch.from_numpy(run(d["cond"][0].numpy(), d["maps"][0].numpy(), 96)[None]), d["PA"], d["QA"], d["A"]))[0, :len(x24)].numpy().astype(float) / gain
            z, _, alone = render.join(x, g, y, marks, 0, pct); q = o.of(z, render.to24(z), g, alone); first = z if first is None else first; q.update(name=r["name"], sex=r["sex"], step=f"{st:g}/{pct:g}", apart=float(10 * np.log10(((z - first) ** 2).sum() / (first ** 2).sum() + 1e-30)))
            q["utmos"] = float(score([(z.astype(np.float32), 48000)], "cpu")[0]) if r["hz"] * 2 ** (st / 12) < TOP else None; rows.append(q)
        out.append(rows)
    return out
one.files = None


def main():
    a = dict((q[2:].split("=", 1) + [""])[:2] for q in sys.argv[1:]); code, files = a["code"], a["files"].split(","); steps = [tuple(float(v) for v in s.split("/")) for s in a.get("steps", "0/0,6/10,-3/-16").split(",")]; units = int(a.get("units", 1))
    sys.path.insert(0, code); import measure as M, render; M.R = a.get("set") or M.R; T = json.load(open(M.R + "/set.json")); d = f"{M.R}/eng-{render.engine_key()}"; os.makedirs(d, exist_ok=True)
    todo = [r for r in T if any(not os.path.exists(f"{d}/{r['name']}__{st:g}_{p:g}.f32") for st, p in steps)]
    if todo: render.engine([dict(x=f"{M.R}/set/{r['name']}.f32", pts=r["pts"], steps=steps, out=f"{d}/{r['name']}") for r in todo], units)
    jobs = [(code, M.R, files, r, steps) for r in T]
    if units > 1:
        from concurrent.futures import ProcessPoolExecutor
        with ProcessPoolExecutor(units) as ex: got = [x for v in ex.map(one, jobs) for x in v]
    else: got = [x for j in jobs for x in one(j)]
    missed = False
    if a.get("out"): json.dump(dict(files=[os.path.basename(f) for f in files], rows=got), open(a["out"], "w"))
    names = [os.path.basename(f) for f in files]; part = .5 if "half" in a else 1.; print(f"{len(T)} voices ({sum(r['sex'] == 'F' for r in T)} women, {sum(r['sex'] == 'M' for r in T)} men), against {names[0]}; limits {', '.join(f'{k} {v * part:g}' for k, v in LIMITS.items())}")
    print(f"{'file':22s}{'step':>8s}   UTMOS lost (n)     women    men   outline, dB more   HNR, dB  away: mean, largest   pitch, cents   apart")
    for i, n in list(enumerate(names))[1:]:
        bad, single = [], []
        for st, pct in steps:
            k = f"{st:g}/{pct:g}"; R = [(q[0], q[i]) for q in got if q[0]["step"] == k]; u = [(p["utmos"] - q["utmos"], p["sex"]) for p, q in R if p["utmos"] is not None]; mean = lambda v: float(np.mean(v)) if len(v) else float("nan"); c = dict(utmos=mean([v for v, _ in u]), outline=mean([q["outline"] - p["outline"] for p, q in R]), hnr=mean([q["hnr"] - p["hnr"] for p, q in R]))
            bad += [f"{m} at {k}" for m, v in c.items() if not (abs(v) if m == "hnr" else v) <= LIMITS[m] * part]
            single += [f"{p['name']} {k} {m} {v:+.2f}" for p, q in R for m, v in (("utmos", (p["utmos"] or 0) - (q["utmos"] or 0)), ("outline", q["outline"] - p["outline"]), ("hnr", q["hnr"] - p["hnr"])) if (abs(v) if m == "hnr" else v) > 3 * LIMITS[m]]
            print(f"{n:22s}{k:>8s}   {c['utmos']:+.4f} ({len(u):2d})   {mean([v for v, s in u if s == 'F']):+.3f}  {mean([v for v, s in u if s == 'M']):+.3f}   {c['outline']:+.4f}            {c['hnr']:+.4f}         {mean([abs(q['hnr'] - p['hnr']) for p, q in R]):.3f}, {max(abs(q['hnr'] - p['hnr']) for p, q in R):.2f}   {mean([abs(q['mid'] - p['mid']) for p, q in R]):.2f}   {mean([q['apart'] for _, q in R]):6.1f} dB")
        missed |= bool(bad); print(f"{n}: {'keeps every limit' if not bad else 'MISSES ' + ', '.join(bad)}; single voices beyond three times a limit: {', '.join(single) or 'none'}")
    if missed: sys.exit("over a limit")
if __name__ == "__main__": main()
