// dump.mjs — faint-voice study: one pass of the resonance worker's engine (vtln and le) over a
// list, keeping everything the candidates need (pitch tracks from edge/pitch.mjs).
//   node scripts/resonance/faint/dump.mjs --root=<dir> --list=ls-dev [--shard=i/n]
// -> <root>/ev/<id>.json + .f32. events, in order, per chunk [ct, samples, A, [[hint, B], ...]]:
//   ["f", t, row] a voiced 10 ms frame, ["u", t, row] another frame (every 5th grid frame),
//   ["n", on, decided] narrowband, ["s", te, stampS] a 150 ms bin closes
// rows of D = 25 + 64 + 92: vtln's log-likelihood per warp, le's band log energies, vtln's envelope
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createLabEngine } from "../../../src/resonance-lab/lab-engine.js";
import { createNarrowbandDetector } from "../../../src/resonance/narrowband.js";
import { createBands } from "./bands.mjs";
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) ?? `=${d}`).split("=").slice(1).join("=");
const root = path.resolve(arg("root", "build/resonance-faint")), [si, sn] = arg("shard", "0/1").split("/").map(Number);
const asset = (f) => JSON.parse(readFileSync(path.join(repo, "public/resonance-lab", f), "utf8"));
const model = asset("vtln_warp.json"), reference = asset("reference.json"), bands = createBands(), D = 181;
mkdirSync(path.join(root, "ev"), { recursive: true });
for (const it of JSON.parse(readFileSync(path.join(root, `${arg("list", "ls-dev")}.json`), "utf8")).filter((_, i) => i % sn === si)) {
  const outf = path.join(root, "ev", `${it.id}.json`);
  if (existsSync(outf)) continue;
  const meta = JSON.parse(readFileSync(path.join(root, "pitch", `${it.id}.json`), "utf8"));
  const b = readFileSync(it.file), y = new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4).slice();
  const rows = [], nb = createNarrowbandDetector();
  let sink = [];
  const e = createLabEngine({
    sampleRate: 48000, models: { vtln: model }, reference, pitchSource: "frames",
    vtln: {
      onBand: (t, X) => { rows[rows.length - 1].set(X, 89); },
      onScores: (t, r) => { rows[rows.length - 1].set(r, 0); },
    },
    onStamped: (n, te, s) => { if (n === "vtln") sink.push(["s", te, s]); },
    onGridFrame: (j, f0, r) => {
      const t = 0.005 + 0.01 * j, c = Math.round(t * 16000);
      if (f0 > 0) { const st = nb.frame((i) => r.at(i), c); sink.push(["n", st.on ? 1 : 0, st.decided ? 1 : 0]); }
      if (c < 256 || !(f0 > 0 || j % 5 === 0)) return;
      const row = new Float32Array(D); row.set(bands.frame(r, c), 25);
      sink.push([f0 > 0 ? "f" : "u", t, rows.length]); rows.push(row);
    },
  });
  const ev = [];
  for (let k = 0; k < meta.byChunk.length; k++) {
    const end = Math.min(y.length, (k + 1) * 1200), ct = end / 48000;
    sink = []; e.pushChunk(y.slice(k * 1200, end), null, ct);
    const A = sink, B = [];
    for (const m of meta.byChunk[k]) {
      const h = { voiced: m[3] === 0 ? false : !!m[0], pitch: m[1], contextTime: m[2] };
      sink = []; e.pushPitchFrame(h.contextTime, h.voiced ? h.pitch : 0); B.push([h, sink]);
    }
    ev.push([ct, end - k * 1200, A, B]);
  }
  const f = new Float32Array(rows.length * D); rows.forEach((x, i) => f.set(x, i * D));
  writeFileSync(path.join(root, "ev", `${it.id}.f32`), Buffer.from(f.buffer));
  writeFileSync(outf, JSON.stringify({ id: it.id, D, ev }));
}
