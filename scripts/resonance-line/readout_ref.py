"""readout_ref.py -- the study's step-by-step reading (class Readout of net-bench/readout.py) on some of its own raw answers, for parity.mjs

  python -I readout_ref.py --bench=<net-bench folder> --set=<bench dir>/<set> --raw=<raw dir>/<net> --gate=app|voice --rows=0,40,80 --out=<file>

-> "SYXRDO01", uint32 header length, JSON { rows: [{ id, steps }], gate }, then per row float64 columns v, la, lb, gate, value, error, shown (value and error: NaN where there is none)"""
import json, os, struct, sys
import numpy as np
a = {k: v for k, v in (q[2:].split("=", 1) for q in sys.argv[1:])}
sys.path.insert(0, a["bench"])
import readout as RO

rows, name = json.load(open(a["set"] + ".json")), os.path.basename(a["set"]); raw, c = np.load(f"{a['raw']}/{name}.npy", mmap_mode="r"), json.load(open(a["raw"] + "/const.json"))
gate = np.fromfile(f"{a['set']}.{a['gate']}.u8", np.uint8); g0 = np.concatenate([[0], np.cumsum([r["n"] // 320 for r in rows])]); assert raw.shape[1] == g0[-1] == len(gate)
out, head = [], []
for i in map(int, a["rows"].split(",")):
    s = slice(g0[i], g0[i + 1]); v, la, lb = (np.asarray(raw[k, s], float) for k in range(3)); g = gate[s] > 0
    r = RO.Readout(c["h_balanced"], (c["c1"], c["c2"], c["c3"]), c.get("min_voice_s", 0), (c["d1"], c["d2"])); q = [r.step(v[k] * c["gain"], la[k], lb[k], g[k]) for k in range(len(v))]
    n = lambda k: np.array([np.nan if x[k] is None else x[k] for x in q], float)
    out.append(np.stack([v, la, lb, g, n("value"), n("error"), n("shown")], 1)); head.append(dict(id=rows[i]["id"], steps=len(v)))
h = json.dumps(dict(rows=head, gate=a["gate"])).encode(); h += b" " * (-(12 + len(h)) % 8)
with open(a["out"], "wb") as f: f.write(b"SYXRDO01" + struct.pack("<I", len(h)) + h + b"".join(o.astype("<f8").tobytes() for o in out))
print(a["out"], sum(r["steps"] for r in head), "steps")
